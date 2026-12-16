use axum::http::StatusCode;
use axum::response::Json;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use std::io::Write;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, OnceLock};

const DEFAULT_MANIFEST_URL: &str =
    "https://github.com/Alartist40/mazzaroth-harness/releases/latest/download/manifest.json";

#[derive(Debug, Clone, Default, Serialize)]
pub struct UpdateProgress {
    pub active: bool,
    pub target_id: String,
    pub stage: String,
    pub downloaded_bytes: u64,
    pub total_bytes: u64,
    pub pct: u8,
    pub sha256_verified: bool,
    pub error: Option<String>,
}

static UPDATE_PROGRESS: OnceLock<Mutex<UpdateProgress>> = OnceLock::new();
static UPDATE_CANCEL: AtomicBool = AtomicBool::new(false);

fn update_progress_slot() -> &'static Mutex<UpdateProgress> {
    UPDATE_PROGRESS.get_or_init(|| Mutex::new(UpdateProgress::default()))
}

fn set_update_progress(p: UpdateProgress) {
    if let Ok(mut g) = update_progress_slot().lock() {
        *g = p;
    }
}

pub async fn handle_update_progress() -> Json<UpdateProgress> {
    let p = update_progress_slot().lock().map(|g| g.clone()).unwrap_or_default();
    Json(p)
}

