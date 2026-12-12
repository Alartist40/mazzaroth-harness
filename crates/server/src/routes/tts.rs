use axum::http::{header, StatusCode};
use axum::response::{IntoResponse, Json, Response};
use serde::Deserialize;
use serde_json::{json, Value};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use tokio::process::Command;

static POCKET_SERVE_SPAWNED: AtomicBool = AtomicBool::new(false);

async fn ensure_pocket_tts_daemon(bin: &PathBuf) {
    let is_cpp = bin.file_name().and_then(|n| n.to_str()).unwrap_or("").contains("cpp");
    if is_cpp || POCKET_SERVE_SPAWNED.swap(true, Ordering::SeqCst) {
        return;
    }
    if tokio::net::TcpStream::connect("127.0.0.1:8082").await.is_ok() {
        return;
    }
    let _ = Command::new(bin)
        .args(["serve", "--host", "127.0.0.1", "--port", "8082", "--quantize"])
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .spawn();
}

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

fn list_custom_voices() -> Vec<(String, String, PathBuf)> {
    let mut list = Vec::new();
    if let Ok(entries) = std::fs::read_dir("data/voices") {
        for e in entries.flatten() {
            let p = e.path();
            if p.extension().and_then(|s| s.to_str()) == Some("wav") {
                if let Some(stem) = p.file_stem().and_then(|s| s.to_str()) {
                    list.push((format!("custom:{stem}"), format!("{stem} (Cloned)"), p));
                }
            }
        }
    }
    list.sort_by(|a, b| a.0.cmp(&b.0));
    list
}

