# 04_json — Portable App-Ready Data

This is the primary data tier: compact UTF-8 JSON that the program can load
directly, diff, and ship. Total currently ~73 MB.

| Folder | Contents | Entry point |
| --- | --- | --- |
| `bible/` | 66 books with word-level morphology + Strong's lexicon | `index.json` |
| `astronomy/` | 119,626 HYG stars sorted by magnitude | `index.json` |
| `wikipedia/` | 136 curated articles in 6 topics | `index.json` |
| `gutenberg/` | 12 curated public-domain books | `index.json` |

Conventions:

- One JSON per document; one `index.json` per corpus.
- Every file includes `id`, `title`, `source`, `url`, `license`, `retrieved`.
- Text only, no images, no base64 blobs.
- Fetch scripts live next to the data and use curated lists, not full mirrors.

See `../../DATA_ORGANIZATION.md` (section 4) for exact schemas.
