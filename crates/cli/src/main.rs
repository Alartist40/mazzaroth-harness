use clap::{Parser, Subcommand};
use librarian_core::{HardwareProfile, LibrarianConfig, LibrarianDb};
use librarian_server::{create_app, ServerState};
use std::net::SocketAddr;
use std::path::PathBuf;
use tokio::net::TcpListener;
use tracing::info;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[derive(Parser, Debug)]
#[command(name = "mazzaroth", author, version, about = "Mazzaroth — Sovereign Knowledge Galaxy & Offline AI Librarian")]
struct Cli {
    #[command(subcommand)]
    command: Option<Commands>,

    #[arg(short, long, global = true, default_value = "127.0.0.1:8080")]
    bind: String,

    #[arg(short, long, global = true, default_value = "data/mazzaroth.db")]
    db: PathBuf,

    #[arg(long, global = true, default_value = "standard")]
    profile: HardwareProfile,

    #[arg(long, global = true)]
    dev_ui: Option<PathBuf>,

    #[arg(long, global = true, default_value = "content")]
    content_dir: PathBuf,

    #[arg(long, global = true, default_value = "maps")]
    maps_dir: PathBuf,

    #[arg(long, global = true, default_value = "galaxy/data/bibles")]
    bibles_dir: PathBuf,

    #[arg(long, global = true, default_value = "constellation/data")]
    constellations_dir: PathBuf,

    #[arg(long, global = true, default_value = "http://127.0.0.1:11434")]
    llm_endpoint: String,

    #[arg(long, global = true, default_value = "ecliptic-2b:latest")]
    llm_model: String,

    /// Do not automatically open Mazzaroth in the default browser on launch
    #[arg(long, global = true, default_value_t = false)]
    no_open: bool,

    /// Cap SQLite cache to 4 MB and disable mmap for low-RAM SBCs / older PCs
    #[arg(long, global = true, default_value_t = false)]
    low_ram: bool,
}

#[derive(Subcommand, Debug)]
enum Commands {
    /// Start the offline librarian server (default)
    Serve,
    /// Ingest a directory of JSON books with mandatory provenance validation
    Ingest {
        /// Directory containing JSON content files
        dir: PathBuf,
    },
    /// Run diagnostic checks on RAM, disk, SQLite FTS5 integrity, and LLM reachability
    Doctor {
        /// Output a redacted zero-telemetry JSON diagnostic report for support
        #[arg(long, default_value_t = false)]
        report: bool,
    },
    /// Optimize SQLite database and rebuild FTS5 index
    Reindex,
    /// Generate semantic vector embeddings for unembedded chunks via Ollama
    Embed {
        #[arg(long, default_value = "nomic-embed-text-v2-moe:latest")]
        model: String,
        #[arg(long, default_value_t = 64)]
        batch: usize,
    },
    /// Offline map regions (PMTiles): fetch street-level packs, list installed
    Maps {
        #[command(subcommand)]
        action: MapsCommands,
    },
    /// Sovereign database snapshot export and restore
    Snapshot {
        #[command(subcommand)]
        action: SnapshotCommands,
    },
    /// Export sovereign database snapshot to file (alias for `snapshot export`)
    Export {
        #[arg(short, long, default_value = "mazzaroth_snapshot.snap")]
        output: PathBuf,
    },
    /// Import and restore sovereign database snapshot (alias for `snapshot import`)
    Import {
        input: PathBuf,
    },
    /// Clear or print offline recovery instructions for the Parent Access Tier PIN
    ResetPin,
}

#[derive(Subcommand, Debug)]
enum SnapshotCommands {
    /// Export sovereign snapshot (database + notes + metadata) to file
    Export {
        /// Destination snapshot file path (e.g. mazzaroth_backup.snap)
        #[arg(short, long, default_value = "mazzaroth_snapshot.snap")]
        output: PathBuf,
    },
    /// Import and restore sovereign snapshot
    Import {
        /// Source snapshot file to restore
        input: PathBuf,
    },
}