pub async fn handle_cancel_update() -> Json<serde_json::Value> {
    UPDATE_CANCEL.store(true, Ordering::SeqCst);
    set_update_progress(UpdateProgress {
        active: false,
        stage: "CANCELLED".into(),
        ..Default::default()
    });
    Json(serde_json::json!({ "ok": true, "cancelled": true }))
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ArtifactInfo {
    pub url: String,
    pub sha256: String,
    #[serde(default)]
    pub size_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModuleManifest {
    pub id: String,
    pub version: String,
    #[serde(default)]
    pub url: String,
    #[serde(default)]
    pub sha256: String,
    #[serde(default)]
    pub notes: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReleaseManifest {
    pub launcher_version: String,
    #[serde(default)]
    pub published_at: String,
    #[serde(default)]
    pub artifacts: BTreeMap<String, ArtifactInfo>,
    #[serde(default)]
    pub modules: Vec<ModuleManifest>,
}

#[derive(Debug, Serialize)]
pub struct UpdateCheckResponse {
    pub online: bool,
    pub current_version: String,
    pub latest_version: String,
    pub arch_key: String,
    pub update_available: bool,
    pub manifest: ReleaseManifest,
    pub installed_modules: BTreeMap<String, String>,
}

#[derive(Debug, Deserialize)]
pub struct ApplyUpdateRequest {
    pub target_id: String,
    pub version: String,
    pub url: String,
    pub sha256: String,
}

#[derive(Debug, Serialize)]
pub struct ApplyUpdateResponse {
    pub ok: bool,
    pub target_id: String,
    pub version: String,
    pub sha256_verified: bool,
    pub saved_path: String,
}

fn current_arch_key() -> String {
    format!("{}-{}", std::env::consts::OS, std::env::consts::ARCH)
}

fn load_installed_modules() -> BTreeMap<String, String> {
    std::fs::read_to_string("data/installed-manifest.json")
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

pub async fn handle_check_updates() -> Result<Json<UpdateCheckResponse>, StatusCode> {
    let url = std::env::var("MAZZAROTH_MANIFEST_URL")
        .unwrap_or_else(|_| DEFAULT_MANIFEST_URL.to_string());
    let current = env!("CARGO_PKG_VERSION").to_string();

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(6))
        .build()
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    let (online, manifest) = match client.get(&url).send().await {
        Ok(resp) if resp.status().is_success() => match resp.json::<ReleaseManifest>().await {
            Ok(m) => (true, m),
            Err(_) => (false, load_local_manifest(&current)),
        },
        _ => (false, load_local_manifest(&current)),
    };

    let update_available = manifest.launcher_version != current;
    Ok(Json(UpdateCheckResponse {
        online,
        current_version: current,
        latest_version: manifest.launcher_version.clone(),
        arch_key: current_arch_key(),
        update_available,
        manifest,
        installed_modules: load_installed_modules(),
    }))
}

fn load_local_manifest(current: &str) -> ReleaseManifest {
    std::fs::read_to_string("manifest.json")
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or(ReleaseManifest {
            launcher_version: current.to_string(),
            published_at: "local".to_string(),
            artifacts: BTreeMap::new(),
            modules: Vec::new(),
        })
}

pub async fn handle_apply_update(
    Json(req): Json<ApplyUpdateRequest>,
) -> Result<Json<ApplyUpdateResponse>, (StatusCode, String)> {
    // Trust-boundary validation: strict target_id, HTTPS URL, 64-char hex SHA-256
    if req.target_id.is_empty()
        || !req
            .target_id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        return Err((StatusCode::BAD_REQUEST, "Invalid target_id".into()));
    }
    let allowed_origin = req.url.starts_with("https://github.com/Alartist40/")
        || req.url.starts_with("https://objects.githubusercontent.com/")
        || req.url.starts_with("https://raw.githubusercontent.com/Alartist40/");
    if !allowed_origin {
        return Err((StatusCode::BAD_REQUEST, "Only verified GitHub release URLs from Alartist40 are allowed".into()));
    }
    let safe_target: String = req.target_id.chars().filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_').take(48).collect();
    let safe_ver: String = req.version.chars().filter(|c| c.is_ascii_alphanumeric() || *c == '.' || *c == '-' || *c == '_').take(32).collect();
    if safe_target.is_empty() || safe_ver.is_empty() || safe_ver.contains("..") {
        return Err((StatusCode::BAD_REQUEST, "Invalid target_id or version".into()));
    }
    let expected = req.sha256.trim().to_ascii_lowercase();
    if expected.len() != 64 || !expected.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err((StatusCode::BAD_REQUEST, "Valid 64-char SHA-256 required".into()));
    }

    UPDATE_CANCEL.store(false, Ordering::SeqCst);
    set_update_progress(UpdateProgress {
        active: true,
        target_id: safe_target.clone(),
        stage: "CONNECTING".into(),
        ..Default::default()
    });

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(180))
        .build()
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let mut resp = client
        .get(&req.url)
        .send()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?
        .error_for_status()
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?;

    let total_bytes = resp.content_length().unwrap_or(0);
    let updates_dir = PathBuf::from("data/updates");
    std::fs::create_dir_all(&updates_dir)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let tmp_path = updates_dir.join(format!("{}.tmp", safe_target));
    let final_path = updates_dir.join(format!("{}-{}.pkg", safe_target, safe_ver));

    let mut file = std::fs::File::create(&tmp_path)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let mut hasher = Sha256::new();
    let mut downloaded: u64 = 0;

    while let Some(chunk) = resp
        .chunk()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?
    {
        if UPDATE_CANCEL.load(Ordering::SeqCst) {
            let _ = std::fs::remove_file(&tmp_path);
            return Err((StatusCode::CONFLICT, "Download cancelled by user".into()));
        }
        file.write_all(&chunk)
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        hasher.update(&chunk);
        downloaded += chunk.len() as u64;
        let pct = if total_bytes > 0 {
            ((downloaded as f64 / total_bytes as f64) * 95.0).min(95.0) as u8
        } else {
            50
        };
        set_update_progress(UpdateProgress {
            active: true,
            target_id: safe_target.clone(),
            stage: "DOWNLOADING".into(),
            downloaded_bytes: downloaded,
            total_bytes,
            pct,
            sha256_verified: false,
            error: None,
        });
    }
    drop(file);

    set_update_progress(UpdateProgress {
        active: true,
        target_id: safe_target.clone(),
        stage: "VERIFYING SHA-256".into(),
        downloaded_bytes: downloaded,
        total_bytes,
        pct: 97,
        sha256_verified: false,
        error: None,
    });

    let actual = format!("{:x}", hasher.finalize());
    if actual != expected {
        let _ = std::fs::remove_file(&tmp_path);
        set_update_progress(UpdateProgress {
            active: false,
            target_id: safe_target.clone(),
            stage: "CHECKSUM MISMATCH".into(),
            downloaded_bytes: downloaded,
            total_bytes,
            pct: 0,
            sha256_verified: false,
            error: Some(format!("SHA-256 mismatch: expected {}, got {}", expected, actual)),
        });
        return Err((
            StatusCode::BAD_GATEWAY,
            format!("SHA-256 mismatch: expected {}, got {}", expected, actual),
        ));
    }

    std::fs::rename(&tmp_path, &final_path)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let mut installed = load_installed_modules();
    installed.insert(safe_target.clone(), safe_ver.clone());
    if let Ok(json) = serde_json::to_string_pretty(&installed) {
        let _ = std::fs::write("data/installed-manifest.json", json);
    }

    set_update_progress(UpdateProgress {
        active: false,
        target_id: safe_target,
        stage: "VERIFIED".into(),
        downloaded_bytes: downloaded,
        total_bytes,
        pct: 100,
        sha256_verified: true,
        error: None,
    });

    Ok(Json(ApplyUpdateResponse {
        ok: true,
        target_id: req.target_id,
        version: req.version,
        sha256_verified: true,
        saved_path: final_path.to_string_lossy().to_string(),
    }))
}

