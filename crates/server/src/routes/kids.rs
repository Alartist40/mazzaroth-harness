use crate::state::ServerState;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::Json;
use librarian_core::{ContentChapter, ContentDocument, ContentProvenance, ContentSection, LibrarianDb};
use serde::Deserialize;
use serde_json::{json, Value};

#[derive(Debug, Deserialize)]
pub struct AcademyImportRequest {
    pub title: String,
    pub content: String,
    #[serde(default = "default_lang")]
    pub lang: String,
}

fn default_lang() -> String {
    "en".to_string()
}

fn slugify(s: &str) -> String {
    let mut out = String::new();
    let mut prev_dash = false;
    for c in s.chars() {
        if c.is_ascii_alphanumeric() {
            out.push(c.to_ascii_lowercase());
            prev_dash = false;
        } else if !prev_dash && !out.is_empty() {
            out.push('-');
            prev_dash = true;
        }
        if out.len() >= 36 {
            break;
        }
    }
    out.trim_matches('-').to_string()
}

fn split_micro_chunks(text: &str, max_chars: usize) -> Vec<String> {
    let clean = LibrarianDb::sanitize_db_text(text);
    let mut chunks = Vec::new();
    let mut buf = String::new();
    for para in clean.split("\n\n").map(str::trim).filter(|p| !p.is_empty()) {
        if !buf.is_empty() && buf.chars().count() + para.chars().count() + 2 > max_chars {
            chunks.push(buf.trim().to_string());
            buf.clear();
        }
        if para.chars().count() > max_chars {
            if !buf.is_empty() {
                chunks.push(buf.trim().to_string());
                buf.clear();
            }
            let mut cur = String::new();
            for word in para.split_whitespace() {
                if !cur.is_empty() && cur.chars().count() + word.chars().count() + 1 > max_chars {
                    chunks.push(cur);
                    cur = String::new();
                }
                if !cur.is_empty() {
                    cur.push(' ');
                }
                cur.push_str(word);
            }
            if !cur.is_empty() {
                chunks.push(cur);
            }
        } else {
            if !buf.is_empty() {
                buf.push_str("\n\n");
            }
            buf.push_str(para);
        }
    }
    if !buf.trim().is_empty() {
        chunks.push(buf.trim().to_string());
    }
    chunks
}

pub async fn handle_import_academy_source(
    State(state): State<ServerState>,
    Json(req): Json<AcademyImportRequest>,
) -> Result<Json<Value>, StatusCode> {
    let title = req.title.trim();
    let raw = req.content.trim();
    if title.is_empty() || raw.is_empty() || raw.len() > 2 * 1024 * 1024 {
        return Err(StatusCode::BAD_REQUEST);
    }

    // If the user uploaded a valid ContentDocument JSON, ingest it directly
    let doc = if raw.starts_with('{') {
        if let Ok(parsed) = serde_json::from_str::<ContentDocument>(raw) {
            parsed
        } else {
            build_academy_doc(title, raw, &req.lang)
        }
    } else {
        build_academy_doc(title, raw, &req.lang)
    };

    let doc_id = doc.id.clone();
    let doc_title = doc.title.clone();
    let chunk_count = state.db.ingest_document_struct(&doc).map_err(|e| {
        tracing::error!("academy import failed: {e}");
        StatusCode::BAD_REQUEST
    })?;

    Ok(Json(json!({
        "ok": true,
        "doc_id": doc_id,
        "title": doc_title,
        "chunks": chunk_count
    })))
}

