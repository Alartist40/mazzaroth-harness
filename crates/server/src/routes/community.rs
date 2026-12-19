use crate::state::ServerState;
use axum::extract::State;
use axum::http::StatusCode;
use axum::response::Json;
use serde::Serialize;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, OnceLock};

static GODS_EYE_CHILD: OnceLock<Mutex<Option<Child>>> = OnceLock::new();
static GODS_EYE_PROGRESS: OnceLock<Mutex<GodsEyeProgress>> = OnceLock::new();
static GODS_EYE_SYNC_PID: OnceLock<Mutex<Option<u32>>> = OnceLock::new();
static GODS_EYE_CANCEL: AtomicBool = AtomicBool::new(false);

fn sync_pid_slot() -> &'static Mutex<Option<u32>> {
    GODS_EYE_SYNC_PID.get_or_init(|| Mutex::new(None))
}

fn kill_pid_tree(pid: u32) {
    #[cfg(unix)]
    {
        // Kill process group first, then direct PID as fallback
        let _ = Command::new("kill").args(["-TERM", &format!("-{pid}")]).output();
        let _ = Command::new("pkill").args(["-TERM", "-P", &pid.to_string()]).output();
        let _ = Command::new("kill").args(["-TERM", &pid.to_string()]).output();
    }
    #[cfg(windows)]
    {
        let _ = Command::new("taskkill").args(["/PID", &pid.to_string(), "/T", "/F"]).output();
    }
}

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
    pub podman_available: bool,
    pub podman_running: bool,
    pub qbittorrent_available: bool,
    pub qbittorrent_running: bool,
    pub gods_eye_installing: bool,
    pub gods_eye_stage: String,
    pub gods_eye_progress_pct: u8,
    pub gods_eye_downloaded_mb: f32,
    pub gods_eye_error: Option<String>,
}

static LOCAL_SERVICES: OnceLock<Mutex<std::collections::HashMap<String, Child>>> = OnceLock::new();

fn local_services() -> &'static Mutex<std::collections::HashMap<String, Child>> {
    LOCAL_SERVICES.get_or_init(|| Mutex::new(std::collections::HashMap::new()))
}

fn is_service_running(id: &str) -> bool {
    if let Ok(mut guard) = local_services().lock() {
        if let Some(child) = guard.get_mut(id) {
            match child.try_wait() {
                Ok(None) => return true,
                _ => { guard.remove(id); }
            }
        }
    }
    false
}

static HOST_TOOLS_CACHE: OnceLock<(bool, bool, bool, bool)> = OnceLock::new();

