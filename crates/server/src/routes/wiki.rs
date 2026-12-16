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
    let total_chars = req.text.chars().count().max(1);
    let alpha_chars = req.text.chars().filter(|c| c.is_alphabetic()).count();
    let ctrl_chars = req.text.chars().filter(|&c| c == '\t' || c == '\r' || c == '\u{FFFD}' || c == '□').count();
    if alpha_chars * 100 / total_chars < 22 || ctrl_chars * 100 / total_chars > 15 {
        return Err((
            StatusCode::BAD_REQUEST,
            "Document text appears garbled or binary-encoded; please clean or use plain UTF-8 text.".into(),
        ));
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

#[derive(Deserialize)]
pub struct OmrRequest {
    pub title: String,
    pub width: usize,
    pub height: usize,
    pub luma_b64: String,
}

fn decode_b64(input: &str) -> Result<Vec<u8>, String> {
    const LUT: [i8; 128] = [
        -1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,
        -1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,
        -1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,62,-1,-1,-1,63,
        52,53,54,55,56,57,58,59,60,61,-1,-1,-1,-1,-1,-1,
        -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9,10,11,12,13,14,
        15,16,17,18,19,20,21,22,23,24,25,-1,-1,-1,-1,-1,
        -1,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,
        41,42,43,44,45,46,47,48,49,50,51,-1,-1,-1,-1,-1,
    ];
    let mut out = Vec::with_capacity(input.len() * 3 / 4);
    let mut buf = 0u32;
    let mut bits = 0u8;
    for b in input.bytes() {
        if b == b'=' || b.is_ascii_whitespace() {
            continue;
        }
        if b >= 128 || LUT[b as usize] < 0 {
            return Err("Invalid base64 byte".to_string());
        }
        buf = (buf << 6) | (LUT[b as usize] as u32);
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push(((buf >> bits) & 0xFF) as u8);
        }
    }
    Ok(out)
}

/// Pure-Rust Optical Music Recognition endpoint for Cadence Sheet-to-Score drop-in.
pub async fn handle_cadence_omr(
    Json(req): Json<OmrRequest>,
) -> Result<Json<librarian_core::omr::OmrResult>, (StatusCode, String)> {
    if req.width == 0 || req.height == 0 || req.width > 3000 || req.height > 4000 {
        return Err((StatusCode::BAD_REQUEST, "Image dimensions out of bounds".to_string()));
    }
    let luma = decode_b64(&req.luma_b64).map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    if luma.len() < req.width * req.height {
        return Err((StatusCode::BAD_REQUEST, "Luma buffer smaller than width*height".to_string()));
    }
    let res = librarian_core::omr::transcribe_sheet_luma(
        &luma[..req.width * req.height],
        req.width,
        req.height,
        req.title.trim(),
    );
    Ok(Json(res))
}

/// Scans `data/inbox/` for `.md`/`.txt` files, ingests clean documents into `mazzaroth.db`,
/// and moves processed files to `data/inbox/processed/`.
pub async fn handle_inbox_scan(
    State(state): State<ServerState>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let inbox = std::path::PathBuf::from("data/inbox");
    let processed = inbox.join("processed");
    if !inbox.exists() {
        let _ = std::fs::create_dir_all(&inbox);
        return Ok(Json(serde_json::json!({ "ok": true, "ingested": 0 })));
    }
    let _ = std::fs::create_dir_all(&processed);
    let mut ingested = 0usize;
    if let Ok(entries) = std::fs::read_dir(&inbox) {
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_file() {
                continue;
            }
            let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
            if ext != "md" && ext != "txt" {
                continue;
            }
            if let Ok(text) = std::fs::read_to_string(&path) {
                let title = path.file_stem().and_then(|s| s.to_str()).unwrap_or("Inbox Note").to_string();
                let req = WikiIngestRequest {
                    title,
                    category: "wiki".to_string(),
                    language: "en".to_string(),
                    text,
                };
                if handle_wiki_ingest(State(state.clone()), Json(req)).await.is_ok() {
                    ingested += 1;
                    if let Some(name) = path.file_name() {
                        let _ = std::fs::rename(&path, processed.join(name));
                    }
                }
            }
        }
    }
    Ok(Json(serde_json::json!({ "ok": true, "ingested": ingested })))
}
