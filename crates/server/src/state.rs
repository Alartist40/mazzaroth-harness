use librarian_core::{LibrarianConfig, LibrarianDb, ScriptureReader};
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::RwLock;

pub type EmbeddingMatrix = Vec<(i64, String, String, Vec<f32>)>;

#[derive(Clone)]
pub struct ServerState {
    pub db: LibrarianDb,
    pub scripture: ScriptureReader,
    pub config: LibrarianConfig,
    pub dev_ui_dir: Option<PathBuf>,
    pub galaxy_cache: Arc<RwLock<Option<crate::routes::galaxy::GalaxyGraphResponse>>>,
    pub vec_cache: Arc<RwLock<Option<Arc<EmbeddingMatrix>>>>,
}

impl ServerState {
    pub fn new(db: LibrarianDb, config: LibrarianConfig, dev_ui_dir: Option<PathBuf>) -> Self {
        let scripture = ScriptureReader::new(&config.bibles_dir);

        Self {
            db,
            scripture,
            config,
            dev_ui_dir,
            galaxy_cache: Arc::new(RwLock::new(None)),
            vec_cache: Arc::new(RwLock::new(None)),
        }
    }

    /// Warm up and search the pre-computed in-memory embedding matrix for <10ms hybrid recall
    pub async fn search_cached_vectors(
        &self,
        query_vec: &[f32],
        categories: &[&str],
        lang: Option<&str>,
        limit: usize,
    ) -> Vec<librarian_core::SearchHit> {
        let q_norm: f32 = query_vec.iter().map(|x| x * x).sum::<f32>().sqrt();
        if q_norm <= 1e-6 {
            return Vec::new();
        }
        let q_unit: Vec<f32> = query_vec.iter().map(|x| x / q_norm).collect();

        let matrix = {
            let guard = self.vec_cache.read().await;
            guard.clone()
        };
        let matrix = match matrix {
            Some(m) => m,
            None => {
                let loaded = Arc::new(self.db.load_all_embeddings().unwrap_or_default());
                let mut w = self.vec_cache.write().await;
                *w = Some(loaded.clone());
                loaded
            }
        };

        let mut scored: Vec<(i64, f32)> = Vec::new();
        for (cid, cat, l, emb) in matrix.iter() {
            if !categories.is_empty() && !categories.iter().any(|c| *c == cat.as_str()) {
                continue;
            }
            if let Some(req_l) = lang {
                if l != req_l {
                    continue;
                }
            }
            if emb.len() == q_unit.len() {
                let mut dot = 0.0f32;
                for (a, b) in q_unit.iter().zip(emb.iter()) {
                    dot += a * b;
                }
                if dot > 0.25 {
                    scored.push((*cid, dot));
                }
            }
        }
        scored.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal));
        scored.truncate(limit);
        self.db.fetch_hits_by_ids(&scored).unwrap_or_default()
    }

    /// Check if local LLM server (Ollama or OpenAI-compatible) is reachable
    pub async fn is_llm_reachable(&self) -> bool {
        if !self.config.profile.supports_llm() {
            return false;
        }

        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_millis(800))
            .build();

        if let Ok(c) = client {
            let url = format!("{}/api/tags", self.config.llm_endpoint.trim_end_matches('/'));
            if let Ok(resp) = c.get(&url).send().await {
                if resp.status().is_success() {
                    return true;
                }
            }

            let openai_url = format!("{}/v1/models", self.config.llm_endpoint.trim_end_matches('/'));
            if let Ok(resp) = c.get(&openai_url).send().await {
                if resp.status().is_success() {
                    return true;
                }
            }
        }

        false
    }
}
