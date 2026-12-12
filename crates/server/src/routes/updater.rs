use axum::http::StatusCode;
use axum::response::Json;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use std::path::PathBuf;

const DEFAULT_MANIFEST_URL: &str =
    "https://github.com/Alartist40/mazzaroth-harness/releases/latest/download/manifest.json";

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

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(120))
        .build()
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let bytes = client
        .get(&req.url)
        .send()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?
        .error_for_status()
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?
        .bytes()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?;

    let mut hasher = Sha256::new();
    hasher.update(&bytes);
    let actual = format!("{:x}", hasher.finalize());
    if actual != expected {
        return Err((
            StatusCode::BAD_GATEWAY,
            format!("SHA-256 mismatch: expected {}, got {}", expected, actual),
        ));
    }

    let updates_dir = PathBuf::from("data/updates");
    std::fs::create_dir_all(&updates_dir)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let tmp_path = updates_dir.join(format!("{}.tmp", safe_target));
    let final_path = updates_dir.join(format!("{}-{}.pkg", safe_target, safe_ver));
    std::fs::write(&tmp_path, &bytes)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    std::fs::rename(&tmp_path, &final_path)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let mut installed = load_installed_modules();
    installed.insert(safe_target.clone(), safe_ver.clone());
    if let Ok(json) = serde_json::to_string_pretty(&installed) {
        let _ = std::fs::write("data/installed-manifest.json", json);
    }

    Ok(Json(ApplyUpdateResponse {
        ok: true,
        target_id: req.target_id,
        version: req.version,
        sha256_verified: true,
        saved_path: final_path.to_string_lossy().to_string(),
    }))
}
