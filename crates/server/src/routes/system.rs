use axum::{extract::State, response::Json};
use serde_json::{json, Value};
use std::path::Path;

use crate::ServerState;

fn dir_size_bytes(path: &Path) -> u64 {
    if !path.exists() {
        return 0;
    }
    if path.is_file() {
        return std::fs::metadata(path).map(|m| m.len()).unwrap_or(0);
    }
    let mut total = 0u64;
    if let Ok(entries) = std::fs::read_dir(path) {
        for entry in entries.flatten() {
            let p = entry.path();
            if p.is_dir() {
                total = total.saturating_add(dir_size_bytes(&p));
            } else if let Ok(meta) = entry.metadata() {
                total = total.saturating_add(meta.len());
            }
        }
    }
    total
}

/// GET /api/storage — Returns real byte sizes of local Mazzaroth data directories.
pub async fn handle_storage_stats(State(_state): State<ServerState>) -> Json<Value> {
    let db_bytes = dir_size_bytes(Path::new("data/mazzaroth.db"));
    let maps_bytes = dir_size_bytes(Path::new("maps"));
    let models_bytes = dir_size_bytes(Path::new("data/models"));
    let tts_cache_bytes = dir_size_bytes(Path::new("data/tts_cache"));
    let packs_bytes = dir_size_bytes(Path::new("data/packs"));
    let resources_bytes = dir_size_bytes(Path::new("resources"));

    Json(json!({
        "db_bytes": db_bytes,
        "maps_bytes": maps_bytes,
        "models_bytes": models_bytes,
        "tts_cache_bytes": tts_cache_bytes,
        "packs_bytes": packs_bytes,
        "resources_bytes": resources_bytes,
        "total_bytes": db_bytes + maps_bytes + models_bytes + tts_cache_bytes + packs_bytes + resources_bytes,
    }))
}

/// POST /api/storage/clean — Runs SQLite PRAGMA optimize and purges temporary TTS cache WAVs.
pub async fn handle_storage_clean(State(state): State<ServerState>) -> Json<Value> {
    let mut freed_bytes = 0u64;
    let mut removed_files = 0u64;
    let cache_dir = Path::new("data/tts_cache");
    if let Ok(entries) = std::fs::read_dir(cache_dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if p.is_file() {
                if let Ok(meta) = entry.metadata() {
                    if std::fs::remove_file(&p).is_ok() {
                        freed_bytes += meta.len();
                        removed_files += 1;
                    }
                }
            }
        }
    }

    let db_optimized = state.db.optimize_quiet().is_ok();
    Json(json!({
        "ok": true,
        "freed_bytes": freed_bytes,
        "removed_files": removed_files,
        "db_optimized": db_optimized,
    }))
}

/// GET /api/packs — Auto-discovers `.mzpack` / `.sqlite` packs in `data/packs/` plus curated public-domain pack slots.
pub async fn handle_list_packs() -> Json<Value> {
    let packs_dir = Path::new("data/packs");
    let _ = std::fs::create_dir_all(packs_dir);

    let mut installed = Vec::new();
    if let Ok(entries) = std::fs::read_dir(packs_dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if let Some(ext) = p.extension().and_then(|e| e.to_str()) {
                let ext_l = ext.to_lowercase();
                if matches!(ext_l.as_str(), "mzpack" | "sqlite" | "db") {
                    let name = p.file_name().and_then(|n| n.to_str()).unwrap_or("pack").to_string();
                    let size = entry.metadata().map(|m| m.len()).unwrap_or(0);
                    installed.push(json!({
                        "file": name,
                        "size_bytes": size,
                        "path": p.to_string_lossy(),
                        "status": "installed",
                    }));
                }
            }
        }
    }

    let catalog = vec![
        json!({
            "id": "first-aid-field",
            "title": "First-Aid & Field Medicine Pack",
            "filename": "first-aid-field.mzpack",
            "category": "medical",
            "description": "WHO / Red Cross public-domain trauma, triage, sanitation, and emergency care protocols.",
            "needed_data": "Drop WHO Basic Emergency Care / Red Cross public-domain JSON or SQLite into data/packs/first-aid-field.mzpack"
        }),
        json!({
            "id": "amateur-radio-comms",
            "title": "Amateur Radio & Emergency Comms Pack",
            "filename": "amateur-radio-comms.mzpack",
            "category": "comms",
            "description": "Band plans, phonetic alphabet, antenna length calculators, Q-codes, and Reticulum/LoRa guides.",
            "needed_data": "Drop ARRL/ITU public band plan & Q-code dataset into data/packs/amateur-radio-comms.mzpack"
        }),
        json!({
            "id": "multilingual-dicts",
            "title": "Offline Multilingual Dictionaries (EN↔JA/ES/FR/PT)",
            "filename": "multilingual-dicts.mzpack",
            "category": "language",
            "description": "Wiktionary-derived offline wordlists for instant click-to-define inside Vesper and Athenaeum.",
            "needed_data": "Drop Wiktionary / JMdict SQLite wordlist into data/packs/multilingual-dicts.mzpack"
        }),
        json!({
            "id": "mechanical-home-repair",
            "title": "Mechanical & Home Repair Pack",
            "filename": "mechanical-home-repair.mzpack",
            "category": "repair",
            "description": "Fastener tables, wire gauge ampacity, solar sizing, plumbing, and off-grid maintenance guides.",
            "needed_data": "Drop public-domain workshop/engineering tables into data/packs/mechanical-home-repair.mzpack"
        }),
    ];

    Json(json!({
        "packs_dir": "data/packs",
        "installed": installed,
        "catalog": catalog,
    }))
}

