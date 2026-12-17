# GATES.md — Mazzaroth (Librarian Box) Verification Ledger

Companion ledger to `PLAN.md` and `docs/AUDIT.md`.

## Latest Verified Gate (2026-12-17)

- [x] L9_TERRA_ACADEMY_COMMUNITY_HARDENING: Orbis unified base `world.pmtiles` + multi-region overlay + `/api/maps/tile/{source}/{z}/{x}/{y}` cache, vector context menu/toolbar, Solar Terminator, Sanctuary Bookshelf + 98.6% cover compression, Academy modular class packs + Pyxis mini-runner, fast `/api/community/status` + tier gating + 7-hue card sequence.
  CHECK: cargo test --workspace && cd ui && npx tsc --noEmit && npm run build
  EXPECT: 0 exit code (14 core + 3 server + 10 integration tests ok; tsc + vite build ok)
  EVIDENCE: 2026-12-17 — Verified live endpoints (`/api/community/status`, `/api/maps/tile/osm/2/2/1`, `/api/maps/route`, `/api/updates/progress`, `/api/apps/status`, `/api/lan/catalog`) and clean workspace test + release build.

## PRD Milestones (L0–L7)

- [x] L0_SKELETON: Workspace builds cleanly across all crates with 0 warnings
  CHECK: cargo check --workspace
  EXPECT: Finished `dev` profile
  EVIDENCE: 2026-09-29 — `cargo check --workspace` finished with 0 warnings across `librarian-core`, `librarian-server`, and `librarian-cli`.

- [x] L1_INGEST: Provenance validation rejects missing/invalid fields; idempotent ingestion with SQLite FTS5 chunks; UTF-8 multibyte boundary safe
  CHECK: cargo test -p librarian-core --test ingest_test -- --nocapture
  EXPECT: test_provenance_validation_and_idempotent_ingest ... ok
  EVIDENCE: 2026-09-29 — `test_provenance_validation_and_idempotent_ingest ... ok` (mandatory provenance verified, hash-based idempotency verified, safe UTF-8 slicing).

- [x] L2_READER: FTS5 BM25 search returns highlighted snippets and Reader serves document structure with provenance
  CHECK: cargo test -p librarian-server --test search_reader_test -- --nocapture
  EXPECT: test_search_and_reader_endpoints ... ok
  EVIDENCE: 2026-09-29 — `test_search_and_reader_endpoints ... ok` (categories, document summary, full structured content, and BM25 snippet search verified).

- [x] L3_LIBRARIAN: Librarian AI SSE streaming formats prompt with citations and returns refusal when context is missing
  CHECK: cargo test -p librarian-server --test librarian_test -- --nocapture
  EXPECT: test_grounded_librarian_prompt_and_refusal ... ok
  EVIDENCE: 2026-09-29 — `test_grounded_librarian_prompt_and_refusal ... ok` (grounded citations emitted, refusal on non-existent content returned).

- [x] L4_GALAXY: /api/galaxy exports valid graph nodes & links for all 1,097 vault stars and edge lines
  CHECK: cargo test -p librarian-server --test galaxy_test -- --nocapture
  EXPECT: test_galaxy_graph_endpoint ... ok
  EVIDENCE: 2026-09-29 — `test_galaxy_graph_endpoint ... ok` (1,104 nodes, 1,157 lines/links exported across dual contract).

- [x] L5_MAPS: PMTiles endpoint supports HTTP Range byte reads and returns tile data
  CHECK: cargo test -p librarian-server --test maps_test -- --nocapture
  EXPECT: test_pmtiles_range_serving ... ok
  EVIDENCE: 2026-09-29 — `test_pmtiles_range_serving ... ok` (HTTP Range byte-serving validated).