fn host_tools_available() -> (bool, bool, bool, bool) {
    *HOST_TOOLS_CACHE.get_or_init(|| {
        let git_ok = Command::new("git").arg("--version").output().map(|o| o.status.success()).unwrap_or(false);
        let npm_ok = Command::new("npm").arg("--version").output().map(|o| o.status.success()).unwrap_or(false);
        let podman_ok = Command::new("podman").arg("--version").output().map(|o| o.status.success()).unwrap_or(false);
        let qbit_ok = Command::new("qbittorrent-nox").arg("--version").output().map(|o| o.status.success()).unwrap_or(false)
            || Command::new("qbittorrent").arg("--version").output().map(|o| o.status.success()).unwrap_or(false);
        (git_ok, npm_ok, podman_ok, qbit_ok)
    })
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
    let (git_ok, npm_ok, podman_ok, qbit_ok) = host_tools_available();
    let prog = gods_eye_progress().lock().map(|g| g.clone()).unwrap_or_default();
    Json(CommunityStatus {
        gods_eye_installed: installed,
        gods_eye_running: is_gods_eye_running(),
        gods_eye_sha: sha,
        git_available: git_ok,
        npm_available: npm_ok,
        podman_available: podman_ok,
        podman_running: is_service_running("podman"),
        qbittorrent_available: qbit_ok,
        qbittorrent_running: is_service_running("qbittorrent"),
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
    GODS_EYE_CANCEL.store(false, Ordering::SeqCst);
    let initial_mb = if dir.exists() { 706.0 } else { 0.0 };
    set_progress(true, "Preparing GitHub sync...", 5, initial_mb, None);

    tokio::task::spawn_blocking(move || {
        let repo_url = "https://github.com/bilawalsidhu/gods-eye-view.git";
        if dir.join(".git").exists() {
            set_progress(true, "Pulling updates from GitHub...", 25, initial_mb, None);
            let mut pull_child = match Command::new("git")
                .args(["pull", "--ff-only", "--progress"])
                .current_dir(&dir)
                .stdout(Stdio::piped())
                .stderr(Stdio::piped())
                .spawn()
            {
                Ok(c) => c,
                Err(e) => {
                    set_progress(false, "Update failed", 0, initial_mb, Some(format!("git pull failed: {e}")));
                    return;
                }
            };
            if let Ok(mut slot) = sync_pid_slot().lock() {
                *slot = Some(pull_child.id());
            }
            let mut tick = 0u8;
            loop {
                if GODS_EYE_CANCEL.load(Ordering::SeqCst) {
                    kill_pid_tree(pull_child.id());
                    let _ = pull_child.wait();
                    if let Ok(mut slot) = sync_pid_slot().lock() { *slot = None; }
                    set_progress(false, "Cancelled", 0, initial_mb, Some("Sync cancelled by user.".into()));
                    return;
                }
                match pull_child.try_wait() {
                    Ok(Some(st)) => {
                        if let Ok(mut slot) = sync_pid_slot().lock() { *slot = None; }
                        if !st.success() {
                            let mut err = String::new();
                            if let Some(mut se) = pull_child.stderr.take() {
                                use std::io::Read;
                                let _ = se.read_to_string(&mut err);
                            }
                            set_progress(false, "Update failed", 0, initial_mb, Some(err.trim().to_string()));
                            return;
                        }
                        set_progress(true, "Repository up to date.", 85, initial_mb, None);
                        break;
                    }
                    Ok(None) => {
                        tick = tick.saturating_add(3);
                        let pct = (25 + tick).min(82);
                        set_progress(true, "Pulling updates from GitHub...", pct, initial_mb, None);
                        std::thread::sleep(std::time::Duration::from_millis(350));
                    }
                    Err(e) => {
                        if let Ok(mut slot) = sync_pid_slot().lock() { *slot = None; }
                        set_progress(false, "Update failed", 0, initial_mb, Some(e.to_string()));
                        return;
                    }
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
            if let Ok(mut slot) = sync_pid_slot().lock() {
                *slot = Some(child.id());
            }
            let mut last_err = String::new();
            if let Some(stderr) = child.stderr.take() {
                let reader = BufReader::new(stderr);
                for line in reader.split(b'\r') {
                    if GODS_EYE_CANCEL.load(Ordering::SeqCst) {
                        kill_pid_tree(child.id());
                        break;
                    }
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
                            set_progress(true, stage, scaled.min(45), 12.0, None);
                        }
                    }
                }
            }
            match child.wait() {
                Ok(st) if st.success() => {
                    if let Ok(mut slot) = sync_pid_slot().lock() { *slot = None; }
                    set_progress(true, "Repository cloned.", 45, 18.0, None);
                }
                Ok(_) => {
                    if let Ok(mut slot) = sync_pid_slot().lock() { *slot = None; }
                    let err_msg = if GODS_EYE_CANCEL.load(Ordering::SeqCst) {
                        "Install cancelled by user.".to_string()
                    } else if last_err.is_empty() {
                        "git clone exited with error".to_string()
                    } else {
                        last_err
                    };
                    set_progress(false, "Clone failed", 0, 0.0, Some(err_msg));
                    return;
                }
                Err(e) => {
                    if let Ok(mut slot) = sync_pid_slot().lock() { *slot = None; }
                    set_progress(false, "Clone failed", 0, 0.0, Some(format!("git wait failed: {e}")));
                    return;
                }
            }
        }

        if !dir.join("node_modules").exists() {
            set_progress(true, "Installing dependencies (npm ci)...", 48, 20.0, None);
            let mut npm_child = match Command::new("npm")
                .arg("ci")
                .current_dir(&dir)
                .stdout(Stdio::null())
                .stderr(Stdio::piped())
                .spawn()
            {
                Ok(c) => c,
                Err(e) => {
                    set_progress(false, "npm ci failed", 48, 20.0, Some(format!("npm ci failed: {e}")));
                    return;
                }
            };
            if let Ok(mut slot) = sync_pid_slot().lock() {
                *slot = Some(npm_child.id());
            }
            let mut tick = 0u32;
            loop {
                if GODS_EYE_CANCEL.load(Ordering::SeqCst) {
                    kill_pid_tree(npm_child.id());
                    let _ = npm_child.wait();
                    if let Ok(mut slot) = sync_pid_slot().lock() { *slot = None; }
                    set_progress(false, "Cancelled", 0, 20.0, Some("Install cancelled by user.".into()));
                    return;
                }
                match npm_child.try_wait() {
                    Ok(Some(st)) => {
                        if let Ok(mut slot) = sync_pid_slot().lock() { *slot = None; }
                        if !st.success() {
                            let mut err = String::new();
                            if let Some(mut se) = npm_child.stderr.take() {
                                use std::io::Read;
                                let _ = se.read_to_string(&mut err);
                            }
                            set_progress(false, "npm ci failed", 48, 20.0, Some(err.trim().to_string()));
                            return;
                        }
                        break;
                    }
                    Ok(None) => {
                        tick += 1;
                        let pct = (48 + (tick.min(44) as u8)).min(94);
                        let est_mb = 20.0 + (tick as f32 * 4.5).min(680.0);
                        set_progress(true, "Installing dependencies (npm ci)...", pct, est_mb, None);
                        std::thread::sleep(std::time::Duration::from_millis(450));
                    }
                    Err(e) => {
                        if let Ok(mut slot) = sync_pid_slot().lock() { *slot = None; }
                        set_progress(false, "npm ci failed", 48, 20.0, Some(e.to_string()));
                        return;
                    }
                }
            }
        }

        set_progress(true, "Building production bundle (npm run build)...", 92, dir_size_mb(&dir), None);
        if !GODS_EYE_CANCEL.load(Ordering::SeqCst) {
            let _ = Command::new("npm")
                .args(["run", "build"])
                .current_dir(&dir)
                .stdout(std::process::Stdio::null())
                .stderr(std::process::Stdio::null())
                .status();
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

pub async fn handle_gods_eye_cancel() -> Json<serde_json::Value> {
    GODS_EYE_CANCEL.store(true, Ordering::SeqCst);
    if let Ok(mut slot) = sync_pid_slot().lock() {
        if let Some(pid) = slot.take() {
            kill_pid_tree(pid);
        }
    }
    set_progress(false, "Cancelled", 0, 0.0, Some("Cancelled by user.".into()));
    Json(serde_json::json!({ "ok": true, "cancelled": true }))
}

pub async fn handle_gods_eye_launch(State(state): State<ServerState>) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let dir = gods_eye_dir(&state);
    if !dir.join("package.json").exists() {
        return Err((StatusCode::NOT_FOUND, "God's Eye View is not installed yet. Click Install first.".into()));
    }
    if !is_gods_eye_running() {
        let mut cmd = if dir.join("dist").join("index.html").exists() {
            let mut c = Command::new("npx");
            c.args(["vite", "preview", "--port", "5179", "--host", "127.0.0.1"]);
            c
        } else {
            let mut c = Command::new("npm");
            c.args(["run", "dev", "--", "--port", "5179", "--host", "127.0.0.1"]);
            c
        };
        cmd.current_dir(&dir)
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null());
        #[cfg(unix)]
        {
            use std::os::unix::process::CommandExt;
            cmd.process_group(0);
        }
        let mut child = cmd
            .spawn()
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("launch failed: {e}")))?;
        for _ in 0..40 {
            if is_gods_eye_running() {
                break;
            }
            if let Ok(Some(status)) = child.try_wait() {
                return Err((StatusCode::INTERNAL_SERVER_ERROR, format!("God's Eye View exited early ({status})")));
            }
            std::thread::sleep(std::time::Duration::from_millis(200));
        }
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
            let pid = child.id();
            kill_pid_tree(pid);
            let _ = child.kill();
            let _ = child.wait();
            stopped = true;
        }
    }
    #[cfg(unix)]
    {
        let _ = Command::new("pkill").args(["-f", "gods-eye-view.*5179"]).output();
    }
    Json(serde_json::json!({ "ok": true, "stopped": stopped }))
}

#[derive(Debug, Serialize, serde::Deserialize)]
pub struct CommunityDirEntry {
    pub id: String,
    pub name: String,
    pub author: String,
    pub license: String,
    pub tagline: String,
    pub description: String,
    pub url: String,
    pub repo_url: String,
    pub badge: String,
    pub mode: String, // "external" | "managed"
}

pub async fn handle_community_directory() -> Json<Vec<CommunityDirEntry>> {
    if let Ok(raw) = std::fs::read_to_string("data/community-directory.json") {
        if let Ok(parsed) = serde_json::from_str::<Vec<CommunityDirEntry>>(&raw) {
            return Json(parsed);
        }
    }
    Json(vec![
        CommunityDirEntry {
            id: "artcraft".into(),
            name: "ArtCraft".into(),
            author: "STORYTOLD".into(),
            license: "APACHE-2.0".into(),
            tagline: "PhotoCraft · LightCraft · FilmCraft · GridCraft".into(),
            description: "Modular Rust creative suite with its own Craft Launcher & updater. Independent open-source project provided without warranty.".into(),
            url: "https://getartcraft.com/apps".into(),
            repo_url: "https://github.com/storytold/artcraft".into(),
            badge: "AC".into(),
            mode: "external".into(),
        },
        CommunityDirEntry {
            id: "gods-eye".into(),
            name: "God's Eye View".into(),
            author: "BILAWAL SIDHU".into(),
            license: "MIT (CODE)".into(),
            tagline: "3D Spatial Globe · Flights · Satellites · Quakes".into(),
            description: "Interactive 3D spatial intelligence simulator. Syncs directly from official GitHub; third-party dataset terms apply.".into(),
            url: "http://127.0.0.1:5179".into(),
            repo_url: "https://github.com/bilawalsidhu/gods-eye-view".into(),
            badge: "GE".into(),
            mode: "managed".into(),
        },
        CommunityDirEntry {
            id: "kiwix".into(),
            name: "Kiwix Offline".into(),
            author: "KIWIX ORG".into(),
            license: "GPL-3.0".into(),
            tagline: "Offline Wikipedia · Medical · Gutenberg ZIMs".into(),
            description: "Read Wikipedia, WikiMed, and educational archives completely offline via portable .zim knowledge bundles.".into(),
            url: "https://kiwix.org/en/applications/".into(),
            repo_url: "https://github.com/kiwix/kiwix-tools".into(),
            badge: "KX".into(),
            mode: "external".into(),
        },
        CommunityDirEntry {
            id: "organic-maps".into(),
            name: "Organic Maps".into(),
            author: "ORGANIC MAPS".into(),
            license: "APACHE-2.0".into(),
            tagline: "Offline Hiking · Cycling · Turn-by-Turn OSM".into(),
            description: "Fast privacy-focused offline maps for travelers, hikers, and cyclists with zero telemetry.".into(),
            url: "https://organicmaps.app/".into(),
            repo_url: "https://github.com/organicmaps/organicmaps".into(),
            badge: "OM".into(),
            mode: "external".into(),
        },
        CommunityDirEntry {
            id: "stellarium".into(),
            name: "Stellarium Web".into(),
            author: "STELLARIUM".into(),
            license: "GPL-2.0".into(),
            tagline: "Real-Time Planetarium · Deep Sky · Ephemeris".into(),
            description: "Open-source planetarium showing realistic sky views, constellations, and deep-sky catalogs.".into(),
            url: "https://stellarium-web.org/".into(),
            repo_url: "https://github.com/Stellarium/stellarium".into(),
            badge: "ST".into(),
            mode: "external".into(),
        },
        CommunityDirEntry {
            id: "podman".into(),
            name: "Podman & Desktop".into(),
            author: "PODMAN".into(),
            license: "APACHE-2.0".into(),
            tagline: "Rootless Containers · Docker Alternative · Local API".into(),
            description: "Daemonless open-source container engine & desktop environment for isolated developer sandboxes.".into(),
            url: "https://podman-desktop.io/".into(),
            repo_url: "https://github.com/podman-desktop/podman-desktop".into(),
            badge: "PD".into(),
            mode: "service".into(),
        },
        CommunityDirEntry {
            id: "qbittorrent".into(),
            name: "qBittorrent".into(),
            author: "QBITTORRENT".into(),
            license: "GPL-2.0".into(),
            tagline: "Open-Source BitTorrent · WebUI (:8085) · Zero Ads".into(),
            description: "Lightweight open-source BitTorrent client with managed localhost WebUI for legal ISO & dataset distribution.".into(),
            url: "http://127.0.0.1:8085".into(),
            repo_url: "https://github.com/qbittorrent/qBittorrent".into(),
            badge: "QB".into(),
            mode: "service".into(),
        },
    ])
}

pub async fn handle_service_launch(
    axum::extract::Path(id): axum::extract::Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    match id.as_str() {
        "podman" => {
            if !is_service_running("podman") {
                let mut cmd = Command::new("podman");
                cmd.args(["system", "service", "--time=0", "tcp:127.0.0.1:8888"])
                    .stdout(Stdio::null())
                    .stderr(Stdio::null());
                #[cfg(unix)]
                {
                    use std::os::unix::process::CommandExt;
                    cmd.process_group(0);
                }
                let child = cmd.spawn().map_err(|e| (StatusCode::BAD_REQUEST, format!("podman unavailable: {e}")))?;
                if let Ok(mut guard) = local_services().lock() {
                    guard.insert("podman".into(), child);
                }
            }
            Ok(Json(serde_json::json!({ "ok": true, "url": "http://127.0.0.1:8888/v4.0.0/libpod/_ping" })))
        }
        "qbittorrent" => {
            let has_nox = Command::new("qbittorrent-nox").arg("--version").output().map(|o| o.status.success()).unwrap_or(false);
            if !is_service_running("qbittorrent") {
                let mut cmd = if has_nox {
                    let mut c = Command::new("qbittorrent-nox");
                    c.args(["--webui-port=8085"]);
                    c
                } else {
                    let mut c = Command::new("qbittorrent");
                    c.args(["--webui-port=8085"]);
                    c
                };
                cmd.stdout(Stdio::null()).stderr(Stdio::null());
                #[cfg(unix)]
                {
                    use std::os::unix::process::CommandExt;
                    cmd.process_group(0);
                }
                let child = cmd.spawn().map_err(|e| (StatusCode::BAD_REQUEST, format!("qbittorrent unavailable: {e}")))?;
                if let Ok(mut guard) = local_services().lock() {
                    guard.insert("qbittorrent".into(), child);
                }
            }
            Ok(Json(serde_json::json!({ "ok": true, "url": "http://127.0.0.1:8085" })))
        }
        _ => Err((StatusCode::NOT_FOUND, "Unknown community service".into())),
    }
}

pub async fn handle_service_stop(
    axum::extract::Path(id): axum::extract::Path<String>,
) -> Json<serde_json::Value> {
    let mut stopped = false;
    if let Ok(mut guard) = local_services().lock() {
        if let Some(mut child) = guard.remove(&id) {
            kill_pid_tree(child.id());
            let _ = child.kill();
            let _ = child.wait();
            stopped = true;
        }
    }
    Json(serde_json::json!({ "ok": true, "stopped": stopped }))
}