/// GET /api/doctor/report — Zero-telemetry redacted diagnostic bundle for support.
pub async fn handle_doctor_report(State(state): State<ServerState>) -> Json<Value> {
    let docs = state.db.count_documents().unwrap_or(0);
    let chunks = state.db.count_chunks().unwrap_or(0);
    let nodes = state.db.count_nodes().unwrap_or(0);
    let integrity = state.db.check_integrity().unwrap_or(false);

    let map_count = std::fs::read_dir("maps")
        .map(|rd| rd.flatten().filter(|e| e.path().extension().and_then(|s| s.to_str()) == Some("pmtiles")).count())
        .unwrap_or(0);

    let pack_count = std::fs::read_dir("data/packs")
        .map(|rd| rd.flatten().count())
        .unwrap_or(0);

    Json(json!({
        "schema": "mazzaroth-diagnostic-v1",
        "privacy": "redacted-zero-telemetry",
        "os": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
        "version": env!("CARGO_PKG_VERSION"),
        "db_integrity": integrity,
        "documents": docs,
        "chunks": chunks,
        "nodes": nodes,
        "pmtiles_maps": map_count,
        "mzpacks": pack_count,
        "db_bytes": dir_size_bytes(Path::new("data/mazzaroth.db")),
    }))
}

fn sanitize_profile_id(raw: &str) -> Option<String> {
    let clean: String = raw
        .trim()
        .to_lowercase()
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
        .take(24)
        .collect();
    if clean.is_empty() { None } else { Some(clean) }
}

/// GET /api/profiles — Lists SQLite-persisted family profiles.
pub async fn handle_list_profiles(State(state): State<ServerState>) -> Json<Value> {
    let profiles = state.db.list_profiles().unwrap_or_default();
    Json(json!({ "profiles": profiles }))
}

/// GET /api/profiles/{id} — Loads a profile's full state snapshot from SQLite.
pub async fn handle_get_profile(
    State(state): State<ServerState>,
    axum::extract::Path(id): axum::extract::Path<String>,
) -> Result<Json<Value>, axum::http::StatusCode> {
    let safe_id = sanitize_profile_id(&id).ok_or(axum::http::StatusCode::BAD_REQUEST)?;
    match state.db.get_profile(&safe_id) {
        Ok(Some(v)) => Ok(Json(v)),
        Ok(None) => Ok(Json(json!({ "id": safe_id, "state": {} }))),
        Err(_) => Err(axum::http::StatusCode::INTERNAL_SERVER_ERROR),
    }
}

#[derive(serde::Deserialize)]
pub struct SaveProfileReq {
    pub name: Option<String>,
    pub tier: Option<String>,
    pub state: Value,
}

/// POST /api/profiles/{id} — Saves XP, Habits, Study Cards, Bookmarks, and Ledger state into SQLite.
pub async fn handle_save_profile(
    State(state): State<ServerState>,
    axum::extract::Path(id): axum::extract::Path<String>,
    axum::Json(req): axum::Json<SaveProfileReq>,
) -> Result<Json<Value>, axum::http::StatusCode> {
    let safe_id = sanitize_profile_id(&id).ok_or(axum::http::StatusCode::BAD_REQUEST)?;
    let raw = serde_json::to_string(&req.state).map_err(|_| axum::http::StatusCode::BAD_REQUEST)?;
    if raw.len() > 1024 * 1024 {
        return Err(axum::http::StatusCode::PAYLOAD_TOO_LARGE);
    }
    let name = req.name.unwrap_or_else(|| safe_id.to_uppercase());
    let tier = req.tier.unwrap_or_else(|| "pro".to_string());
    state
        .db
        .save_profile(&safe_id, name.trim(), tier.trim(), &raw)
        .map_err(|_| axum::http::StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(json!({ "ok": true, "id": safe_id })))
}