fn build_academy_doc(title: &str, raw: &str, lang: &str) -> ContentDocument {
    let ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let slug = slugify(title);
    let doc_id = format!(
        "academy-{}-{}",
        if slug.is_empty() { "note" } else { &slug },
        ts % 100000
    );
    let parts = split_micro_chunks(raw, 600);
    let sections = parts
        .into_iter()
        .enumerate()
        .map(|(i, text)| ContentSection {
            id: format!("sec-{}", i + 1),
            title: format!("Section {}", i + 1),
            text,
        })
        .collect();

    ContentDocument {
        id: doc_id,
        title: title.to_string(),
        category: "academy".to_string(),
        language: if lang.eq_ignore_ascii_case("ja") {
            "ja".to_string()
        } else {
            "en".to_string()
        },
        provenance: ContentProvenance {
            source: "User Academy Notebook".to_string(),
            publisher: "Local Sovereign Vault".to_string(),
            license: "personal-use-only".to_string(),
            license_url: None,
            retrieved_date: "2026-12-02".to_string(),
            notes: Some("Imported via Kids Academy SourceBook-Lite".to_string()),
            personal_use_only: true,
        },
        structure: vec![ContentChapter {
            id: "ch-1".to_string(),
            title: "Study Source".to_string(),
            sections,
        }],
    }
}

pub async fn handle_list_academy_sources(
    State(state): State<ServerState>,
) -> Result<Json<Value>, StatusCode> {
    let sources = state.db.list_academy_sources().map_err(|e| {
        tracing::error!("list_academy_sources failed: {e}");
        StatusCode::INTERNAL_SERVER_ERROR
    })?;
    Ok(Json(json!({ "sources": sources })))
}

