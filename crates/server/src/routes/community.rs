use crate::state::ServerState;
use axum::extract::State;
use axum::http::StatusCode;
use axum::response::Json;
use serde::Serialize;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::{Mutex, OnceLock};

static GODS_EYE_CHILD: OnceLock<Mutex<Option<Child>>> = OnceLock::new();
static GODS_EYE_PROGRESS: OnceLock<Mutex<GodsEyeProgress>> = OnceLock::new();

#[derive(Debug, Clone, Default)]
struct GodsEyeProgress {
    installing: bool,
    stage: String,
    progress_pct: u8,
    downloaded_mb: f32,
    error: Option<String>,
}

fn gods_eye_progress() -> &'static Mutex<GodsEyeProgress> {
    GODS_EYE_PROGRESS.get_or_init(|| Mutex::new(GodsEyeProgress::default()))
}

fn set_progress(installing: bool, stage: &str, pct: u8, mb: f32, error: Option<String>) {
    if let Ok(mut g) = gods_eye_progress().lock() {
        g.installing = installing;
        g.stage = stage.to_string();
        g.progress_pct = pct;
        g.downloaded_mb = mb;
        g.error = error;
    }
}

fn dir_size_mb(path: &Path) -> f32 {
    fn walk(p: &Path, acc: &mut u64) {
        if let Ok(entries) = std::fs::read_dir(p) {
            for e in entries.flatten() {
                if let Ok(ft) = e.file_type() {
                    if ft.is_file() {
                        if let Ok(m) = e.metadata() {
                            *acc += m.len();
                        }
                    } else if ft.is_dir() {
                        walk(&e.path(), acc);
                    }
                }
            }
        }
    }
    let mut bytes = 0u64;
    if path.exists() {
        walk(path, &mut bytes);
    }
    (bytes as f32) / (1024.0 * 1024.0)
}

fn parse_git_pct(line: &str) -> Option<u8> {
    let pct_pos = line.find('%')?;
    let prefix = &line[..pct_pos];
    let digits: String = prefix.chars().rev().take_while(|c| c.is_ascii_digit()).collect::<String>().chars().rev().collect();
    digits.parse::<u8>().ok().map(|v| v.min(100))
}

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
    pub gods_eye_installing: bool,
    pub gods_eye_stage: String,
    pub gods_eye_progress_pct: u8,
    pub gods_eye_downloaded_mb: f32,
    pub gods_eye_error: Option<String>,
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
    let prog = gods_eye_progress().lock().map(|g| g.clone()).unwrap_or_default();
    Json(CommunityStatus {
        gods_eye_installed: installed,
        gods_eye_running: is_gods_eye_running(),
        gods_eye_sha: sha,
        git_available: git_ok,
        npm_available: npm_ok,
        gods_eye_installing: prog.installing,
        gods_eye_stage: prog.stage,
        gods_eye_progress_pct: prog.progress_pct,
        gods_eye_downloaded_mb: (prog.downloaded_mb * 10.0).round() / 10.0,
        gods_eye_error: prog.error,
    })
}