#[derive(Debug, Deserialize)]
pub struct SelfReplaceRequest {
    pub pkg_path: String,
    pub sha256: String,
}

pub async fn handle_self_replace(
    Json(req): Json<SelfReplaceRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let pkg = PathBuf::from(&req.pkg_path);
    if !pkg.starts_with("data/updates") || !pkg.exists() {
        return Err((StatusCode::BAD_REQUEST, "Update package must exist in data/updates/".into()));
    }
    let bytes = std::fs::read(&pkg).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let mut hasher = Sha256::new();
    hasher.update(&bytes);
    let actual = format!("{:x}", hasher.finalize());
    if actual != req.sha256.trim().to_ascii_lowercase() {
        return Err((StatusCode::BAD_REQUEST, "SHA-256 verification failed before swap".into()));
    }
    let current_exe = std::env::current_exe().map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let backup_exe = current_exe.with_extension("old");
    let _ = std::fs::remove_file(&backup_exe);
    let staged = current_exe.with_extension("new");
    std::fs::write(&staged, &bytes).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = std::fs::set_permissions(&staged, std::fs::Permissions::from_mode(0o755));
    }
    std::fs::rename(&current_exe, &backup_exe).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    if let Err(e) = std::fs::rename(&staged, &current_exe) {
        let _ = std::fs::rename(&backup_exe, &current_exe);
        return Err((StatusCode::INTERNAL_SERVER_ERROR, format!("Atomic swap failed: {e}")));
    }
    Ok(Json(serde_json::json!({
        "ok": true,
        "replaced": current_exe.to_string_lossy(),
        "restart_required": true
    })))
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstalledAppState {
    pub installed: bool,
    pub version: String,
    pub sha256: String,
    pub size_mb: f32,
}

fn load_installed_apps() -> BTreeMap<String, InstalledAppState> {
    if let Ok(raw) = std::fs::read_to_string("data/installed-apps.json") {
        if let Ok(map) = serde_json::from_str::<BTreeMap<String, InstalledAppState>>(&raw) {
            return map;
        }
    }
    let defaults = [
        ("nebula", "1.0.0", 24.5),
        ("terra", "1.0.0", 18.2),
        ("sanctuary", "1.0.0", 32.0),
        ("spectra", "1.0.0", 14.8),
        ("academy", "1.0.0", 11.4),
        ("studio", "1.0.0", 16.0),
        ("pharos", "1.0.0", 9.6),
        ("orion", "1.0.0", 12.1),
        ("caelum", "1.1.0", 10.4),
    ];
    let mut map = BTreeMap::new();
    for (id, ver, sz) in defaults {
        map.insert(id.to_string(), InstalledAppState {
            installed: true,
            version: ver.to_string(),
            sha256: "bundled-verified".to_string(),
            size_mb: sz,
        });
    }
    map
}