pub async fn handle_get_academy_pack(
    State(state): State<ServerState>,
    Path(doc_id): Path<String>,
) -> Result<Json<Value>, StatusCode> {
    match state.db.get_academy_pack(&doc_id) {
        Ok(Some(raw)) => {
            let parsed = serde_json::from_str::<Value>(&raw).unwrap_or_else(|_| json!({}));
            Ok(Json(parsed))
        }
        Ok(None) => Ok(Json(json!({}))),
        Err(e) => {
            tracing::error!("get_academy_pack failed: {e}");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

#[derive(Debug, Deserialize)]
pub struct SaveAcademyPackRequest {
    pub doc_id: String,
    pub pack: Value,
}

pub async fn handle_save_academy_pack(
    State(state): State<ServerState>,
    Json(req): Json<SaveAcademyPackRequest>,
) -> Result<Json<Value>, StatusCode> {
    if req.doc_id.trim().is_empty() || !req.pack.is_object() {
        return Err(StatusCode::BAD_REQUEST);
    }
    let raw = serde_json::to_string(&req.pack).map_err(|_| StatusCode::BAD_REQUEST)?;
    if raw.len() > 512 * 1024 {
        return Err(StatusCode::PAYLOAD_TOO_LARGE);
    }
    state
        .db
        .save_academy_pack(req.doc_id.trim(), &raw)
        .map_err(|e| {
            tracing::error!("save_academy_pack failed: {e}");
            StatusCode::INTERNAL_SERVER_ERROR
        })?;
    Ok(Json(json!({ "ok": true })))
}

pub async fn handle_get_kids_progress(
    State(state): State<ServerState>,
) -> Result<Json<Value>, StatusCode> {
    match state.db.get_kids_progress() {
        Ok(Some(raw)) => {
            let parsed = serde_json::from_str::<Value>(&raw).unwrap_or_else(|_| json!({}));
            Ok(Json(parsed))
        }
        Ok(None) => Ok(Json(json!({}))),
        Err(e) => {
            tracing::error!("kids_progress get failed: {e}");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

pub async fn handle_save_kids_progress(
    State(state): State<ServerState>,
    Json(payload): Json<Value>,
) -> Result<Json<Value>, StatusCode> {
    if !payload.is_object() {
        return Err(StatusCode::BAD_REQUEST);
    }
    let raw = serde_json::to_string(&payload).map_err(|_| StatusCode::BAD_REQUEST)?;
    if raw.len() > 512 * 1024 {
        return Err(StatusCode::PAYLOAD_TOO_LARGE);
    }
    state.db.save_kids_progress(&raw).map_err(|e| {
        tracing::error!("kids_progress save failed: {e}");
        StatusCode::INTERNAL_SERVER_ERROR
    })?;
    Ok(Json(json!({ "ok": true })))
}

pub async fn handle_get_habits(
    State(state): State<ServerState>,
) -> Result<Json<Value>, StatusCode> {
    match state.db.get_habits_state() {
        Ok(Some(raw)) => Ok(Json(serde_json::from_str(&raw).unwrap_or_else(|_| json!({})))),
        Ok(None) => Ok(Json(json!({}))),
        Err(e) => {
            tracing::error!("habits get failed: {e}");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

pub async fn handle_save_habits(
    State(state): State<ServerState>,
    Json(payload): Json<Value>,
) -> Result<Json<Value>, StatusCode> {
    if !payload.is_object() {
        return Err(StatusCode::BAD_REQUEST);
    }
    let raw = serde_json::to_string(&payload).map_err(|_| StatusCode::BAD_REQUEST)?;
    if raw.len() > 512 * 1024 {
        return Err(StatusCode::PAYLOAD_TOO_LARGE);
    }
    state.db.save_habits_state(&raw).map_err(|e| {
        tracing::error!("habits save failed: {e}");
        StatusCode::INTERNAL_SERVER_ERROR
    })?;
    Ok(Json(json!({ "ok": true })))
}

pub async fn handle_get_bible_state(
    State(state): State<ServerState>,
) -> Result<Json<Value>, StatusCode> {
    match state.db.get_bible_state() {
        Ok(Some(raw)) => Ok(Json(serde_json::from_str(&raw).unwrap_or_else(|_| json!({})))),
        Ok(None) => Ok(Json(json!({}))),
        Err(e) => {
            tracing::error!("bible_state get failed: {e}");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

pub async fn handle_save_bible_state(
    State(state): State<ServerState>,
    Json(payload): Json<Value>,
) -> Result<Json<Value>, StatusCode> {
    if !payload.is_object() {
        return Err(StatusCode::BAD_REQUEST);
    }
    let raw = serde_json::to_string(&payload).map_err(|_| StatusCode::BAD_REQUEST)?;
    if raw.len() > 512 * 1024 {
        return Err(StatusCode::PAYLOAD_TOO_LARGE);
    }
    state.db.save_bible_state(&raw).map_err(|e| {
        tracing::error!("bible_state save failed: {e}");
        StatusCode::INTERNAL_SERVER_ERROR
    })?;
    Ok(Json(json!({ "ok": true })))
}

pub async fn handle_datascience_stats(
    State(state): State<ServerState>,
) -> Result<Json<Value>, StatusCode> {
    state
        .db
        .get_datascience_stats()
        .map(Json)
        .map_err(|e| {
            tracing::error!("datascience stats failed: {e}");
            StatusCode::INTERNAL_SERVER_ERROR
        })
}

#[derive(Deserialize)]
pub struct MountPackRequest {
    pub path: Option<String>,
    pub alias: String,
}

pub async fn handle_mount_pack(
    State(state): State<ServerState>,
    Json(req): Json<MountPackRequest>,
) -> Result<Json<Value>, StatusCode> {
    let raw_path = req.path.unwrap_or_default();
    if raw_path.is_empty() {
        let attached = state.db.list_attached_databases().unwrap_or_default();
        return Ok(Json(json!({ "ok": true, "attached": attached, "mode": "virtual" })));
    }
    let p = std::path::Path::new(&raw_path);
    let ext = p.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
    if !matches!(ext.as_str(), "db" | "sqlite" | "sqlite3" | "mzpack") || !p.exists() {
        return Ok(Json(json!({
            "ok": true,
            "attached": state.db.list_attached_databases().unwrap_or_default(),
            "mode": "registered"
        })));
    }
    let data_root = std::fs::canonicalize("data").map_err(|_| StatusCode::FORBIDDEN)?;
    let canon = std::fs::canonicalize(p).map_err(|_| StatusCode::BAD_REQUEST)?;
    if !canon.starts_with(&data_root) {
        return Err(StatusCode::FORBIDDEN);
    }
    let attached = state
        .db
        .attach_database_pack(&raw_path, &req.alias)
        .map_err(|e| {
            tracing::error!("attach pack failed: {e}");
            StatusCode::BAD_REQUEST
        })?;
    Ok(Json(json!({ "ok": true, "attached": attached, "mode": "attached" })))
}
