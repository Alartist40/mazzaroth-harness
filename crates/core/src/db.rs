use crate::content::ContentDocument;
use anyhow::{Context, Result};
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::path::Path;
use std::sync::{Arc, Mutex};
use tracing::{info, warn};

#[derive(Clone)]
pub struct LibrarianDb {
    pub(crate) conn: Arc<Mutex<Connection>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchHit {
    pub chunk_id: i64,
    pub doc_id: String,
    pub doc_title: String,
    pub category: String,
    pub license: String,
    pub retrieved_date: String,
    pub section_id: String,
    pub title_path: String,
    pub text: String,
    pub snippet: String,
    pub rank: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DocumentSummary {
    pub id: String,
    pub title: String,
    pub category: String,
    pub language: String,
    pub license: String,
    pub publisher: String,
    pub retrieved_date: String,
    pub personal_use_only: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryNode {
    pub id: String,
    pub tier: String,
    pub label: String,
    pub content: String,
    pub tags: Vec<String>,
    pub strength: f32,
    pub activation: f32,
    pub access_count: i64,
    pub created_at: i64,
    pub last_accessed: i64,
    pub pos_x: f32,
    pub pos_y: f32,
    pub pos_z: f32,
    pub vel_x: f32,
    pub vel_y: f32,
    pub vel_z: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryLink {
    pub source_id: String,
    pub target_id: String,
    pub weight: f32,
    pub relationship: String,
    pub created_at: i64,
    pub last_reinforced: i64,
}

impl LibrarianDb {
    pub fn open(path: impl AsRef<Path>) -> Result<Self> {
        let p = path.as_ref();
        if let Some(parent) = p.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let conn = Connection::open(p)?;
        let db = Self {
            conn: Arc::new(Mutex::new(conn)),
        };
        db.init_schema()?;
        db.auto_migrate_vault(p)?;
        Ok(db)
    }

    pub fn open_in_memory() -> Result<Self> {
        let conn = Connection::open_in_memory()?;
        let db = Self {
            conn: Arc::new(Mutex::new(conn)),
        };
        db.init_schema()?;
        Ok(db)
    }

    pub fn init_schema(&self) -> Result<()> {
        let conn = self.conn.lock().unwrap();

        // Enable WAL mode, busy timeout & foreign keys for high-concurrency embedded operation
        conn.execute_batch(
            r#"
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = NORMAL;
            PRAGMA foreign_keys = ON;
            PRAGMA busy_timeout = 5000;
            PRAGMA temp_store = MEMORY;
            PRAGMA cache_size = -6000;
            PRAGMA mmap_size = 67108864;
            PRAGMA wal_autocheckpoint = 500;

            CREATE TABLE IF NOT EXISTS documents (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                language TEXT NOT NULL,
                license TEXT NOT NULL,
                source TEXT NOT NULL,
                publisher TEXT NOT NULL,
                license_url TEXT,
                retrieved_date TEXT NOT NULL,
                notes TEXT,
                personal_use_only INTEGER NOT NULL DEFAULT 0,
                raw_json TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS chunks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                doc_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
                section_id TEXT NOT NULL,
                title_path TEXT NOT NULL,
                text TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_chunks_doc_id ON chunks(doc_id);

            CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
                text,
                title_path,
                doc_title,
                tokenize='porter unicode61'
            );

            CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts_ja USING fts5(
                text,
                title_path,
                doc_title,
                tokenize='trigram'
            );

            CREATE TABLE IF NOT EXISTS notes (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                links TEXT NOT NULL DEFAULT '[]'
            );

            CREATE TABLE IF NOT EXISTS ingest_log (
                file_path TEXT PRIMARY KEY,
                file_hash TEXT NOT NULL,
                doc_id TEXT NOT NULL,
                ingested_at INTEGER NOT NULL,
                warnings TEXT
            );

            CREATE TABLE IF NOT EXISTS nodes (
                id TEXT PRIMARY KEY,
                tier TEXT NOT NULL DEFAULT 'celestial',
                label TEXT NOT NULL,
                content TEXT NOT NULL,
                tags TEXT NOT NULL DEFAULT '[]',
                strength REAL NOT NULL DEFAULT 1.0,
                activation REAL NOT NULL DEFAULT 1.0,
                access_count INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL DEFAULT 0,
                last_accessed INTEGER NOT NULL DEFAULT 0,
                pos_x REAL NOT NULL DEFAULT 0.0,
                pos_y REAL NOT NULL DEFAULT 0.0,
                pos_z REAL NOT NULL DEFAULT 0.0,
                vel_x REAL NOT NULL DEFAULT 0.0,
                vel_y REAL NOT NULL DEFAULT 0.0,
                vel_z REAL NOT NULL DEFAULT 0.0
            );

            CREATE TABLE IF NOT EXISTS links (
                source_id TEXT NOT NULL,
                target_id TEXT NOT NULL,
                weight REAL NOT NULL DEFAULT 1.0,
                relationship TEXT NOT NULL DEFAULT 'associated',
                created_at INTEGER NOT NULL DEFAULT 0,
                last_reinforced INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (source_id, target_id)
            );

            CREATE TABLE IF NOT EXISTS chunks_vec (
                chunk_id INTEGER PRIMARY KEY REFERENCES chunks(id) ON DELETE CASCADE,
                model TEXT NOT NULL,
                embedding BLOB NOT NULL
            );

            CREATE TABLE IF NOT EXISTS kids_progress (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                state_json TEXT NOT NULL DEFAULT '{}',
                updated_at INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS academy_packs (
                doc_id TEXT PRIMARY KEY,
                pack_json TEXT NOT NULL,
                updated_at INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS habits_state (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                state_json TEXT NOT NULL DEFAULT '{}',
                updated_at INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS bible_state (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                state_json TEXT NOT NULL DEFAULT '{}',
                updated_at INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS profiles (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                tier TEXT NOT NULL DEFAULT 'pro',
                state_json TEXT NOT NULL DEFAULT '{}',
                updated_at INTEGER NOT NULL DEFAULT 0
            );

            -- Triggers to keep FTS5 in sync with chunks table
            CREATE TRIGGER IF NOT EXISTS chunks_ai AFTER INSERT ON chunks BEGIN
                INSERT INTO chunks_fts(rowid, text, title_path, doc_title)
                VALUES (new.id, new.text, new.title_path, (SELECT title FROM documents WHERE id = new.doc_id));
            END;

            CREATE TRIGGER IF NOT EXISTS chunks_ad AFTER DELETE ON chunks BEGIN
                DELETE FROM chunks_fts WHERE rowid = old.id;
            END;

            CREATE TRIGGER IF NOT EXISTS chunks_ai_ja AFTER INSERT ON chunks
            WHEN new.text GLOB '*[一-龯ぁ-んァ-ヶ]*' OR new.title_path GLOB '*[一-龯ぁ-んァ-ヶ]*'
            BEGIN
                INSERT INTO chunks_fts_ja(rowid, text, title_path, doc_title)
                VALUES (new.id, new.text, new.title_path, (SELECT title FROM documents WHERE id = new.doc_id));
            END;

            CREATE TRIGGER IF NOT EXISTS chunks_ad_ja AFTER DELETE ON chunks BEGIN
                DELETE FROM chunks_fts_ja WHERE rowid = old.id;
            END;
            "#,
        )?;

        // Backfill Japanese trigram index once for pre-existing databases (CJK chunks only)
        let chunk_count: i64 = conn
            .query_row("SELECT COUNT(*) FROM chunks", [], |r| r.get(0))
            .unwrap_or(0);
        let ja_count: i64 = conn
            .query_row("SELECT COUNT(*) FROM chunks_fts_ja", [], |r| r.get(0))
            .unwrap_or(0);
        if chunk_count > 0 && ja_count == 0 {
            let _ = conn.execute(
                "INSERT INTO chunks_fts_ja(rowid, text, title_path, doc_title)
                 SELECT c.id, c.text, c.title_path, COALESCE(d.title, '')
                 FROM chunks c JOIN documents d ON c.doc_id = d.id
                 WHERE d.language = 'ja' OR c.text GLOB '*[一-龯ぁ-んァ-ヶ]*' OR c.title_path GLOB '*[一-龯ぁ-んァ-ヶ]*'",
                [],
            );
        }

        Ok(())
    }

    /// Auto-migrates orphaned legacy vault data from data/mazzaroth.db if needed
    fn auto_migrate_vault(&self, current_path: &Path) -> Result<()> {
        let node_count = self.count_nodes()?;
        if node_count == 0 {
            let legacy_path = Path::new("data/mazzaroth.db");
            if legacy_path.exists() && legacy_path != current_path {
                info!("Importing 1,097-node vault from data/mazzaroth.db");
                if let Ok(legacy_conn) = Connection::open(legacy_path) {
                    let mut stmt = legacy_conn.prepare("SELECT id, tier, label, content, tags, strength, activation, access_count, created_at, last_accessed, pos_x, pos_y, pos_z, vel_x, vel_y, vel_z FROM nodes")?;
                    let nodes_iter = stmt.query_map([], |row| {
                        Ok(MemoryNode {
                            id: row.get(0)?,
                            tier: row.get(1)?,
                            label: row.get(2)?,
                            content: row.get(3)?,
                            tags: serde_json::from_str(&row.get::<_, String>(4)?).unwrap_or_default(),
                            strength: row.get(5)?,
                            activation: row.get(6)?,
                            access_count: row.get(7)?,
                            created_at: row.get(8)?,
                            last_accessed: row.get(9)?,
                            pos_x: row.get(10)?,
                            pos_y: row.get(11)?,
                            pos_z: row.get(12)?,
                            vel_x: row.get(13)?,
                            vel_y: row.get(14)?,
                            vel_z: row.get(15)?,
                        })
                    })?;

                    for n in nodes_iter.filter_map(|r| r.ok()) {
                        let _ = self.insert_node(&n);
                    }

                    if let Ok(mut link_stmt) = legacy_conn.prepare("SELECT source_id, target_id, weight, relationship, created_at, last_reinforced FROM links") {
                        let links_iter = link_stmt.query_map([], |row| {
                            Ok(MemoryLink {
                                source_id: row.get(0)?,
                                target_id: row.get(1)?,
                                weight: row.get(2)?,
                                relationship: row.get(3)?,
                                created_at: row.get(4)?,
                                last_reinforced: row.get(5)?,
                            })
                        })?;
                        for l in links_iter.filter_map(|r| r.ok()) {
                            let _ = self.insert_link(&l);
                        }
                    }
                }
            }
        }
        Ok(())
    }

    /// Idempotent ingestion of document file
    pub fn ingest_file(&self, path: impl AsRef<Path>) -> Result<Option<String>> {
        let p = path.as_ref();
        let raw = std::fs::read_to_string(p)
            .with_context(|| format!("Failed to read file {}", p.display()))?;

        // 1. Compute SHA-256 hash for idempotency check
        let mut hasher = Sha256::new();
        hasher.update(raw.as_bytes());
        let hash = format!("{:x}", hasher.finalize());

        let mut conn = self.conn.lock().unwrap();

        // 2. Check if already ingested with identical hash
        let existing_hash: Option<String> = {
            let mut check_stmt = conn.prepare("SELECT file_hash FROM ingest_log WHERE file_path = ?1")?;
            check_stmt
                .query_row(params![p.to_string_lossy()], |row| row.get(0))
                .ok()
        };

        if let Some(h) = existing_hash {
            if h == hash {
                return Ok(None); // Skip idempotent re-ingestion
            }
        }

        // 3. Parse and validate provenance strictly
        let doc: ContentDocument = serde_json::from_str(&raw)
            .with_context(|| format!("Invalid JSON structure in {}", p.display()))?;

        doc.validate_provenance()
            .with_context(|| format!("Provenance validation failed for {}", p.display()))?;

        // 4. Ingest into documents, chunks, and log within a single transaction
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs() as i64;

        // RAII transaction: commits on success, rolls back automatically on any
        // error below (a dropped Transaction issues ROLLBACK), so a mid-ingest
        // failure can never leave this shared connection stuck in an open tx.
        let tx = conn.transaction()?;

        tx.execute(
            r#"
            INSERT OR REPLACE INTO documents (
                id, title, category, language, license, source, publisher, license_url, retrieved_date, notes, personal_use_only, raw_json
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
            "#,
            params![
                doc.id,
                doc.title,
                doc.category,
                doc.language,
                doc.provenance.license,
                doc.provenance.source,
                doc.provenance.publisher,
                doc.provenance.license_url,
                doc.provenance.retrieved_date,
                doc.provenance.notes,
                if doc.provenance.personal_use_only { 1 } else { 0 },
                raw
            ],
        )?;

        // Remove old chunks if replacing
        tx.execute("DELETE FROM chunks WHERE doc_id = ?1", params![doc.id])?;

        let chunks = doc.to_chunks();
        {
            let mut chunk_stmt = tx.prepare_cached(
                "INSERT INTO chunks (doc_id, section_id, title_path, text) VALUES (?1, ?2, ?3, ?4)"
            )?;
            for chunk in &chunks {
                chunk_stmt.execute(params![
                    chunk.doc_id,
                    chunk.section_id,
                    Self::sanitize_db_text(&chunk.title_path),
                    Self::sanitize_db_text(&chunk.text)
                ])?;
            }
        }

        tx.execute(
            r#"
            INSERT OR REPLACE INTO ingest_log (file_path, file_hash, doc_id, ingested_at, warnings)
            VALUES (?1, ?2, ?3, ?4, ?5)
            "#,
            params![p.to_string_lossy(), hash, doc.id, now, Option::<String>::None],
        )?;

        tx.commit()?;

        info!(doc_id = %doc.id, chunks = chunks.len(), "Ingested document successfully");
        Ok(Some(doc.id))
    }

    pub fn ingest_directory(&self, dir: impl AsRef<Path>) -> Result<usize> {
        let mut count = 0;
        let d = dir.as_ref();
        if !d.exists() {
            return Ok(0);
        }

        for entry in std::fs::read_dir(d)? {
            let entry = entry?;
            let path = entry.path();
            if path.is_file() && path.extension().is_some_and(|e| e == "json") {
                match self.ingest_file(&path) {
                    Ok(Some(_)) => count += 1,
                    Ok(None) => {},
                    Err(e) => warn!(path = ?path, error = %e, "Skipped invalid document during ingestion"),
                }
            }
        }

        Ok(count)
    }

    fn contains_cjk(text: &str) -> bool {
        text.chars().any(|c| {
            matches!(
                c,
                '\u{3040}'..='\u{30ff}' | '\u{4e00}'..='\u{9fff}' | '\u{ff66}'..='\u{ff9f}'
            )
        })
    }

    pub fn sanitize_db_text(s: &str) -> String {
        let mut out = String::with_capacity(s.len());
        for c in s.chars() {
            match c {
                '\u{f0b7}' | '\u{f0a7}' | '\u{f076}' | '\u{f0d8}' => out.push_str("• "),
                '\u{f0fc}' => out.push_str("✓ "),
                '\u{0000}'..='\u{0008}'
                | '\u{000b}'
                | '\u{000c}'
                | '\u{000e}'..='\u{001f}'
                | '\u{007f}'
                | '\u{fffd}'
                | '\u{e000}'..='\u{f8ff}' => {}
                _ => out.push(c),
            }
        }
        out
    }

    pub fn search(&self, query: &str, limit: usize) -> Result<Vec<SearchHit>> {
        self.search_by_categories_and_lang(query, &[], None, limit)
    }

    /// Searches chunks strictly within a single pinned document ("Tentacle Scope").
    pub fn search_in_document(
        &self,
        query: &str,
        doc_id: &str,
        limit: usize,
    ) -> Result<Vec<SearchHit>> {
        let conn = self.conn.lock().unwrap();
        let fts_table = if Self::contains_cjk(query) { "chunks_fts_ja" } else { "chunks_fts" };
        let clean: Vec<String> = query
            .split_whitespace()
            .map(|w| w.replace('"', ""))
            .filter(|w| !w.is_empty())
            .map(|w| if fts_table == "chunks_fts_ja" { format!("\"{}\"", w) } else { format!("\"{}\"*", w) })
            .collect();
        if clean.is_empty() {
            return Ok(Vec::new());
        }
        let fts_q = clean.join(" OR ");
        let sql = format!(
            r#"
            SELECT c.id, c.doc_id, d.title, d.category, d.license, d.retrieved_date,
                   c.section_id, c.title_path, c.text,
                   snippet({fts_table}, 0, '<b>', '</b>', '...', 24) as snippet,
                   bm25({fts_table}, 1.0, 8.0, 5.0) as rank
            FROM {fts_table}
            JOIN chunks c ON {fts_table}.rowid = c.id
            JOIN documents d ON c.doc_id = d.id
            WHERE {fts_table} MATCH ?1 AND c.doc_id = ?2
            ORDER BY rank
            LIMIT ?3
            "#
        );
        let mut stmt = conn.prepare(&sql)?;
        let rows = stmt.query_map(params![fts_q, doc_id, limit as i64], |row| {
            Ok(SearchHit {
                chunk_id: row.get(0)?,
                doc_id: row.get(1)?,
                doc_title: row.get(2)?,
                category: row.get(3)?,
                license: row.get(4)?,
                retrieved_date: row.get(5)?,
                section_id: row.get(6)?,
                title_path: row.get(7)?,
                text: row.get(8)?,
                snippet: row.get(9)?,
                rank: row.get(10)?,
            })
        })?;
        let mut hits = Vec::new();
        for r in rows {
            hits.push(r?);
        }
        Ok(hits)
    }

    /// Searches chunks via FTS5, optionally restricting to specific document categories.
    pub fn search_by_categories(
        &self,
        query: &str,
        categories: &[&str],
        limit: usize,
    ) -> Result<Vec<SearchHit>> {
        self.search_by_categories_and_lang(query, categories, None, limit)
    }

    /// Searches chunks via FTS5 (auto-routing CJK queries to the trigram index),
    /// optionally filtering by document categories and language.
    pub fn search_by_categories_and_lang(
        &self,
        query: &str,
        categories: &[&str],
        lang: Option<&str>,
        limit: usize,
    ) -> Result<Vec<SearchHit>> {
        let conn = self.conn.lock().unwrap();

        if Self::contains_cjk(query) {
            // Split on whitespace & common Japanese particles/punctuation for trigram matching
            let tokens: Vec<String> = query
                .split(|c: char| {
                    c.is_whitespace()
                        || matches!(
                            c,
                            '、' | '。' | '？' | '！' | '「' | '」' | '・' | '?' | '!' | ',' | '.' | 'は' | 'が' | 'を' | 'に' | 'の' | 'で' | 'と' | 'も' | 'か'
                        )
                })
                .map(|s| s.trim().replace('"', ""))
                .filter(|s| !s.is_empty())
                .collect();

            let mut tri_terms: Vec<String> = Vec::new();
            for t in &tokens {
                if t.chars().count() >= 3 {
                    tri_terms.push(format!("\"{}\"", t));
                }
                // Extract contiguous CJK-only runs >= 3 chars (e.g. "標高2000m以上" -> "煮沸時間")
                for sub in t.split(|c: char| !Self::contains_cjk(&c.to_string())) {
                    if sub.chars().count() >= 3 {
                        let q_sub = format!("\"{}\"", sub);
                        if !tri_terms.contains(&q_sub) {
                            tri_terms.push(q_sub);
                        }
                    } else if sub.chars().count() == 2 {
                        let q_sub = sub.to_string();
                        if !tri_terms.contains(&q_sub) {
                            tri_terms.push(q_sub);
                        }
                    }
                }
            }

            let fts_terms: Vec<String> = tri_terms
                .iter()
                .filter(|t| t.starts_with('"'))
                .cloned()
                .collect();
            if !fts_terms.is_empty() {
                let fts_q = fts_terms.join(" OR ");
                let hits = Self::execute_fts_query(&conn, "chunks_fts_ja", &fts_q, categories, lang, limit)?;
                if !hits.is_empty() {
                    return Ok(hits);
                }
            }

            // Fallback for 2-char CJK terms (e.g. "標高", "煮沸")
            for tok in tri_terms.iter().filter(|t| !t.starts_with('"')) {
                let hits = Self::execute_like_query(&conn, tok, categories, lang, limit)?;
                if !hits.is_empty() {
                    return Ok(hits);
                }
            }
            if let Some(tok) = tokens.iter().max_by_key(|t| t.chars().count()) {
                return Self::execute_like_query(&conn, tok, categories, lang, limit);
            }
            return Ok(Vec::new());
        }

        let terms: Vec<String> = query
            .split_whitespace()
            .filter(|w| {
                let lower = w.trim_matches(|c: char| !c.is_alphanumeric()).to_lowercase();
                ![
                    "what", "how", "why", "where", "when", "who", "which",
                    "is", "are", "was", "were", "be", "been", "being",
                    "the", "a", "an", "do", "does", "did", "can", "could", "would", "should", "will",
                    "in", "to", "for", "of", "and", "or", "on", "at", "by", "from", "with", "about",
                    "tell", "me", "my", "i", "we", "us", "you", "your", "please", "explain",
                    "this", "that", "these", "those", "have", "has", "had",
                    "just", "some", "any", "more", "give", "list", "show", "help", "need", "want", "know",
                    "something", "anything", "everything", "nothing", "thing", "things", "fun", "fact", "facts", "info", "information",
                ]
                .contains(&lower.as_str())
            })
            .map(|w| {
                let mut clean: String = w.chars().filter(|c| c.is_alphanumeric()).collect();
                if clean.len() > 4 && clean.ends_with('s') && !clean.ends_with("ss") && !clean.ends_with("us") && !clean.ends_with("is") {
                    clean.pop();
                }
                if clean.is_empty() { String::new() } else { format!("\"{}\"*", clean) }
            })
            .filter(|w| !w.is_empty())
            .collect();

        if terms.is_empty() {
            let fallback_terms: Vec<String> = query
                .split_whitespace()
                .map(|w| format!("\"{}\"*", w.replace('"', "")))
                .filter(|w| w != "\"\"*")
                .collect();
            if fallback_terms.is_empty() {
                return Ok(Vec::new());
            }
            return Self::execute_fts_query(&conn, "chunks_fts", &fallback_terms.join(" OR "), categories, lang, limit);
        }

        // Try strict AND query first for highest relevance
        let and_query = terms.join(" AND ");
        let hits = Self::execute_fts_query(&conn, "chunks_fts", &and_query, categories, lang, limit)?;
        if !hits.is_empty() || terms.len() <= 1 {
            return Ok(hits);
        }

        // Fallback to OR query if AND returns no results
        let or_query = terms.join(" OR ");
        Self::execute_fts_query(&conn, "chunks_fts", &or_query, categories, lang, limit)
    }

    fn execute_fts_query(
        conn: &Connection,
        fts_table: &str,
        fts_query: &str,
        categories: &[&str],
        lang: Option<&str>,
        limit: usize,
    ) -> Result<Vec<SearchHit>> {
        let mut params_vec: Vec<rusqlite::types::Value> = vec![
            rusqlite::types::Value::Text(fts_query.to_string()),
        ];

        let cat_clause = if categories.is_empty() {
            String::new()
        } else {
            let placeholders: Vec<String> = categories
                .iter()
                .map(|cat| {
                    params_vec.push(rusqlite::types::Value::Text((*cat).to_string()));
                    format!("?{}", params_vec.len())
                })
                .collect();
            format!("AND d.category IN ({})", placeholders.join(", "))
        };

        let lang_clause = if let Some(l) = lang {
            params_vec.push(rusqlite::types::Value::Text(l.to_string()));
            format!("AND d.language = ?{}", params_vec.len())
        } else {
            String::new()
        };

        let limit_idx = params_vec.len() + 1;
        params_vec.push(rusqlite::types::Value::Integer(limit as i64));

        let sql = format!(
            r#"
            SELECT 
                c.id, c.doc_id, d.title, d.category, d.license, d.retrieved_date,
                c.section_id, c.title_path, c.text,
                snippet({fts_table}, 0, '<b>', '</b>', '...', 24) as snippet,
                bm25({fts_table}, 1.0, 8.0, 5.0) as rank
            FROM {fts_table}
            JOIN chunks c ON {fts_table}.rowid = c.id
            JOIN documents d ON c.doc_id = d.id
            WHERE {fts_table} MATCH ?1 {cat_clause} {lang_clause}
            ORDER BY rank
            LIMIT ?{limit_idx}
            "#
        );

        let mut stmt = conn.prepare(&sql)?;
        let rows = stmt.query_map(rusqlite::params_from_iter(params_vec), |row| {
            Ok(SearchHit {
                chunk_id: row.get(0)?,
                doc_id: row.get(1)?,
                doc_title: row.get(2)?,
                category: row.get(3)?,
                license: row.get(4)?,
                retrieved_date: row.get(5)?,
                section_id: row.get(6)?,
                title_path: row.get(7)?,
                text: row.get(8)?,
                snippet: row.get(9)?,
                rank: row.get(10)?,
            })
        })?;

        let mut hits = Vec::new();
        for r in rows {
            hits.push(r?);
        }

        Ok(hits)
    }

    fn execute_like_query(
        conn: &Connection,
        term: &str,
        categories: &[&str],
        lang: Option<&str>,
        limit: usize,
    ) -> Result<Vec<SearchHit>> {
        let mut params_vec: Vec<rusqlite::types::Value> = vec![
            rusqlite::types::Value::Text(format!("%{}%", term)),
        ];
        let cat_clause = if categories.is_empty() {
            String::new()
        } else {
            let placeholders: Vec<String> = categories
                .iter()
                .map(|cat| {
                    params_vec.push(rusqlite::types::Value::Text((*cat).to_string()));
                    format!("?{}", params_vec.len())
                })
                .collect();
            format!("AND d.category IN ({})", placeholders.join(", "))
        };
        let lang_clause = if let Some(l) = lang {
            params_vec.push(rusqlite::types::Value::Text(l.to_string()));
            format!("AND d.language = ?{}", params_vec.len())
        } else {
            String::new()
        };
        let limit_idx = params_vec.len() + 1;
        params_vec.push(rusqlite::types::Value::Integer(limit as i64));

        let sql = format!(
            r#"
            SELECT c.id, c.doc_id, d.title, d.category, d.license, d.retrieved_date,
                   c.section_id, c.title_path, c.text
            FROM chunks c
            JOIN documents d ON c.doc_id = d.id
            WHERE c.text LIKE ?1 {cat_clause} {lang_clause}
            LIMIT ?{limit_idx}
            "#
        );

        let mut stmt = conn.prepare(&sql)?;
        let rows = stmt.query_map(rusqlite::params_from_iter(params_vec), |row| {
            let text: String = row.get(8)?;
            let snippet: String = text.chars().take(160).collect();
            Ok(SearchHit {
                chunk_id: row.get(0)?,
                doc_id: row.get(1)?,
                doc_title: row.get(2)?,
                category: row.get(3)?,
                license: row.get(4)?,
                retrieved_date: row.get(5)?,
                section_id: row.get(6)?,
                title_path: row.get(7)?,
                text,
                snippet,
                rank: 0.0,
            })
        })?;

        let mut hits = Vec::new();
        for r in rows {
            hits.push(r?);
        }
        Ok(hits)
    }

    pub fn list_documents(&self) -> Result<Vec<DocumentSummary>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, title, category, language, license, publisher, retrieved_date, personal_use_only FROM documents ORDER BY title",
        )?;

        let rows = stmt.query_map([], |row| {
            Ok(DocumentSummary {
                id: row.get(0)?,
                title: row.get(1)?,
                category: row.get(2)?,
                language: row.get(3)?,
                license: row.get(4)?,
                publisher: row.get(5)?,
                retrieved_date: row.get(6)?,
                personal_use_only: row.get::<_, i64>(7)? != 0,
            })
        })?;

        let mut docs = Vec::new();
        for r in rows {
            docs.push(r?);
        }
        Ok(docs)
    }

    pub fn get_document(&self, doc_id: &str) -> Result<Option<ContentDocument>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT raw_json FROM documents WHERE id = ?1")?;
        let raw: Option<String> = stmt.query_row(params![doc_id], |r| r.get(0)).ok();

        match raw {
            Some(json_str) => {
                let doc: ContentDocument = serde_json::from_str(&json_str)?;
                Ok(Some(doc))
            }
            None => Ok(None),
        }
    }

    pub fn list_categories(&self) -> Result<Vec<String>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT DISTINCT category FROM documents ORDER BY category")?;
        let rows = stmt.query_map([], |r| r.get(0))?;
        let mut cats = Vec::new();
        for r in rows {
            cats.push(r?);
        }
        Ok(cats)
    }

    pub fn count_documents(&self) -> Result<usize> {
        let conn = self.conn.lock().unwrap();
        let count: i64 = conn.query_row("SELECT count(*) FROM documents", [], |r| r.get(0))?;
        Ok(count as usize)
    }

    pub fn count_chunks(&self) -> Result<usize> {
        let conn = self.conn.lock().unwrap();
        let count: i64 = conn.query_row("SELECT count(*) FROM chunks", [], |r| r.get(0))?;
        Ok(count as usize)
    }

    pub fn insert_node(&self, node: &MemoryNode) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        let tags_json = serde_json::to_string(&node.tags).unwrap_or_else(|_| "[]".to_string());
        conn.execute(
            r#"
            INSERT OR REPLACE INTO nodes (
                id, tier, label, content, tags, strength, activation, access_count,
                created_at, last_accessed, pos_x, pos_y, pos_z, vel_x, vel_y, vel_z
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)
            "#,
            params![
                node.id, node.tier, node.label, node.content, tags_json,
                node.strength, node.activation, node.access_count,
                node.created_at, node.last_accessed,
                node.pos_x, node.pos_y, node.pos_z,
                node.vel_x, node.vel_y, node.vel_z
            ],
        )?;
        Ok(())
    }

    pub fn insert_link(&self, link: &MemoryLink) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            r#"
            INSERT OR REPLACE INTO links (source_id, target_id, weight, relationship, created_at, last_reinforced)
            VALUES (?1, ?2, ?3, ?4, ?5, ?6)
            "#,
            params![link.source_id, link.target_id, link.weight, link.relationship, link.created_at, link.last_reinforced],
        )?;
        Ok(())
    }

    pub fn list_nodes(&self) -> Result<Vec<MemoryNode>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT id, tier, label, content, tags, strength, activation, access_count, created_at, last_accessed, pos_x, pos_y, pos_z, vel_x, vel_y, vel_z FROM nodes")?;
        let rows = stmt.query_map([], |row| {
            let tags_str: String = row.get(4)?;
            Ok(MemoryNode {
                id: row.get(0)?,
                tier: row.get(1)?,
                label: row.get(2)?,
                content: row.get(3)?,
                tags: serde_json::from_str(&tags_str).unwrap_or_default(),
                strength: row.get(5)?,
                activation: row.get(6)?,
                access_count: row.get(7)?,
                created_at: row.get(8)?,
                last_accessed: row.get(9)?,
                pos_x: row.get(10)?,
                pos_y: row.get(11)?,
                pos_z: row.get(12)?,
                vel_x: row.get(13)?,
                vel_y: row.get(14)?,
                vel_z: row.get(15)?,
            })
        })?;

        let mut nodes = Vec::new();
        for r in rows {
            nodes.push(r?);
        }
        Ok(nodes)
    }

    pub fn list_links(&self) -> Result<Vec<MemoryLink>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT source_id, target_id, weight, relationship, created_at, last_reinforced FROM links")?;
        let rows = stmt.query_map([], |row| {
            Ok(MemoryLink {
                source_id: row.get(0)?,
                target_id: row.get(1)?,
                weight: row.get(2)?,
                relationship: row.get(3)?,
                created_at: row.get(4)?,
                last_reinforced: row.get(5)?,
            })
        })?;

        let mut links = Vec::new();
        for r in rows {
            links.push(r?);
        }
        Ok(links)
    }

