# 04_json/wikipedia — Curated Articles

136 plain-text articles in 6 topics: astronomy, health, repair, theology,
survival, science.

- `topics.json` — editable `{topic: [article titles]}`.
- `index.json` — per-topic file lists, character counts, license.
- `<topic>/<slug>.json` — one article each (`title`, `url`, `license`, `text`).

Fetch/refresh (polite, uses `action=raw` + `mwparserfromhell`, no ZIM):

```bash
python3 fetch_curated_wikipedia.py
```

Add or remove titles in `topics.json` and rerun. Keep the set curated; the full
English Wikipedia is ~52 GB and intentionally excluded.