#[derive(Subcommand, Debug)]
enum MapsCommands {
    /// Fetch a street-level map region from the Protomaps planet build (requires internet once)
    Fetch {
        /// Bounding box as MIN_LON,MIN_LAT,MAX_LON,MAX_LAT (WGS84 decimal degrees)
        bbox: String,
        /// Output region name (default: derived from bbox center, e.g. region-33.91S-18.42E)
        #[arg(short, long)]
        name: Option<String>,
        /// Max zoom: 10≈overview .. 14≈country .. 15=street detail (each +1 ≈ doubles size)
        #[arg(short, long, default_value_t = 15)]
        maxzoom: u8,
        /// Source PMTiles archive URL (default: latest Protomaps daily planet build)
        #[arg(long)]
        source: Option<String>,
    },
    /// List installed offline map regions
    List,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()))
        .with(tracing_subscriber::fmt::layer())
        .init();

    let cli = Cli::parse();

    match cli.command {
        Some(Commands::Ingest { dir }) => {
            info!(db = ?cli.db, dir = ?dir, "Ingesting content into librarian database");
            let database = LibrarianDb::open(&cli.db)?;
            let count = database.ingest_directory(&dir)?;
            info!(ingested_docs = count, total_docs = database.count_documents()?, "Ingestion complete");
        }
        Some(Commands::Doctor { report }) => {
            if report {
                let db = LibrarianDb::open(&cli.db)?;
                let bundle = serde_json::json!({
                    "schema": "mazzaroth-diagnostic-v1",
                    "privacy": "redacted-zero-telemetry",
                    "os": std::env::consts::OS,
                    "arch": std::env::consts::ARCH,
                    "version": env!("CARGO_PKG_VERSION"),
                    "db_integrity": db.check_integrity().unwrap_or(false),
                    "documents": db.count_documents().unwrap_or(0),
                    "chunks": db.count_chunks().unwrap_or(0),
                    "nodes": db.count_nodes().unwrap_or(0),
                    "pmtiles_maps": std::fs::read_dir(&cli.maps_dir).map(|rd| rd.flatten().count()).unwrap_or(0),
                });
                println!("{}", serde_json::to_string_pretty(&bundle)?);
            } else {
                run_doctor(&cli.db, &cli.llm_endpoint, &cli.bind).await?;
            }
        }
        Some(Commands::Reindex) => {
            info!(db = ?cli.db, "Optimizing database and FTS5 search index");
            let database = LibrarianDb::open(&cli.db)?;
            database.rebuild_index()?;
            info!(
                nodes = database.count_nodes()?,
                docs = database.count_documents()?,
                chunks = database.count_chunks()?,
                "Reindex and FTS5 vacuum integrity verification OK"
            );
        }
        Some(Commands::Embed { model, batch }) => {
            let database = LibrarianDb::open(&cli.db)?;
            let client = reqwest::Client::builder()
                .timeout(std::time::Duration::from_secs(60))
                .build()?;
            let url = format!("{}/api/embed", cli.llm_endpoint.trim_end_matches('/'));
            let mut total_done = 0usize;
            loop {
                let pending = database.list_unembedded_chunks(batch)?;
                if pending.is_empty() {
                    break;
                }
                let inputs: Vec<String> = pending.iter().map(|(_, t)| t.chars().take(1500).collect()).collect();
                let resp = client
                    .post(&url)
                    .json(&serde_json::json!({ "model": &model, "input": inputs }))
                    .send()
                    .await?;
                if !resp.status().is_success() {
                    anyhow::bail!("Ollama /api/embed failed with HTTP {}", resp.status());
                }
                let val: serde_json::Value = resp.json().await?;
                let embs = val.get("embeddings").and_then(|v| v.as_array()).ok_or_else(|| anyhow::anyhow!("Missing embeddings array"))?;
                let parsed: Vec<Vec<f32>> = embs
                    .iter()
                    .map(|row| row.as_array().map(|a| a.iter().filter_map(|x| x.as_f64().map(|f| f as f32)).collect()).unwrap_or_default())
                    .collect();
                let batch_refs: Vec<(i64, &str, &[f32])> = pending
                    .iter()
                    .zip(parsed.iter())
                    .filter(|(_, v)| !v.is_empty())
                    .map(|((id, _), v)| (*id, model.as_str(), v.as_slice()))
                    .collect();
                database.upsert_chunk_embeddings_batch(&batch_refs)?;
                total_done += batch_refs.len();
                println!("Embedded {} chunks (total in chunks_vec: {})", total_done, database.count_embedded_chunks()?);
            }
            println!("Embedding complete! Total embedded chunks: {}", database.count_embedded_chunks()?);
        }
        Some(Commands::Maps { action }) => match action {
            MapsCommands::Fetch {
                bbox,
                name,
                maxzoom,
                source,
            } => {
                run_maps_fetch(&cli.maps_dir, &bbox, name, maxzoom, source).await?;
            }
            MapsCommands::List => {
                run_maps_list(&cli.maps_dir)?;
            }
        },
        Some(Commands::Snapshot { action }) => match action {
            SnapshotCommands::Export { output } => {
                run_snapshot_export(&cli.db, &output)?;
            }
            SnapshotCommands::Import { input } => {
                run_snapshot_import(&cli.db, &input)?;
            }
        },
        Some(Commands::Export { output }) => {
            run_snapshot_export(&cli.db, &output)?;
        }
        Some(Commands::Import { input }) => {
            run_snapshot_import(&cli.db, &input)?;
        }
        Some(Commands::ResetPin) => {
            println!("Parent PIN Reset Ready.");
            println!("Open http://127.0.0.1:8080/?reset-pin=1 in your browser to clear the local Parent PIN immediately.");
        }
        Some(Commands::Serve) | None => {
            run_server(
                cli.bind,
                cli.db,
                cli.profile,
                cli.dev_ui,
                cli.content_dir,
                cli.maps_dir,
                cli.bibles_dir,
                cli.constellations_dir,
                cli.llm_endpoint,
                cli.llm_model,
                cli.no_open,
                cli.low_ram,
            )
            .await?;
        }
    }

    Ok(())
}

