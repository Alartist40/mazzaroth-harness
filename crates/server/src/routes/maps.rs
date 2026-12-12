use crate::fetch::{self, FetchRequest, FetchStatus};
use crate::state::ServerState;
use axum::body::Body;
use axum::extract::{Path, State};
use axum::http::header::{ACCEPT_RANGES, CONTENT_LENGTH, CONTENT_RANGE, CONTENT_TYPE, RANGE};
use axum::http::{HeaderMap, Response, StatusCode};
use axum::response::Json;
use serde::Serialize;
use tokio::fs::File;
use tokio::io::{AsyncReadExt, AsyncSeekExt, SeekFrom};
use tokio_util::io::ReaderStream;

#[derive(Debug, Serialize)]
pub struct MapRegion {
    pub name: String,
    pub filename: String,
    pub size_bytes: u64,
}

pub async fn handle_list_maps(State(state): State<ServerState>) -> Json<Vec<MapRegion>> {
    let mut list = Vec::new();
    let dir = &state.config.maps_dir;
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.filter_map(|e| e.ok()) {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) == Some("pmtiles") {
                let filename = path.file_name().unwrap().to_string_lossy().to_string();
                let name = path.file_stem().unwrap().to_string_lossy().to_string();
                let size_bytes = entry.metadata().map(|m| m.len()).unwrap_or(0);
                list.push(MapRegion {
                    name,
                    filename,
                    size_bytes,
                });
            }
        }
    }
    list.sort_by(|a, b| a.filename.cmp(&b.filename));
    Json(list)
}

type TileCacheMap = std::sync::OnceLock<std::sync::Mutex<std::collections::HashMap<String, (std::time::Instant, Vec<u8>)>>>;
static TILE_CACHE: TileCacheMap = std::sync::OnceLock::new();

fn get_tile_cache() -> &'static std::sync::Mutex<std::collections::HashMap<String, (std::time::Instant, Vec<u8>)>> {
    TILE_CACHE.get_or_init(|| std::sync::Mutex::new(std::collections::HashMap::new()))
}

pub async fn handle_serve_pmtiles(
    State(state): State<ServerState>,
    Path(filename): Path<String>,
    headers: HeaderMap,
) -> Result<Response<Body>, StatusCode> {
    // Sanitize filename to prevent directory traversal & restrict strictly to .pmtiles
    if filename.contains('/')
        || filename.contains('\\')
        || filename.contains("..")
        || !filename.ends_with(".pmtiles")
    {
        return Err(StatusCode::BAD_REQUEST);
    }

    let file_path = state.config.maps_dir.join(&filename);
    if !file_path.exists() {
        return Err(StatusCode::NOT_FOUND);
    }
    if let (Ok(maps_root), Ok(canon_file)) = (
        std::fs::canonicalize(&state.config.maps_dir),
        std::fs::canonicalize(&file_path),
    ) {
        if !canon_file.starts_with(&maps_root) {
            return Err(StatusCode::FORBIDDEN);
        }
    }

    let mut file = File::open(&file_path)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let metadata = file
        .metadata()
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let total_len = metadata.len();

    // Check for HTTP Range header
    if let Some(range_header) = headers.get(RANGE) {
        if let Ok(range_str) = range_header.to_str() {
            if let Some(range_val) = range_str.strip_prefix("bytes=") {
                if total_len == 0 {
                    return Ok(Response::builder()
                        .status(StatusCode::RANGE_NOT_SATISFIABLE)
                        .header(CONTENT_RANGE, "bytes */0")
                        .body(Body::empty())
                        .unwrap());
                }

                // Range specification: "start-end", "start-", or "-suffix"
                let parts: Vec<&str> = range_val.split('-').collect();
                if parts.len() == 2 {
                    let (start_opt, end_opt) = (
                        if parts[0].is_empty() { None } else { parts[0].parse::<u64>().ok() },
                        if parts[1].is_empty() { None } else { parts[1].parse::<u64>().ok() },
                    );

                    let (start, end) = match (start_opt, end_opt) {
                        (Some(s), Some(e)) => (s, e),
                        (Some(s), None) => (s, total_len.saturating_sub(1)),
                        (None, Some(suffix)) => {
                            let s = total_len.saturating_sub(suffix);
                            (s, total_len.saturating_sub(1))
                        }
                        (None, None) => (0, total_len.saturating_sub(1)),
                    };

                    let end = end.min(total_len.saturating_sub(1));
                    if start > end || start >= total_len {
                        return Ok(Response::builder()
                            .status(StatusCode::RANGE_NOT_SATISFIABLE)
                            .header(CONTENT_RANGE, format!("bytes */{}", total_len))
                            .body(Body::empty())
                            .unwrap());
                    }

                    let length = end - start + 1;

                    // Optimize small/medium tile reads (< 512KB) using zero-copy in-memory LRU caching
                    const MAX_CACHED_RANGE_LEN: u64 = 512 * 1024;
                    if length <= MAX_CACHED_RANGE_LEN {
                        let cache_key = format!("{}:{}:{}", filename, start, length);
                        let cached_bytes = {
                            let map = get_tile_cache();
                            let guard = map.lock().unwrap();
                            guard.get(&cache_key).map(|(_, data)| data.clone())
                        };

                        if let Some(data) = cached_bytes {
                            return Ok(Response::builder()
                                .status(StatusCode::PARTIAL_CONTENT)
                                .header(ACCEPT_RANGES, "bytes")
                                .header(CONTENT_TYPE, "application/octet-stream")
                                .header(CONTENT_LENGTH, length.to_string())
                                .header(
                                    CONTENT_RANGE,
                                    format!("bytes {}-{}/{}", start, end, total_len),
                                )
                                .header("X-Cache", "HIT")
                                .body(Body::from(data))
                                .unwrap());
                        }

                        file.seek(SeekFrom::Start(start))
                            .await
                            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

                        let mut buf = vec![0u8; length as usize];
                        file.read_exact(&mut buf)
                            .await
                            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

                        {
                            let map = get_tile_cache();
                            let mut guard = map.lock().unwrap();
                            // Limit cache size to 512 entries (~32MB RAM max)
                            if guard.len() >= 512 {
                                let oldest_key = guard
                                    .iter()
                                    .min_by_key(|(_, (t, _))| *t)
                                    .map(|(k, _)| k.clone());
                                if let Some(k) = oldest_key {
                                    guard.remove(&k);
                                }
                            }
                            guard.insert(cache_key, (std::time::Instant::now(), buf.clone()));
                        }

                        return Ok(Response::builder()
                            .status(StatusCode::PARTIAL_CONTENT)
                            .header(ACCEPT_RANGES, "bytes")
                            .header(CONTENT_TYPE, "application/octet-stream")
                            .header(CONTENT_LENGTH, length.to_string())
                            .header(
                                CONTENT_RANGE,
                                format!("bytes {}-{}/{}", start, end, total_len),
                            )
                            .header("X-Cache", "MISS")
                            .body(Body::from(buf))
                            .unwrap());
                    }

                    file.seek(SeekFrom::Start(start))
                        .await
                        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

                    let stream = ReaderStream::new(file.take(length));
                    let body = Body::from_stream(stream);

                    return Ok(Response::builder()
                        .status(StatusCode::PARTIAL_CONTENT)
                        .header(ACCEPT_RANGES, "bytes")
                        .header(CONTENT_TYPE, "application/octet-stream")
                        .header(CONTENT_LENGTH, length.to_string())
                        .header(
                            CONTENT_RANGE,
                            format!("bytes {}-{}/{}", start, end, total_len),
                        )
                        .body(body)
                        .unwrap());
                }
            }
        }
    }

    // Full file streaming response
    let stream = ReaderStream::new(file);
    let body = Body::from_stream(stream);

    Ok(Response::builder()
        .status(StatusCode::OK)
        .header(ACCEPT_RANGES, "bytes")
        .header(CONTENT_TYPE, "application/octet-stream")
        .header(CONTENT_LENGTH, total_len.to_string())
        .body(body)
        .unwrap())
}

