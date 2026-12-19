pub mod fetch;
pub mod routes;
pub mod state;

pub use state::ServerState;

use axum::http::{header, HeaderValue};
use axum::routing::{delete, get, post};
use axum::Router;
use std::path::PathBuf;
use tower::Layer;
use tower_http::services::{ServeDir, ServeFile};
use tower_http::set_header::SetResponseHeaderLayer;

pub fn create_app(state: ServerState) -> Router {
    let dev_ui = state.dev_ui_dir.clone().unwrap_or_else(|| {
        PathBuf::from("web")
    });

    // Prefer compiled TypeScript suite (web/dist) when built; keep web/fonts & web/assets shared
    let dist_dir = dev_ui.join("dist");
    let static_root = if dist_dir.join("index.html").exists() {
        dist_dir
    } else {
        dev_ui.clone()
    };
    let index_file = static_root.join("index.html");

    // Fonts get their own service WITHOUT the SPA fallback: a missing glyph
    // range must be a clean 404 (MapLibre just skips that label) — falling
    // back to index.html makes MapLibre parse HTML as a glyph PBF and throw
    // "Unimplemented type: 4" garbage errors.
    let fonts_dir = dev_ui.join("fonts");
    let assets_dir = dev_ui.join("assets");
    let vendor_dir = dev_ui.join("vendor");
    let resources_dir = dev_ui
        .parent()
        .map(|p| p.join("resources"))
        .filter(|p| p.exists())
        .unwrap_or_else(|| PathBuf::from("resources"));

    let api_router = Router::new()
        .route("/status", get(routes::status::handle_status))
        .route("/sections", get(routes::handle_sections))
        .route("/sections/constellations", get(routes::constellation::handle_constellations_section))
        .route("/memory/celestial", get(routes::galaxy::handle_galaxy))
        .route("/memory/node", post(routes::galaxy::handle_create_node))
        .route("/galaxy", get(routes::galaxy::handle_galaxy))
        .route("/search", get(routes::search::handle_search))
        .route("/documents", get(routes::read::handle_list_documents))
        .route("/packs", get(routes::read::handle_list_packs))
        .route("/categories", get(routes::read::handle_list_categories))
        .route("/tree", get(routes::read::handle_get_knowledge_tree))
        .route("/read/{doc_id}", get(routes::read::handle_get_document))
        .route("/sky", get(routes::sky::handle_sky_projection))
        .route("/ask", post(routes::ask::handle_ask))
        .route("/warm", post(routes::ask::handle_warm))
        .route("/models", get(routes::models::handle_list_models))
        .route("/scripture/meta", get(routes::scripture::handle_scripture_meta))
        .route("/scripture", get(routes::scripture::handle_scripture_chapter))
        .route("/scripture/chapter", get(routes::scripture::handle_scripture_chapter))
        .route("/scripture/languages", get(routes::scripture::handle_scripture_languages))
        .route("/scripture/languages/detailed", get(routes::scripture::handle_scripture_languages_detailed))
        .route("/scripture/versions", get(routes::scripture::handle_scripture_versions))
        .route("/notes", get(routes::notes::handle_list_notes).post(routes::notes::handle_create_note))
        .route("/notes/{id}", get(routes::notes::handle_get_note).put(routes::notes::handle_update_note).delete(routes::notes::handle_delete_note))
        .route("/kids/progress", get(routes::kids::handle_get_kids_progress).post(routes::kids::handle_save_kids_progress))
        .route("/academy/sources", get(routes::kids::handle_list_academy_sources))
        .route("/academy/import", post(routes::kids::handle_import_academy_source))
        .route("/academy/pack", post(routes::kids::handle_save_academy_pack))
        .route("/academy/pack/{doc_id}", get(routes::kids::handle_get_academy_pack))
        .route("/habits", get(routes::kids::handle_get_habits).post(routes::kids::handle_save_habits))
        .route("/bible/state", get(routes::kids::handle_get_bible_state).post(routes::kids::handle_save_bible_state))
        .route("/datascience/stats", get(routes::kids::handle_datascience_stats))
        .route("/packs/mount", post(routes::kids::handle_mount_pack))
        .route("/tts/voices", get(routes::tts::handle_tts_voices))
        .route("/tts", post(routes::tts::handle_tts_synthesize))
        .route("/tts/clone", post(routes::tts::handle_tts_clone))
        .route("/stt/status", get(routes::tts::handle_stt_status))
        .route("/stt", post(routes::tts::handle_stt_transcribe))
        .route("/lora/status", get(routes::lora::handle_lora_status))
        .route("/lora/send", post(routes::lora::handle_lora_send))
        .route("/maps", get(routes::maps::handle_list_maps))
        .route("/maps/search", get(routes::maps::handle_maps_search))
        .route("/maps/route", post(routes::maps::handle_maps_route))
        .route("/maps/tile/{source}/{z}/{x}/{y}", get(routes::maps::handle_cached_tile))
        .route("/community/status", get(routes::community::handle_community_status))
        .route("/community/directory", get(routes::community::handle_community_directory))
        .route("/community/gods-eye/sync", post(routes::community::handle_gods_eye_sync))
        .route("/community/gods-eye/cancel", post(routes::community::handle_gods_eye_cancel))
        .route("/community/gods-eye/launch", post(routes::community::handle_gods_eye_launch))
        .route("/community/gods-eye/stop", post(routes::community::handle_gods_eye_stop))
        .route("/community/service/{id}/launch", post(routes::community::handle_service_launch))
        .route("/community/service/{id}/stop", post(routes::community::handle_service_stop))
        .route(
            "/maps/fetch",
            get(routes::maps::handle_fetch_status).post(routes::maps::handle_fetch_start),
        )
        .route("/maps/{filename}", delete(routes::maps::handle_delete_map))
        .route("/updates/check", get(routes::updater::handle_check_updates))
        .route("/updates/progress", get(routes::updater::handle_update_progress))
        .route("/updates/cancel", post(routes::updater::handle_cancel_update))
        .route("/updates/apply", post(routes::updater::handle_apply_update))
        .route("/updates/self-replace", post(routes::updater::handle_self_replace))
        .route("/updates/export-bundle", get(routes::updater::handle_export_bundle))
        .route("/updates/import-bundle", post(routes::updater::handle_import_bundle))
        .route("/apps/status", get(routes::updater::handle_apps_status))
        .route("/apps/install", post(routes::updater::handle_app_install))
        .route("/apps/uninstall", post(routes::updater::handle_app_uninstall))
        .route("/apps/verify", post(routes::updater::handle_app_verify))
        .route("/lan/catalog", get(routes::updater::handle_lan_catalog))
        .route("/llm/status", get(routes::llm::handle_llm_status))
        .route("/llm/start", post(routes::llm::handle_llm_start))
        .route("/llm/update", post(routes::llm::handle_llm_update))
        .route("/wiki/ingest", post(routes::wiki::handle_wiki_ingest))
        .route("/wiki/inbox", post(routes::wiki::handle_inbox_scan))
        .route("/datascience/sql", post(routes::wiki::handle_datascience_sql))
        .route("/cad/generate", post(routes::cad::handle_cad_generate))
        .route("/cadence/omr", post(routes::wiki::handle_cadence_omr))
        .route("/news", get(routes::news::handle_news))
        .route("/storage", get(routes::system::handle_storage_stats))
        .route("/storage/clean", post(routes::system::handle_storage_clean))
        .route("/mzpacks", get(routes::system::handle_list_packs))
        .route("/doctor/report", get(routes::system::handle_doctor_report))
        .route("/profiles", get(routes::system::handle_list_profiles))
        .route(
            "/profiles/{id}",
            get(routes::system::handle_get_profile).post(routes::system::handle_save_profile),
        )
        .route("/classroom/state", get(routes::classroom::handle_classroom_state))
        .route("/classroom/host", post(routes::classroom::handle_classroom_host))
        .route("/classroom/join", post(routes::classroom::handle_classroom_join))
        .route("/classroom/answer", post(routes::classroom::handle_classroom_answer))
        .route("/classroom/next", post(routes::classroom::handle_classroom_next))
        .layer(SetResponseHeaderLayer::overriding(
            header::CACHE_CONTROL,
            HeaderValue::from_static("no-cache, no-store, must-revalidate"),
        ));

    let fonts_router = Router::new()
        .fallback_service(ServeDir::new(fonts_dir))
        .layer(SetResponseHeaderLayer::overriding(
            header::CACHE_CONTROL,
            HeaderValue::from_static("public, max-age=86400, stale-while-revalidate=604800"),
        ));


    // Static assets (index.html / JS / CSS) get an explicit no-cache header —
    // without it browsers use heuristic freshness and serve stale builds after
    // an update (the exact bug this header previously fixed router-wide).
    let static_service = SetResponseHeaderLayer::overriding(
        header::CACHE_CONTROL,
        HeaderValue::from_static("no-cache, no-store, must-revalidate"),
    )
    .layer(ServeDir::new(&static_root).fallback(ServeFile::new(index_file)));

    Router::new()
        .route("/health", get(|| async { "OK" }))
        .nest("/api", api_router)
        .route("/maps/{filename}", get(routes::maps::handle_serve_pmtiles))
        .nest("/fonts", fonts_router)
        .nest_service("/assets", ServeDir::new(assets_dir))
        .nest_service("/resources", ServeDir::new(resources_dir))
        .nest_service("/vendor", ServeDir::new(vendor_dir))
        .fallback_service(static_service)
        .layer(SetResponseHeaderLayer::if_not_present(
            header::CONTENT_SECURITY_POLICY,
            HeaderValue::from_static(
                "default-src 'self'; img-src 'self' data: blob: https:; media-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self' http://127.0.0.1:* http://localhost:* http://192.168.*:* ws://127.0.0.1:* https://tile.openstreetmap.org https://*.tile.openstreetmap.org https://server.arcgisonline.com; worker-src 'self' blob:",
            ),
        ))
        .layer(SetResponseHeaderLayer::if_not_present(
            header::X_CONTENT_TYPE_OPTIONS,
            HeaderValue::from_static("nosniff"),
        ))
        .layer(SetResponseHeaderLayer::if_not_present(
            header::X_FRAME_OPTIONS,
            HeaderValue::from_static("SAMEORIGIN"),
        ))
        .layer(axum::extract::DefaultBodyLimit::max(20 * 1024 * 1024))
        .layer(tower_http::compression::CompressionLayer::new())
        .with_state(state)
}
