use axum::http::{header, StatusCode};
use axum::response::{IntoResponse, Json, Response};
use serde::Deserialize;
use serde_json::{json, Value};
use std::path::PathBuf;
use tokio::process::Command;

const POCKET_TTS_VOICES_EN: &[(&str, &str)] = &[
    ("fantine", "Fantine (Gentle & Clear)"),
    ("alba", "Alba (Natural Casual)"),
    ("marius", "Marius (Warm Male)"),
    ("cosette", "Cosette (Expressive)"),
    ("eponine", "Eponine (Crisp)"),
    ("jean", "Jean (Calm Narrator)"),
    ("jane", "Jane (Bright)"),
    ("michael", "Michael (Studio)"),
    ("paul", "Paul (Deep)"),
    ("vera", "Vera (Clear)"),
    ("charles", "Charles (Formal)"),
    ("george", "George (Classic)"),
];

fn find_pocket_tts_bin() -> Option<PathBuf> {
    if let Ok(path) = std::env::var("PATH") {
        for dir in std::env::split_paths(&path) {
            let cand = dir.join("pocket-tts");
            if cand.is_file() {
                return Some(cand);
            }
        }
    }
    if let Ok(home) = std::env::var("HOME") {
        let local_cand = PathBuf::from(home).join(".local/bin/pocket-tts");
        if local_cand.is_file() {
            return Some(local_cand);
        }
    }
    None
}

pub async fn handle_tts_voices() -> Json<Value> {
    let available = find_pocket_tts_bin().is_some();
    let en_voices: Vec<Value> = POCKET_TTS_VOICES_EN
        .iter()
        .map(|(id, label)| json!({ "id": id, "label": label, "engine": "pocket-tts" }))
        .collect();

    Json(json!({
        "pocket_tts_available": available,
        "ja_supported": false,
        "en_voices": en_voices,
        "ja_note": "Kyutai pocket-tts supports EN/FR/DE/PT/IT/ES/NL; Japanese mode uses local ja-JP system speech."
    }))
}

#[derive(Debug, Deserialize)]
pub struct TtsRequest {
    pub text: String,
    pub voice: Option<String>,
    pub lang: Option<String>,
}

pub async fn handle_tts_synthesize(Json(req): Json<TtsRequest>) -> Response {
    let text = req.text.trim();
    if text.is_empty() {
        return (StatusCode::BAD_REQUEST, "Empty text").into_response();
    }
    if req.lang.as_deref() == Some("ja") {
        return (StatusCode::NOT_IMPLEMENTED, "Japanese uses local system speech").into_response();
    }
    let Some(bin) = find_pocket_tts_bin() else {
        return (StatusCode::SERVICE_UNAVAILABLE, "pocket-tts binary not found").into_response();
    };

    let req_voice = req.voice.as_deref().unwrap_or("fantine");
    let safe_voice = POCKET_TTS_VOICES_EN
        .iter()
        .find(|(id, _)| *id == req_voice)
        .map(|(id, _)| *id)
        .unwrap_or("fantine");

    let clipped: String = text.chars().take(650).collect();
    let tmp_wav = std::env::temp_dir().join(format!(
        "mazzaroth_tts_{}_{}.wav",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    ));

    let out = Command::new(bin)
        .args([
            "generate",
            "--quiet",
            "--voice",
            safe_voice,
            "--text",
            &clipped,
            "--output-path",
        ])
        .arg(&tmp_wav)
        .output()
        .await;

    match out {
        Ok(res) if res.status.success() => {
            if let Ok(bytes) = tokio::fs::read(&tmp_wav).await {
                let _ = tokio::fs::remove_file(&tmp_wav).await;
                return ([(header::CONTENT_TYPE, "audio/wav")], bytes).into_response();
            }
            let _ = tokio::fs::remove_file(&tmp_wav).await;
            (StatusCode::INTERNAL_SERVER_ERROR, "Failed to read generated audio").into_response()
        }
        Ok(res) => {
            let _ = tokio::fs::remove_file(&tmp_wav).await;
            let err = String::from_utf8_lossy(&res.stderr);
            tracing::warn!("pocket-tts failed: {}", err);
            (StatusCode::BAD_GATEWAY, "pocket-tts synthesis failed").into_response()
        }
        Err(e) => {
            let _ = tokio::fs::remove_file(&tmp_wav).await;
            tracing::warn!("pocket-tts spawn error: {}", e);
            (StatusCode::SERVICE_UNAVAILABLE, "pocket-tts spawn failed").into_response()
        }
    }
}