fn run_snapshot_export(db_path: &PathBuf, output_path: &PathBuf) -> anyhow::Result<()> {
    if !db_path.exists() {
        anyhow::bail!("Cannot export snapshot: Database file {:?} does not exist", db_path);
    }
    let db = LibrarianDb::open(db_path)?;
    let integrity = db.check_integrity().unwrap_or(false);
    if !integrity {
        anyhow::bail!("Database integrity check failed prior to snapshot export");
    }

    let raw_bytes = std::fs::read(db_path)?;
    let sha = sha256_hex(&raw_bytes);
    let nodes = db.count_nodes().unwrap_or(0);
    let docs = db.count_documents().unwrap_or(0);
    let chunks = db.count_chunks().unwrap_or(0);

    let header = serde_json::json!({
        "format": "mazzaroth-snapshot-v1",
        "timestamp": chrono_like_timestamp(),
        "sha256": sha,
        "nodes": nodes,
        "docs": docs,
        "chunks": chunks,
        "data_len": raw_bytes.len(),
    });

    let header_bytes = serde_json::to_vec_pretty(&header)?;
    let mut file = std::fs::File::create(output_path)?;
    use std::io::Write;
    file.write_all(b"MAZZAROTH_SNAP_V1\n")?;
    file.write_all(&(header_bytes.len() as u32).to_le_bytes())?;
    file.write_all(&header_bytes)?;
    file.write_all(&raw_bytes)?;

    println!("✦ Sovereign Snapshot successfully exported to: {:?}", output_path);
    println!("  • Size:       {}", librarian_server::fetch::human_size(raw_bytes.len() as u64));
    println!("  • Nodes:      {}", nodes);
    println!("  • Documents:  {}", docs);
    println!("  • Chunks:     {}", chunks);
    println!("  • SHA-256:    {}", sha);
    Ok(())
}

fn run_snapshot_import(db_path: &PathBuf, input_path: &PathBuf) -> anyhow::Result<()> {
    if !input_path.exists() {
        anyhow::bail!("Cannot import snapshot: File {:?} not found", input_path);
    }
    use std::io::Read;
    let mut file = std::fs::File::open(input_path)?;
    let mut magic = [0u8; 18];
    file.read_exact(&mut magic)?;
    if &magic != b"MAZZAROTH_SNAP_V1\n" {
        anyhow::bail!("Invalid snapshot header: Magic prefix mismatch");
    }

    let mut len_bytes = [0u8; 4];
    file.read_exact(&mut len_bytes)?;
    let header_len = u32::from_le_bytes(len_bytes) as usize;

    let mut header_buf = vec![0u8; header_len];
    file.read_exact(&mut header_buf)?;
    let header: serde_json::Value = serde_json::from_slice(&header_buf)?;

    let mut db_bytes = Vec::new();
    file.read_to_end(&mut db_bytes)?;

    let expected_sha = header["sha256"].as_str().unwrap_or("");
    let actual_sha = sha256_hex(&db_bytes);
    if expected_sha != actual_sha {
        anyhow::bail!("Snapshot corruption: Checksum mismatch (expected {}, got {})", expected_sha, actual_sha);
    }

    if let Some(parent) = db_path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    std::fs::write(db_path, &db_bytes)?;

    let db = LibrarianDb::open(db_path)?;
    println!("✦ Sovereign Snapshot successfully restored into {:?}", db_path);
    println!("  • Nodes:      {}", db.count_nodes().unwrap_or(0));
    println!("  • Documents:  {}", db.count_documents().unwrap_or(0));
    println!("  • Chunks:     {}", db.count_chunks().unwrap_or(0));
    Ok(())
}

