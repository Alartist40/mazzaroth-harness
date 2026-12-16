use crate::state::ServerState;
use axum::extract::State;
use axum::http::StatusCode;
use axum::response::Json;
use serde::Serialize;
use std::path::PathBuf;
use std::process::{Child, Command};
use std::sync::{Mutex, OnceLock};

static GODS_EYE_CHILD: OnceLock<Mutex<Option<Child>>> = OnceLock::new();

fn gods_eye_child() -> &'static Mutex<Option<Child>> {
    GODS_EYE_CHILD.get_or_init(|| Mutex::new(None))
}

fn is_gods_eye_running() -> bool {
    if let Ok(mut guard) = gods_eye_child().lock() {
        if let Some(child) = guard.as_mut() {
            match child.try_wait() {
                Ok(None) => return true,
                _ => { *guard = None; }
            }
        }
    }
    false
}

fn gods_eye_dir(state: &ServerState) -> PathBuf {
    state
        .config
        .db_path
        .parent()
        .unwrap_or_else(|| std::path::Path::new("data"))
        .join("community")
        .join("gods-eye-view")
}

#[derive(Debug, Serialize)]
pub struct CommunityStatus {
    pub gods_eye_installed: bool,
    pub gods_eye_running: bool,
    pub gods_eye_sha: String,
    pub git_available: bool,
    pub npm_available: bool,
}

pub async fn handle_community_status(State(state): State<ServerState>) -> Json<CommunityStatus> {
    let dir = gods_eye_dir(&state);
    let installed = dir.join(".git").exists();
    let sha = if installed {
        Command::new("git")
            .args(["rev-parse", "--short", "HEAD"])
            .current_dir(&dir)
            .output()
            .ok()
            .filter(|o| o.status.success())
            .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
            .unwrap_or_default()
    } else {
        String::new()
    };
    let git_ok = Command::new("git").arg("--version").output().map(|o| o.status.success()).unwrap_or(false);
    let npm_ok = Command::new("npm").arg("--version").output().map(|o| o.status.success()).unwrap_or(false);
    Json(CommunityStatus {
        gods_eye_installed: installed,
        gods_eye_running: is_gods_eye_running(),
        gods_eye_sha: sha,
        git_available: git_ok,
        npm_available: npm_ok,
    })
}

pub async fn handle_gods_eye_sync(State(state): State<ServerState>) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let dir = gods_eye_dir(&state);
    if let Some(p) = dir.parent() {
        let _ = std::fs::create_dir_all(p);
    }
    let repo_url = "https://github.com/bilawalsidhu/gods-eye-view.git";
    let status_msg = if dir.join(".git").exists() {
        let out = Command::new("git")
            .args(["pull", "--ff-only"])
            .current_dir(&dir)
            .output()
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("git pull failed: {e}")))?;
        if !out.status.success() {
            return Err((StatusCode::BAD_GATEWAY, String::from_utf8_lossy(&out.stderr).to_string()));
        }
        String::from_utf8_lossy(&out.stdout).trim().to_string()
    } else {
        let out = Command::new("git")
            .args(["clone", "--depth", "1", repo_url, &dir.to_string_lossy()])
            .output()
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("git clone failed: {e}")))?;
        if !out.status.success() {
            return Err((StatusCode::BAD_GATEWAY, String::from_utf8_lossy(&out.stderr).to_string()));
        }
        "Cloned bilawalsidhu/gods-eye-view".to_string()
    };

    if !dir.join("node_modules").exists() {
        let npm_out = Command::new("npm")
            .arg("ci")
            .current_dir(&dir)
            .output()
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("npm ci failed: {e}")))?;
        if !npm_out.status.success() {
            return Err((StatusCode::BAD_GATEWAY, String::from_utf8_lossy(&npm_out.stderr).to_string()));
        }
    }
    let sha = Command::new("git")
        .args(["rev-parse", "--short", "HEAD"])
        .current_dir(&dir)
        .output()
        .ok()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_default();

    Ok(Json(serde_json::json!({ "ok": true, "sha": sha, "message": status_msg })))
}

pub async fn handle_gods_eye_launch(State(state): State<ServerState>) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let dir = gods_eye_dir(&state);
    if !dir.join("package.json").exists() {
        return Err((StatusCode::NOT_FOUND, "God's Eye View is not installed yet. Click Install / Update first.".into()));
    }
    if !is_gods_eye_running() {
        let child = Command::new("npm")
            .args(["run", "dev", "--", "--port", "5179", "--host", "127.0.0.1"])
            .current_dir(&dir)
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .spawn()
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("launch failed: {e}")))?;
        if let Ok(mut guard) = gods_eye_child().lock() {
            *guard = Some(child);
        }
    }
    Ok(Json(serde_json::json!({ "ok": true, "url": "http://127.0.0.1:5179" })))
}

pub async fn handle_gods_eye_stop() -> Json<serde_json::Value> {
    let mut stopped = false;
    if let Ok(mut guard) = gods_eye_child().lock() {
        if let Some(mut child) = guard.take() {
            let _ = child.kill();
            let _ = child.wait();
            stopped = true;
        }
    }
    Json(serde_json::json!({ "ok": true, "stopped": stopped }))
}
