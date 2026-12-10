# 03_vector_graph — Chunks and Graph Edges

Rebuildable semantic layer. Only text you want in the Galaxy / Librarian / RAG
belongs here.

Expected:

- `chunks.lance/` — LanceDB dataset with `chunk_id`, `doc_id`, `section_id`,
  `title_path`, `text`, `vector`, `category`, `license`, `personal_use_only`,
  `source_tier`.
- `graph_edges.sqlite` — nodes/edges for similarity, citation, and containment.

DDL and chunking guidance are in `../DATA_ORGANIZATION.md` (section 6).

Rules:

- Never store PDFs, ZIMs, PMTiles, or model weights here.
- Keep license/provenance on every chunk.
- Back up only if rebuilding is too expensive; otherwise treat as disposable.
- Rebuild from Tier 1/2 whenever chunking or embedding model changes.