fn sha256_hex(data: &[u8]) -> String {
    use sha2::{Digest, Sha256};
    let mut hasher = Sha256::new();
    hasher.update(data);
    let result = hasher.finalize();
    result.iter().map(|b| format!("{:02x}", b)).collect()
}

fn chrono_like_timestamp() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn open_browser_url(url: &str) {
    #[cfg(target_os = "linux")]
    let _ = std::process::Command::new("xdg-open").arg(url).spawn();
    #[cfg(target_os = "macos")]
    let _ = std::process::Command::new("open").arg(url).spawn();
    #[cfg(target_os = "windows")]
    let _ = std::process::Command::new("cmd").args(["/C", "start", "", url]).spawn();
}

#[allow(clippy::too_many_arguments)]
async fn run_server(
    bind: String,
    db: PathBuf,
    profile: HardwareProfile,
    dev_ui: Option<PathBuf>,
    content_dir: PathBuf,
    maps_dir: PathBuf,
    bibles_dir: PathBuf,
    constellations_dir: PathBuf,
    llm_endpoint: String,
    llm_model: String,
    no_open: bool,
    low_ram: bool,
) -> anyhow::Result<()> {
    let database = LibrarianDb::open(&db)?;
    if low_ram {
        database.apply_low_ram_pragmas()?;
        info!("Low-RAM SBC mode enabled (SQLite cache capped to 4 MB, mmap disabled)");
    }

    // Auto-ingest sample content if documents empty and content dir exists
    if database.count_documents()? == 0 && content_dir.exists() {
        info!("Database empty. Auto-ingesting starter corpus from {:?}", content_dir);
        let _ = database.ingest_directory(&content_dir);
    }

    let config = LibrarianConfig {
        profile,
        db_path: db,
        content_dir,
        maps_dir,
        bibles_dir,
        constellations_dir,
        llm_endpoint,
        llm_model,
        bind_addr: bind.clone(),
    };

    let state = ServerState::new(database, config, dev_ui);
    let app = create_app(state.clone());

    let addr: SocketAddr = bind.parse()?;
    let listener = TcpListener::bind(&addr).await?;
    let local_url = format!("http://{}", addr);

    info!(url = %local_url, profile = %profile.as_str(), "📚 Mazzaroth Knowledge Sphere listening on {}", local_url);

    // Auto-start bundled llama.cpp server if data/bin/llama-server + a .gguf model exist
    if profile.supports_llm() && !librarian_server::routes::llm::is_llama_cpp_online().await {
        if let Some(first_gguf) = librarian_server::routes::llm::list_gguf_models().into_iter().next() {
            if let Ok(m) = librarian_server::routes::llm::spawn_llama_server(&first_gguf) {
                info!("✦ Auto-started local llama.cpp server on 127.0.0.1:8081 ({})", m);
            }
        }
    }

    if !no_open {
        open_browser_url(&local_url);
    }

    if profile.supports_llm() {
        if state.is_llm_reachable().await {
            info!("✦ Local Librarian AI reachable at {}", state.config.llm_endpoint);
        } else {
            info!("ℹ Local Librarian AI offline (Ollama not detected at {}). Search and reading remain fully operational.", state.config.llm_endpoint);
        }
    }

    let db_for_shutdown = state.db.clone();
    axum::serve(listener, app)
        .with_graceful_shutdown(async {
            let _ = tokio::signal::ctrl_c().await;
        })
        .await?;
    let _ = db_for_shutdown.run_pragma_optimize();
    Ok(())
}

