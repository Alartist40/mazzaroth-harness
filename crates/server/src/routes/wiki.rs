use crate::state::ServerState;
use axum::extract::State;
use axum::http::StatusCode;
use axum::response::Json;
use librarian_core::content::{ContentChapter, ContentSection};
use librarian_core::{ContentDocument, ContentProvenance};
use serde::{Deserialize, Serialize};
use std::time::Instant;

#[derive(Debug, Deserialize)]
pub struct WikiIngestRequest {
    pub title: String,
    #[serde(default = "default_wiki_cat")]
    pub category: String,
    #[serde(default = "default_lang")]
    pub language: String,
    #[serde(alias = "content")]
    pub text: String,
}

fn default_wiki_cat() -> String {
    "wiki".to_string()
}
fn default_lang() -> String {
    "en".to_string()
}

#[derive(Debug, Serialize)]
pub struct WikiIngestResponse {
    pub ok: bool,
    pub doc_id: String,
    pub title: String,
    pub chapters: usize,
    pub chunks: usize,
}

#[derive(Debug, Deserialize)]
pub struct SqlQueryRequest {
    pub sql: String,
}

/// Rust WeKnora-style Drop-to-Wiki: converts raw MD/TXT into structured ContentDocument + FTS5 + Galaxy node.
pub async fn handle_wiki_ingest(
    State(state): State<ServerState>,
    Json(req): Json<WikiIngestRequest>,
) -> Result<Json<WikiIngestResponse>, (StatusCode, String)> {
    let title = req.title.trim();
    if title.is_empty() || req.text.trim().is_empty() {
        return Err((StatusCode::BAD_REQUEST, "title and text are required".into()));
    }
    if title.len() > 512 || req.text.len() > 2 * 1024 * 1024 {
        return Err((StatusCode::PAYLOAD_TOO_LARGE, "wiki document exceeds 2 MB limit".into()));
    }
    let slug: String = title
        .to_lowercase()
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
        .collect::<String>()
        .trim_matches('-')
        .to_string();
    let doc_id = format!("wiki-{}", if slug.is_empty() { "note".into() } else { slug });

    // Split by Markdown headings (# / ##) into structured sections
    let mut sections: Vec<ContentSection> = Vec::new();
    let mut cur_title = title.to_string();
    let mut cur_buf = String::new();
    for line in req.text.lines() {
        if let Some(h) = line.trim().strip_prefix("## ").or_else(|| line.trim().strip_prefix("# ")) {
            if !cur_buf.trim().is_empty() {
                let idx = sections.len() + 1;
                sections.push(ContentSection {
                    id: format!("ch-01-s-{:02}", idx),
                    title: cur_title.clone(),
                    text: cur_buf.trim().to_string(),
                });
                cur_buf.clear();
            }
            cur_title = h.trim().to_string();
        } else {
            cur_buf.push_str(line);
            cur_buf.push('\n');
        }
    }
    if !cur_buf.trim().is_empty() {
        let idx = sections.len() + 1;
        sections.push(ContentSection {
            id: format!("ch-01-s-{:02}", idx),
            title: cur_title,
            text: cur_buf.trim().to_string(),
        });
    }
    if sections.is_empty() {
        sections.push(ContentSection {
            id: "ch-01-s-01".to_string(),
            title: title.to_string(),
            text: req.text.trim().to_string(),
        });
    }

    let doc = ContentDocument {
        id: doc_id.clone(),
        title: title.to_string(),
        category: req.category.trim().to_lowercase(),
        language: req.language.trim().to_lowercase(),
        provenance: ContentProvenance {
            source: "Local Drop-to-Wiki".to_string(),
            publisher: "Mazzaroth User Vault".to_string(),
            license: "personal-use-only".to_string(),
            license_url: None,
            retrieved_date: "local".to_string(),
            notes: Some("Ingested via Drop-to-Wiki".to_string()),
            personal_use_only: true,
        },
        structure: vec![ContentChapter {
            id: "ch-01".to_string(),
            title: title.to_string(),
            sections,
        }],
    };

    let chunks = state
        .db
        .ingest_document_struct(&doc)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(WikiIngestResponse {
        ok: true,
        doc_id,
        title: title.to_string(),
        chapters: 1,
        chunks,
    }))
}

/// Strict read-only SQLite SQL runner for Datascience Workbench.
pub async fn handle_datascience_sql(
    State(state): State<ServerState>,
    Json(req): Json<SqlQueryRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let t0 = Instant::now();
    let (columns, rows) = state
        .db
        .query_readonly_sql(&req.sql, 200)
        .map_err(|e| (StatusCode::BAD_REQUEST, e.to_string()))?;
    let ms = t0.elapsed().as_millis();
    Ok(Json(serde_json::json!({
        "columns": columns,
        "row_count": rows.len(),
        "rows": rows,
        "ms": ms
    })))
}
