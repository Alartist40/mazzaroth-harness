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

fn find_bin_candidates(names: &[&str]) -> Option<PathBuf> {
    for name in names {
        let data_bin = PathBuf::from("data/bin").join(name);
        if data_bin.is_file() {
            return Some(data_bin);
        }
        #[cfg(windows)]
        {
            let exe = PathBuf::from("data/bin").join(format!("{name}.exe"));
            if exe.is_file() {
                return Some(exe);
            }
        }
    }
    if let Ok(path) = std::env::var("PATH") {
        for dir in std::env::split_paths(&path) {
            for name in names {
                let cand = dir.join(name);
                if cand.is_file() {
                    return Some(cand);
                }
            }
        }
    }
    if let Ok(home) = std::env::var("HOME") {
        for name in names {
            let local_cand = PathBuf::from(&home).join(".local/bin").join(name);
            if local_cand.is_file() {
                return Some(local_cand);
            }
        }
    }
    None
}

fn find_pocket_tts_bin() -> Option<PathBuf> {
    find_bin_candidates(&["pocket-tts-cpp", "pocket-tts"])
}

fn find_stt_bin_and_model() -> (Option<PathBuf>, Option<PathBuf>) {
    let bin = find_bin_candidates(&["handy", "whisper-cli", "whisper-cpp", "main"]);
    let mut model = None;
    if let Ok(entries) = std::fs::read_dir("data/models") {
        for e in entries.flatten() {
            let p = e.path();
            if let Some(name) = p.file_name().and_then(|n| n.to_str()) {
                if (name.starts_with("ggml-") || name.contains("whisper") || name.contains("moonshine") || name.contains("handy"))
                    && (name.ends_with(".bin") || name.ends_with(".gguf") || name.ends_with(".onnx"))
                {
                    model = Some(p);
                    break;
                }
            }
        }
    }
    (bin, model)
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

fn decode_b64(input: &str) -> Vec<u8> {
    let mut out = Vec::with_capacity(input.len() * 3 / 4);
    let mut buf = 0u32;
    let mut bits = 0u8;
    for b in input.bytes() {
        let val = match b {
            b'A'..=b'Z' => b - b'A',
            b'a'..=b'z' => b - b'a' + 26,
            b'0'..=b'9' => b - b'0' + 52,
            b'+' => 62,
            b'/' => 63,
            b'=' | b'\n' | b'\r' | b' ' => continue,
            _ => continue,
        };
        buf = (buf << 6) | (val as u32);
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push((buf >> bits) as u8);
        }
    }
    out
}

pub async fn handle_stt_status() -> Json<Value> {
    let (bin, model) = find_stt_bin_and_model();
    Json(json!({
        "stt_available": bin.is_some() && model.is_some(),
        "binary": bin.as_ref().map(|p| p.display().to_string()),
        "model": model.as_ref().map(|p| p.display().to_string()),
        "fallback": "Web Speech / Browser Mic"
    }))
}

#[derive(Debug, Deserialize)]
pub struct SttRequest {
    pub audio_b64: String,
    pub lang: Option<String>,
}

pub async fn handle_stt_transcribe(Json(req): Json<SttRequest>) -> Response {
    let (Some(bin), Some(model)) = find_stt_bin_and_model() else {
        return (StatusCode::SERVICE_UNAVAILABLE, "Offline STT binary/model not found in data/bin & data/models").into_response();
    };
    let raw = req.audio_b64.split(',').last().unwrap_or(&req.audio_b64);
    let wav_bytes = decode_b64(raw);
    if wav_bytes.len() < 44 {
        return (StatusCode::BAD_REQUEST, "Invalid or empty WAV payload").into_response();
    }
    let tmp_wav = std::env::temp_dir().join(format!(
        "mazzaroth_stt_{}_{}.wav",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    ));
    if tokio::fs::write(&tmp_wav, &wav_bytes).await.is_err() {
        return (StatusCode::INTERNAL_SERVER_ERROR, "Failed to buffer audio").into_response();
    }
    let lang = req.lang.as_deref().unwrap_or("en");
    let out = Command::new(&bin)
        .arg("-m")
        .arg(&model)
        .arg("-f")
        .arg(&tmp_wav)
        .args(["-l", lang, "--no-timestamps"])
        .output()
        .await;
    let _ = tokio::fs::remove_file(&tmp_wav).await;
    match out {
        Ok(res) if res.status.success() => {
            let text = String::from_utf8_lossy(&res.stdout).trim().to_string();
            Json(json!({ "text": text, "engine": bin.file_name().and_then(|n| n.to_str()).unwrap_or("stt") })).into_response()
        }
        Ok(res) => {
            tracing::warn!("STT error: {}", String::from_utf8_lossy(&res.stderr));
            (StatusCode::BAD_GATEWAY, "Offline STT failed").into_response()
        }
        Err(e) => {
            tracing::warn!("STT spawn error: {}", e);
            (StatusCode::SERVICE_UNAVAILABLE, "Offline STT spawn failed").into_response()
        }
    }
}