pub async fn handle_tts_voices() -> Json<Value> {
    let available = find_pocket_tts_bin().is_some();
    let mut en_voices: Vec<Value> = POCKET_TTS_VOICES_EN
        .iter()
        .map(|(id, label)| json!({ "id": id, "label": label, "engine": "pocket-tts" }))
        .collect();
    let custom_voices: Vec<Value> = list_custom_voices()
        .into_iter()
        .map(|(id, label, _)| json!({ "id": id, "label": label, "engine": "pocket-tts-clone" }))
        .collect();
    en_voices.extend(custom_voices.clone());

    Json(json!({
        "pocket_tts_available": available,
        "ja_supported": false,
        "en_voices": en_voices,
        "custom_voices": custom_voices,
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
    let custom_wav = req_voice.strip_prefix("custom:").and_then(|stem| {
        let safe: String = stem.chars().filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-').collect();
        if safe.is_empty() { return None; }
        let p = PathBuf::from("data/voices").join(format!("{safe}.wav"));
        p.is_file().then(|| p.to_string_lossy().to_string())
    });
    let safe_voice: String = custom_wav.unwrap_or_else(|| {
        POCKET_TTS_VOICES_EN
            .iter()
            .find(|(id, _)| *id == req_voice)
            .map(|(id, _)| (*id).to_string())
            .unwrap_or_else(|| "fantine".to_string())
    });

    let clipped: String = text.chars().take(650).collect();

    // Disk WAV cache (0% CPU on repeat plays of Bible/EGW/JYM chapters)
    let mut hash: u64 = 14695981039346656037;
    for b in safe_voice.as_bytes().iter().chain(clipped.as_bytes().iter()) {
        hash ^= *b as u64;
        hash = hash.wrapping_mul(1099511628211);
    }
    let cache_tag: String = safe_voice.chars().filter(|c| c.is_ascii_alphanumeric()).take(16).collect();
    let cache_path = PathBuf::from("data/tts_cache").join(format!("{cache_tag}_{hash:016x}.wav"));
    if let Ok(cached) = tokio::fs::read(&cache_path).await {
        if !cached.is_empty() {
            return ([(header::CONTENT_TYPE, "audio/wav")], cached).into_response();
        }
    }

    ensure_pocket_tts_daemon(&bin).await;
    if tokio::net::TcpStream::connect("127.0.0.1:8082").await.is_ok() {
        let bnd = "----MazzarothTtsBoundary";
        let body = format!(
            "--{bnd}\r\nContent-Disposition: form-data; name=\"text\"\r\n\r\n{clipped}\r\n\
             --{bnd}\r\nContent-Disposition: form-data; name=\"voice_url\"\r\n\r\n{safe_voice}\r\n\
             --{bnd}--\r\n"
        );
        let client = reqwest::Client::new();
        if let Ok(resp) = client
            .post("http://127.0.0.1:8082/tts")
            .header("Content-Type", format!("multipart/form-data; boundary={bnd}"))
            .body(body)
            .send()
            .await
        {
            if resp.status().is_success() {
                if let Ok(bytes) = resp.bytes().await {
                    if !bytes.is_empty() {
                        let _ = tokio::fs::create_dir_all("data/tts_cache").await;
                        let _ = tokio::fs::write(&cache_path, &bytes).await;
                        tokio::spawn(prune_tts_cache());
                        return ([(header::CONTENT_TYPE, "audio/wav")], bytes.to_vec()).into_response();
                    }
                }
            }
        }
    }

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
            &safe_voice,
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
                if !bytes.is_empty() {
                    let _ = tokio::fs::create_dir_all("data/tts_cache").await;
                    let _ = tokio::fs::write(&cache_path, &bytes).await;
                    tokio::spawn(prune_tts_cache());
                }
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

/// Automatically prune data/tts_cache so lingering WAV files stay under 40 MB / 150 files.
async fn prune_tts_cache() {
    const MAX_FILES: usize = 150;
    const MAX_BYTES: u64 = 40 * 1024 * 1024;
    let Ok(mut entries) = tokio::fs::read_dir("data/tts_cache").await else { return; };
    let mut files: Vec<(PathBuf, std::time::SystemTime, u64)> = Vec::new();
    let mut total_bytes: u64 = 0;
    while let Ok(Some(ent)) = entries.next_entry().await {
        let p = ent.path();
        if p.extension().and_then(|s| s.to_str()) != Some("wav") { continue; }
        if let Ok(meta) = ent.metadata().await {
            let mtime = meta.modified().unwrap_or(std::time::UNIX_EPOCH);
            let len = meta.len();
            total_bytes += len;
            files.push((p, mtime, len));
        }
    }
    if files.len() <= MAX_FILES && total_bytes <= MAX_BYTES { return; }
    files.sort_by_key(|f| f.1);
    let mut count = files.len();
    for (p, _, len) in files {
        if count <= MAX_FILES && total_bytes <= MAX_BYTES { break; }
        if tokio::fs::remove_file(&p).await.is_ok() {
            count = count.saturating_sub(1);
            total_bytes = total_bytes.saturating_sub(len);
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

#[derive(Debug, Deserialize)]
pub struct CloneVoiceRequest {
    pub name: String,
    pub audio_b64: String,
}

pub async fn handle_tts_clone(Json(req): Json<CloneVoiceRequest>) -> Response {
    let safe: String = req
        .name
        .trim()
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '_' || c == '-' { c } else { '_' })
        .take(36)
        .collect();
    if safe.is_empty() {
        return (StatusCode::BAD_REQUEST, "Invalid voice name").into_response();
    }
    let raw = req.audio_b64.split(',').last().unwrap_or(&req.audio_b64);
    if raw.len() > 15 * 1024 * 1024 {
        return (StatusCode::PAYLOAD_TOO_LARGE, "Audio sample exceeds 15 MB limit").into_response();
    }
    let wav_bytes = decode_b64(raw);
    if wav_bytes.len() < 44 || &wav_bytes[0..4] != b"RIFF" {
        return (StatusCode::BAD_REQUEST, "Invalid or too-short WAV audio sample").into_response();
    }
    if tokio::fs::create_dir_all("data/voices").await.is_err() {
        return (StatusCode::INTERNAL_SERVER_ERROR, "Failed to create voices dir").into_response();
    }
    let dest = PathBuf::from("data/voices").join(format!("{safe}.wav"));
    if tokio::fs::write(&dest, &wav_bytes).await.is_err() {
        return (StatusCode::INTERNAL_SERVER_ERROR, "Failed to save voice sample").into_response();
    }
    Json(json!({
        "ok": true,
        "id": format!("custom:{safe}"),
        "label": format!("{safe} (Cloned)")
    }))
    .into_response()
}