    pub fn count_nodes(&self) -> Result<usize> {
        let conn = self.conn.lock().unwrap();
        let count: i64 = conn.query_row("SELECT count(*) FROM nodes", [], |r| r.get(0))?;
        Ok(count as usize)
    }

    pub fn count_notes(&self) -> Result<usize> {
        let conn = self.conn.lock().unwrap();
        let count: i64 = conn.query_row("SELECT count(*) FROM notes", [], |r| r.get(0)).unwrap_or(0);
        Ok(count as usize)
    }

    pub fn count_links(&self) -> Result<usize> {
        let conn = self.conn.lock().unwrap();
        let count: i64 = conn.query_row("SELECT count(*) FROM node_links", [], |r| r.get(0)).unwrap_or(0);
        Ok(count as usize)
    }

    pub fn rebuild_index(&self) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute("INSERT INTO chunks_fts(chunks_fts) VALUES('rebuild')", [])?;
        conn.execute("VACUUM", [])?;
        Ok(())
    }

    pub fn check_integrity(&self) -> Result<bool> {
        let conn = self.conn.lock().unwrap();
        let result: String = conn.query_row("PRAGMA integrity_check", [], |r| r.get(0))?;
        Ok(result == "ok")
    }

    pub fn count_embedded_chunks(&self) -> Result<usize> {
        let conn = self.conn.lock().unwrap();
        let count: i64 = conn.query_row("SELECT count(*) FROM chunks_vec", [], |r| r.get(0))?;
        Ok(count as usize)
    }

    pub fn list_unembedded_chunks(&self, limit: usize) -> Result<Vec<(i64, String)>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT c.id, c.title_path || '\n' || c.text FROM chunks c LEFT JOIN chunks_vec v ON c.id = v.chunk_id WHERE v.chunk_id IS NULL LIMIT ?1",
        )?;
        let rows = stmt.query_map([limit as i64], |r| Ok((r.get(0)?, r.get(1)?)))?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn upsert_chunk_embeddings_batch(&self, items: &[(i64, &str, &[f32])]) -> Result<()> {
        let mut conn = self.conn.lock().unwrap();
        let tx = conn.transaction()?;
        {
            let mut stmt = tx.prepare(
                "INSERT OR REPLACE INTO chunks_vec (chunk_id, model, embedding) VALUES (?1, ?2, ?3)",
            )?;
            for (chunk_id, model, vec) in items {
                let norm: f32 = vec.iter().map(|x| x * x).sum::<f32>().sqrt().max(1e-9);
                let mut bytes = Vec::with_capacity(vec.len() * 4);
                for &v in *vec {
                    bytes.extend_from_slice(&(v / norm).to_le_bytes());
                }
                stmt.execute(params![chunk_id, model, bytes])?;
            }
        }
        tx.commit()?;
        Ok(())
    }

    pub fn search_semantic_by_categories(
        &self,
        query_vec: &[f32],
        categories: &[&str],
        lang: Option<&str>,
        limit: usize,
    ) -> Result<Vec<SearchHit>> {
        if query_vec.is_empty() {
            return Ok(Vec::new());
        }
        let q_norm: f32 = query_vec.iter().map(|x| x * x).sum::<f32>().sqrt().max(1e-9);
        let q_unit: Vec<f32> = query_vec.iter().map(|x| x / q_norm).collect();

        let conn = self.conn.lock().unwrap();
        let mut params_vec: Vec<rusqlite::types::Value> = Vec::new();
        let cat_clause = if categories.is_empty() {
            String::new()
        } else {
            let placeholders: Vec<String> = categories
                .iter()
                .map(|cat| {
                    params_vec.push(rusqlite::types::Value::Text((*cat).to_string()));
                    format!("?{}", params_vec.len())
                })
                .collect();
            format!("AND d.category IN ({})", placeholders.join(", "))
        };
        let lang_clause = if let Some(l) = lang {
            params_vec.push(rusqlite::types::Value::Text(l.to_string()));
            format!("AND d.language = ?{}", params_vec.len())
        } else {
            String::new()
        };

        let sql = format!(
            "SELECT v.chunk_id, v.embedding FROM chunks_vec v JOIN chunks c ON v.chunk_id = c.id JOIN documents d ON c.doc_id = d.id WHERE 1=1 {cat_clause} {lang_clause}"
        );
        let mut stmt = conn.prepare(&sql)?;
        let rows = stmt.query_map(rusqlite::params_from_iter(params_vec), |r| {
            let cid: i64 = r.get(0)?;
            let blob: Vec<u8> = r.get(1)?;
            Ok((cid, blob))
        })?;

        let mut scored: Vec<(i64, f32)> = Vec::new();
        for r in rows {
            if let Ok((cid, blob)) = r {
                if blob.len() == q_unit.len() * 4 {
                    let mut dot = 0.0f32;
                    for (i, qv) in q_unit.iter().enumerate() {
                        let b = [blob[i * 4], blob[i * 4 + 1], blob[i * 4 + 2], blob[i * 4 + 3]];
                        dot += qv * f32::from_le_bytes(b);
                    }
                    if dot > 0.25 {
                        scored.push((cid, dot));
                    }
                }
            }
        }
        scored.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal));
        scored.truncate(limit);

        let mut out = Vec::new();
        let mut fetch_stmt = conn.prepare(
            "SELECT c.id, c.doc_id, d.title, d.category, d.license, d.retrieved_date, c.section_id, c.title_path, c.text FROM chunks c JOIN documents d ON c.doc_id = d.id WHERE c.id = ?1",
        )?;
        for (cid, score) in scored {
            if let Ok(mut hit) = fetch_stmt.query_row([cid], |row| {
                let text: String = row.get(8)?;
                let snippet: String = text.chars().take(180).collect();
                Ok(SearchHit {
                    chunk_id: row.get(0)?,
                    doc_id: row.get(1)?,
                    doc_title: row.get(2)?,
                    category: row.get(3)?,
                    license: row.get(4)?,
                    retrieved_date: row.get(5)?,
                    section_id: row.get(6)?,
                    title_path: row.get(7)?,
                    text,
                    snippet,
                    rank: -(score as f64),
                })
            }) {
                hit.rank = -(score as f64);
                out.push(hit);
            }
        }
        Ok(out)
    }

    pub fn get_kids_progress(&self) -> Result<Option<String>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT state_json FROM kids_progress WHERE id = 1")?;
        let mut rows = stmt.query([])?;
        if let Some(row) = rows.next()? {
            let json_str: String = row.get(0)?;
            Ok(Some(json_str))
        } else {
            Ok(None)
        }
    }

    pub fn save_kids_progress(&self, state_json: &str) -> Result<()> {
        self.save_singleton_state("kids_progress", state_json)
    }

    pub fn get_habits_state(&self) -> Result<Option<String>> {
        self.get_singleton_state("habits_state")
    }

    pub fn save_habits_state(&self, state_json: &str) -> Result<()> {
        self.save_singleton_state("habits_state", state_json)
    }

    pub fn get_bible_state(&self) -> Result<Option<String>> {
        self.get_singleton_state("bible_state")
    }

    pub fn save_bible_state(&self, state_json: &str) -> Result<()> {
        self.save_singleton_state("bible_state", state_json)
    }

    fn get_singleton_state(&self, table: &str) -> Result<Option<String>> {
        let conn = self.conn.lock().unwrap();
        let sql = format!("SELECT state_json FROM {} WHERE id = 1", table);
        let mut stmt = conn.prepare(&sql)?;
        let mut rows = stmt.query([])?;
        if let Some(row) = rows.next()? {
            Ok(Some(row.get(0)?))
        } else {
            Ok(None)
        }
    }

    fn save_singleton_state(&self, table: &str, state_json: &str) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        let sql = format!(
            "INSERT INTO {} (id, state_json, updated_at) VALUES (1, ?1, unixepoch())
             ON CONFLICT(id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at",
            table
        );
        conn.execute(&sql, [state_json])?;
        Ok(())
    }

    pub fn get_datascience_stats(&self) -> Result<serde_json::Value> {
        let conn = self.conn.lock().unwrap();
        let mut cat_stmt = conn.prepare(
            "SELECT d.category, COUNT(DISTINCT d.id), COUNT(c.id)
             FROM documents d LEFT JOIN chunks c ON c.doc_id = d.id
             GROUP BY d.category ORDER BY COUNT(c.id) DESC",
        )?;
        let categories: Vec<serde_json::Value> = cat_stmt
            .query_map([], |r| {
                Ok(serde_json::json!({
                    "category": r.get::<_, String>(0)?,
                    "docs": r.get::<_, i64>(1)?,
                    "chunks": r.get::<_, i64>(2)?
                }))
            })?
            .filter_map(|r| r.ok())
            .collect();

        let mut lang_stmt = conn.prepare(
            "SELECT language, COUNT(*) FROM documents GROUP BY language ORDER BY COUNT(*) DESC LIMIT 12",
        )?;
        let languages: Vec<serde_json::Value> = lang_stmt
            .query_map([], |r| {
                Ok(serde_json::json!({
                    "language": r.get::<_, String>(0)?,
                    "docs": r.get::<_, i64>(1)?
                }))
            })?
            .filter_map(|r| r.ok())
            .collect();

        let total_docs: i64 = conn.query_row("SELECT COUNT(*) FROM documents", [], |r| r.get(0)).unwrap_or(0);
        let total_chunks: i64 = conn.query_row("SELECT COUNT(*) FROM chunks", [], |r| r.get(0)).unwrap_or(0);
        let total_nodes: i64 = conn.query_row("SELECT COUNT(*) FROM nodes", [], |r| r.get(0)).unwrap_or(0);
        let total_notes: i64 = conn.query_row("SELECT COUNT(*) FROM notes", [], |r| r.get(0)).unwrap_or(0);

        Ok(serde_json::json!({
            "total_docs": total_docs,
            "total_chunks": total_chunks,
            "total_nodes": total_nodes,
            "total_notes": total_notes,
            "categories": categories,
            "languages": languages
        }))
    }

    pub fn get_academy_pack(&self, doc_id: &str) -> Result<Option<String>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT pack_json FROM academy_packs WHERE doc_id = ?1")?;
        let mut rows = stmt.query([doc_id])?;
        if let Some(row) = rows.next()? {
            Ok(Some(row.get(0)?))
        } else {
            Ok(None)
        }
    }

    pub fn save_academy_pack(&self, doc_id: &str, pack_json: &str) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO academy_packs (doc_id, pack_json, updated_at) VALUES (?1, ?2, unixepoch())
             ON CONFLICT(doc_id) DO UPDATE SET pack_json = excluded.pack_json, updated_at = excluded.updated_at",
            params![doc_id, pack_json],
        )?;
        Ok(())
    }

    pub fn ingest_document_struct(&self, doc: &ContentDocument) -> Result<usize> {
        doc.validate_provenance()?;
        let raw = serde_json::to_string(doc)?;
        let mut conn = self.conn.lock().unwrap();
        let tx = conn.transaction()?;
        tx.execute(
            r#"
            INSERT OR REPLACE INTO documents (
                id, title, category, language, license, source, publisher, license_url, retrieved_date, notes, personal_use_only, raw_json
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
            "#,
            params![
                doc.id,
                Self::sanitize_db_text(&doc.title),
                doc.category,
                doc.language,
                doc.provenance.license,
                doc.provenance.source,
                doc.provenance.publisher,
                doc.provenance.license_url,
                doc.provenance.retrieved_date,
                doc.provenance.notes,
                if doc.provenance.personal_use_only { 1 } else { 0 },
                raw
            ],
        )?;
        tx.execute("DELETE FROM chunks WHERE doc_id = ?1", params![doc.id])?;
        let chunks = doc.to_chunks();
        {
            let mut chunk_stmt = tx.prepare_cached(
                "INSERT INTO chunks (doc_id, section_id, title_path, text) VALUES (?1, ?2, ?3, ?4)",
            )?;
            for chunk in &chunks {
                chunk_stmt.execute(params![
                    chunk.doc_id,
                    chunk.section_id,
                    Self::sanitize_db_text(&chunk.title_path),
                    Self::sanitize_db_text(&chunk.text)
                ])?;
            }
        }
        tx.commit()?;
        Ok(chunks.len())
    }

    pub fn list_academy_sources(&self) -> Result<Vec<serde_json::Value>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT d.id, d.title, d.category, d.language, COUNT(c.id) as chunk_count,
                    EXISTS(SELECT 1 FROM academy_packs p WHERE p.doc_id = d.id) as has_pack
             FROM documents d
             LEFT JOIN chunks c ON c.doc_id = d.id
             WHERE d.category IN ('academy', 'survival', 'astronomy', 'medical', 'herbal', 'flora-japan', 'pathfinders', 'youth')
             GROUP BY d.id
             HAVING chunk_count > 0
             ORDER BY CASE WHEN d.category = 'academy' THEN 0 ELSE 1 END, d.title ASC
             LIMIT 120",
        )?;
        let rows = stmt.query_map([], |r| {
            Ok(serde_json::json!({
                "id": r.get::<_, String>(0)?,
                "title": r.get::<_, String>(1)?,
                "category": r.get::<_, String>(2)?,
                "language": r.get::<_, String>(3)?,
                "chunks": r.get::<_, i64>(4)?,
                "has_pack": r.get::<_, i64>(5)? != 0
            }))
        })?;
        let mut out = Vec::new();
        for r in rows {
            if let Ok(v) = r {
                out.push(v);
            }
        }
        Ok(out)
    }

    pub fn load_all_embeddings(&self) -> Result<Vec<(i64, String, String, Vec<f32>)>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT v.chunk_id, d.category, d.language, v.embedding
             FROM chunks_vec v
             JOIN chunks c ON v.chunk_id = c.id
             JOIN documents d ON c.doc_id = d.id",
        )?;
        let rows = stmt.query_map([], |r| {
            let cid: i64 = r.get(0)?;
            let cat: String = r.get(1)?;
            let lang: String = r.get(2)?;
            let blob: Vec<u8> = r.get(3)?;
            let mut vec = Vec::with_capacity(blob.len() / 4);
            for chunk in blob.chunks_exact(4) {
                vec.push(f32::from_le_bytes([chunk[0], chunk[1], chunk[2], chunk[3]]));
            }
            Ok((cid, cat, lang, vec))
        })?;
        let mut out = Vec::new();
        for r in rows {
            if let Ok(item) = r {
                if !item.3.is_empty() {
                    out.push(item);
                }
            }
        }
        Ok(out)
    }

    pub fn fetch_hits_by_ids(&self, scored: &[(i64, f32)]) -> Result<Vec<SearchHit>> {
        let conn = self.conn.lock().unwrap();
        let mut out = Vec::new();
        let mut fetch_stmt = conn.prepare(
            "SELECT c.id, c.doc_id, d.title, d.category, d.license, d.retrieved_date, c.section_id, c.title_path, c.text
             FROM chunks c JOIN documents d ON c.doc_id = d.id WHERE c.id = ?1",
        )?;
        for (cid, score) in scored {
            if let Ok(mut hit) = fetch_stmt.query_row([cid], |row| {
                let text: String = row.get(8)?;
                let snippet: String = text.chars().take(180).collect();
                Ok(SearchHit {
                    chunk_id: row.get(0)?,
                    doc_id: row.get(1)?,
                    doc_title: row.get(2)?,
                    category: row.get(3)?,
                    license: row.get(4)?,
                    retrieved_date: row.get(5)?,
                    section_id: row.get(6)?,
                    title_path: row.get(7)?,
                    text,
                    snippet,
                    rank: -(*score as f64),
                })
            }) {
                hit.rank = -(*score as f64);
                out.push(hit);
            }
        }
        Ok(out)
    }

    pub fn attach_database_pack(&self, path: &str, alias: &str) -> Result<Vec<String>> {
        let safe_alias: String = alias
            .chars()
            .filter(|c| c.is_ascii_alphanumeric() || *c == '_')
            .take(32)
            .collect();
        if safe_alias.is_empty() || safe_alias == "main" || safe_alias == "temp" {
            anyhow::bail!("invalid pack alias");
        }
        let lower_path = path.to_ascii_lowercase();
        if path.contains("..")
            || !(lower_path.ends_with(".db")
                || lower_path.ends_with(".sqlite")
                || lower_path.ends_with(".sqlite3")
                || lower_path.ends_with(".mzpack"))
        {
            anyhow::bail!("Pack path must be a .db, .sqlite, or .mzpack file without path traversal");
        }
        let data_root = std::fs::canonicalize("data")
            .map_err(|_| anyhow::anyhow!("data/ directory not accessible"))?;
        let canon_target = std::fs::canonicalize(path)
            .map_err(|_| anyhow::anyhow!("Pack file does not exist"))?;
        if !canon_target.starts_with(&data_root) {
            anyhow::bail!("Security policy: attached database packs must reside inside data/");
        }
        let conn = self.conn.lock().unwrap();
        let sql = format!("ATTACH DATABASE ?1 AS \"{}\"", safe_alias);
        conn.execute(&sql, [canon_target.to_string_lossy().as_ref()])?;
        let mut stmt = conn.prepare("PRAGMA database_list")?;
        let names = stmt
            .query_map([], |r| r.get::<_, String>(1))?
            .filter_map(|r| r.ok())
            .collect();
        Ok(names)
    }

    pub fn list_attached_databases(&self) -> Result<Vec<String>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("PRAGMA database_list")?;
        let names = stmt
            .query_map([], |r| r.get::<_, String>(1))?
            .filter_map(|r| r.ok())
            .collect();
        Ok(names)
    }

    /// Strict read-only SQLite query runner (SELECT / WITH / PRAGMA / EXPLAIN only).
    pub fn query_readonly_sql(
        &self,
        sql: &str,
        max_rows: usize,
    ) -> Result<(Vec<String>, Vec<Vec<serde_json::Value>>)> {
        let trimmed = sql.trim().trim_end_matches(';').trim();
        if trimmed.is_empty() || trimmed.contains(';') {
            anyhow::bail!("Single read-only SQL statement required");
        }
        let upper = trimmed.to_uppercase();
        let allowed_start = upper.starts_with("SELECT ")
            || upper.starts_with("WITH ")
            || (upper.starts_with("PRAGMA ") && !upper.contains('='))
            || upper.starts_with("EXPLAIN ");
        let forbidden = [
            "INSERT ", "UPDATE ", "DELETE ", "DROP ", "ALTER ", "CREATE ",
            "REPLACE ", "ATTACH ", "DETACH ", "VACUUM", "REINDEX", "LOAD_EXTENSION",
        ];
        if !allowed_start || forbidden.iter().any(|kw| upper.contains(kw)) {
            anyhow::bail!("Only read-only SELECT / WITH / PRAGMA / EXPLAIN queries are permitted");
        }

        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(trimmed)?;
        let cols: Vec<String> = stmt.column_names().into_iter().map(|s| s.to_string()).collect();
        let col_count = cols.len();
        let mut rows_out = Vec::new();
        let mut rows = stmt.query([])?;
        while let Some(row) = rows.next()? {
            if rows_out.len() >= max_rows {
                break;
            }
            let mut vals = Vec::with_capacity(col_count);
            for i in 0..col_count {
                let v = match row.get_ref(i)? {
                    rusqlite::types::ValueRef::Null => serde_json::Value::Null,
                    rusqlite::types::ValueRef::Integer(n) => serde_json::json!(n),
                    rusqlite::types::ValueRef::Real(f) => serde_json::json!(f),
                    rusqlite::types::ValueRef::Text(t) => serde_json::json!(String::from_utf8_lossy(t)),
                    rusqlite::types::ValueRef::Blob(b) => serde_json::json!(format!("<blob {} bytes>", b.len())),
                };
                vals.push(v);
            }
            rows_out.push(vals);
        }
        Ok((cols, rows_out))
    }

    /// Cap SQLite cache to 4 MB and disable mmap for 2 GB RAM SBCs / older PCs.
    pub fn apply_low_ram_pragmas(&self) -> anyhow::Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute_batch("PRAGMA cache_size = -4000; PRAGMA mmap_size = 0; PRAGMA temp_store = FILE;")?;
        Ok(())
    }

    /// Run lightweight SQLite query-planner optimization.
    pub fn optimize_quiet(&self) -> anyhow::Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute_batch("PRAGMA optimize;")?;
        Ok(())
    }

    pub fn list_profiles(&self) -> Result<Vec<serde_json::Value>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, name, tier, updated_at FROM profiles ORDER BY updated_at DESC, id ASC",
        )?;
        let rows = stmt
            .query_map([], |r| {
                Ok(serde_json::json!({
                    "id": r.get::<_, String>(0)?,
                    "name": r.get::<_, String>(1)?,
                    "tier": r.get::<_, String>(2)?,
                    "updated_at": r.get::<_, i64>(3)?,
                }))
            })?
            .filter_map(|r| r.ok())
            .collect();
        Ok(rows)
    }

    pub fn get_profile(&self, id: &str) -> Result<Option<serde_json::Value>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, name, tier, state_json, updated_at FROM profiles WHERE id = ?1",
        )?;
        let mut rows = stmt.query(params![id])?;
        if let Some(r) = rows.next()? {
            let state_raw: String = r.get(3)?;
            let state: serde_json::Value =
                serde_json::from_str(&state_raw).unwrap_or_else(|_| serde_json::json!({}));
            Ok(Some(serde_json::json!({
                "id": r.get::<_, String>(0)?,
                "name": r.get::<_, String>(1)?,
                "tier": r.get::<_, String>(2)?,
                "state": state,
                "updated_at": r.get::<_, i64>(4)?,
            })))
        } else {
            Ok(None)
        }
    }

    pub fn save_profile(
        &self,
        id: &str,
        name: &str,
        tier: &str,
        state_json: &str,
    ) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO profiles (id, name, tier, state_json, updated_at)
             VALUES (?1, ?2, ?3, ?4, unixepoch())
             ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                tier = excluded.tier,
                state_json = excluded.state_json,
                updated_at = excluded.updated_at",
            params![id, name, tier, state_json],
        )?;
        Ok(())
    }

    /// Run SQLite query-planner optimization and WAL checkpoint on graceful shutdown.
    pub fn run_pragma_optimize(&self) -> Result<()> {
        let conn = self.conn.lock().map_err(|_| anyhow::anyhow!("DB mutex poisoned"))?;
        conn.execute_batch("PRAGMA optimize; PRAGMA wal_checkpoint(TRUNCATE);")?;
        Ok(())
    }
}
