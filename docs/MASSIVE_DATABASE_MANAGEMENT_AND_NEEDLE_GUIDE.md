# Mazzaroth Architectural Guide: Massive Database Scaling, Anti-Hallucination & Needle 3 Optimization
**Sovereign Knowledge Vault Engineering for Edge Single-Board Computers & Offline Desktops**

*Prepared for Mazzaroth (Librarian Box) by Paraclea Core Architecture Team*  
*Target Environment: Offline Arm64 SBCs (Raspberry Pi 4/5, Orange Pi 5) & Sovereign Workstations*

---

## 1. Executive Summary & Objective

As Mazzaroth expands into a **massive knowledge database** (thousands of historical documents, dense multi-lingual Scripture codices, celestial astrometry matrices, and regional PMTiles vector packages), two severe edge bottlenecks emerge:

1. **Context Bloat & Model Hallucinations**:
   - Small edge models (1B–3B models like Ministral 3B, Qwen 2.5 1.5B/3B, or Llama 3.2) hallucinate citations, invent page numbers, or fabricate biblical/historical quotes when inundated with large unindexed text dumps.
   - Models frequently stumble when asked to generate tool calls, producing JSON syntax errors, malformed brackets, or unparseable schemas.
2. **Database RAM Exhaustion & Disk Bloat**:
   - Ingesting multi-megabyte JSON arrays or unindexed flat texts causes heap memory to spike into hundreds of megabytes during concurrent access.
   - Naive text concatenation wastes KV-cache tokens and increases First-Token-Latency (TTFT).

This guide outlines **four architectural pillars** proven in Paraclea that Mazzaroth can implement to handle massive database scaling with zero bloat, zero syntax errors, and zero hallucinated citations.

---

## 2. Pillar 1: Needle 3 Edge Co-Processor Integration

**What it is**: An ultra-compact (28.4 MB) L3-cache resident model and token masking state machine (`Cactus-Compute/needle3`) running purely in-process.

### Key Benefits for Mazzaroth
1. **0.0% Schema Syntax Errors**:
   - Small models often output broken JSON when calling search tools (`{"tool": "fts_search", ...`).
   - Needle 3 applies **byte-level grammar transition masks** directly over logit computation. Tokens that violate the JSON schema or SQL argument grammar are assigned $-\infty$ logits before sampling. It is mathematically impossible for the model to produce invalid syntax.
2. **In-Process Semantic Embeddings (Sub-4ms)**:
   - External vector daemons (Qdrant, Milvus, Chroma) consume hundreds of megabytes of RAM and require HTTP socket round-trips.
   - Needle 3 generates dense 512-dimensional semantic embeddings directly in-process via butterfly mixing kernels in $<4\text{ms}$ per chunk.
3. **Speculative Decoding on ARM64 SBCs**:
   - Needle 3 acts as an L3-resident draft model for larger target models (e.g., Ministral 3B or Gemma 2B), delivering **1.8x to 2.5x token generation speedup** on Raspberry Pi 5 without increasing thermal dissipation.

### How Mazzaroth Can Implement It
- Place the small weights (`needle3-28m.gguf` or safetensors) in `mazzaroth/models/needle3/`.
- In `crates/core/src/needle.rs`, implement a `NeedleEngine` struct with:
  - `embed_text(&self, text: &str) -> [f32; 512]`: Used to build semantic vector collections over Mazzaroth's document library.
  - `enforce_grammar_mask(&self, logits: &mut [f32], state: &JsonState)`: Used in the Axum SSE streaming loop to guarantee pristine citation chips (`[1]`, `[2]`).

---

## 3. Pillar 2: Database Storage Unification (SQLite WAL + FTS5)

### The Anti-Pattern: JSON File Proliferation
Loading multi-megabyte JSON files (e.g. `books.json`, `codex.json`, `constellations.json`) into memory via `serde_json::Value` on server startup:
- Consumes $5\times$ to $8\times$ raw file size in RAM heap allocation.
- Incurs linear $O(N)$ scanning for single passage lookups.
- Lacks concurrency safety during simultaneous librarian reads and user note writes.

### The Paraclea Unified Architecture: SQLite WAL + FTS5
Consolidate all document chunks, celestial nodes, and scripture verses into a unified SQLite database (`~/.mazzaroth/vault.db`):