pub async fn run_doctor(db_path: &PathBuf, llm_endpoint: &str, bind_addr: &str) -> anyhow::Result<()> {
    println!("\n=== 📚 Mazzaroth System Diagnostics ===");

    // 1. Storage & Database Integrity Check
    if db_path.exists() {
        match LibrarianDb::open(db_path) {
            Ok(db) => {
                let nodes = db.count_nodes().unwrap_or(0);
                let docs = db.count_documents().unwrap_or(0);
                let chunks = db.count_chunks().unwrap_or(0);
                let integrity = db.check_integrity().unwrap_or(false);
                let status_icon = if integrity { "✓" } else { "✗" };
                println!("  [{}] Database:       {} ({} nodes, {} docs, {} chunks, integrity: {})", status_icon, db_path.display(), nodes, docs, chunks, if integrity { "OK" } else { "FAILED" });
            }
            Err(e) => println!("  [✗] Database:       Error opening {}: {}", db_path.display(), e),
        }
    } else {
        println!("  [!] Database:       {} (not initialized yet)", db_path.display());
    }

    // 2. Hardware RAM check
    #[cfg(target_os = "linux")]
    {
        if let Ok(meminfo) = std::fs::read_to_string("/proc/meminfo") {
            if let Some(total_line) = meminfo.lines().find(|l| l.starts_with("MemTotal:")) {
                if let Some(kb_str) = total_line.split_whitespace().nth(1) {
                    if let Ok(kb) = kb_str.parse::<u64>() {
                        let mb = kb / 1024;
                        let profile = if mb < 6000 { "tiny (4GB)" } else if mb < 12000 { "standard (8GB)" } else { "full (16GB+)" };
                        println!("  [✓] Memory:         {} MB total -> recommended profile: {}", mb, profile);
                    }
                }
            }
        }
    }

    // 3. Network Interface & Sovereign Exposure Check
    if bind_addr.starts_with("0.0.0.0") || bind_addr.starts_with("[::]") {
        println!("  [!] Network:        Bound to {} (LAN accessible — anyone on local network can read vault or trigger map fetches; use 127.0.0.1 for local isolation)", bind_addr);
    } else {
        println!("  [✓] Network:        Isolated to loopback {}", bind_addr);
    }

    // 4. LLM Reachability Check
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_millis(1500))
        .build()?;

    let ollama_url = format!("{}/api/tags", llm_endpoint.trim_end_matches('/'));
    match client.get(&ollama_url).send().await {
        Ok(resp) if resp.status().is_success() => {
            println!("  [✓] Librarian AI:   Ollama online at {}", llm_endpoint);
        }
        _ => {
            println!("  [!] Librarian AI:   Offline at {} (OK: search, reading & maps remain 100% active)", llm_endpoint);
        }
    }

    println!("=======================================\n");
    Ok(())
}

// ---------------------------------------------------------------------------
// M5: offline map region packs (mazzaroth maps fetch <bbox>)
// Engine lives in librarian_server::fetch — shared with the browser downloader.
// ---------------------------------------------------------------------------

async fn run_maps_fetch(
    maps_dir: &std::path::Path,
    bbox: &str,
    name: Option<String>,
    maxzoom: u8,
    source: Option<String>,
) -> anyhow::Result<()> {
    let bbox = librarian_server::fetch::parse_bbox(bbox)?;

    // live terminal progress: progress bars overwrite in place, log lines print
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::Arc;
    let bar_active = Arc::new(AtomicBool::new(false));
    let sink_flag = bar_active.clone();
    let progress: librarian_server::fetch::Progress = Arc::new(move |line: String| {
        if line.contains("fetching chunks") || line.contains("requesting") {
            print!("\r{line}");
            use std::io::Write;
            let _ = std::io::stdout().flush();
            sink_flag.store(true, Ordering::Relaxed);
        } else {
            if sink_flag.swap(false, Ordering::Relaxed) {
                println!();
            }
            println!("{line}");
        }
    });

    let region = librarian_server::fetch::run_fetch(
        maps_dir,
        bbox,
        name,
        maxzoom,
        source,
        progress,
    )
    .await?;
    println!("  • listed at GET /api/maps  • served at /maps/{region}.pmtiles");
    println!("  • refresh the Map view in the UI to switch regions");
    Ok(())
}

fn run_maps_list(maps_dir: &PathBuf) -> anyhow::Result<()> {
    let mut regions: Vec<(String, u64)> = Vec::new();
    if let Ok(entries) = std::fs::read_dir(maps_dir) {
        for entry in entries.filter_map(|e| e.ok()) {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) == Some("pmtiles") {
                let filename = path.file_name().unwrap().to_string_lossy().to_string();
                let size = entry.metadata().map(|m| m.len()).unwrap_or(0);
                regions.push((filename, size));
            }
        }
    }
    regions.sort_by(|a, b| a.0.cmp(&b.0));
    if regions.is_empty() {
        println!("no regions installed in {} (fetch one: mazzaroth maps fetch MIN_LON,MIN_LAT,MAX_LON,MAX_LAT)", maps_dir.display());
        return Ok(());
    }
    println!("installed map regions ({}):", regions.len());
    for (filename, size) in regions {
        println!("  {:<32} {:>10}", filename, librarian_server::fetch::human_size(size));
    }
    Ok(())
}