pub async fn handle_gods_eye_sync(State(state): State<ServerState>) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    if gods_eye_progress().lock().map(|g| g.installing).unwrap_or(false) {
        return Ok(Json(serde_json::json!({ "ok": true, "started": false, "already_running": true })));
    }
    let dir = gods_eye_dir(&state);
    if let Some(p) = dir.parent() {
        let _ = std::fs::create_dir_all(p);
    }
    set_progress(true, "Preparing GitHub sync...", 3, dir_size_mb(&dir), None);

    tokio::task::spawn_blocking(move || {
        let repo_url = "https://github.com/bilawalsidhu/gods-eye-view.git";
        if dir.join(".git").exists() {
            set_progress(true, "Pulling updates from GitHub...", 20, dir_size_mb(&dir), None);
            match Command::new("git").args(["pull", "--ff-only"]).current_dir(&dir).output() {
                Ok(out) if out.status.success() => {
                    set_progress(true, "Repository updated.", 45, dir_size_mb(&dir), None);
                }
                Ok(out) => {
                    let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
                    set_progress(false, "Update failed", 0, dir_size_mb(&dir), Some(err));
                    return;
                }
                Err(e) => {
                    set_progress(false, "Update failed", 0, dir_size_mb(&dir), Some(format!("git pull failed: {e}")));
                    return;
                }
            }
        } else {
            set_progress(true, "Cloning repository from GitHub...", 5, 0.0, None);
            let mut child = match Command::new("git")
                .args(["clone", "--depth", "1", "--progress", repo_url, &dir.to_string_lossy()])
                .stdout(Stdio::null())
                .stderr(Stdio::piped())
                .spawn()
            {
                Ok(c) => c,
                Err(e) => {
                    set_progress(false, "Clone failed", 0, 0.0, Some(format!("git clone failed: {e}")));
                    return;
                }
            };
            let mut last_err = String::new();
            if let Some(stderr) = child.stderr.take() {
                let reader = BufReader::new(stderr);
                for line in reader.split(b'\r').chain(std::iter::empty()) {
                    if let Ok(bytes) = line {
                        let s = String::from_utf8_lossy(&bytes).trim().to_string();
                        if s.is_empty() { continue; }
                        last_err = s.clone();
                        if let Some(git_pct) = parse_git_pct(&s) {
                            let scaled = 5 + ((git_pct as f32) * 0.40) as u8;
                            let stage = if s.contains("Resolving") {
                                "Resolving repository deltas..."
                            } else {
                                "Downloading repository..."
                            };
                            set_progress(true, stage, scaled.min(45), dir_size_mb(&dir), None);
                        }
                    }
                }
            }
            match child.wait() {
                Ok(st) if st.success() => {
                    set_progress(true, "Repository cloned.", 45, dir_size_mb(&dir), None);
                }
                Ok(_) => {
                    let err_msg = if last_err.is_empty() { "git clone exited with error".to_string() } else { last_err };
                    set_progress(false, "Clone failed", 0, dir_size_mb(&dir), Some(err_msg));
                    return;
                }
                Err(e) => {
                    set_progress(false, "Clone failed", 0, dir_size_mb(&dir), Some(format!("git wait failed: {e}")));
                    return;
                }
            }
        }

        if !dir.join("node_modules").exists() {
            set_progress(true, "Installing dependencies (npm ci)...", 48, dir_size_mb(&dir), None);
            let mut npm_child = match Command::new("npm")
                .arg("ci")
                .current_dir(&dir)
                .stdout(Stdio::null())
                .stderr(Stdio::piped())
                .spawn()
            {
                Ok(c) => c,
                Err(e) => {
                    set_progress(false, "npm ci failed", 48, dir_size_mb(&dir), Some(format!("npm ci failed: {e}")));
                    return;
                }
            };
            let mut tick = 0u32;
            loop {
                match npm_child.try_wait() {
                    Ok(Some(st)) => {
                        if !st.success() {
                            let mut err = String::new();
                            if let Some(mut se) = npm_child.stderr.take() {
                                use std::io::Read;
                                let _ = se.read_to_string(&mut err);
                            }
                            set_progress(false, "npm ci failed", 48, dir_size_mb(&dir), Some(err.trim().to_string()));
                            return;
                        }
                        break;
                    }
                    Ok(None) => {
                        tick += 1;
                        let mb = dir_size_mb(&dir);
                        let est = 48 + ((mb / 220.0).min(1.0) * 44.0) as u8;
                        let pct = est.max(48 + (tick.min(44) as u8)).min(94);
                        set_progress(true, "Installing dependencies (npm ci)...", pct, mb, None);
                        std::thread::sleep(std::time::Duration::from_millis(450));
                    }
                    Err(e) => {
                        set_progress(false, "npm ci failed", 48, dir_size_mb(&dir), Some(e.to_string()));
                        return;
                    }
                }
            }
        }

        let sha = Command::new("git")
            .args(["rev-parse", "--short", "HEAD"])
            .current_dir(&dir)
            .output()
            .ok()
            .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
            .unwrap_or_default();
        let final_mb = dir_size_mb(&dir);
        set_progress(false, &format!("Installed ({sha})"), 100, final_mb, None);
    });

    Ok(Json(serde_json::json!({ "ok": true, "started": true })))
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
