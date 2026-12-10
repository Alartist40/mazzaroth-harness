# text/ — Text Corpora (source)

Originals that feed the JSON and SQLite tiers.

- `bible/` — morphhb (Westminster Leningrad Codex) and Strong's dictionaries.
  Only the morphology/lexicon layer; Mazzaroth already ships 66 Bible languages.
- `gutenberg/` — reserved for raw downloads. The curated JSON is in
  `../../../04_json/gutenberg/`.
- `egw/` — reserved. The real EGW archive is at `documentation/data/egw/`.

Keep originals untouched. Derived data goes to `../../02_structured_sqlite/` or
`../../04_json/`. See `../../DATA_ORGANIZATION.md`.