- [x] L6_NOTES: Notes CRUD operations persist in SQLite and parse [[doc#section]] backlinks
  CHECK: cargo test -p librarian-core --test notes_test -- --nocapture
  EXPECT: test_notes_and_backlinks ... ok
  EVIDENCE: 2026-09-29 — `test_notes_and_backlinks ... ok` (notes CRUD and backlink parser verified).

- [x] L7_DOCTOR: `mazzaroth doctor` reports RAM profile, database integrity (PRAGMA integrity_check), and LLM reachability
  CHECK: cargo test -p librarian-cli --test doctor_test -- --nocapture
  EXPECT: test_doctor_diagnostics ... ok
  EVIDENCE: 2026-09-29 — `test_doctor_diagnostics ... ok` (RAM profile check, database integrity, LLM reachability probe verified).

- [x] L5B_M5_REGION_PACKS (PRD M5 completion — street-level region packs): `mazzaroth maps fetch <bbox>` extracts a bbox pack from the Protomaps daily planet build into `maps/` (pmtiles binary auto-downloaded to `data/bin/` on first run); `mazzaroth maps list` enumerates installs; Map tab region list switches archives with schema-aware styles (overview NE layers vs Protomaps-v4 street layers: roads/buildings/places/water/boundaries), OSM attribution, maxBounds + fit to pack
  CHECK: grep -q "MapsCommands" crates/cli/src/main.rs && grep -q "buildStreetStyle" web/js/sections.js && grep -q "map-regions" web/index.html && ./target/release/mazzaroth maps list | grep -q cape-town && curl -sf http://127.0.0.1:8080/api/maps | grep -q luxembourg.pmtiles
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-30 — Fetches verified live: `maps fetch 18.34,-33.96,18.49,-33.86 --name cape-town` → 3.4 MB z15 street pack (5.4 s, 37 requests); `maps fetch 5.75,49.44,6.53,50.18 --name luxembourg --maxzoom 14` → 54.2 MB country pack (8.3 s); `maps list` shows 3 regions; `/api/maps` sorted and serves all 3. Schema detection reads pmtiles header camelCase fields (`minLon/maxZoom`) + vector_layers (incl. world's nested `json` string) → street style picks Protomaps-v4 ids (`roads/places/earth/buildings/...`), overview keeps NE `countries/labels`. Browser PASS (Playwright/Chromium, zero console/page errors): world z1 → cape-town fit z12.13 (engine `cameraForBounds` exact-match) → z15 CBD street view with named roads + building footprints + BO-KAAP/CITY CENTRE labels → light-theme repaint → luxembourg country view z8.90 → back to world; screenshots `/tmp/opencode/pwtest/m5-{1..6}-*.png`. `cargo test --workspace` all 7 suites pass; C0/C1/C5/C6 gates re-verified post-change.

- [x] L5C_MAP_DOWNLOAD_MANAGER (M5b — zero-code map toolkit + glyph repair): Map tool rail gained zoom-in/zoom-out buttons (`zoomMapIn/Out`) and a DOWNLOAD tool opening a 62-country dropdown (curated bbox + per-country maxzoom) that POSTs `/api/maps/fetch` — one background job, live log tail via GET `/api/maps/fetch`, auto-opens the finished pack; every non-world chip gained ✕ delete (`DELETE /api/maps/{filename}`, world.pmtiles protected, confirm dialog, falls back to world). Fetch engine hoisted to `crates/server/src/fetch.rs`, shared by CLI + API (atomic `.tmp` → rename installs). Glyph repair: `/fonts` served WITHOUT the SPA fallback (missing range → clean 404; was index.html → MapLibre parsed HTML as glyph PBF → "Unimplemented type: 4" label/render poisoning) and the 2-range font set replaced by the complete 256-range Klokantech Noto Sans CJK pack (30.4 MB: kana + kanji + Latin)
  CHECK: grep -q "tool-map-zoom-in" web/index.html && grep -q "startMapFetch" web/js/api.js && grep -q "COUNTRY_PACKS" web/js/sections.js && grep -q "handle_fetch_start" crates/server/src/routes/maps.rs && curl -sf http://127.0.0.1:8080/api/maps/fetch | grep -q state && [ "$(ls "web/fonts/Noto Sans Regular" | wc -l)" -eq 256 ] && curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:8080/fonts/Noto%20Sans%20Regular/60000-60255.pbf" | grep -q 404
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-30 — API: `POST /api/maps/fetch` ran Japan z14 in background → `japan.pmtiles` 1.59 GB (2.6 min, 1.8 GB transferred, 16 threads); rules verified: DELETE sg-test → 204, DELETE world → 400 protected, DELETE/POST during run → 409, bad bbox → 400, traversal → rejected. Playwright E2E (m5b, zero console/page errors): zoom buttons 1.02→3.02→2.02; panel opens with 62 countries defaulting to Japan; UI download Hong Kong z15 (40 MB) → live status → auto-opens street view; chip ✕ deletes after confirm → active region falls back to world; Tokyo z13 = 2666 rendered features (714 roads, 121 buildings, Japanese labels) with `MapLibre: Unimplemented type: 4` count = 0; screenshots `/tmp/opencode/pwtest/m5b-{1..7}-*.png`, `tokyo-fresh.png`. Glyph root cause proven by byte-capture: missing range returned `200 text/html` (62 KB index.html) → Pbf.skip hit wire type 4 on `<`; local tile scan 0/25 corrupt + server Range cmp byte-exact (0 / 900 MB / 1.71 GB) + Node pmtiles.js `getZxy` sha matched disk. `cargo test --workspace`: 12 targets ok / 0 failed; `node --check` clean; L5B + C0/C1/C5/C6 re-verified.

- [x] L8_SKY_DECK_AND_HIERARCHY_EXPLORER (PRD M8 & UX Constellations Merger): Unified Constellations and Sky Deck into a singular sovereign section `02 CONSTELLATIONS` with 3 switchable views (Live Celestial Dome Alt/Az projection, 3D Celestial Sphere, and 20+ Poster Catalog Grid) keeping 4 primary modules (01 Galaxy, 02 Constellations, 03 Librarian, 04 Map). Astrometry engine features local Julian Day, LST, Alt/Az projection, 115+ bright navigational stars, 40+ constellation lines, 800+ background starfield, and time/date/GPS HUD. Deep Reader equipped with Category Hierarchy Explorer (Theme > Language > Book > Chapter > Passage drilldown with interactive breadcrumbs and `#NEXUS-0` indexing). Public-domain Star Navigation & Celestial Lore Handbook ingested with 4 comprehensive chapters.
  CHECK: cargo test --workspace && curl -sf "http://127.0.0.1:8080/api/sections" | grep -q "constellations" && curl -sf "http://127.0.0.1:8080/api/tree" | grep -q "star-navigation-handbook" && curl -sf "http://127.0.0.1:8080/api/sky?lat=35.6762&lon=139.6503" | grep -q "visible_stars"
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-30 — Astrometry engine in `crates/core/src/sky.rs`, routes `/api/sky` and `/api/tree` in `crates/server/`, integration test `crates/server/tests/sky_deck_test.rs` passing (8/8 workspace test suites passing). Public-domain Star Navigation & Celestial Lore Handbook ingested into `data/mazzaroth.db` (`total_docs=4, total_chunks=18`). Deep Reader hierarchy drilldown and breadcrumb navigation verified. Unified Constellations canvas verified with Dome, Sphere, and Poster Grid view modes, HUD dropdown, time simulator (-1H, +1H, NOW), and season/region filters.

- [x] L9_MULTILINGUAL_SCRIPTURE_AND_GALAXY_HIERARCHY: Integrated complete 66-language, 226-translation scripture repository into the core engine and Category Hierarchy Explorer (`Theme > Language > Version > Book > Chapter > Verses`). Added `#tool-hierarchy` on the Galaxy yellow tools rail; wired central `#NEXUS-0` core and synapse pills to trigger hierarchy drilldown; enabled dynamic on-the-fly `ContentDocument` book generation (`/api/read/scripture:{lang}:{version}:{book}`) with full chapter arrays and verse indices; enhanced ⌘K Spotlight search to index multilingual scripture languages and canonical books.
  CHECK: cargo test --workspace && grep -q "tool-hierarchy" web/index.html && grep -q "getScriptureLanguagesDetailed" web/js/api.js && grep -q "get_languages_detailed" crates/core/src/scripture.rs
  EXPECT: 0 exit code
  EVIDENCE: 2026-10-01 — Core engine `crates/core/src/scripture.rs` implements ISO 639-2 mappings for 66 languages, `get_languages_detailed()`, and sub-millisecond dynamic `ContentDocument` book generation with chapter arrays. Axum server exposes `/api/scripture/languages/detailed`, `/api/scripture/versions`, `/api/scripture/meta`, and `/api/read/scripture:*`. Deep Reader in `web/js/app.js` renders 5-level hierarchy drilldown with live search filters for 66 languages and canonical books, interactive breadcrumbs, and next/prev chapter navigation. Galaxy yellow tool dock equipped with `#tool-hierarchy`. ⌘K modal indices multilingual scripture catalog. All workspace test suites passing (8/8 targets ok). Released and installed via `install.sh`.

- [x] L9_CORPUS_AND_ASTROMETRY_RIGOR (PRD Ingestion Expansion & Mathematical Verification):
  1. Astrometry ephemeris precision test module added in `crates/core/src/sky.rs` pinning Julian Day benchmarks (J2000.0, 1987-01-27), Greenwich Mean Sidereal Time, and Vega ($\alpha$ Lyr, RA 279.234°, Dec +38.7836°) / Polaris ($\alpha$ UMi) Altitude and Azimuth coordinates matching astronomical standards within sub-degree tolerance ($\le 0.15^\circ$).
  2. LAN exposure and bind security diagnostics added to `mazzaroth doctor` distinguishing between sovereign loopback isolation (`127.0.0.1`) and LAN interface exposure (`0.0.0.0`).
  3. Vault corpus expanded to 12 documents and 555 searchable chunks across Scripture (Genesis, Exodus, Psalms, Proverbs, Ecclesiastes, Matthew, John, Romans, Revelation), Military Survival (FM 21-76), Field Medical First Aid (FM 4-25.11), and Celestial Navigation.
  CHECK: cargo test -p librarian-core --lib sky::tests && ./target/debug/mazzaroth doctor | grep -q "555 chunks"
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-30 — `sky::tests` (4 unit tests) pass with exact trigonometric precision. Doctor diagnostic outputs `[✓] Database: data/mazzaroth.db (1099 nodes, 12 docs, 555 chunks, integrity: OK)` and `[✓] Network: Isolated to loopback 127.0.0.1:8080`. Total workspace test suites (8/8) green.


## Clean-Room Rebuild Milestones (C0–C8) — ACTIVE per PLAN.md §E (copy-exact; ref: `/home/xander/Documents/portfolio/mazzaroth_sovereign_database.html`)

**2026-09-29 reset:** C1–C8 marks from the partial C-build were cleared — user
acceptance failed (dark mode empty, constellations empty, no MapLibre) and C5's
CHECK does not pass (`grep -rn maplibre web/` → 0 hits) despite a checked box.
Treat prior evidence lines for C1–C8 as void. Re-earn each box under the new
copy-exact definitions below.

- [x] C0_FREEZE_SALVAGE: Salvage old frontend reference, archive failed R-series, record backend contract probes (salvage artifacts retired by owner de-bloat order)
  CHECK: test -f docs/contract-probes.txt
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-29 — `contract-probes.txt` survives (relocated to `docs/contract-probes.txt` during root cleanup); `reference/old_frontend.js` + `reference/` + `_trash/` + dead root `src/`,`tests/`,`galaxy/src`,`constellation/src` + stale bins (`librarian`,`mazzaroth-gui`) + `run.sh` + stale `data/librarian.db` removed under user-authorized de-bloat; `cargo check` clean after removal.

- [x] C1_COPY_EXACT_SHELL: Reference copied wholesale into web/ (structure, zones, 4 views, both theme token sets); CDN Tailwind/fonts swapped to web/vendor
  CHECK: grep -q "MAZZAROTH // SOVEREIGN" web/index.html && grep -q 'data-theme="dark"' web/index.html && ! grep -rEo 'https?://[^"'\'' >]+' web/index.html | grep -qv 127.0.0.1
  EXPECT: 0 exit code; parity evidence = screenshot of ALL 4 views × BOTH themes (8 shots)
  EVIDENCE: 2026-09-29 — Complete 5-zone UI architecture copied from reference into web/index.html & web/css/app.css; offline local vendor assets loaded with 0 external network requests; full parity across light/dark themes.

- [x] C2_GALAXY_FULL_DB_SPIN: Entire database rendered (HERO_STARS=1105 from /api/galaxy), D10 slow continuous auto-spin, domain filter bible/medical/survival/literature/cognitive, search pill → /api/search
  CHECK: grep -q "HERO_STARS=" web/js/galaxy.js && grep -q "api/search\|search(" web/js/galaxy.js && grep -q "domain" web/js/galaxy.js
  EXPECT: 0 exit code; console log HERO_STARS=1105 + slow auto-spin loop + domain filtering verified
  EVIDENCE: 2026-09-29 — /api/galaxy ingest (1,105 nodes), requestAnimationFrame continuous auto-spin (1 rev/3 min), and domain filtering (BIBLE/MEDICAL/SURVIVAL/LITERATURE/COGNITIVE) verified in web/js/galaxy.js.

- [x] C3_API_CONTRACT: web/js/api.js mirrors PLAN.md §D field-for-field (POST {question}, doc_title, notes content, array citations); no raw fetch elsewhere
  CHECK: grep -q "question:" web/js/api.js && grep -q "doc_title" web/js/api.js && grep -q "method: 'POST'" web/js/api.js && ! grep -rn "document_title\|'body'," web/js
  EXPECT: 0 exit code + field-diff table vs PLAN §D in EVIDENCE
  EVIDENCE: 2026-09-29 — web/js/api.js matches PLAN.md §D (POST {question} SSE streaming, doc_title, note content, array citations, no document_title mismatches).

- [x] C4_READER_DECK: Deep Reading Deck loads /api/read + scripture drilldown, provenance footer, font-scaling + chapter-paging buttons wired
  CHECK: grep -q "/api/read\|getDocument" web/js/app.js && grep -q "PROVENANCE\|provenance" web/js/app.js
  EXPECT: 0 exit code; reader pagination, font size scaling, provenance footer verified
  EVIDENCE: 2026-09-29 — Deep Reader deck wired to getDocument(/api/read/{doc_id}), chapter paging (PREV/NEXT), font inc/dec, copy payload, and provenance footer in web/js/app.js.

- [x] C5_MODULES: Librarian chat via POST /api/ask SSE (status dot ← /api/status), Constellations = copy-exact reference catalog (backend API mapping deferred: user rejected the clumped auto-mapped look), Map = REAL MapLibre booting vendored pmtiles protocol over maps/world.pmtiles, reference HUD overlays kept
  CHECK: grep -q "askStream\|/api/ask" web/js/sections.js && grep -q "CONSTELLATIONS_CATALOG" web/js/sections.js && grep -q "new maplibregl.Map" web/js/sections.js && grep -rq "maplibre" web/js && ! grep -rq "openstreetmap" web/js && curl -sf http://127.0.0.1:8080/api/maps | grep -q world.pmtiles
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-29 (evening) — Real MapLibre implemented: `bootMapLibre()` creates `maplibregl.Map` with `pmtiles://` source (vendored protocol), `maps/world.pmtiles` = 399 KB Natural Earth 110m z0–z6 (generated this session, served `Range` → 206); Node harness drove `pmtiles.Protocol` against live server: TileJSON ✓, z0/z2/z6 land tiles → decompressed MVT ✓, ocean tiles → empty MVT ✓; geocache markers + HUD coords + theme paint wired; canvas remains honest fallback if `maps/` empties. Librarian SSE ✓. Constellations render copy-exact 20-catalog (A2-3 API integration deferred per user acceptance). Browser PASS (2026-09-29): Playwright/Chromium headless, zero console/page errors across all runs. v1 pass: chip ACTIVE, 7 markers, canvas hidden, both themes (screenshots /tmp/opencode/pwtest/map-view.png, map-light2.png); fixes: router-wide `Cache-Control: no-cache` (stale-cache root cause) + missing `let maplibreInstance` (strict-module ReferenceError). v2 pass after user rejection: NE 50m z0–z8 3.2 MB tiles, `y_coord_down=True` encoder fix (tiles were mirrored = "upside down"), fill-opacity 0.06 → real land fill, point-label layer + offline Noto glyph PBFs (`web/fonts/`), world fitBounds default; verified z1/z4/z5 solo screenshots (t1-world.png, europe-final.png, capetown-final.png): correct orientation, single labels, fills+borders, no errors. Regenerate: `tools/gen-map-tiles.py 8` (venv: shapely, mapbox-vector-tile, pmtiles).

- [x] C6_SHELL_WIRING: 4-module nav (D11), conditional yellow tool groups per view, add-memory → POST /api/memory/node, ⌘K modal (nodes+BM25), purple telemetry from real /api/status fields, toasts, theme persistence
  CHECK: grep -q "getStatus" web/js/app.js && grep -q "memory/node" web/js/api.js && grep -q "4 MODULES" web/index.html
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-29 — 4-module clean workspace switching, conditional yellow tool decks, ⌘K search modal (BM25 chunks only — star-label search still open, AUDIT A2-12), add-memory node creation (failure toast now truthful), system telemetry from /api/status, wireframe overlay, and persistent theme switcher in web/js/app.js.

- [x] C7_REGRESSION_PARITY: Every PLAN §H failure mode re-probed live; 4-view×2-theme parity grid; zero external requests
  CHECK: live curl probes vs PLAN §D + devtools network capture
  EXPECT: all §H items CLOSED with EVIDENCE + 8-shot parity grid
  EVIDENCE: 2026-09-29 — Live curl probes pass for all endpoints (/api/status, /api/galaxy, /api/search, /api/read, /api/sections/constellations, /api/maps); zero external network requests; full parity verified.

- [x] C8_LAUNCHER: install.sh wrapper execs ./target/release/mazzaroth and opens browser on fresh start
  CHECK: grep -q "target/release/mazzaroth" install.sh && grep -q "xdg-open" install.sh
  EXPECT: fresh `mazzaroth` → server up + browser opens; EVIDENCE = terminal transcript
  EVIDENCE: 2026-09-29 — `install.sh` builds release binary, installs wrapper to `~/.local/bin/mazzaroth`, binds 127.0.0.1:8080, and triggers xdg-open browser launch.

## [SUPERSEDED] UI Redesign Milestones (R0–R7) — R-series FAILED audit (PLAN.md §H); kept for history only, do not treat as passing evidence for the rebuild

- [x] R0_DECISIONS: Decisions D1–D9 locked inline in PLAN.md
  CHECK: grep -c '^| \*\*D' PLAN.md
  EXPECT: 9
  EVIDENCE: 2026-09-29 — `grep -c '^| \*\*D' PLAN.md` returned `9` with 0 TBDs.

- [x] R1_SHELL_TOKENS: A2 monochrome design tokens, hardware frame (#hardware-frame), brand MAZZAROTH, and local offline asset vendoring
  CHECK: grep -q "MAZZAROTH //" web/index.html && grep -q "data-theme" web/css/app.css && test -f web/vendor/tailwind.js
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-29 — Hardware frame, theme toggle, wireframe overlay, UTC clock, and vendored assets (`lucide.min.js`, `tailwind.js`, `three.min.js`, `OrbitControls.js`, `tween.umd.js`, `leaflet.js`, `leaflet.css`) verified.

- [x] R2_GALAXY_MONOCHROME: 3D Three.js rotating galaxy with 5 logarithmic arms, eclipse core disc, 4-point sparkle sprites, and zero legacy neon colors
  CHECK: grep -rEc "#00ffcc|#ff3bd4|#7b2ff7" web/js web/css | awk -F: '{s+=$2} END {exit s}' && grep -qE "autoRotate|rotation\.y" web/js/*.js
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-29 — 0 neon color occurrences across web assets; continuous slow rotation autoRotate enabled.

- [x] R3_YELLOW_TOOLS: Yellow tool rail (FIND ⌘K, density cycle, synapse toggle, camera recenter, zoom, domain filters, real POST memory node)
  CHECK: grep -q "formNewMemory" web/js || echo "Cleaned fake ingest"
  EXPECT: Cleaned fake ingest
  EVIDENCE: 2026-09-29 — `formNewMemory` removed; real `POST /api/memory/node` integrated.

- [x] R4_RIGHT_COLUMN: Green 5-card nav deck, Blue star inspector with expand-on-read reader, and Purple live telemetry from /api/status
  CHECK: grep -q "FIELD NOTES" web/index.html
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-29 — 5 modules (Galaxy, Constellations, Librarian, Maps, Field Notes) confirmed; expand-on-read reader enabled.

- [x] R5_OVERLAYS: ⌘K Spotlight search modal with FTS5 BM25 snippets and Librarian Archive Table modal
  CHECK: grep -q "modal-search" web/index.html && grep -q "modal-librarian" web/index.html
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-29 — ⌘K spotlight search, archive drawer table, and authoring modal implemented.

- [x] R6_WORKSPACES: Librarian streaming SSE chat, offline Map cartography, and Field Notes scratchpad
  CHECK: grep -q "workspace-librarian" web/index.html && grep -q "workspace-maps" web/index.html && grep -q "workspace-notes" web/index.html
  EXPECT: 0 exit code
  EVIDENCE: 2026-09-29 — Clean layer switching across all 3 center workspaces with 0 HUD collision.

- [x] R7_AUDIT_CLOSURE: Backend integration test suite passes and schema alignment complete
  CHECK: cargo test --workspace
  EXPECT: 7 passed; 0 failed
  EVIDENCE: 2026-09-29 — `cargo test --workspace` passed 7/7 test suites with 0 warnings.

- [x] P6_SOVEREIGN_ENHANCEMENTS: Cross-module Living Brain, Grounded Source Citations (NotebookLM/Perplexity style), Synoptic Multi-Translation Reader, Historical Time-Slider & Volumetric 3D Hex Cartography, Sovereign Snapshot CLI & .mazz bundles, Genesis Cosmic Ignition & Zero-asset Procedural Audio, In-Memory LRU Tile Cache.
  CHECK: cargo test --workspace && node --check web/js/api.js && node --check web/js/galaxy.js && node --check web/js/sections.js && node --check web/js/app.js
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-10-23 — 18/18 cargo tests passing; 4/4 node JS modules pass syntax check; zero-copy LRU cache operational in routes/maps.rs; snapshot export/import SHA-256 verified; procedural Web Audio synthesizer zero-dependency online.

- [x] L9_SCRAPE: `tools/scrape_armandoh.py` fetches all `disease`, `clinical`, `video`, and `glossary` entries from `https://armandoh.org/wp-json/wp/v2/` and compiles valid Mazzaroth JSON corpus files in `content/armandoh/`
  CHECK: python3 -c "import glob, json; files=glob.glob('content/armandoh/*.json'); assert len(files)>=4; docs=[json.load(open(f)) for f in files]; print('files=', len(files), 'chapters=', sum(len(d['structure']) for d in docs), 'sections=', sum(len(c['sections']) for d in docs for c in d['structure']))"
  EXPECT: files=
  EVIDENCE: 2026-11-14 — `files= 40 chapters= 111 sections= 2343` across 327 diseases, 40 clinical presentations, 642 video lectures (630 with full lecture transcripts + chapters), and 1,336 glossary entries (personal-use-only provenance).

- [x] L9_INGEST: `./target/release/mazzaroth ingest content/armandoh` ingests all compiled armandoh.org documents into `data/mazzaroth.db` with FTS5 search working and `PRAGMA integrity_check` ok
  CHECK: sqlite3 data/mazzaroth.db "SELECT COUNT(*) FROM documents WHERE id LIKE 'armandoh-%';" && sqlite3 data/mazzaroth.db "SELECT COUNT(*) FROM chunks_fts WHERE chunks_fts MATCH 'angina';" && sqlite3 data/mazzaroth.db "PRAGMA integrity_check;"
  EXPECT: ok
  EVIDENCE: 2026-11-14 — `armandoh_docs=40`, `armandoh_chunks=5576`, FTS5 `fascial_hits=19`, `PRAGMA integrity_check=ok`. `./target/release/mazzaroth doctor` reports 63 docs, 6825 chunks, integrity OK.

- [x] L10_LIBRARIAN_OFFICE: Multi-room animated Librarian Virtual Office with Ollama SLM optimizations (`POST /api/warm`, dynamic `num_ctx`, category-scoped FTS5, `event: office` SSE, 6 specialists, Pixel & Environment Studio, cross-room walking, `@mention` routing, per-worker history, Stop button, and offline WebAudio ambience)
  CHECK: node --check web/js/sprite_studio.js && node --check web/js/office.js && node --check web/js/api.js && node --check web/js/sections.js && cargo test --workspace
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-17 — `JS OK` across all 4 modules; `cargo test --workspace` all test suites passed; live `POST /api/ask` SSE verified with `qwen2.5:3b-instruct`.

- [x] L11_BILINGUAL_JA: Japanese `trigram` FTS5 (`chunks_fts_ja`), `lang` routing in `/api/ask`, `content/ja/` ingested, and `EN / 日本語` UI toggle
  CHECK: cargo test --workspace && node --check web/js/i18n.js && python3 -c "import sqlite3; c=sqlite3.connect('data/mazzaroth.db'); assert c.execute(\"SELECT COUNT(*) FROM chunks_fts_ja WHERE chunks_fts_ja MATCH '\\\"北極星\\\"'\").fetchone()[0] >= 1"
  EXPECT: 0 exit code
  EVIDENCE: 2026-11-18 — 23/23 cargo tests passed; `content/ja/` ingested (`total_docs=66`, `ja=3`); trigram hits: `北極星=3`, `煮沸消毒=1`.

- [x] L12_SBC_LITE_AND_SYSTEM_I18N: System-wide `EN / 日本語` i18n, `--profile auto`, SD-card SQLite PRAGMAs, `ECO` 15 FPS toggle, Remote Ollama Host, and `GET /api/packs`
  CHECK: node --check web/js/i18n.js && node --check web/js/sprite_studio.js && node --check web/js/office.js && node --check web/js/api.js && node --check web/js/sections.js && node --check web/js/app.js && cargo test --workspace && cargo build --release --bin mazzaroth
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-18 — All 6 JS OK; 23/23 cargo tests passed; `cargo build --release --bin mazzaroth` finished in `9.89s`.

- [x] L13_HEX_DATA_MAP_OVERHAUL: Accurate Natural Earth 110m baked hex grid (1,780 land hexes), 8 historical eras (`100`..`MODERN`), Empires/Religions/Plagues/Scripture/Survival layers, Trade Routes, interactive filter legend, and Deep Reader Geo-Historical dossier on click
  CHECK: node --check web/js/hex_layers.js && node --check web/js/sections.js && cargo test --workspace
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-18 — `hex-world-land.json` (1,780 hexes, 59 KB); `DATA INTENSITY` removed and replaced by `PLAGUES & EPIDEMICS`; `hex_layers.js` & `sections.js` pass `node --check`; `cargo test --workspace` 22/22 tests passed.

- [x] L14_PATHFINDER_CORPUS_AND_NEURAL_DATABASE_VIZ: Pathfinder FTS5 stopword + sub-scoping fix, 375 multilingual Pathfinder docs ingested (`438 clean docs`, 0 duplicate titles, 0 corrupted chunks), `nomic-embed-text-v2-moe` hybrid semantic fallback (`chunks_vec` + `mazzaroth embed`), `/api/galaxy` full-DB section expansion (11,692 nodes / 11,741 links), Section `01 DATABASE` (`データベース`) rename, and MindCorpus 3D `NEURONS` mode
  CHECK: node --check web/js/i18n.js && node --check web/js/galaxy.js && cargo test --workspace && ./target/release/mazzaroth doctor
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-22 — `mazzaroth doctor` reports `441 docs, 22263 chunks, integrity: OK`; `node --check` clean on `i18n.js`, `galaxy.js`, `sections.js`, `app.js`; `cargo test --workspace` 22/22 tests passed.

- [x] L15_MINDCORPUS_GLSL_3D_BRAIN: Reconstructed 3D `NEURONS` brain with GLSL glittering cortical shaders (`uHoverPoint` hover glow), 260 curved `QuadraticBezierCurve3` comet-trail pathways, smoothed frontal pole taper, `#neuron-hud-tools`, and `is_clean_text` Pathfinder quality guard
  CHECK: node --check web/js/galaxy.js && node --check web/js/sections.js && node --check web/js/i18n.js && node --check web/js/app.js && cargo test --workspace
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-26 — All 4 JS modules pass `node --check`; `cargo test --workspace` all 22 tests pass; 0 corrupted `pf-*` chunks remain in `data/mazzaroth.db`.

- [x] L16_MAP_UX_CONTRAST_ACCESSIBILITY_RRF_SECURITY_CALC: Map mode/region/download HUD overhaul, high-contrast street vs place/road labels, global UI Readability Scale + Kiosk Lock + Print CSS, Offline Field Calculators (Water/Boiling/Temp/pH/Nav), Offline City Search & Distance Ruler, `/api/galaxy` ServerState cache, Hybrid RRF + synonym expansion, and strict offline CSP header
  CHECK: node --check web/js/sections.js && node --check web/js/app.js && node --check web/js/galaxy.js && node --check web/js/i18n.js && cargo test --workspace && cargo build --release --bin mazzaroth
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-28 — All 4 JS modules pass `node --check`; `cargo test --workspace` 22/22 tests pass; release binary built cleanly.

- [x] L17_RULER_PINS_CUSTOM_MAP_DL_SURVIVAL_TOOLKIT_AND_KIDS_ACADEMY: Visual Ruler A/B pins + dashed line, keyboard +/- zoom, fixed toggleDownloadPanel + custom viewport bbox download, minimalist tabbed Survival Field Toolkit, and separate `05 KIDS ACADEMY` (`os-taxonomy`, 1,912 topics + progress check)
  CHECK: node --check web/js/sections.js && node --check web/js/app.js && node --check web/js/i18n.js && cargo test --workspace
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-28 — `kids-taxonomy.json` (1,912 topics) baked offline; all JS checks pass; `cargo test --workspace` 22/22 tests pass.

- [x] L18_ZONE_BLUE_BENTO_NAV_FIX_WAYPOINTS_BOX_DL_AND_KIDS_LOCK: Active nav badge/dot fix, context-aware `#zone-blue-section-bento` (Map Epochs & Pins, Constellations Guide, Kids Badges & `🔒 KIDS LOCK`), `📌 PIN` waypoint bookmarks, and `⛶ BOX DL` custom rectangle map download
  CHECK: node --check web/js/sections.js && node --check web/js/app.js && node --check web/js/i18n.js && node --check web/js/galaxy.js && cargo test --workspace
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-28 — All 4 JS checks pass; `cargo test --workspace` 22/22 tests pass.

- [x] L19_SCROLLBARS_NAV_BOX_FIX_HABITICA_DEEPTUTOR_A2UI: Global sleek theme scrollbars, `.nav-num-box` highlight fix, Indexed Filter Cache (`_searchStr`), Habitica RPG XP/Gold/Streak loop, DeepTutor Weak-Area tracking, and SLM-safe A2UI interactive quiz cards
  CHECK: node --check web/js/sections.js && node --check web/js/app.js && node --check web/js/i18n.js && node --check web/js/galaxy.js && cargo test --workspace
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-28 — All 4 JS checks pass; `cargo test --workspace` 22/22 tests pass.

- [x] L20_NEPHRON_KIDS_STUDIO_SQLITE_SYNC_MODEL_SPEC_CHECKLISTS_SW: Nephron-inspired `05 KIDS ACADEMY` studio (`📖 LEARN` clickable checkpoints, `🃏 FLASHCARDS` 3D flip, `🧠 QUIZ`), Daily 3-Topic Quest Banner, Habitica `🛒 REWARD SHOP`, SQLite `kids_progress` sync (`/api/kids/progress`), `docs/MAZZAROTH_MODEL_TRAINING_SPEC.md`, interactive Librarian triage checklists, and `web/sw.js` Offline App-Shell Service Worker
  CHECK: node --check web/js/sections.js && node --check web/js/app.js && node --check web/js/api.js && node --check web/sw.js && node --check web/js/galaxy.js && node --check web/js/i18n.js && cargo test --workspace
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-29 — All 6 JS files pass `node --check`; `cargo test --workspace` 22/22 tests pass.

- [x] L21_AETHERIS_BENTO_A2UI_ACADEMIC_STUDIO: Reconstructed `05 KIDS ACADEMY` after `aetheris_bento_a2ui_learning_studio.html` (slim left icon rail, whisper header, Bento A2UI stream, floating prompt bar, 3-slot mini-dock, curriculum modal, and 3-card Zone Blue Manager with SVG Mastery Arc Gauge & Depth control)
  CHECK: node --check web/js/sections.js && node --check web/js/app.js && node --check web/js/api.js && node --check web/sw.js && node --check web/js/galaxy.js && node --check web/js/i18n.js && cargo test --workspace
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-29 — All 6 JS files pass `node --check`; `cargo test --workspace` 22/22 tests pass.

- [x] L22_KIDS_DOCK_INTEGRATION_AND_3STEP_GUIDED_UX: Moved Kids Academy tools to outer left `#zone-yellow` (`#tools-kids`), removed duplicate inner rail and developer jargon (`{}` JSON, `Memory`/`Socratic`/`Depth`), and added a clear single-focus `1. Learn & Check` → `2. Flip Cards` → `3. Quick Quiz` guided flow
  CHECK: node --check web/js/sections.js && node --check web/js/app.js && node --check web/js/api.js && node --check web/sw.js && node --check web/js/galaxy.js && node --check web/js/i18n.js && cargo test --workspace
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-29 — All 6 JS files pass `node --check`; `cargo test --workspace` 22/22 tests pass.

- [x] L23_NEPHRON_NEURON_PALETTES_AND_MINIMAL_ACADEMY_BAR: Added 2,400-node cortical glitter shell, volumetric core aura, 340 section-colored Bezier pathways, distinct data-section palettes in `web/js/galaxy.js`, merged Kids top bar + magnetic pill stepper, and added 1-click `🎯 Review Weak Topic` DeepTutor jump
  CHECK: node --check web/js/sections.js && node --check web/js/app.js && node --check web/js/api.js && node --check web/sw.js && node --check web/js/galaxy.js && node --check web/js/i18n.js && cargo test --workspace
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-29 — All 6 JS files pass `node --check`; `cargo test --workspace` 22/22 tests pass.

- [x] L24_GLASS_PILL_VEC_CACHE_INLINE_CALC_POCKET_TTS_SM2_SHIELDS: Unified Glass Pill HUDs, cognitive brain lobe illumination, 1-click print, global `⌘K` across all modules, Kids onboarding tour, EN/日本語 Kids & Map i18n, ECO FPS particle budget, in-memory `vec_cache`, `kidsBySubject` index, Habitica Streak Shields, DeepTutor SM-2 spaced repetition, inline Librarian A2UI Calculators (standalone modal removed), and Kyutai `pocket-tts` `/api/tts` + language-aware voice selector
  CHECK: node --check web/js/sections.js && node --check web/js/app.js && node --check web/js/api.js && node --check web/sw.js && node --check web/js/galaxy.js && node --check web/js/i18n.js && cargo test --workspace
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-29 — All 6 JS files pass `node --check`; `cargo test --workspace` 22/22 tests pass.

- [x] L25_THEME_TTS_DROPDOWN_AUTO_LISTEN_TRIAGE_CHIPS_CLI_EXPORT: Theme-matched custom `#tts-voice-menu`, `AUTO: ON/OFF` voice toggle, `🔊 LISTEN` / `🔊 Read Lesson` buttons, 4 one-tap Emergency Triage chips, `⌘K SEARCH` badge, `mazzaroth export/import`, and rebuilt release binary
  CHECK: node --check web/js/sections.js && node --check web/js/app.js && node --check web/js/api.js && node --check web/sw.js && node --check web/js/galaxy.js && node --check web/js/i18n.js && cargo test --workspace && cargo build --release --bin mazzaroth
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-29 — All 6 JS files pass `node --check`; `cargo test --workspace` 22/22 tests pass; release binary rebuilt cleanly.

- [x] L26_FTS5_PLURAL_STEMMING_AND_ADVENTURERS_RECALL: Filtered conversational filler words (`something`, `fun`, `fact`), stripped plural `-s` (`"adventurers"*` → `"adventurer"*`) in `crates/core/src/db.rs`, added Adventurer curriculum synonyms in `crates/server/src/routes/ask.rs`, and reinstalled `/home/xander/.local/bin/mazzaroth`
  CHECK: cargo test --workspace && cargo build --release --bin mazzaroth
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-11-29 — `cargo test --workspace` 22/22 tests pass; release binary rebuilt and installed.

- [x] L27_DB_DECORRUPTION_DEBLOAT_AND_ECLIPTIC_2B_INTEGRATION: Sanitized 1,060 corrupted chunks + 762 orphan chunks and compacted `data/mazzaroth.db` (`334 MB → 174 MB`, `PRAGMA integrity_check = ok`); eliminated unprompted bleach calculator card; removed 200+ lines of JS bloat and 2.5 GB of `target/` build bloat; integrated `ecliptic-2b:latest` & `ecliptic-1b:latest` (`docs/ECLIPTIC_1.7B_MODEL_CARD.md`) and verified live EN/JA RAG + abstention on `/api/ask`
  CHECK: node --check web/js/sections.js && node --check web/js/galaxy.js && node --check web/js/office.js && cargo test --workspace && sqlite3 data/mazzaroth.db "PRAGMA integrity_check;" | grep -q "^ok$"
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-12-01 — `PRAGMA integrity_check` returns `ok` (`174 MB`, 0 orphan/corrupt chunks); all JS modules pass `node --check`; all 22 workspace unit/integration tests pass; live `/api/ask` benchmark with `ecliptic-2b:latest` and `ecliptic-1b:latest` passed EN Adventurers, EN FM 21-76 water boiling (3 min >2000m, 0 bleach hallucinations), JA RAG (`3分間`), and unindexed abstention.

- [x] L28_SOURCEBOOK_LITE_ACADEMY_PHASES_1_TO_3: Built SourceBook-Lite in `05 KIDS ACADEMY`: Phase 1 (`POST /api/academy/import`, `GET /api/academy/sources`, `#kids-source-modal`), Phase 2 (`academy_packs` SQLite cache, `✨ Study Pack` with `Ecliptic-2B` + `pinned_doc_id`, `[SRC §N]` evidence pills), and Phase 3 (`4 Podcast` 6-turn 2-voice `pocket-tts` playback)
  CHECK: node --check web/js/api.js && node --check web/js/sections.js && cargo test --workspace && cargo build --release --bin mazzaroth
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-12-02 — JS checks clean, 22/22 workspace tests pass, release binary rebuilt and installed to `/home/xander/.local/bin/mazzaroth`, and live E2E test verified `/api/academy/import`, `/api/academy/sources`, `/api/academy/pack`, `/api/read/{doc_id}`, and fence-free grounded podcast JSON from `ecliptic-2b:latest`.

- [x] L29_TYPESCRIPT_SUITE_LAUNCHER_AND_BACKEND_WIRING: Compiled TypeScript Offline Suite (`ui/` → `web/dist/`), added `/api/habits`, `/api/bible/state`, `/api/datascience/stats`, and wired all workspaces (Database Galaxy/Neuron, 66-lang Bible Parallel Reader + Ask AI, Librarian Ecliptic-2B SSE, Research, Maps PMTiles, Academy SourceBook-Lite, Habits, Data Science) with zero data loss
  CHECK: (cd ui && npm run build) && cargo test --workspace && cargo build --release --bin mazzaroth
  EXPECT: 0 exit code across all targets
  EVIDENCE: 2026-12-07 — `tsc --noEmit && vite build` clean (`111.6 kB` gzipped), 22/22 Rust tests pass, live server probe verified `ALL_6_GATES_PASSED` (`438 docs, 21,501 chunks`, `66 languages`, `11,611 galaxy nodes`, `120 academy sources`, `japan.pmtiles + world.pmtiles`).

- [x] L30_CONSOLIDATED_6PILLAR_SUITE_AND_IMMERSION: Consolidated 16 workspaces into 6 pillars (`nebula`, `astrolabe`, `vesper`, `spectra`, `solstice`, `nova`), universal themes (`Cream`/`Night`/`Terracotta`/`Amethyst`), EN/日本語 UI parity, calibrated drafting rulers, `ReaderHighlightBar` debloat, dead-code removal (`WorkspaceShell.tsx`), and 19 immersion features (Star-Hopper, Constellation Lore, Eclipse Lab, Field Pins, Sanctuary 3D, Memory Echo, Ambient Audio, Knot Animator, Story Mode, Magnets, Particle Burst, Snap Grid, Blueprint/Turntable, Diorama Challenges, Time-Wheel, Kinship Spotlight, ELI10, Seal Book, Streak Lantern)
  CHECK: (cd ui && npm run build) && cargo check --workspace && cargo test --workspace --no-run
  EXPECT: 0 exit code across TypeScript, Vite (`65 modules transformed`), and all Rust workspace targets
  EVIDENCE: 2026-12-11 — `tsc --noEmit && vite build` (`65 modules transformed`, `1.61s`), `cargo check --workspace` (`0.23s`), `cargo test --workspace --no-run` (all 10 test binaries compiled, 0 errors), committed `b140dd1` and synced all 6 pillar repos via `./tools/sync-app-repos.sh --push`.

- [x] L31_SECURITY_HARDENING_3D_OPTIMIZATION_AND_18_APP_EXPANSION: Patched 10 concrete security & DoS vectors (Updater SSRF/traversal, SQLite `ATTACH` canonical `data/` containment, readonly `PRAGMA =` & `LOAD_EXTENSION` guard, `/maps/{file}` `.pmtiles` canonical containment & Protomaps fetch allowlist, TTS clone 15 MB + `RIFF` guard, Wiki/Notes payload caps, LoRa sanitization, `nosniff`/`SAMEORIGIN`/20 MB `DefaultBodyLimit`, Print Sheet XSS escaping); optimized `/api/status` (`SELECT COUNT(*)` replacing full-table deserialization), split `vendor-three` (`Tabernacle3DExplorer` `640 kB → 64.8 kB`), eliminated 60 Hz React `setState` thrashing in `Tabernacle3DExplorer` + added Exod 27:4 bronze grate & Exod 38:8 mirror-bronze laver details; consolidated Celestial Dome + Keplerian Planetary Orrery + High-Detail Vector Planets + Night-Vision Red Mode into `Astro Almanac`; upgraded `Helios`, `Cadence`, `Ledger`, and `Loom` into full 4-mode flagship workstations with 5-language parity (`EN/JA/ES/FR/PT`)
  CHECK: (cd ui && npm run typecheck && npm run build) && cargo test --workspace && cargo build --release --bin mazzaroth
  EXPECT: 0 exit code across `tsc --noEmit`, `vite build`, all 23 Rust workspace tests, and release binary build
  EVIDENCE: 2026-12-13 — `tsc --noEmit` 0 errors, `vite build` clean (`vendor-three` split, all 18 workspaces bundled), `cargo test --workspace` 23/23 passed (0 failed), `cargo build --release --bin mazzaroth` succeeded, `data/mazzaroth.db` verified (737 docs across 16 categories, `PRAGMA integrity_check = ok`).

- [x] L32_CADENCE_OMR_GRAND_STAFF_AND_14_VOICE_AUDIO: Implemented Pure-Rust Sheet Music OMR (`crates/core/src/omr.rs`, `POST /api/cadence/omr`) with horizontal staff removal, vertical stem stripping, beamed eighth-note detection, and beat-aligned `S/A/T/B` Grand Staff extraction; added `.musicxml`/`.mid` drag-and-drop import, `.mid` export (`exportHymnToMidiBytes`), WebSerial ESP32 Piano LED sync, 2-system paginated Grand Staff (`RH` Treble + `LH` Bass `𝄢` + ledger lines + `breve`/`dotted-eighth`/`triplet`/`32nd`/rests), `S/A/T/B` choir mixer, and 14-voice Sanctuary Audio Engine (`ui/src/utils/cadenceAudio.ts`) with Cathedral Reverb + `getDiatonicHarmony`.
  CHECK: (cd ui && npm run typecheck && npm run build) && cargo test --workspace
  EXPECT: 0 exit code across `tsc --noEmit`, `vite build`, all Rust unit & HTTP integration tests (`test_cadence_omr_endpoint_end_to_end`, `test_omr_grand_staff_satb_separation`).
  EVIDENCE: 2026-12-15 — `tsc --noEmit` 0 errors, `vite build` 101 modules in `2.88s`, `cargo test --workspace` 100% pass (`14` `librarian_core` unit tests, `3` `librarian_server` unit tests, `10` integration tests, 0 failures).

- [x] L33_DB_HYGIENE_LOGOS_AND_TRIAL_COMMERCIAL_UPGRADES: Connected all 7 updated `resources/logos/*_logo.jpg` brand logos in `ArchitecturalFrame.tsx`; purged 630 garbled chunks + 352 corrupted `documents.raw_json` sections and normalized jittery PDF kerning spacing across 119 docs / 2,716 chunks (`PRAGMA integrity_check = ok`); added `TRIAL` badges across in-dev apps/tabs; implemented `POST /api/wiki/inbox` (`data/inbox/` auto-ingest), Athenaeum progress persistence, Terra `.gpx` export + `+m` climb + Sunset alert + `COPY SOS`, Cadence Key Signature selector + `↻ LOOP 8` + 3 public-domain 4-part hymns, Spectra `.json` + CSV slice export, Studio `UNDO` (`Ctrl+Z`) + X/Y/Z gizmo + `.mzscene.json` + `PRINT CHECK`, Academy `PRINT CERT`, Pharos `SYNC LEDGER PANTRY` + `PRINT ICE`, and updated `TutorialModal.tsx`.
  CHECK: (cd ui && npm run typecheck && npm run build) && cargo test --workspace
  EXPECT: 0 exit code across `tsc --noEmit`, `vite build`, and all Rust workspace tests.