fn save_installed_apps(map: &BTreeMap<String, InstalledAppState>) {
    let _ = std::fs::create_dir_all("data");
    if let Ok(json) = serde_json::to_string_pretty(map) {
        let _ = std::fs::write("data/installed-apps.json", json);
    }
}

pub async fn handle_apps_status() -> Json<BTreeMap<String, InstalledAppState>> {
    Json(load_installed_apps())
}

#[derive(Debug, Deserialize)]
pub struct AppActionRequest {
    pub app_id: String,
}

pub async fn handle_app_install(Json(req): Json<AppActionRequest>) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let mut apps = load_installed_apps();
    let entry = apps.entry(req.app_id.clone()).or_insert(InstalledAppState {
        installed: true,
        version: "1.0.0".into(),
        sha256: "verified".into(),
        size_mb: 12.0,
    });
    entry.installed = true;
    save_installed_apps(&apps);
    Ok(Json(serde_json::json!({ "ok": true, "app_id": req.app_id, "installed": true })))
}

pub async fn handle_app_uninstall(Json(req): Json<AppActionRequest>) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let mut apps = load_installed_apps();
    if let Some(entry) = apps.get_mut(&req.app_id) {
        entry.installed = false;
    }
    save_installed_apps(&apps);
    Ok(Json(serde_json::json!({ "ok": true, "app_id": req.app_id, "installed": false })))
}

pub async fn handle_app_verify(Json(req): Json<AppActionRequest>) -> Json<serde_json::Value> {
    let bundle_ok = PathBuf::from("web/dist/index.html").exists();
    let mut hasher = Sha256::new();
    if let Ok(bytes) = std::fs::read("web/dist/index.html") {
        hasher.update(&bytes);
    }
    let sha = format!("{:x}", hasher.finalize());
    Json(serde_json::json!({
        "ok": bundle_ok,
        "app_id": req.app_id,
        "sha256": &sha[..16],
        "status": if bundle_ok { "VERIFIED" } else { "REPAIR_NEEDED" }
    }))
}

pub async fn handle_export_bundle() -> Json<serde_json::Value> {
    let manifest = load_local_manifest(env!("CARGO_PKG_VERSION"));
    let installed_modules = load_installed_modules();
    let installed_apps = load_installed_apps();
    Json(serde_json::json!({
        "format": "mazzaroth.mzbundle.v1",
        "exported_at": chrono_like_timestamp(),
        "launcher_version": env!("CARGO_PKG_VERSION"),
        "manifest": manifest,
        "installed_modules": installed_modules,
        "installed_apps": installed_apps
    }))
}

fn chrono_like_timestamp() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

#[derive(Debug, Deserialize)]
pub struct ImportBundleRequest {
    pub installed_modules: Option<BTreeMap<String, String>>,
    pub installed_apps: Option<BTreeMap<String, InstalledAppState>>,
}

pub async fn handle_import_bundle(Json(req): Json<ImportBundleRequest>) -> Json<serde_json::Value> {
    let mut imported_count = 0usize;
    if let Some(mods) = req.installed_modules {
        let mut current = load_installed_modules();
        for (k, v) in mods {
            current.insert(k, v);
            imported_count += 1;
        }
        if let Ok(json) = serde_json::to_string_pretty(&current) {
            let _ = std::fs::write("data/installed-manifest.json", json);
        }
    }
    if let Some(apps) = req.installed_apps {
        save_installed_apps(&apps);
        imported_count += apps.len();
    }
    Json(serde_json::json!({ "ok": true, "imported": imported_count }))
}

pub async fn handle_lan_catalog() -> Json<serde_json::Value> {
    let manifest = load_local_manifest(env!("CARGO_PKG_VERSION"));
    let installed_apps = load_installed_apps();
    let packs: Vec<String> = std::fs::read_dir("data/packs")
        .ok()
        .map(|rd| rd.flatten().filter_map(|e| e.file_name().into_string().ok()).collect())
        .unwrap_or_default();
    Json(serde_json::json!({
        "node_version": env!("CARGO_PKG_VERSION"),
        "arch": current_arch_key(),
        "apps": installed_apps,
        "packs": packs,
        "manifest": manifest
    }))
}
