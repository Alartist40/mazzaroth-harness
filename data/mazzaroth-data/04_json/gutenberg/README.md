# 04_json/gutenberg — Curated Public-Domain Books

12 hand-picked books, fixed IDs in `fetch_gutenberg.py`, metadata from Gutendex,
text from the official Gutenberg files. Gutenberg header/footer are stripped.

- `index.json` — titles, authors, IDs, character counts.
- `<slug>.json` — one book each with `text` and metadata.

Refresh:

```bash
python3 fetch_gutenberg.py
```

Edit `CURATED_IDS` to change the set. Do not mirror Gutenberg; download only
what you need. Public domain in the US — verify your local jurisdiction.
