# 02_structured_sqlite — Fast Relational + FTS5

Small, rebuildable databases derived from `01_raw_archives`. JSON in `04_json/`
is the portable copy; these databases are for fast lookup.

| File | Contents | Built by |
| --- | --- | --- |
| `bible.sqlite` | translations, books, verses (+ `text_norm`), words, Strong's lexicon, `verses_fts` | `scripts/build_bible.py` |
| `astronomy.sqlite` | stars, constellations, ephemeris indices | `scripts/build_astronomy.py` |
| `habits.sqlite` | tasks, checkins, streaks, XP events | schema only |

Schemas live in `schema/`. Rebuild:

```bash
sqlite3 bible.sqlite     < schema/bible.sql
sqlite3 astronomy.sqlite < schema/astronomy.sql
sqlite3 habits.sqlite    < schema/habits.sql
```

Rules:

- WAL mode, foreign keys on.
- No ZIM/PMTiles/GGUF content.
- Open with `ATTACH DATABASE` from Mazzaroth instead of copying tables into
  `data/mazzaroth.db`.
- `bible.sqlite` duplicates verse text that Mazzaroth already ships in 66
  languages; it is kept for the word-level morphology/Strong's layer and FTS.
