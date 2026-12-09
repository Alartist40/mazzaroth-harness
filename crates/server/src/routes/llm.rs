use axum::http::StatusCode;
use axum::response::Json;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

pub const LLAMA_CPP_ENDPOINT: &str = "http://127.0.0.1:8081";

#[derive(Debug, Serialize)]
pub struct LlmStatus {
    pub llama_server_bin: Option<String>,
    pub llama_cpp_online: bool,
    pub models: Vec<String>,
    pub endpoint: String,
}

#[derive(Debug, Deserialize)]
pub struct StartLlmRequest {
    pub model: Option<String>,
}

pub fn find_llama_server_bin() -> Option<PathBuf> {
    let bin_name = if cfg!(windows) { "llama-server.exe" } else { "llama-server" };
    let candidates = [
        PathBuf::from("data/bin").join(bin_name),
        PathBuf::from(bin_name),
    ];
    candidates.into_iter().find(|p| p.is_file())
}

pub fn list_gguf_models() -> Vec<PathBuf> {
    let mut out = Vec::new();
    for dir in ["data/models", "data/mazzaroth-data/01_raw_archives/models"] {
        if let Ok(entries) = std::fs::read_dir(dir) {
            for entry in entries.flatten() {
                let p = entry.path();
                if p.extension().and_then(|e| e.to_str()) == Some("gguf") {
                    out.push(p);
                }
            }
        }
    }
    out.sort();
    out
}

pub fn spawn_llama_server(model_path: &Path) -> Result<String, String> {
    let bin = find_llama_server_bin().ok_or_else(|| {
        "llama-server not found in data/bin/. Download from https://github.com/ggml-org/llama.cpp/releases".to_string()
    })?;
    if !model_path.is_file() || model_path.extension().and_then(|e| e.to_str()) != Some("gguf") {
        return Err("Valid .gguf model file required in data/models/".to_string());
    }
    Command::new(&bin)
        .args(["--model", &model_path.to_string_lossy(), "--host", "127.0.0.1", "--port", "8081", "--ctx-size", "4096"])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|e| format!("Failed to spawn llama-server: {}", e))?;
    Ok(model_path.to_string_lossy().to_string())
}

pub async fn is_llama_cpp_online() -> bool {
    let client = match reqwest::Client::builder()
        .timeout(std::time::Duration::from_millis(700))
        .build()
    {
        Ok(c) => c,
        Err(_) => return false,
    };
    matches!(
        client.get(format!("{}/health", LLAMA_CPP_ENDPOINT)).send().await,
        Ok(r) if r.status().is_success()
    )
}

pub async fn handle_llm_status() -> Json<LlmStatus> {
    let bin = find_llama_server_bin().map(|p| p.to_string_lossy().to_string());
    let models = list_gguf_models()
        .into_iter()
        .filter_map(|p| p.file_name().map(|n| n.to_string_lossy().to_string()))
        .collect();
    Json(LlmStatus {
        llama_server_bin: bin,
        llama_cpp_online: is_llama_cpp_online().await,
        models,
        endpoint: LLAMA_CPP_ENDPOINT.to_string(),
    })
}

pub async fn handle_llm_start(
    Json(req): Json<StartLlmRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    if is_llama_cpp_online().await {
        return Ok(Json(serde_json::json!({ "ok": true, "status": "already_running", "endpoint": LLAMA_CPP_ENDPOINT })));
    }
    let models = list_gguf_models();
    let chosen = if let Some(name) = req.model {
        // Strict basename match (prevents path traversal)
        models
            .into_iter()
            .find(|p| p.file_name().and_then(|n| n.to_str()) == Some(name.as_str()))
            .ok_or_else(|| (StatusCode::BAD_REQUEST, "Requested .gguf model not found in data/models/".into()))?
    } else {
        models
            .into_iter()
            .next()
            .ok_or_else(|| (StatusCode::NOT_FOUND, "No .gguf models found in data/models/".into()))?
    };

    let started = spawn_llama_server(&chosen).map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    Ok(Json(serde_json::json!({
        "ok": true,
        "status": "starting",
        "model": started,
        "endpoint": LLAMA_CPP_ENDPOINT
    })))
}

/// Checks ggml-org/llama.cpp latest GitHub Release for a matching prebuilt binary (no C++ pull needed).
pub async fn handle_llm_update() -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let client = reqwest::Client::builder()
        .user_agent("mazzaroth-updater")
        .timeout(std::time::Duration::from_secs(12))
        .build()
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let rel: serde_json::Value = client
        .get("https://api.github.com/repos/ggml-org/llama.cpp/releases/latest")
        .send()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?
        .error_for_status()
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?
        .json()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?;

    let tag = rel["tag_name"].as_str().unwrap_or("unknown").to_string();
    let needle = match (std::env::consts::OS, std::env::consts::ARCH) {
        ("linux", "x86_64") => "bin-ubuntu-x64",
        ("windows", "x86_64") => "bin-win-cpu-x64",
        ("macos", "aarch64") => "bin-macos-arm64",
        _ => "bin-ubuntu-x64",
    };
    let asset = rel["assets"]
        .as_array()
        .and_then(|arr| {
            arr.iter().find(|a| {
                a["name"].as_str().map(|n| n.contains(needle) && (n.ends_with(".zip") || n.ends_with(".tar.gz"))).unwrap_or(false)
            })
        });

    Ok(Json(serde_json::json!({
        "ok": true,
        "latest_tag": tag,
        "platform_match": needle,
        "asset_name": asset.and_then(|a| a["name"].as_str()),
        "download_url": asset.and_then(|a| a["browser_download_url"].as_str()),
        "install_dir": "data/bin/"
    })))
}
