# Mazzaroth Offline Data — Organization & Integration Guide

This is the working guide for the offline data stack used by Mazzaroth.
It uses a **JSON-first** design: sources are collected once, converted to compact
plain-text JSON, and committed alongside small SQLite indexes. Large binary
archives (ZIM, PMTiles, GGUF) are **not** part of this data set.

Root:

```
/home/xander/Documents/portfolio/documentation/data/mazzaroth-data/
```

Target budget: **under 1 GB** of derived data, fully offline after acquisition.

---

## 1. Current status (2026-12-09)

| Corpus | Files | Contents | Size |
| --- | --- | --- | --- |
| `04_json/bible` | 68 | 66 books, 23,213 verses, word-level morphology, 8,674 Strong's entries | 39 MB |
| `04_json/astronomy` | 2 | 119,626 HYG stars (465 named) | 22 MB |
| `04_json/wikipedia` | 138 | 136 curated articles across 6 topics | 5.5 MB |
| `04_json/gutenberg` | 13 | 12 curated public-domain books | 6.8 MB |
| `02_structured_sqlite` | 3 DBs | Bible (FTS5), astronomy, habits schemas | 52 MB |
| `01_raw_archives` | — | morphhb, Strong's, HYG source files | 352 MB |
| **Total** | | | **~476 MB** |

The existing EGW archive stays at `../egw/` (188 MB, 122 PDFs + JSON) and is
referenced, not duplicated.

