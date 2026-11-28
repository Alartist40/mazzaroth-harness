use crate::state::ServerState;
use axum::extract::State;
use axum::http::StatusCode;
use axum::response::Json;
use serde_json::{json, Value};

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
