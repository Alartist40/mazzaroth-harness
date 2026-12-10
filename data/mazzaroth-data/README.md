# Mazzaroth Data Root

JSON-first offline data for Mazzaroth. Full guide: `../DATA_ORGANIZATION.md`.

Layout:

- `00_inbox/` — downloads awaiting verification. Not queried.
- `01_raw_archives/` — immutable originals used to rebuild JSON/SQLite.
  `kiwix/`, `maps/`, `models/` are optional placeholders and are currently empty.
- `02_structured_sqlite/` — `bible.sqlite`, `astronomy.sqlite`, `habits.sqlite`,
  plus `schema/` and `scripts/`.
- `03_vector_graph/` — `chunks.lance/` + `graph_edges.sqlite` (rebuildable).
- `04_json/` — portable app-ready data: `bible/`, `astronomy/`, `wikipedia/`,
  `gutenberg/`.
- `MANIFEST.csv` — provenance and checksum log.

Principles: no giant binaries; JSON is the portable source of truth; SQLite is
an index; never duplicate what the Mazzaroth program already ships (Bible
translations, EGW, Pathfinder honors).