// ---------------------------------------------------------------------------
// Browser downloader (M5): one background pack at a time + status + delete
// ---------------------------------------------------------------------------

pub async fn handle_fetch_start(
    State(state): State<ServerState>,
    axum::Json(req): axum::Json<FetchRequest>,
) -> Result<Json<FetchStatus>, (StatusCode, String)> {
    let bbox = fetch::validate_bbox(&req.bbox).map_err(|e| (StatusCode::BAD_REQUEST, e.to_string()))?;
    let maxzoom = req.maxzoom.unwrap_or(13);
    if maxzoom > 15 {
        return Err((StatusCode::BAD_REQUEST, "maxzoom must be 15 or lower".into()));
    }
    if let Some(ref src) = req.source {
        let allowed_src = (src.starts_with("https://build.protomaps.com/")
            || src.starts_with("https://dl.protomaps.com/"))
            && src.ends_with(".pmtiles")
            && !src.chars().any(|c| c.is_whitespace());
        if !allowed_src {
            return Err((
                StatusCode::BAD_REQUEST,
                "custom source URL must be an official https://build.protomaps.com/*.pmtiles archive".into(),
            ));
        }
    }
    let region = fetch::sanitize_region_name(
        req.name.unwrap_or_else(|| fetch::derive_region_name(&bbox)),
    );
    fetch::begin(&region).map_err(|m| (StatusCode::CONFLICT, m))?;

    let maps_dir = state.config.maps_dir.clone();
    tokio::spawn(async move {
        let sink = fetch::log_sink();
        let result = fetch::run_fetch(&maps_dir, bbox, Some(region), maxzoom, req.source, sink).await;
        fetch::finish(result.map_err(|e| e.to_string()));
    });

    Ok(Json(fetch::fetch_status()))
}

pub async fn handle_fetch_status() -> Json<FetchStatus> {
    Json(fetch::fetch_status())
}

pub async fn handle_delete_map(
    State(state): State<ServerState>,
    Path(filename): Path<String>,
) -> Result<StatusCode, (StatusCode, String)> {
    if filename.contains('/') || filename.contains('\\') || filename.contains("..") {
        return Err((StatusCode::BAD_REQUEST, "invalid filename".into()));
    }
    if filename == fetch::BASE_REGION {
        return Err((
            StatusCode::BAD_REQUEST,
            "the built-in world overview is protected and cannot be deleted".into(),
        ));
    }
    if !filename.ends_with(".pmtiles") {
        return Err((StatusCode::BAD_REQUEST, "not a .pmtiles region".into()));
    }
    if fetch::fetch_status().state == "running" {
        return Err((StatusCode::CONFLICT, "a download is running — wait for it to finish".into()));
    }
    let path = state.config.maps_dir.join(&filename);
    if !path.exists() {
        return Err((StatusCode::NOT_FOUND, "region not found".into()));
    }
    std::fs::remove_file(&path).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    Ok(StatusCode::NO_CONTENT)
}
