use crate::fetch::{self, FetchRequest, FetchStatus};
use crate::state::ServerState;
use axum::body::Body;
use axum::extract::{Path, Query, State};
use axum::http::header::{ACCEPT_RANGES, CONTENT_LENGTH, CONTENT_RANGE, CONTENT_TYPE, RANGE};
use axum::http::{HeaderMap, Response, StatusCode};
use axum::response::Json;
use serde::{Deserialize, Serialize};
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

#[derive(Debug, Deserialize)]
pub struct MapSearchQuery {
    pub q: String,
    #[serde(default)]
    pub online: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MapSearchHit {
    pub name: String,
    pub region: String,
    pub lat: f64,
    pub lon: f64,
    pub source: String,
}

pub async fn handle_maps_search(
    State(state): State<ServerState>,
    Query(params): Query<MapSearchQuery>,
) -> Json<Vec<MapSearchHit>> {
    let q = params.q.trim().to_string();
    if q.is_empty() {
        return Json(Vec::new());
    }
    let ql = q.to_lowercase();
    let cache_path = state.config.maps_dir.join("poi_cache.json");
    let mut cached: Vec<MapSearchHit> = std::fs::read_to_string(&cache_path)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default();
    let mut hits: Vec<MapSearchHit> = cached
        .iter()
        .filter(|h| h.name.to_lowercase().contains(&ql) || h.region.to_lowercase().contains(&ql))
        .take(12)
        .cloned()
        .collect();

    // Online Nominatim search + auto-cache into maps/poi_cache.json
    if params.online {
        if let Ok(client) = reqwest::Client::builder().user_agent("Mazzaroth-Terra/1.0").timeout(std::time::Duration::from_secs(5)).build() {
            if let Ok(resp) = client.get("https://nominatim.openstreetmap.org/search").query(&[("format", "jsonv2"), ("limit", "6"), ("q", q.as_str())]).send().await {
                if let Ok(items) = resp.json::<Vec<serde_json::Value>>().await {
                    let mut changed = false;
                    for it in items {
                        let disp = it.get("display_name").and_then(|v| v.as_str()).unwrap_or("");
                        let name = disp.split(',').next().unwrap_or(q.as_str()).trim().to_string();
                        let region = disp.split(',').skip(1).take(2).collect::<Vec<_>>().join(", ").trim().to_string();
                        let lat = it.get("lat").and_then(|v| v.as_str()).and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
                        let lon = it.get("lon").and_then(|v| v.as_str()).and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
                        if !name.is_empty() && (lat != 0.0 || lon != 0.0) {
                            if !cached.iter().any(|h| (h.lat - lat).abs() < 0.002 && (h.lon - lon).abs() < 0.002) {
                                cached.push(MapSearchHit { name: name.clone(), region: region.clone(), lat, lon, source: "cached-poi".into() });
                                changed = true;
                            }
                            if !hits.iter().any(|h| (h.lat - lat).abs() < 0.005 && (h.lon - lon).abs() < 0.005) {
                                hits.push(MapSearchHit { name, region, lat, lon, source: "online-osm".into() });
                            }
                        }
                    }
                    if changed {
                        let _ = std::fs::create_dir_all(&state.config.maps_dir);
                        if cached.len() > 1500 { cached.drain(..cached.len() - 1500); }
                        if let Ok(json) = serde_json::to_string(&cached) {
                            let _ = std::fs::write(&cache_path, json);
                        }
                    }
                }
            }
        }
    }
    Json(hits)
}

#[derive(Debug, Deserialize)]
pub struct MapRouteRequest {
    pub points: Vec<[f64; 2]>,
    #[serde(default = "default_mode")]
    pub mode: String,
    #[serde(default)]
    pub online: bool,
}
fn default_mode() -> String { "foot".into() }

#[derive(Debug, Serialize)]
pub struct MapRouteResponse {
    pub coordinates: Vec<[f64; 2]>,
    pub steps: Vec<String>,
    pub distance_km: f64,
    pub source: String,
}

pub async fn handle_maps_route(Json(req): Json<MapRouteRequest>) -> Json<MapRouteResponse> {
    if req.points.len() < 2 {
        return Json(MapRouteResponse { coordinates: req.points, steps: vec![], distance_km: 0.0, source: "none".into() });
    }
    if req.online {
        let coords_str = req.points.iter().map(|p| format!("{:.5},{:.5}", p[0], p[1])).collect::<Vec<_>>().join(";");
        let profile = if req.mode == "driving" { "driving" } else { "foot" };
        let url = format!("https://router.project-osrm.org/route/v1/{profile}/{coords_str}?overview=full&geometries=geojson&steps=true");
        if let Ok(client) = reqwest::Client::builder().user_agent("Mazzaroth-Terra/1.0").timeout(std::time::Duration::from_secs(6)).build() {
            if let Ok(resp) = client.get(&url).send().await {
                if let Ok(v) = resp.json::<serde_json::Value>().await {
                    if let Some(route) = v.get("routes").and_then(|r| r.get(0)) {
                        let coords: Vec<[f64; 2]> = route.pointer("/geometry/coordinates").and_then(|c| c.as_array()).map(|arr| {
                            arr.iter().filter_map(|pt| Some([pt.get(0)?.as_f64()?, pt.get(1)?.as_f64()?])).collect()
                        }).unwrap_or_default();
                        let dist_km = route.get("distance").and_then(|d| d.as_f64()).unwrap_or(0.0) / 1000.0;
                        let mut steps = Vec::new();
                        if let Some(legs) = route.get("legs").and_then(|l| l.as_array()) {
                            for leg in legs {
                                if let Some(st_arr) = leg.get("steps").and_then(|s| s.as_array()) {
                                    for s in st_arr.iter().take(12) {
                                        let m = s.pointer("/maneuver/type").and_then(|x| x.as_str()).unwrap_or("continue");
                                        let nm = s.get("name").and_then(|x| x.as_str()).unwrap_or("");
                                        let d = s.get("distance").and_then(|x| x.as_f64()).unwrap_or(0.0);
                                        steps.push(format!("{m}{} ({:.0}m)", if nm.is_empty() { "".into() } else { format!(" onto {nm}") }, d));
                                    }
                                }
                            }
                        }
                        if coords.len() >= 2 {
                            return Json(MapRouteResponse { coordinates: coords, steps, distance_km: (dist_km * 10.0).round() / 10.0, source: "online-osrm".into() });
                        }
                    }
                }
            }
        }
    }
    // Offline fallback: compass-bearing leg breakdown
    let mut total = 0.0;
    let mut steps = Vec::new();
    for i in 0..req.points.len() - 1 {
        let (lon1, lat1) = (req.points[i][0], req.points[i][1]);
        let (lon2, lat2) = (req.points[i + 1][0], req.points[i + 1][1]);
        let d_lat = (lat2 - lat1).to_radians();
        let d_lon = (lon2 - lon1).to_radians();
        let h = (d_lat / 2.0).sin().powi(2) + lat1.to_radians().cos() * lat2.to_radians().cos() * (d_lon / 2.0).sin().powi(2);
        let km = 6371.0 * 2.0 * h.sqrt().atan2((1.0 - h).sqrt());
        total += km;
        let y = d_lon.sin() * lat2.to_radians().cos();
        let x = lat1.to_radians().cos() * lat2.to_radians().sin() - lat1.to_radians().sin() * lat2.to_radians().cos() * d_lon.cos();
        let brg = (y.atan2(x).to_degrees() + 360.0) % 360.0;
        steps.push(format!("Leg {}: Head {:.0}° for {:.2} km", i + 1, brg, km));
    }
    Json(MapRouteResponse { coordinates: req.points, steps, distance_km: (total * 10.0).round() / 10.0, source: "offline-bearing".into() })
}

pub async fn handle_cached_tile(
    State(state): State<ServerState>,
    Path((source, z, x, y)): Path<(String, u32, u32, u32)>,
) -> Result<Response<Body>, StatusCode> {
    if (source != "osm" && source != "sat" && source != "dem") || z > 19 || (source == "dem" && z > 12) {
        return Err(StatusCode::BAD_REQUEST);
    }
    let max_coord = 1u32.checked_shl(z).unwrap_or(1);
    if x >= max_coord || y >= max_coord {
        return Err(StatusCode::BAD_REQUEST);
    }
    let cache_dir = state.config.maps_dir.join("tile-cache").join(&source).join(z.to_string()).join(x.to_string());
    let tile_path = cache_dir.join(format!("{y}.tile"));
    let content_type = if source == "sat" { "image/jpeg" } else { "image/png" };

    if let Ok(bytes) = tokio::fs::read(&tile_path).await {
        return Response::builder()
            .status(StatusCode::OK)
            .header(axum::http::header::CONTENT_TYPE, content_type)
            .header(axum::http::header::CACHE_CONTROL, "public, max-age=86400")
            .body(Body::from(bytes))
            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR);
    }

    let remote_url = if source == "sat" {
        format!("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}")
    } else if source == "dem" {
        format!("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png")
    } else {
        format!("https://tile.openstreetmap.org/{z}/{x}/{y}.png")
    };

    let client = reqwest::Client::builder()
        .user_agent("Mazzaroth-Terra/1.0")
        .timeout(std::time::Duration::from_secs(6))
        .build()
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let resp = client.get(&remote_url).send().await.map_err(|_| StatusCode::BAD_GATEWAY)?;
    if !resp.status().is_success() {
        return Err(StatusCode::NOT_FOUND);
    }
    let bytes = resp.bytes().await.map_err(|_| StatusCode::BAD_GATEWAY)?;
    let _ = tokio::fs::create_dir_all(&cache_dir).await;
    let _ = tokio::fs::write(&tile_path, &bytes).await;

    Response::builder()
        .status(StatusCode::OK)
        .header(axum::http::header::CONTENT_TYPE, content_type)
        .header(axum::http::header::CACHE_CONTROL, "public, max-age=86400")
        .body(Body::from(bytes))
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)
}