> **Bible note.** Mazzaroth already ships 66 languages of Bible text in
> `mazzaroth/galaxy/data/bibles/` (711 MB, plain verse text). The
> `04_json/bible` corpus here is therefore **not** another translation: its value
> is the word-level layer (lemma, Strong's number, morphology) and the lexicon,
> which the plain-text Bibles do not contain. Drop `books/` if you only want the
> lexical layer.

---

## 2. Principles

1. **JSON is the portable source of truth** for derived text.
2. **SQLite is an index**, not a second copy. It can be rebuilt from JSON/raw.
3. **Raw sources are immutable.** Once a file is in `01_raw_archives/`, never
   edit it; add a version instead.
4. **Tier 3 is disposable.** Embeddings and graph edges can be deleted and
   rebuilt at any time.
5. **Licenses travel with the data.** Every file records source URL, retrieval
   date, license, and checksum (in `MANIFEST.csv` or in the JSON itself).
6. **Do not duplicate what Mazzaroth already has.** Bible translations, EGW
   content, and Pathfinder honors already live in the program; link to them.
7. **No giant binaries.** No 50 GB Wikipedia dump, no planetary PMTiles, no
   model weights in this tree.

Data flow:

```
00_inbox  →  verify + checksum  →  01_raw_archives
                                      │
                     ┌────────────────┴────────────────┐
                     ▼                                 ▼
             02_structured_sqlite              04_json (portable)
             (relational + FTS5)               (app/codebase input)
                     │                                 │
                     └────────────────┬────────────────┘
                                      ▼
                             03_vector_graph
                             (chunks + edges, rebuildable)
```

---

## 3. Directory layout

```
mazzaroth-data/
├── 00_inbox/                     # downloads and quarantine; never queried
├── 01_raw_archives/              # immutable originals used to rebuild JSON/SQLite
│   ├── kiwix/                    # PLACEHOLDER — optional, not used by default
│   ├── maps/                     # PLACEHOLDER — optional, not used by default
│   ├── models/                   # PLACEHOLDER — optional, not used by default
│   ├── astronomy/
│   │   ├── hyg/                  # HYG Database v4.1 + older releases
│   │   └── horizons/             # raw JPL Horizons API responses
│   └── text/
│       ├── bible/                # morphhb (WLC) + Strong's dictionaries
│       ├── gutenberg/            # reserved for raw downloads (JSON is used)
│       └── egw/                  # reserved; actual EGW is at ../../egw/
├── 02_structured_sqlite/
│   ├── bible.sqlite              # verses, words, lexicon, FTS5
│   ├── astronomy.sqlite          # stars, ephemeris indices
│   ├── habits.sqlite             # tasks, checkins, streaks, XP
│   ├── schema/                   # bible.sql, astronomy.sql, habits.sql
│   └── scripts/                  # builders + JSON exporters
├── 03_vector_graph/
│   ├── chunks.lance/             # LanceDB dataset target (currently empty)
│   ├── graph_edges.sqlite        # nodes/edges
│   └── graph_edges.sql
├── 04_json/                      # portable, app-ready data
│   ├── bible/
│   │   ├── index.json
│   │   ├── books/<osis>.json     # 66 files, verses + words
│   │   └── lexicon.json          # Strong's Hebrew/Greek
│   ├── astronomy/
│   │   ├── index.json
│   │   └── stars.json
│   ├── wikipedia/
│   │   ├── index.json
│   │   ├── topics.json
│   │   ├── fetch_curated_wikipedia.py
│   │   └── <topic>/<article>.json
│   └── gutenberg/
│       ├── index.json
│       ├── fetch_gutenberg.py
│       └── <book>.json
└── MANIFEST.csv                  # provenance/checksum log
```

### Tier responsibilities

| Content | Tier 1 | Tier 2 | Tier 3 | Tier 4 (JSON) |
| --- | --- | --- | --- | --- |
| Bible morphology + lexicon | morphhb/Strong's | `bible.sqlite` | optional | `04_json/bible` |
| Stars / ephemerides | HYG/Horizons | `astronomy.sqlite` | optional | `04_json/astronomy` |
| Wikipedia (curated) | — | optional FTS | optional chunks | `04_json/wikipedia` |
| Gutenberg (curated) | raw PG text | optional FTS | optional chunks | `04_json/gutenberg` |
| EGW / Pathfinder | existing repo | metadata only | chunk embeddings | not duplicated |
| User tasks/streaks | — | `habits.sqlite` | — | — |

---

## 4. JSON formats

All JSON is UTF-8, compact separators, no BOM. Every top-level file carries
`source`, `license`, and `retrieved` where applicable.

### 4.1 `04_json/bible/index.json`

```json
{
  "translation": {
    "id": "wlc",
    "title": "Westminster Leningrad Codex (OSHB)",
    "language": "he",
    "license": "CC BY 4.0",
    "source_url": "https://github.com/openscriptures/morphhb",
    "retrieved": "2026-12-09"
  },
  "books": [
    {"osis": "Gen", "name": "Genesis", "testament": "OT", "ordinal": 1,
     "verses": 1533, "file": "books/Gen.json"}
  ],
  "verses": 23213,
  "lexicon_entries": 8674,
  "files": {"lexicon": "lexicon.json"}
}
```

### 4.2 `04_json/bible/books/Gen.json`

```json
{
  "osis": "Gen", "name": "Genesis", "testament": "OT", "ordinal": 1,
  "verses": [
    {
      "chapter": 1, "verse": 1,
      "text": "בְּ/רֵאשִׁ֖ית בָּרָ֣א ...",
      "text_norm": "ב/ראשית ברא אלהים את ה/שמים ואת ה/ארץ",
      "words": [
        {"pos": 1, "surface": "בְּ/רֵאשִׁ֖ית", "lemma": "b/7225",
         "strongs": "7225", "morph": "HR/Ncfsa"}
      ]
    }
  ]
}
```

- `text` is the pointed Hebrew as published.
- `text_norm` strips combining marks (niqqud/cantillation) for search.
- `words[].strongs` is extracted from the morphhb `lemma` field.
- `book chapters` are implicit: group verses by `chapter`.

### 4.3 `04_json/bible/lexicon.json`

```json
[
  {"strongs": "H430", "language": "hebrew", "lemma": "אֱלֹהִים",
   "transliteration": "ʼĕlôhîym", "definition": "1) (plural) rulers, judges ..."}
]
```

### 4.4 `04_json/astronomy/stars.json`

```json
[
  {"id": "0", "name": "Sol", "hip": null, "hd": null, "hr": null,
   "ra_deg": 0.0, "dec_deg": 0.0, "distance_pc": 0.0,
   "mag": -26.7, "abs_mag": 4.85, "spectral": "G2V",
   "constellation": null}
]
```

- `ra_deg`/`dec_deg` in degrees (HYG stores RA in hours; converted ×15).
- `distance_pc` in parsecs; `mag`/`abs_mag` in magnitudes.
- Sorted by apparent magnitude (brightest first).
- `04_json/astronomy/index.json` holds source/license/counts.

### 4.5 `04_json/wikipedia/<topic>/<article>.json`

```json
{
  "id": "wp-en-astronomy",
  "title": "Astronomy",
  "requested_title": "Astronomy",
  "topic": "astronomy",
  "language": "en",
  "url": "https://en.wikipedia.org/wiki/Astronomy",
  "license": "CC BY-SA 4.0",
  "source": "Wikipedia",
  "retrieved": "2026-12-09",
  "text": "Astronomy is a natural science that studies ..."
}
```

`topics.json` is the editable list of categories and article titles. The fetch
script uses `action=raw` + `mwparserfromhell`, so no ZIM or API dump is needed.

### 4.6 `04_json/gutenberg/<book>.json`

```json
{
  "id": "gutenberg-78112",
  "gutenberg_id": 78112,
  "title": "Astronomy for beginners",
  "authors": ["Carrington, Hereward"],
  "subjects": ["Astronomy"],
  "language": "en",
  "url": "https://www.gutenberg.org/ebooks/78112",
  "license": "Public domain (US); Project Gutenberg",
  "retrieved": "2026-12-09",
  "text": "..."
}
```

Gutenberg header/footer are stripped; the body is kept as plain text.

---

## 5. Rebuilding the data

All builders read from `01_raw_archives` and write to `02_structured_sqlite` and
`04_json`. Run from the `mazzaroth-data/` root:

```bash
# Bible: morphhb + Strong's -> SQLite -> JSON
python3 02_structured_sqlite/scripts/build_bible.py
python3 02_structured_sqlite/scripts/export_bible_json.py

# Astronomy: HYG CSV -> SQLite -> JSON
python3 02_structured_sqlite/scripts/build_astronomy.py
python3 02_structured_sqlite/scripts/export_astronomy_json.py

# Curated reference text
python3 04_json/wikipedia/fetch_curated_wikipedia.py
python3 04_json/gutenberg/fetch_gutenberg.py
```

Schemas are in `02_structured_sqlite/schema/`; apply them with:

```bash
sqlite3 02_structured_sqlite/bible.sqlite    < 02_structured_sqlite/schema/bible.sql
sqlite3 02_structured_sqlite/astronomy.sqlite < 02_structured_sqlite/schema/astronomy.sql
sqlite3 02_structured_sqlite/habits.sqlite   < 02_structured_sqlite/schema/habits.sql
sqlite3 03_vector_graph/graph_edges.sqlite   < 03_vector_graph/graph_edges.sql
```

The Wikipedia and Gutenberg fetchers are curated: edit `topics.json` or
`CURATED_IDS` to change scope. They are polite (delay + retries) and never
download full mirrors.

---

## 6. Integrating with Mazzaroth

Mazzaroth already has a `ContentDocument` model and an ingestion pipeline
(`tools/ingest-bible.rs`, `content/`, `chunks`/`documents` tables). Treat the
JSON here as **source material** for that pipeline, not as a replacement.

### 6.1 Bible

- Do **not** ingest the 66 duplicated verse files if you already load
  `galaxy/data/bibles`. Use `books/*.json` only for the word-level fields.
- A minimal join key is `(osis, chapter, verse)`.
- Load `lexicon.json` into a dictionary keyed by `strongs` at startup; it is
  small enough (~5 MB) to hold in memory.
- For search, use `text_norm` (unpointed Hebrew) or the existing SQLite FTS5
  table built with `unicode61`.

Suggested Rust shape:

```rust
#[derive(serde::Deserialize)]
struct VerseWords { chapter: u16, verse: u16, words: Vec<Word> }
#[derive(serde::Deserialize)]
struct Word { pos: u16, surface: String, lemma: Option<String>,
              strongs: Option<String>, morph: Option<String> }
```

### 6.2 Astronomy

- Use `stars.json` directly for the Galaxy / star field; it is sorted by
  magnitude, so you can stop reading after N stars.
- Convert `ra_deg`/`dec_deg` to your renderer's coordinate system once at load.
- Join with `constellation/data/bright_stars.json` by HIP/HR where possible.

### 6.3 Wikipedia / Gutenberg

- These are plain text with `title`, `topic`, `url`, `license`. Wrap each into a
  `ContentDocument` with `source`, `license`, and `personal_use_only` as needed.
- Chunk at paragraph boundaries (300–800 tokens, 50–100 overlap), keep the
  title path in the chunk header, then embed into `03_vector_graph/chunks.lance`.
- Do not embed the whole corpus unless you intend to pay the index cost; a few
  thousand chunks is enough for a useful RAG layer.

### 6.4 SQLite

Open content databases explicitly; do not copy their tables into
`data/mazzaroth.db`:

```sql
ATTACH DATABASE '02_structured_sqlite/bible.sqlite' AS bible;
ATTACH DATABASE '02_structured_sqlite/astronomy.sqlite' AS astro;
```

Use `PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;` on every connection.

---

## 7. Provenance and checksums

`MANIFEST.csv` has one row per acquired source:

```csv
source,title,version,retrieved_utc,url,license,sha256,bytes,target_path,notes
```

Rules:

- Record the source URL, license, and retrieval date for every corpus.
- Generate checksums before promoting out of `00_inbox`:
  `sha256sum file > file.sha256 && sha256sum -c file.sha256`
- Keep the original filename in `target_path` even if the JSON uses a slug.
- For Wikipedia/Gutenberg, the per-file JSON already carries `url`, `license`,
  and `retrieved`; the manifest row can point at the directory.

---

## 8. Backup and refresh

**Back up:** `04_json/`, `02_structured_sqlite/`, `MANIFEST.csv`, and any
hand-edited `topics.json` / curated ID lists.

**Do not back up:** `01_raw_archives` (re-downloadable), `03_vector_graph`
(rebuildable).

Refresh cadence:

| Source | Cadence |
| --- | --- |
| Wikipedia curated set | when topics change, or yearly |
| Gutenberg curated set | when the reading list changes |
| HYG | on a new release (v4.x) |
| Horizons | generate on demand for the dates you need |
| Bible morphology/lexicon | on a new morphhb/Strong's release |

Keep the previous version of a corpus until the new one is validated; JSON is
cheap to diff.

---

## 9. Off-grid data worth adding next

These are high-value, low-size additions that fit the same JSON-first pipeline.
Each can be a new `04_json/<name>/` folder with an `index.json`.

### Survival & practical skills

- **U.S. Army field manuals** (public domain): FM 21-76 Survival, FM 4-25.11
  First Aid, FM 3-05.70, TC 4-02.1. You already have a few in
  `content/pd-demo/`; expand the set.
- **FEMA / CDC / WHO handbooks** (mostly public domain or open): emergency
  preparedness, water treatment, sanitation, food safety.
- **Knots, navigation, and signalling**: International Guild of Knot Tyers
  material is copyrighted, but public-domain Navy/Scout manuals are not.
- **Plant and mushroom identification**: USDA PLANTS database, GBIF occurrences,
  and public-domain state extension guides. Include toxicity flags.
- **Weather**: NOAA/NWS public-domain guides and climate normals.
- **Radio**: FCC amateur radio rules, band plans, and public-domain antenna
  handbooks.

### Health & medicine

- **WHO Essential Medicines List** and **ICD-11** (open, attribution).
- **MedlinePlus / PubMed abstracts** via NCBI E-utilities (public domain
  abstracts; respect rate limits).
- **WikiMed** articles, same curated JSON approach as Wikipedia.
- **Poison control / snakebite / rabies** protocols from public-health agencies.

### Agriculture & food

- **USDA plants, hardiness zones, and extension guides**.
- **Seed-saving and food-preservation** public-domain manuals.
- **FAO / CGIAR** open agricultural datasets (crop calendars, yields).
- **Nutrition**: USDA FoodData Central (public domain), which pairs well with
  the nutrition books already here.

### Astronomy & navigation

- **IAU constellation boundaries** (already in `constellation/data/`).
- **Minor Planet Center / JPL Small-Body Database** extracts for comets and
  asteroids.
- **Sunrise/sunset and moon-phase algorithms** — tiny, no data needed, but a
  `04_json/astronomy/solar-terms.json` for your latitude is handy.
- **Historical eclipse/transit tables** from NASA (public domain).

### Engineering & repair

- **Public-domain engineering handbooks**: machining, welding, electrical,
  plumbing, carpentry.
- **iFixit guides**: license is CC BY-NC-SA (personal use); extract only the
  guides you need to JSON, never the full ZIM.
- **NIST / IEEE public standards summaries** (check license).
- **Solar / battery / inverter sizing calculators** as JSON parameter tables.

### Reference & education

- **Project Gutenberg expansions**: mathematics, medicine, engineering,
  natural history, and languages. Keep a curated list.
- **Wiktionary / Wikibooks** curated extracts for vocabulary and how-to.
- **Public-domain maps**: Natural Earth (public domain) as GeoJSON, instead of
  multi-GB PMTiles. Country/region boundaries, rivers, and terrain shading at
  low resolution are small.
- **World fact data**: CIA World Factbook (public domain) as JSON per country.
- **Time zones, holidays, currencies**: IANA tzdata, Unicode CLDR.

### Safety, law, and community

- **Local emergency plans, shelter locations, water sources** (your own data).
- **Off-grid legal basics**: land use, water rights, fire restrictions (local).
- **First-aid and emergency contact cards** per region.
- **Community rosters / skills inventory** for a mutual-aid network.

### Format guidance for new sources

- One folder per source, one `index.json` per folder, one JSON per document.
- Always include `id`, `title`, `source`, `url`, `license`, `retrieved`.
- Store text only; no images unless the image is essential (then keep it small
  and reference it by relative path).
- Prefer per-record JSON over one giant file so the app can stream and the
  corpus can be diffed.

---

## 10. Quick checklist

- [x] `mazzaroth-data/` tree exists
- [x] `MANIFEST.csv` created
- [x] Bible morphology + lexicon JSON + SQLite
- [x] Astronomy stars JSON + SQLite
- [x] Curated Wikipedia JSON (136 articles)
- [x] Curated Gutenberg JSON (12 books)
- [x] `habits.sqlite` schema created
- [ ] Tier 3 vector index built (empty by design for now)
- [ ] Offline smoke test: JSON load, Bible FTS, star lookup
- [ ] Decide whether to keep or drop the duplicated Bible verse text