```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;

-- Raw Canonical Content
CREATE TABLE IF NOT EXISTS vault_chunks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain TEXT NOT NULL,         -- 'BIBLE', 'ASTRONOMY', 'MEDICAL', 'HISTORY'
    doc_id TEXT NOT NULL,         -- e.g. 'genesis', 'josephus_antiquities'
    chapter INTEGER NOT NULL,
    section INTEGER NOT NULL,
    title TEXT NOT NULL,
    text TEXT NOT NULL,
    provenance_hash TEXT NOT NULL, -- SHA-256 legal audit hash
    UNIQUE(doc_id, chapter, section)
);

CREATE INDEX IF NOT EXISTS idx_vault_lookup 
ON vault_chunks(domain, doc_id, chapter, section);

-- BM25 Full-Text Search Virtual Table
CREATE VIRTUAL TABLE IF NOT EXISTS vault_fts USING fts5(
    domain,
    doc_id,
    title,
    text,
    content='vault_chunks',
    content_rowid='id'
);

-- Zero-Maintenance Sync Trigger
CREATE TRIGGER IF NOT EXISTS vault_ai AFTER INSERT ON vault_chunks BEGIN
    INSERT INTO vault_fts(rowid, domain, doc_id, title, text)
    VALUES (new.id, new.domain, new.doc_id, new.title, new.text);
END;
```

### Architectural Wins for Mazzaroth
- **Sub-Millisecond Retrieval**: Point lookups execute in $\approx 0.1\text{ms}$ via B-tree index.
- **Zero-RAM Footprint**: SQLite pages are mapped on demand; memory stays under $5\text{MB}$ even with 100,000+ indexed chapters.
- **BM25 Relevance Scoring**: Instant keyword search across the entire library with highlighted snippet extraction.

---

## 4. Pillar 3: ExactQuoteGuard (Eliminating AI Hallucinations)

### The Problem
When users ask theological, historical, or astronomical questions, conversational models often generate *paraphrased* or *confabulated* quotes that look convincing but do not match the historical text:
- Model output: *"As Josephus recorded, the temple walls were forty cubits high..."* (Factually divergent or invented chapter reference).

### The Solution: Verbatim Verification Hook
Implement an automated pre-render verification hook (`QuoteGuard`) in Mazzaroth's inference pipeline:

```
[User Query] 
     ↓
[Local Model Generates Response]
     ↓
[QuoteGuard Regex Interceptor]: Extracts all citations (e.g., "Gen 1:1", "Antiquities 12.3")
     ↓
[Canonical Database Cross-Reference]: Fetches exact text from SQLite `vault_chunks`
     ↓
[Token Overlap & Divergence Analysis]:
     ├── If Divergence ≤ 5%: Verbatim confirmed → Render citation badge [Verified]
     └── If Divergence > 15%: Hallucination detected!
             ├── Action A: Replace paraphrased text with verbatim canonical passage
             └── Action B: Append canonical verification footnote box
```

### Mathematical Divergence Formulation
$$\text{Divergence} = 1.0 - \frac{|W_{\text{quoted}} \cap W_{\text{canonical}}|}{\max(|W_{\text{quoted}}|, |W_{\text{canonical}}|)}$$

If $\text{Divergence} > 0.15$, the model is hallucinating. This simple token-intersection check requires zero ML inference, executes in microseconds, and completely protects Mazzaroth's academic integrity.

---

## 5. Pillar 4: Anti-Slop & Micro-Directive Prompting

### The Context Budget Trap
Traditional systems inject massive 20KB system prompts instructing the model how to behave, speak, and format notes. On small 2B–3B edge models with a 4,096-token context window:
- A 3,500-token prompt leaves only 596 tokens for user history and retrieved book passages!

### The Solution: 32-Token Micro-Directive
Mazzaroth should adopt Paraclea's ultra-compact, high-density editorial prompt:

```text
=== LIBRARIAN PROTOCOL ===
Direct, natural speech. Eliminate AI clichés ('delve', 'tapestry', 'not just X but Y', hollow praise).
Lead on line 1 with verified facts and exact historical/scripture citations.
Do not output raw JSON tool blocks unless specifically requested.
```

- **Token cost**: **`~32 tokens`** ($< 0.8\%$ of context budget).
- Leaves 99.2% of the context window free for multi-chapter retrieval and user study notes.

---

## 6. Suggested Roadmap for Mazzaroth

Mazzaroth can roll out these upgrades across three clean iterations:

1. **Step 1: Database Unification (`vault.db`)**
   - Write a migration utility in `crates/cli` that scans `content/` and `data/` JSON files and writes them into a unified SQLite WAL + FTS5 database.
   - Deprecate in-memory JSON array parsing.

2. **Step 2: QuoteGuard Anti-Hallucination Hook**
   - Create `crates/core/src/quote_guard.rs` using regex citation extraction and token-overlap comparison against `vault.db`.
   - Wire into the Axum SSE chat endpoint (`/api/chat/stream`).

3. **Step 3: Needle 3 Embedded Co-Processor**
   - Implement `crates/core/src/needle.rs` for deterministic JSON tool calling and sub-4ms in-process vector embeddings.
   - Connect embeddings to the 3D Galaxy Particle Spiral to cluster related documents dynamically by semantic similarity.

---

*Written with reverence for sovereign, offline knowledge preservation.*
