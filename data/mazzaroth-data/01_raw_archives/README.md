# 01_raw_archives — Immutable Source Files

Originals used to rebuild `02_structured_sqlite/` and `04_json/`. Do not edit
files here; add a version instead.

| Folder | Content | Status |
| --- | --- | --- |
| `astronomy/hyg/` | HYG stellar catalog v4.1 | active |
| `astronomy/horizons/` | raw JPL Horizons responses | active |
| `text/bible/` | morphhb (WLC) + Strong's dictionaries | active |
| `text/gutenberg/` | reserved for raw Gutenberg downloads | reserved |
| `text/egw/` | reserved; real archive is at `../../../egw/` | reserved |
| `kiwix/` | ZIM archives | optional placeholder |
| `maps/` | PMTiles | optional placeholder |
| `models/` | GGUF models | optional placeholder |

The placeholder folders are intentionally empty. If you later decide to add a
large archive, record it in `../MANIFEST.csv` before use. By default this data
set stays JSON-first and under 1 GB.
