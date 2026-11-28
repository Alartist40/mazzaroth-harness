use librarian_core::{LibrarianConfig, LibrarianDb, ScriptureReader};
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::RwLock;

#[derive(Clone)]
pub struct ServerState {
    pub db: LibrarianDb,
    pub scripture: ScriptureReader,
    pub config: LibrarianConfig,
    pub dev_ui_dir: Option<PathBuf>,
    pub galaxy_cache: Arc<RwLock<Option<crate::routes::galaxy::GalaxyGraphResponse>>>,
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
        }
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
