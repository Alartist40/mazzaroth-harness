# IMPLEMENT.md — Chronological Implementation Log

## [2026-12-20 Late] Nebula Botanical Galaxy Projection, Academy 12-Course Completion, Orion Biblical Habitica RPG, User Audit Fixes & Pharos Ops
- **Nebula (`crates/server/src/routes/galaxy.rs`, `galaxyLayout.worker.ts`, `DatabaseWorkspace.tsx`)**:
  - Projected structured catalogs (`resources/terra-silvae/plants.json` 305 species, Kampo 180 crude drugs + 298 formulas, MOE 5th Red List ~2,186 Japan vascular plants, and 151 GC Youth manuals) + raised SQLite section star caps (`180` herbal/flora, `50` youth, `36` medical/survival); added missing `herbal` & `flora-japan` worker buckets (`maxPerBucket: 540`).
- **Academy (`jymCourses.ts`, `JymWorkspace.tsx`, `AcademyWorkspace.tsx`, `LoomWorkspace.tsx`)**:
  - Expanded all 10 thin JYM modules into full multi-block lessons, added **6 new 3-module courses (`course-7`..`course-12`)**, wired live SQLite vault companion hits + 1-click `→ Generate Quiz & Flashcards` inside the reader, expanded Evaluation to **10 starter Quiz/Flashcard decks** + 300-doc searchable vault filter + 100% offline SQLite deck synthesis when no LLM is active, and expanded Loom starter decks (16 cards).
- **Orion (`HabiticaRpgBoard.tsx`, `OrionArcadePack.tsx`, `orionData.ts`, `GamesWorkspace.tsx`)**:
  - Built **6 Biblical Hero Classes** (`Prophet`, `Crusader`, `Samaritan`, `Berean Scribe`, `Shepherd`, `Pathfinder` with `/resources/orion/classes/<id>.png` auto-wired sprite slots), **18 class skills**, **4-column Habitica RPG board** (`Habits`, `Dailies`, `Quests & To-Dos`, `Gold Rewards & Parent Market`), **8-Chapter Biblical Boss Campaign**, **Sanctuary Stables** (8 Eggs / 5 Elixirs / Pets & Mounts), 16 Verse Scrambles, expanded Morse/Botany/Timeline/Trivia banks, and **2 new Arcade games** (*Scripture Book Order Sprint* & *Pathfinder Survival Blitz* → 8 Arcade games total).
- **User Role-Play UI Audit Fixes + Pharos (`LibraryWorkspace.tsx`, `SpectraWorkstation.tsx`, `MapsWorkspace.tsx`, `FieldSuiteWorkspace.tsx`, `TutorialModal.tsx`)**:
  - Fixed Athenaeum 2-page balance for long single-block chapters + added Botany/Pathfinder aisles; replaced Spectra's 3 broken SQL presets with 5 verified `documents`/`chunks`/`nodes` queries + auto-run + `.CSV` export; wired Terra Story Card Scripture badge (`stop.ref`) to open Sanctuary at that exact chapter; added Pharos **`03 · Ops & Waypoints`** (72h SOP checklist + live Terra Orbis GPS waypoints → Logbook/Morse TX); updated 13-step `TutorialModal` across `EN/JA/ES/FR/PT` and documented all art slots in `docs/MISSING_RESOURCES_PLACEHOLDERS.md`.

## [2026-12-20] Terra 3D Satellite Story Trail Player, Nova `/api/cad/generate`, Orion Expansion & Offgrid Packs
- **Terra (`Orbis` Story Trail Player)**:
  - Added `/api/maps/tile/dem/{z}/{x}/{y}` disk-caching proxy in `crates/server/src/routes/maps.rs` (AWS Terrarium DEM, `z <= 12`) to power opt-in `3D MTNS` elevation without CSP blocks or idle GPU burn (`pixelRatio: 1`, single `flyTo` dive, no continuous orbit loop, no `backdrop-blur-xl` over WebGL).
  - Auto-switches Bible/Story mode to Esri Satellite imagery (`sat`), hides modern borders/roads/labels, renders curved Bezier trails + journey-only numbered God's Eye View callout pins (LOD dot-only below `z=8`, Cream theme support).
  - Added **5 new journeys** (`Elijah's Flight`, `David's Exile`, `Nehemiah's Wall`, `Seven Churches`, `Reformation Heritage`) with `year`, `elevationM`, `terrainType`, `transport`, `context`, `archaeology`, and `reflection` fields, plus **Study Tabs**, **Collapsible Pill**, **Chapter Rail Drawer**, **Keyboard Nav (`←/→/Space/Esc`)**, **Printable Study Card**, and de-duped non-overlapping TTS narration.
  - Replaced verbose download banner with minimal `↓ Download Map` + immediate animated spinner, and improved Terra text legibility.
- **Studio (`Nova 3D`) & Backend**: Added direct non-RAG `POST /api/cad/generate` (`llama-server :8081` → Ollama `:11434`), Nephron `CadDesign` JSON import, `ring(count, shape, radius)` DSL, 6 offline multi-part recipes + chips.
- **Orion, Launcher & Companion Suite**: Expanded Battle Crossword (22 Hard/Extreme words + fixed seed diversity), Speed Reader (+9 passages), Speak to Beat (+6 objects, 10 rounds), compact community card parity, scroll-synced `DraftingRulers.tsx`, `InteractiveBookshelf.tsx` cover clip fix + `Escape` + reading ribbons, 5 new `mazzaroth_3_angels_*` / `mazzaroth_kids_light` backgrounds, Kid tier cream coupling, `.mzbackup` export/import, Pharos offgrid triage lookup, Silvae Kampo chips, and `God's Eye View` auto-build on sync.

## [2026-12-17] Orbis Architecture, Bookshelf Sanctuary, Academy Modular Packs & Community Vault
- **Terra (`Orbis`, `Silvae`, `Ledger`)**:
  - Layered `world.pmtiles` permanently under downloaded regional `.pmtiles` (`minzoom: 6`) so zooming out never loses the world map; added `cameraRef` preservation across mode changes; added `/api/maps/tile/{source}/{z}/{x}/{y}` disk-caching proxy, right-click vector context menu, slim 3-icon vector toolbar, Pin Tag Filter, Solar Day/Night Terminator, Photo/Note Pins with Pharos sync, and Orbis → Ledger trip ration calculation.
  - Added regional filter (`Worldwide`, `North America`, `Europe`, `East Asia`, `Mediterranean`) to `02 · Silvae Atlas`.
- **Sanctuary (`Bible`, `EGW`, `Cadence`)**:
  - Created `InteractiveBookshelf.tsx` (`ResizeObserver` auto-layout, larger spines & turned covers with localized titles) for both Bible (66) and EGW (122); compressed all `resources/*_cover*.jpeg` thumbnails from 216 MB to 2.9 MB (`magick -resize 480x480> -quality 82`).
- **Academy (`SolsticeWorkspace`, `PythonWorkspace`)**:
  - Restored `Pyxis (30-Day Python)` with deep-dive syntax patterns, worked examples, multi-level exercises, and live `RUN CODE ▶` mini-runner; added modular install/uninstall per class pack, `TIRO % · PYXIS %` progress strip, `RESUME` banner, and `25M FOCUS` timer.
- **Launcher & Community Vault**:
  - Reset versions to `v0.0.0`, enlarged app/community icon boxes (`w-16 h-16`), enforced 7-hue card sequence (`orange → cyan → pink → red → purple → green → yellow`), tier-gated community tools (`kid` none, `casual` non-tech only, `pro` all), cached host tool probes in `OnceLock`, and added live progress bar + cancel + process-group cleanup.

## [2026-09-28] M0–M7 Complete Offline Librarian Box Architecture
- **Decision**: Restructured repository into multi-crate Cargo workspace (`crates/core`, `crates/server`, `crates/cli`).
- **Core Domain (`crates/core`)**:
  - Implemented hardware profiles (`tiny`, `standard`, `full`) with memory caps and top-k retrieval bounds.
  - Implemented Content JSON schema with mandatory provenance validation (`source`, `publisher`, `license` [public-domain, cc-by, cc-by-sa, cc0, gutenberg, personal-use-only], `retrieved_date`).
  - Implemented SQLite database layer with tables `documents`, `chunks`, `chunks_fts` (FTS5 BM25 search index + triggers), `notes`, `ingest_log` (SHA-256 idempotency).
  - Implemented PMTiles header and byte-range reading engine.
- **Server (`crates/server`)**:
  - Built Axum server with routes `/health`, `/api/documents`, `/api/categories`, `/api/read/:doc_id`, `/api/search`, `/api/ask` (SSE streaming), `/api/galaxy`, `/api/notes`, `/api/maps`, `/maps/:filename` (HTTP Range).
  - Implemented grounded AI Librarian prompt assembly with citation emission, out-of-context refusal (*"I don't have that in the library"*), and graceful offline degradation.
- **CLI (`crates/cli`)**:
  - Built `librarian serve`, `librarian ingest <dir>`, `librarian doctor` (RAM, disk, SQLite FTS5, and LLM diagnostics), and `librarian reindex`.
- **UI (`ui/src/`)**:
  - Built responsive multi-view web interface: 4-level Reader with Provenance Footers, Search with highlighted snippets, Librarian AI chat with streaming tokens and citations, 3D Three.js particle galaxy with 2D Canvas fallback, Offline Maps viewer, and Field Notes markdown editor with `[[doc#section]]` backlinks.
- **Verification**: All 8 PRD gates (`L0_SKELETON` through `L7_DOCTOR`) passing.

## [2026-09-29] Clean-Room Rebuild: C0 Salvage Archive & C1 Copy-Exact Shell
- **C0 Execution**: Archived rejected partial C-build (`web/index.html`, `web/css/app.css`, `web/js/*`) into `_trash/c-partial/`.
- **C1 Execution**: Copied sovereign reference structure wholesale from `/home/xander/Documents/portfolio/mazzaroth_sovereign_database.html` into `web/index.html` and `web/css/app.css`.
- **Token Parity & Offline Compliance**: Embedded light (`:root`) and dark (`[data-theme="dark"]`) design tokens, 5-zone UI grid, 4 view panels, toolbars, modal search, toasts, and wireframe guide. Replaced CDN Tailwind and Google Fonts with vendored assets (`web/vendor/tailwind.js`, system mono/sans stacks) with zero external network dependencies.
- **Gates Verified**: `C0_FREEZE_SALVAGE` and `C1_COPY_EXACT_SHELL` passing.

## [2026-09-29] Clean-Room Rebuild: C2–C6 Implementation
- **C2 Execution**: Built `web/js/galaxy.js` rendering all 1,105 nodes from `/api/galaxy`, continuous slow rotation auto-spin (1 revolution per 3 mins), and domain filtering (`BIBLE`, `MEDICAL`, `SURVIVAL`, `LITERATURE`, `COGNITIVE`, `ALL`).
- **C3 Execution**: Built `web/js/api.js` contract layer mirroring PLAN.md §D (SSE streaming via `POST /api/ask`, `doc_title`, `notes` content, array citations).
- **C4 Execution**: Implemented Deep Reading Deck in `web/js/app.js` supporting structured document inspection (`/api/read/{doc_id}`), chapter pagination, font size scaling, copy payload, and provenance footer.
- **C5 Execution**: Built `web/js/sections.js` for Constellations (32-asterism catalog + season/position filters), Librarian (real-time token streaming + citation pills), and Map (MapLibre offline PMTiles + coordinate HUD).
- **C6 Execution**: Wired shell in `web/js/app.js` with 4-module navigation, conditional yellow tool decks, persistent light/dark theme switcher, ⌘K search modal, add-memory node creation, and telemetry specs from `/api/status`.

## [2026-09-29] Aesthetic & 3D/2.5D Upgrade (Galaxy, Constellations, MapLibre)
- **Galaxy 2.5D Transformation**: Built 3D Three.js scene with OrbitControls on `galaxy-canvas`. Ingested 1,105 nodes as camera-facing billboarded sprites (2.5D effect that never flattens when orbiting).
- **Aesthetic De-cluttering**: Completely eliminated pervasive text label rendering from the canvas. Replaced with dynamic floating hover tooltip (`#galaxy-tooltip`) and selection highlight.
- **Radial Concentration**: Adjusted particle and star distributions with cubic/power-law bias (`distBias = Math.pow(..., 3.6)`), heavily clustering stars near the core nexus and dispersing gently along outer spiral arms.
- **Click-Anywhere Nearest Star**: Integrated screen-space projection (`findClosestStarToScreen`) that finds and selects the nearest database star to the click coordinate.
- **Constellations Upgrade**: Rebuilt Constellations into 3D celestial asterisms with glowing star vertices, golden Zodiac vector lines, and azure Classical lines.
- **Offline MapLibre Integration**: Vendored `maplibre-gl.js` and `maplibre-gl.css` offline into `web/vendor/`; initialized MapLibre GL instance in `#maplibre-container` with coordinate HUD and geocache markers.

## [2026-09-29] Reference-Exact Refinements & Galaxy Visual Polish
- **Core Center Refinement**: Removed orbital ring mesh entirely from galaxy core nucleus; fixed volumetric spiral math with smooth continuous radial noise to completely eliminate flat vertical paper-like strand artifacts in the center.
- **Dense Luminous Disc**: Increased background particle count to 16,000 with scaled center-to-edge point sizes (3.4px to 4.8px) for a rich, vibrant cosmic visual with strong core concentration.
- **Zoom In/Out Inversion Fix**: Corrected zoom direction so `tool-zoom-in` smoothly zooms in closer and `tool-zoom-out` zooms out.
- **Reference-Exact Constellations**: Integrated the full 20-constellation catalog, poster grid reticles, dashed connecting vector lines, double-circle bright star vertices, and celestial sphere dome mode copied directly from `/home/xander/Documents/portfolio/mazzaroth_sovereign_database.html`.
- **Reference-Exact Map**: Integrated the coordinate graticule grid, vector continent blocks, double-concentric target geocache pins, coordinate hover HUD, and pan/zoom handlers copied directly from `/home/xander/Documents/portfolio/mazzaroth_sovereign_database.html`.

## [2026-09-30] Sky Deck Live Astrometry Dome & Category Hierarchy Explorer
- **05 SKY DECK Astrometry Engine (`crates/core/src/sky.rs`)**:
  - Implemented 100% offline closed-form astronomical equations: Julian Day Calculation (Howard Hinnant civil calendar conversion), Greenwich Mean Sidereal Time (GMST polynomial), Local Sidereal Time (LST = GMST + Longitude), Hour Angle ($H = LST - RA$), and Horizontal Alt/Az Spherical Trigonometry ($\sin(Alt) = \sin\delta\sin\phi + \cos\delta\cos\phi\cos H$, $\cos(Az) = (\sin\delta - \sin\phi\sin Alt)/(\cos\phi\cos Alt)$).
  - Built comprehensive star catalog with 115+ bright navigational stars across 30+ constellations, 40+ vector stick figure lines, and 800+ background starfield points.
  - Added dynamic centroid labeling and Zenith/Nadir circular stereographic dome projections.
- **Backend Sky & Tree Endpoints (`crates/server/src/routes/`)**:
  - Registered `GET /api/sky?lat=...&lon=...&time=...` returning real-time dome-projected stars, azimuth/elevation coordinates, vector lines, and visibility filters.
  - Registered `GET /api/tree` returning the complete hierarchically indexed knowledge categories, languages, documents, chapters, and section IDs.
  - Created automated test suite `crates/server/tests/sky_deck_test.rs` covering coordinate calculations, vector lines, and tree hierarchy traversal.
- **Star Navigation Handbook Ingestion**:
  - Authored and validated public-domain `content/pd-demo/star-navigation-handbook.json` with 4 detailed technical chapters (Introduction to Celestial Navigation, Bright Star Identification & Sight Reduction, Polar Alignment & Latitude Determination, Constellation Lore & Astrometry Tables).
  - Ingested into `data/mazzaroth.db` SQLite FTS5 database (`total_docs=4, total_chunks=18`).
- **Interactive Deep Reader Hierarchy Explorer (`web/js/app.js`, `web/css/app.css`)**:
  - Overhauled Deep Reader with an interactive Category Hierarchy Explorer when `#NEXUS-0` is focused.

## [2026-11-17] Librarian Virtual Office & Ollama SLM Pipeline Telemetry
- **Category-Scoped FTS5 Retrieval (`crates/core/src/db.rs`)**:
  - Added `LibrarianDb::search_by_categories` (reusing parameterized `execute_fts_query`) so specialist workers prioritize domain-relevant archives with automatic global FTS5 fallback.
- **Real-Time Office SSE Telemetry (`crates/server/src/routes/ask.rs`)**:
  - Extended `AskRequest` with `worker` (`coordinator`, `archivist`, `astronomer`, `medic`, `chronicler`).
  - Added `event: office` SSE stream emissions (`dispatch`, `search`, `found`, `think`, `stream`, `verify`, `done`) backed by real SQLite FTS5 timings and Ollama SLM streaming state, plus a compact SLM-friendly system prompt.
- **Isometric Pixel-Art Office (`web/js/office.js`, `web/index.html`, `web/js/api.js`, `web/js/sections.js`)**:
  - Built zero-dependency Canvas 2D isometric office (`LibrarianOffice`) inspired by `Claude-Office`, featuring 5 animated specialist workers, interactive furniture (bookshelf, orrery, map table, server rack, clickable coffee machine, whiteboard), theme-synced Light/Dark palettes, Worker Inspector Card, and bottom chatbox integration.
- **Multi-Room Living Office, Pixel Studio & SLM Optimizations (`web/js/office.js`, `web/js/sprite_studio.js`, `web/assets/office/`, `crates/server/src/routes/ask.rs`, `crates/server/src/lib.rs`)**:
  - Added 6th specialist (`The Pathfinder` for `survival`/`pathfinders`/`youth`), MIT-licensed `Claude-Office` 5-room Day/Night backdrops + 4-direction animated character sprites, autonomous wandering & cross-room Corridor walking, and drag-and-drop worker placement.
  - Added `POST /api/warm` keep-alive pre-warming, dynamic SLM `num_ctx` + top-4 concise passage budgeting, `STOP` abort button, `@mention` routing, per-specialist conversation history, offline WebAudio ambience (`OfficeAudio`), and 16×24 Pixel & Environment Art Studio with `.json` Art Pack export/import.
  - Added Paraclea-style Side-by-Side Source Compare modal (`openCompareSourcesModal`), XSS-safe Markdown & code-block renderer (`renderMarkdownSafe`), live 5-room Mini-Map floorplan (`renderOfficeMiniMap`), and streaming retrieval preview shimmer.
  - Switched default Ollama SLM to `lfm3:1.7b` (`crates/cli/src/main.rs`, `crates/core/src/config.rs`), added `"think": false` to `POST /api/ask` for instant streaming on reasoning SLMs, and prioritized `LFM3` / `SPARK4B` in the UI model toggle (`web/js/sections.js`).

## [2026-11-18] Phase 1: Bilingual EN / 日本語 Foundation
- **Japanese Trigram FTS5 (`crates/core/src/db.rs`)**:
  - Added `chunks_fts_ja` (`tokenize='trigram'`) with `chunks_ai_ja` / `chunks_ad_ja` triggers and startup backfill for existing databases, plus `search_by_categories_and_lang` with 1–2 char CJK `LIKE` fallback.
- **Bilingual Grounded Ask (`crates/server/src/routes/ask.rs`)**:
  - Added `lang` to `AskRequest` prioritizing `language='ja'` hits with cross-lingual fallback and Japanese output instructions.
- **Curated Japanese Corpus (`content/ja/`) & UI i18n (`web/js/i18n.js`, `web/index.html`, `web/js/sections.js`, `web/js/api.js`)**:
  - Authored and ingested `disaster-survival-ja.json`, `astronomy-ja.json`, and `medical-ja.json` (`total_docs=66`).
  - Added `EN / 日本語` toggle in header translating nav tabs, 6 office specialists, 5 rooms, and chat prompts live.

## [2026-11-18] Phase 2: System-Wide i18n & SBC-Lite Mode
- **System-Wide Bilingual i18n (`web/js/i18n.js`, `web/index.html`, `web/js/sections.js`)**:
  - Added `data-i18n` attributes across the header, 4 system section nav cards (`銀河`, `星座`, `司書室`, `地図`) + subtitles, and tool decks; `applyLanguageUI()` updates all `[data-i18n]` elements live.
  - Added Japanese scripture (`jpn`/`ja`) support in `/api/tree` (`crates/server/src/routes/read.rs`).
- **SBC-Lite Mode (`crates/core/src/config.rs`, `crates/core/src/db.rs`, `crates/server/src/routes/ask.rs`, `crates/server/src/routes/read.rs`, `web/js/office.js`)**:
  - Added `--profile auto` (`HardwareProfile::detect_auto()` via `/proc/meminfo`).
  - Added SD-card-safe SQLite PRAGMAs (`temp_store = MEMORY`, `cache_size = -16000`).
  - Added optional `ECO: ON/OFF` toggle (`LibrarianOffice.setEcoMode` 15 FPS cap, preserving 3D Galaxy), Remote LAN Ollama `HOST` override (`llm_endpoint` in `/api/ask` and `/api/warm`), and `GET /api/packs` (`PACKS` button).
  - Added visual drilldown: `Theme (Astronomy, Survival, Medical, Scripture, Cognitive) > Language > Document/Book > Chapter > Passage`.
  - Added interactive breadcrumbs (`#reader-breadcrumbs`) with direct jump buttons back to any level in the knowledge tree.
- **Sky Deck UI Canvas & Controls (`web/js/sections.js`, `web/index.html`)**:
  - Added 5th System Section `05 SKY DECK` in Zone 3 nav deck and `#view-sky` canvas in Zone 2.
  - Implemented exact visual design parity with Constellations module: `[3, 3]` dashed vector lines, concentric double-circle halos (`r=6px, lineWidth=0.6`) on bright navigational stars, alt/az coordinate rings, and dark/light token compatibility.
  - Added Time/Date and GPS Lat/Lon HUD controls with live recalculation and star click-to-reader integration.

## [2026-09-30] Constellations & Sky Deck Unification into 4-Module Layout
- **Single Cohesive Section (`02 CONSTELLATIONS`)**:
  - Merged Sky Deck and Constellations into a single section, returning to a clean 4-module system (`01 GALAXY`, `02 CONSTELLATIONS`, `03 LIBRARIAN`, `04 MAP`).
  - Added a top HUD dropdown `#const-mode-select` in the main workspace allowing instant switching between:
    1. `01 // CELESTIAL DOME (LIVE)` (Live astrometry projection with GPS presets and UTC time/date simulation)
    2. `02 // SPHERE DOME (3D)` (3D celestial sphere projection)
    3. `03 // POSTER CATALOG (GRID)` (20+ poster grid catalog with selection reticles)
- **Tool Rail Consolidation (`web/index.html`, `web/js/sections.js`)**:
  - Unified `#tools-constellations` with layout mode switcher, time controls (-1H, +1H, NOW), season cycling, region cycling, vector lines toggle, zoom in/out, and recenter.
  - Time controls and GPS dropdown automatically display in `DOME` mode and gracefully collapse in `POSTER` or `SPHERE` mode.
- **Engine Unification (`web/js/sections.js`, `web/js/app.js`)**:
  - Unified `initConstellations()` to render all three visualization modes onto `constellations-canvas`.
  - Removed redundant `#view-sky` and `#tools-sky` markup and standalone loop blocks.
  - Verified with `node --check` and `cargo test --workspace` (8/8 test suites passing).

## [2026-09-30] Astrometry Ephemeris Tests, Doctor LAN Diagnostics & Corpus Expansion (L9)
- **Astrometry Ephemeris Benchmarking (`crates/core/src/sky.rs`)**:
  - Implemented unit tests validating Julian Day across historical epochs (J2000.0 = 2451545.0, 1987-01-27 = 2446822.5, Sputnik = 2436116.31).
  - Validated GMST / LST for Greenwich and Tokyo.
  - Pinned Vega ($\alpha$ Lyrae) and Polaris ($\alpha$ Ursae Minoris) altitude and azimuth against standard ephemeris within $\le 0.15^\circ$ tolerance.
- **Doctor Network Bind & LAN Security Diagnostic (`crates/cli/src/main.rs`)**:
  - Added network inspection to `mazzaroth doctor` distinguishing between loopback isolation (`127.0.0.1`) and LAN broadcast exposure (`0.0.0.0`).
- **Corpus Ingestion & Ingestion Optimization (`content/pd-demo/`, `crates/core/src/db.rs`, `crates/core/src/content.rs`)**:
  - Ingested 9 complete King James Version books with indexed verses (Genesis, Exodus, Psalms, Proverbs, Ecclesiastes, Matthew, John, Romans, Revelation).
  - Expanded US Army Survival Manual FM 21-76 to 6 comprehensive chapters and First Aid FM 4-25.11 to 4 chapters.
  - Fixed chunking boundary advancement in `to_chunks()` for long text sections.
  - Wrapped SQLite insertion loop inside ACID transactions with cached prepared statements, increasing bulk ingestion speed >100x.
  - Expanded database vault to **12 documents, 555 searchable chunks, and 1,099 nodes** in `data/mazzaroth.db`.
  - Verified with `cargo test --workspace` (all 8 suites passing, 12 integration/unit tests).

## [2026-10-05] Security Hardening, Dynamic Geodata Matrix & Audit Closure
- **Map Downloads & BBox Validation (`crates/server/src/fetch.rs`)**:
  - Raised bbox span limit in `validate_bbox()` to full global bounds (360° lon / 180° lat) allowing full continent/country extractions for China, Canada, and Russia without 400 errors.
- **Security & XSS Elimination (`web/js/sections.js`)**:
  - Sanitized all dynamic geodata card interpolations with `escapeHtml()` preventing XSS via custom datasets.
  - Protected built-in dataset IDs (`TOTAL`, `CATHOLIC`, `PROTESTANT`, `ORTHODOX`, `MANUSCRIPTS`) by auto-prefixing custom colliding IDs with `CUSTOM_`.
- **UI & High-DPI Display Scaling (`web/js/sections.js`, `web/index.html`)**:
  - Added HiDPI `devicePixelRatio` canvas backing resolution scaling with CSS pixel preservation for crisp rendering on retina displays.
  - Preserved canvas pan/zoom coordinates across window resize and section view switches.
  - Added live coordinate tracker `#map-cursor-coords` inside the map HUD panel.
- **Streaming & Async Network Resilience (`web/js/api.js`)**:
  - Replaced hard 60s request abort in `askStream()` with a 30s connection timeout and 45s streaming chunk idle timeout, allowing long LLM responses to stream indefinitely.
  - Raised default HTTP timeout in `fetchWithTimeout()` to 20s.
- **Hex Map & Theme Matrix Translations (`web/js/sections.js`)**:
  - Hoisted dataset and palette preset lookups outside the 4,000 hex rendering loop for 60fps rendering.
  - Added explicit color grading support for `crimson`, `mono`, `neon`, `emerald`, `technical-paper`, and `midnight-gold` palettes.
  - Added generation tokens to MapLibre mounting to eliminate race-condition teardowns during rapid view switches.

## [2026-10-23] Sovereign Phase 6: Living Brain, Grounded Citations, Volumetric Cartography, Genesis Ignition & Snapshots
- **Cross-Module Interlinking ("The Living Brain") (`web/js/app.js`, `web/js/sections.js`, `web/index.html`)**:
  - Added bidirectional linking between Galaxy stars, Deep Reading Deck passages, Earth map coordinates, and Astrometry celestial dome projections.
  - Linked scripture books and historical passages directly to physical origins on Earth (e.g. Levant / Alexandria / Rome) via `#btn-cross-view-earth` and celestial dome astrometry via `#btn-cross-view-sky`.
- **Grounded Source Citations (NotebookLM / Perplexity style) (`crates/server/src/routes/ask.rs`, `web/js/sections.js`, `web/js/app.js`)**:
  - Instructed LLM to emit inline bracketed citations (`[1]`, `[2]`).
  - Rendered interactive grounded source chips in Librarian responses that load the exact cited document into the Deep Reading Deck and highlight the matching text snippet with harmonic audio chime feedback.
- **Cartography & Geodata Enhancements (`web/js/sections.js`, `web/index.html`)**:
  - Historical Time-Slider dock (`#map-timeline-dock`) supporting `100 AD`, `500 AD`, `1500 AD`, and `MODERN` epochs dynamically recalculating regional demographic weights.
  - Volumetric 3D Hexagon Extrusion for high-intensity cells with shaded isometric side-facets and elevated caps.
  - Sovereign `.mazz` Bundle Export & Import for offline dataset portability with JSON validation.
- **Deep Reading Deck Synoptic Reader (`web/js/app.js`, `web/index.html`)**:
  - Side-by-side synoptic split grid (`#reader-synoptic-grid`) comparing primary translation with companion versions (Greek Textus Receptus, Hebrew WLC, Latin Vulgate, Luther Bibel, Ostervald, Reina Valera).
- **Audiovisual Atmosphere & Genesis Ignition (`web/js/galaxy.js`, `web/js/sections.js`, `web/index.html`)**:
  - Genesis Cosmic Ignition: Initial cosmic void screen transitioning on click into a white radial flare and Big Bang expansion into the 1,105-star logarithmic spiral.
  - Cinematic Presentation Tour Mode (`togglePresentationTour`) smoothly orbiting camera at 520px radius with sine/cosine elevation.
  - Procedural Client-Side Web Audio synthesizer (55Hz / 82.4Hz celestial ambient drone, tactile micro-clicks, and harmonic chimes) with header toggle button (`#audio-toggle-btn`) and 0 external MB footprint.
- **Backend Optimizations & Sovereign Snapshot Engine (`crates/server/src/routes/maps.rs`, `crates/cli/src/main.rs`)**:
  - Zero-Copy In-Memory LRU Tile Cache (`TILE_CACHE`, max 512 entries, up to 512KB ranges) returning `X-Cache: HIT/MISS` headers.
  - Sovereign Snapshot CLI (`mazzaroth snapshot export/import`) with SHA-256 header verification ensuring vault portability.
- **Verification**: 18/18 Cargo unit/integration tests passing; 4/4 web scripts passing `node --check`.

## [2026-11-14] Corpus Expansion: armandoh.org Medical & Biological Knowledge
- **Scraper & Compiler (`tools/scrape_armandoh.py`)**:
  - Fetched all published `disease` (327), `clinical` (40), `video` (642), and `glossary` (1,338) entries plus 6 taxonomy maps (`specialty`, `body_system`, `knowledge_domain`, `subject`, `anatomical_region`, `clinical_context`) from `https://armandoh.org/wp-json/wp/v2/`.
  - Scraped all 642 public video lecture pages for `nav.mux-chapters`, `div.mux-transcript` (630 full lecture transcripts), and YouTube embed links.
  - Compiled 40 structured `ContentDocument` JSON files in `content/armandoh/` (`category: "medical"`, `license: "personal-use-only"`, `personal_use_only: true`) totaling 111 chapters and 2,343 sections.
- **Database Ingestion (`data/mazzaroth.db`)**:
  - Removed superseded single-file `armandoh-video-lectures` and ran `./target/release/mazzaroth ingest content/armandoh`: ingested 40 `armandoh-*` documents and 5,576 searchable FTS5 chunks.
  - Verified with `sqlite3` (`armandoh_docs=40`, `armandoh_chunks=5576`, FTS5 `fascial` hits=19, `PRAGMA integrity_check=ok`) and `./target/release/mazzaroth doctor` (63 docs, 6,825 total chunks, integrity OK).

## [2026-11-18] Hex Data-Map Overhaul: Natural Earth Grid, Historical Empires, Religions & Survival Layers
- **Accurate Land Hex Grid (`tools/gen-hex-world.py`, `web/assets/hex-world-land.json`)**:
  - Baked 1,780 accurate Natural Earth 110m land hexes `[lon, lat, iso, region, name]` into `web/assets/hex-world-land.json` (59 KB), replacing inaccurate hand-coded continent polygons.
- **Geo-Historical & Cross-Module Layers (`web/js/hex_layers.js`, `web/js/sections.js`, `web/index.html`)**:
  - Added 5 switchable hex layers (`EMPIRES`, `RELIGIONS`, `SCRIPTURE`, `SURVIVAL`, `VAULT`) plus toggleable `ROUTES` (Silk Road, Maritime Spice Route, Manila–Acapulco Galleon, Trans-Saharan Gold & Salt, Polynesian & Polaris Nav).
  - Expanded `#timeline-era-buttons` to 8 historical epochs (`100`, `500`, `1500`, `1700`, `1815`, `1914`, `1945`, `MODERN`) tracking colonial/imperial territories and religious spread across eras.
  - Added interactive percentage filter legend (`#hex-layer-legend`) and live hover/click Geo-Historical Dossier inspection into Deep Reader.
- **Historical Plagues & Epidemics Layer + Cleanup (`web/js/hex_layers.js`, `web/js/sections.js`, `web/index.html`)**:
  - Removed the legacy `DATA INTENSITY` (`vault`) layer, `#deck-map-dataset-wrap`, and `#map-dataset-hud`.
  - Added `PLAGUES & EPIDEMICS` (`plagues`) across all 8 eras (`100`–`MODERN`): Bubonic Plague (Justinian & Black Death), Smallpox & Measles (Antonine & Columbian Exchange), Chickenpox / Varicella, Cholera Pandemics, 1918 Influenza (H1N1), Malaria / Yellow Fever / Typhus, and Modern Respiratory Pandemics.

## [2026-11-22] Pathfinder Multilingual Corpus, Galaxy Full-DB Expansion & MindCorpus 3D Neural Cortex
- **Pathfinder Retrieval & Routing Fix (`crates/core/src/db.rs`, `crates/server/src/routes/ask.rs`)**:
  - Expanded conversational stopword filtering in `search_by_categories_and_lang` so natural-language rephrasing does not fall through to unrelated FM 21-76 (`survival`) chunks.
  - Added curriculum-priority sub-scoping for the `pathfinder` specialist (`["pathfinders", "youth"]` before `survival`) and updated its persona to cover Pathfinder Honors, Progressive Classes, Youth Ministries, and FM 21-76.
- **Multilingual Pathfinder Archive Ingestion (`tools/ingest_pathfinder_corpus.py`, `content/pathfinder-multilang/`)**:
  - Compiled 378 multilingual `.md`, `.pdf`, and `.docx` resources from `/home/xander/Documents/portfolio/pathfinder/` (`en`, `ja`, `es`, `fr`, `pt`, `ru`) and ingested 375 documents (`441 docs, 22,263 chunks` total in `data/mazzaroth.db`).
- **Full-Database 3D Galaxy & MindCorpus Neural Cortex (`crates/server/src/routes/galaxy.rs`, `web/js/galaxy.js`, `web/js/i18n.js`, `web/index.html`)**:
  - Updated `/api/galaxy` to expand section star nodes across all ingested categories (`medical`, `survival`, `astronomy`, `scripture`, `pathfinders`, `youth`) with distinct category colors.
  - Renamed Section `01 GALAXY` → `01 DATABASE` (Japanese: `データベース`) and added a `GALAXY` / `NEURONS` (`銀河` / `ニューロン`) visual mode switcher.
  - Built MindCorpus-inspired 3D Neural Cortex (`setDatabaseVizMode('neurons')`) with brainstem-to-cortical lobes, axon connections, and firing action-potential light pulses (`triggerNeuralFire`, `stepNeuralPulses`).
- **Hybrid Semantic Search & Anatomical MindCorpus Overhaul (`crates/core/src/db.rs`, `crates/server/src/routes/ask.rs`, `crates/cli/src/main.rs`, `web/js/galaxy.js`, `web/index.html`)**:
  - Added `chunks_vec` embedding table, `search_semantic_by_categories`, `mazzaroth embed` CLI (`nomic-embed-text-v2-moe:latest`), and automatic semantic fallback in `/api/ask` when FTS5 yields `< 3` hits.
  - Verified 0 duplicate document titles across all 385 Pathfinder/Youth documents and 11,692 nodes / 11,741 links served by `/api/galaxy`.
  - Overhauled 3D `NEURONS` visual into an anatomical Spinal Cord + Brainstem + Brachial Nerve Plexus + Cerebellum + Bi-Hemispheric Cerebral Cortex with dim fine-stipple resting state, click-to-focus pathway dimming/highlighting, `#neuron-spaces-panel` corner menu, and subtle dotted traveling light-up trails.

## [2026-11-26] Pathfinder Corpus Quality Guard & MindCorpus GLSL 3D Brain Reconstruction
- **Pathfinder Corpus Quality Guard (`tools/ingest_pathfinder_corpus.py`, `data/mazzaroth.db`)**:
  - Audited `pf-*` documents and purged 3 binary/corrupted entries (`pf-en-pages-uploads`, `pf-en-doc-accent-2006-q4`, `pf-en-doc-accent-2010-q1`), rebuilding `chunks_fts` (`Remaining corrupted chunks: 0`, `Total docs: 438`).
  - Added `is_clean_text()` guard to reject `\ufffd`, `\x00`, and binary/control-char dumps during ingestion.
- **MindCorpus GLSL 3D Brain Explorer (`web/js/galaxy.js`, `web/index.html`)**:
  - Reconstructed `NEURONS` mode using `mindcorpus_neural_canvas_3d_brain_explorer.html` as reference: bi-hemispheric cortical point cloud with temporal lobe drop, cerebellum, smoothed frontal pole taper (`frontT`), and medial pole cleft (`Math.sin(bPhi)`).
  - Added custom GLSL `ShaderMaterial`s for glittering cortical nodes (`uTime`, `uHoverPoint` proximity flare), 260 curved `QuadraticBezierCurve3` synaptic pathways with `aAlpha` comet-trail decay, and traveling GLSL pulse heads.
  - Added `#neuron-hud-tools` (`⚡ FIRE`, `SPECTRUM`, `FRONT` / `SIDE` / `TOP` presets) and `#neuron-spaces-panel` domain isolation.

## [2026-11-28] Offline Launcher, Map UX & Contrast, Global UI Scale, RRF Recall, Security CSP & Field Calculators
- **Offline Readiness Launcher (`install.sh`, `~/.local/bin/mazzaroth`)**:
  - Replaced blind `sleep 1` with a `/dev/tcp/127.0.0.1/8080` readiness poll so the browser never opens before the Axum server is listening.
- **Map UX, Contrast & Navigation Tools (`web/js/sections.js`, `web/index.html`)**:
  - Auto-hid Hexagon-only HUD bars (`#hex-layer-bar`, `#hex-layer-legend`, `#map-timeline-dock`) in `OFFLINE` vector map mode; added top-HUD `HEXAGON DATA | OFFLINE STREET MAP` pill switcher, `#map-region-select` dropdown, `+ DOWNLOAD OFFLINE MAP` button, 62-country `#map-download-filter`, offline city fly-to (`#map-city-search`), and 2-click great-circle distance & bearing `#btn-map-ruler`.
  - Fixed Midnight Gold street vs label contrast in `buildStreetStyle()`: muted `roads-line` opacity (`0.36`–`0.68`) and styled `place-labels`, `hood-labels`, and `road-labels` in high-contrast `#f8fafc`/`#e2e8f0` (or `#0f172a` in light mode) with `2.4px`–`2.8px` background halos.
- **Readability, Calculators & Print (`web/css/app.css`, `web/js/app.js`, `web/index.html`)**:
  - Added global UI Readability Scale (`#ui-scale-btn`: `COMFORTABLE` default / `LARGE` / `COMPACT`), Kiosk Presentation Lock (`#kiosk-lock-btn`), `@media print` stylesheet (`#btn-reader-print`), and Offline Field Calculators modal (`#modal-field-calc`: Water Chlorination & Altitude Boiling Point, Temperature & Wind Chill, pH Water Safety, Polaris Latitude).
- **Performance, RRF Recall & Security (`crates/server/src/state.rs`, `crates/server/src/lib.rs`, `crates/server/src/routes/galaxy.rs`, `crates/server/src/routes/ask.rs`)**:
  - Added `galaxy_cache` in `ServerState` for `<5ms` `/api/galaxy` responses (invalidated on node creation).
  - Added domain synonym expansion, Hybrid Reciprocal Rank Fusion (RRF) combining FTS5 + `nomic-embed-text-v2-moe` semantic hits, and retrieval confidence badges in `ask.rs`.
  - Added `Content-Security-Policy` header in Axum enforcing offline/local-only browser connections.
- **Map Ruler Pins, Custom Area Download, Tabbed Survival Toolkit & Kids Academy (`web/assets/kids-taxonomy.json`, `web/index.html`, `web/css/app.css`, `web/js/sections.js`, `web/js/app.js`, `web/js/i18n.js`)**:
  - Added visual MapLibre GeoJSON pins (`A`/`B`) + dashed cyan line for the Distance Ruler (`updateRulerGeoJSON`), keyboard `+`/`=`/`-` map zoom, fixed `toggleDownloadPanel()` wiring, and added `#map-download-custom` (download current map viewport bounds).
  - Redesigned `#modal-field-calc` into a minimalist single-focus tabbed Field Survival Toolkit (`WATER`, `TEMP`, `pH`, `NAV`) with practical field action protocols.
  - Added dedicated `05 KIDS ACADEMY` (`キッズ学習`) section powered by Marble `os-taxonomy` (1,912 topics across 12 subjects, skill checkpoints, practice prompts, and persistent `localStorage` Progress Check).
- **Context-Aware Zone Blue Bento, Nav Highlight Fix, Map Pins & Box Draw, Kids Lock & Badges (`web/index.html`, `web/js/app.js`, `web/js/sections.js`)**:
  - Fixed `switchView()` active nav card highlight/badge/dot so inactive `01 DATABASE` no longer stays highlighted.
  - Replaced `#zone-blue` adult `DATABASE_INDEX` with section-specific bento panels (`renderZoneBlueBento`: Map Epochs & Saved Waypoints, Constellations Navigation Guide, Kids Progress & Badges + `🔒 KIDS LOCK`), eliminating the overlapping bottom `#map-timeline-dock`.
  - Added `📌 PIN` survival waypoint bookmarking and `⛶ BOX DL` 2-corner bounding-box draw download on Offline Street Maps.
- **Sleek Scrollbars, `.nav-num-box` Fix & Habitica + DeepTutor + A2UI Kids Learning (`web/css/app.css`, `web/index.html`, `web/js/app.js`, `web/js/sections.js`)**:
  - Styled global 5px theme-synced scrollbars (`*::-webkit-scrollbar`, `scrollbar-width: thin`) across all panels.
  - Fixed `.nav-num-box` selector so `switchView()` never highlights the outer wrapper or leaves `01 DATABASE` highlighted.
  - Added Habitica-inspired RPG loop (`xp`, `gold`, `streak`, levels/ranks), DeepTutor weak-area tracking (`🎯 WEAK AREAS`), Indexed Filter Cache (`_searchStr`), and SLM-safe A2UI interactive quiz cards (`parseA2uiSafe`) in `05 KIDS ACADEMY`.
- **Nephron-Style Kids Learning Studio, SQLite Progress Sync, Model Spec, Triage Checklists & Service Worker (`docs/MAZZAROTH_MODEL_TRAINING_SPEC.md`, `crates/core/src/db.rs`, `crates/server/src/routes/kids.rs`, `web/sw.js`, `web/js/sections.js`, `web/js/api.js`, `web/js/app.js`, `web/index.html`, `web/css/app.css`)**:
  - Added `docs/MAZZAROTH_MODEL_TRAINING_SPEC.md` defining custom SLM/LoRA roles, zero-hallucination citation rules, A2UI JSON schemas (`quiz`, `checklist`, `flashcards`), bilingual EN/日本語 parity, dataset mix, and eval gates.
  - Added `kids_progress` SQLite table + `GET/POST /api/kids/progress` backend sync so Kids XP, Gold, Streak, Mastered, Weak Areas, Checked Skills, and Shop Badges persist across browser cache clears.
  - Upgraded `05 KIDS ACADEMY` into a Nephron-inspired interactive studio: Daily 3-Topic Quest Banner (`+50 XP / +25 🪙`), Studio Mode Tabs (`📖 LEARN` with clickable `"I Can..."` checkpoints, `🃏 FLASHCARDS` with 3D CSS flip cards, `🧠 QUIZ`), and a Habitica `🛒 REWARD SHOP` in Zone Blue.
  - Upgraded Librarian `CHECKLIST` mode to interactive clickable A2UI triage checklists (`[ ]` ↔ `[✓]` + progress counter) and registered `web/sw.js` Offline App-Shell Service Worker.
- **Aetheris Bento A2UI Academic Studio Reconstruction (`web/index.html`, `web/css/app.css`, `web/js/sections.js`)**:
  - Reconstructed `05 KIDS ACADEMY` using `aetheris_bento_a2ui_learning_studio.html` as the design reference: slim left icon rail (`56px`), whisper-clean subject header (`⌄` curriculum modal + `Next →`), scrollable A2UI Bento Stream (`#kids-bento-stream`: Concept + clickable `"I Can..."` checkpoints, 3D Recall Flashcard, 3-column A2UI Quiz tile, follow-up chips, `{}` JSON toggle, and live Tutor turns), floating prompt bar, and 3-slot bottom mini-dock (`Memory Sync`, `Socratic On/Direct`, `Streak & XP/Gold`).
  - Rebuilt `renderZoneBlueBento('kids')` into Aetheris's 3 serene Right Manager cards: Active Topic Switcher (`‹ [] ›` + `Focus Topic`), Cognitive Depth (`Intuitive` / `Applied` / `Formal`), and Overall Mastery semi-circular SVG Arc Gauge + `🛒` Reward Shop toggle.
- **Kids Academy UX Simplification & Outer Left Dock Integration (`web/index.html`, `web/js/app.js`, `web/js/sections.js`)**:
  - Removed the duplicate inner left rail, raw `{}` JSON dump, and developer jargon (`Memory Synced`, `Socratic`, `Depth 65%`), moving Kids Academy tools (`📚`, `📖`, `🃏`, `🎯`, `🛒`) cleanly into Mazzaroth's outer left dock (`#tools-kids` inside `#zone-yellow`).
  - Added a clear 3-step guided progress bar (`1. Learn & Check` → `2. Flip Cards` → `3. Quick Quiz`) showing one focused, kid-friendly activity at a time with clear `Step 2 →` / `Step 3 →` continuation buttons.
- **Nephron Neural Expansion, Section Color Palettes & Minimal Kids Pill Bar (`web/js/galaxy.js`, `web/index.html`, `web/js/sections.js`)**:
  - Upgraded `NEURONS` mode in `galaxy.js` with `nephron_kinetic_neural_canvas_1.html`-inspired 2,400-node cortical glitter shell, volumetric core bioluminescent aura, 340 section-colored Bezier synaptic pathways, and distinct vibrant data-section palettes (`bible` Gold `#facc15`, `medical` Coral `#fb7185`, `survival` Emerald `#4ade80`, `literature` Cyan `#22d3ee`, `cognitive` Violet `#c084fc`).
  - Minimized `05 KIDS ACADEMY` further by merging the header and `[1 Learn | 2 Cards | 3 Quiz]` magnetic pill bar into one top strip, unifying Step 1 into a single calm card, and adding a 1-click `🎯 Review Weak Topic` DeepTutor shortcut in Zone Blue.
- **Full-System Upgrade: Inline AI Calculators, Kyutai `pocket-tts`, Vector RAM Cache, ECO FPS, Global `⌘K`, SM-2 & Streak Shields (`crates/core/src/db.rs`, `crates/server/src/state.rs`, `crates/server/src/routes/tts.rs`, `crates/server/src/routes/ask.rs`, `web/css/app.css`, `web/index.html`, `web/js/i18n.js`, `web/js/galaxy.js`, `web/js/app.js`, `web/js/sections.js`, `web/js/api.js`)**:
  - Added unified Glass Pill HUD blur (`web/css/app.css`), cognitive lobe illumination in 3D Brain (`setBrainCognitiveState`), and 1-click `🖨` Print Field Card buttons in Kids Academy & Librarian.
  - Extended `⌘K` global search (`web/js/app.js`) to jump directly to Kids Academy lessons, Saved Map Waypoint Pins, Constellations, and Librarian AI queries; added Kids first-time onboarding tour (`#kids-onboarding-tour`) and full EN/日本語 translations for Kids & Map tools (`web/js/i18n.js`).
  - Added `ECO: ON` adaptive particle budget (`2400 → 800` cortical shell nodes + `pixelRatio(1)` in `galaxy.js`), pre-computed in-memory `vec_cache` in `ServerState` (`search_cached_vectors`), and `kidsBySubject` map indexing in `sections.js`.
  - Added Habitica Streak Shields (`🛡️` earned every 7-day streak) and DeepTutor SM-2 Spaced-Repetition (`reviewQueue`, 1d/3d/7d/14d intervals + `🔁 SM-2 Due Review` button).
  - Removed standalone header calculator modal and integrated inline A2UI Survival/Math Calculators (`buildInlineCalculatorCard`) directly inside Librarian replies.
  - Added `/api/tts` and `/api/tts/voices` (`crates/server/src/routes/tts.rs`) powered by local `pocket-tts` (`fantine`, `alba`, `marius`, `cosette`, `eponine`, `jean`, `jane`, `michael`, `paul`, `vera`, `charles`, `george`) for EN, with automatic local `ja-JP` system speech fallback when the interface is in 日本語.
- **Custom Voice Picker, Auto-TTS, Emergency Triage Chips, `⌘K` Hint & CLI `export`/`import` (`web/index.html`, `web/js/sections.js`, `crates/cli/src/main.rs`)**:
  - Replaced native `<select>` voice dropdown with a theme-matched Glass Pill custom menu (`#tts-voice-menu`) + `AUTO: ON/OFF` toggle (`#btn-tts-auto`), added `🔊 LISTEN` on every Librarian reply and `🔊 Read Lesson` in Kids Academy.
  - Added 4 one-tap Emergency Triage chips (`🩸 Bleeding`, `💧 Purify Water`, `🥶 Hypothermia`, `🧭 Night Nav`) above Librarian input, visible `⌘K SEARCH` badge, brain lobe status indicator (`🧠 Brain Lobe: ...`), and top-level `mazzaroth export` / `mazzaroth import` CLI commands.
- **Plural-Stemming & Filler-Word FTS5 Fix (`crates/core/src/db.rs`, `crates/server/src/routes/ask.rs`)**:
  - Added conversational filler words (`something`, `fun`, `fact`, `facts`, `info`, etc.) to `search_by_categories_and_lang` stop-words, stripped trailing plural `-s` (`adventurers` → `"adventurer"*`) so FTS5 prefix matching hits singular & plural handbooks (`Trans-European Division Youth Ministries > Chapter 1: Adventurers`), and added Adventurer curriculum synonyms in `ask.rs`.
- **Database De-Corruption & Compaction, Anti-Bleach Hallucination Guard, Codebase De-Bloating & `Ecliptic-2B`/`1B` Integration (`data/mazzaroth.db`, `docs/ECLIPTIC_1.7B_MODEL_CARD.md`, `crates/core/src/db.rs`, `crates/core/src/config.rs`, `crates/cli/src/main.rs`, `crates/server/src/routes/ask.rs`, `web/index.html`, `web/js/sections.js`, `web/js/galaxy.js`)**:
  - **SQLite Audit, Sanitization & 48% Compaction**: Purged **762 orphan chunks** (`armandoh-video-lectures`, `pf-en-doc-accent-*`, `pf-en-pages-uploads`), sanitized **1,060 corrupted chunks** and **48 documents** (removed 93 null-byte chunks, 30 `\uFFFD` replacement-char chunks, 424 PDF Private-Use `U+E000..U+F8FF` Wingdings bullet chunks, and 657 ASCII control-char chunks), dropped legacy `mazzaroth_fts`, rebuilt `chunks_fts` (21,501 rows) and CJK-only `chunks_fts_ja` (351 rows instead of 21,634 English rows), and ran `VACUUM` — shrinking `data/mazzaroth.db` from **`334 MB` → `174 MB` (`-160 MB / -48%`)** with `PRAGMA integrity_check = ok`.
  - **Permanent Ingest Sanitizer & Multi-Agent Retrieval Hardening**: Added `LibrarianDb::sanitize_db_text` into `ingest_document`, restricted `chunks_ai_ja` trigger to CJK chunks, added CJK mixed-script run extraction (`"標高2000m以上"` → `"煮沸時間"`, `"標高"`), weighted FTS5 title matches via `bm25({fts_table}, 1.0, 8.0, 5.0)`, supplemented multi-term `AND` queries with `OR` hits, and added cross-category fallback in `ask.rs` so no specialist agent ever misses relevant vault records.
  - **Zero Bleach Hallucinations & Codebase De-Bloating**: Replaced the 175-line unprompted water/bleach/chemical calculator (`buildInlineCalculatorCard` in `web/js/sections.js`) with an 18-line pure arithmetic `🧮 A2UI MATH SKILL` card, deleted dead Kids dock state & unused `NEURON_PALETTE`/`NEPHRON_STRATA_STOPS` helpers (`-193` lines across JS), and cleaned `2.9 GB` of `target/` build bloat (`2.9 GB → 442 MB` release-only).
  - **`Ecliptic-2B` & `Ecliptic-1B` Integration & Live Benchmark**: Added `docs/ECLIPTIC_1.7B_MODEL_CARD.md`, set `ecliptic-2b:latest` (`ECLIP2B`) as default LLM with `ecliptic-1b:latest` (`ECLIP1B`) as fast edge companion, formatted retrieved passages as `[DOC: <doc_title>] [1] ...`, and verified live on `/api/ask` (EN Adventurers, EN FM 21-76 3-minute high-altitude water boiling with zero bleach mention, JA `標高2,000m以上の高地では、沸騰時間を3分間沸騰させる必要があります[1]`, and unindexed abstention).
- **SourceBook-Lite in `05 KIDS ACADEMY` (Phases 1–3) (`crates/core/src/db.rs`, `crates/server/src/routes/kids.rs`, `crates/server/src/lib.rs`, `web/index.html`, `web/js/api.js`, `web/js/sections.js`)**:
  - **Phase 1 — Drop-In Source Importer**: Added `POST /api/academy/import` (sanitizes via `LibrarianDb::sanitize_db_text`, splits into 600-char micro-chunks, ingests `.txt`/`.md`/`.json` notes), `GET /api/academy/sources` (lists `academy` + Vault notebooks), and `#kids-source-modal` (`+ SOURCE` / `📥`).
  - **Phase 2 — Grounded Study Pack Generator & Claim Ledger**: Added `academy_packs` SQLite table + `GET/POST /api/academy/pack` caching, 1-click `✨ Study Pack` (`Ecliptic-2B` + `pinnedDocId` generating grounded checkpoints, flashcards, and quiz JSON), and clickable `[SRC §N]` evidence pills (`showAcademyEvidence`).
  - **Phase 3 — 2-Voice Offline Micro-Podcast (`4 Podcast`)**: Added `4 Podcast` step pill + `#kids-rail-podcast`, `🎙 Generate Podcast` (`Ecliptic-2B` 6-turn dialogue JSON), and sequential `/api/tts` (`pocket-tts`) playback (`Host` = `fantine`, `Guide` = `marius`, or `ja-JP` fallback) with live highlighted transcript.
- **TypeScript Offline Suite Launcher & Full Backend Integration (`ui/`, `web/dist/`, `crates/core/src/db.rs`, `crates/server/src/routes/kids.rs`, `crates/server/src/lib.rs`)**:
  - Migrated the user's rewritten TypeScript suite (`mazzaroth_offline_suite_launcher_typescript (1).tsx`) into a Vite + React + TypeScript + Tailwind v4 project (`ui/`) compiling cleanly into `web/dist/` (`assetsDir: 'bundle'`, `111.6 kB` gzipped) with zero data loss and full preservation of `data/mazzaroth.db`, `galaxy/data/bibles/`, `maps/*.pmtiles`, `web/fonts/`, and `web/assets/`.
  - Added backward-compatible SQLite tables `habits_state` and `bible_state` + live endpoints `GET/POST /api/habits`, `GET/POST /api/bible/state`, and `GET /api/datascience/stats`.
  - Created typed client `ui/src/api.ts` and connected all suite workspaces (`DatabaseWorkspace`, `LibrarianWorkspace`, `ResearchWorkspace`, `MapsWorkspace`, `AcademyWorkspace`, `HabitsWorkspace`, `DatascienceWorkspace`, and `BibleWorkspace` with all 66 languages / 226 translations side-by-side + `✦ Ask AI`) to the live Rust Axum backend.

## [2026-12-10] 6-Pillar Consolidation, Universal Themes, Drafting Rulers, Packaging & `llama.cpp`
- **6-Pillar Ecosystem & Repo Sync (`tools/sync-app-repos.sh`, `manifest.json`)**:
  - Consolidated the suite into 6 cohesive pillars (`nebula`, `astrolabe`, `vesper`, `spectra`, `solstice`, `nova`) synced to standalone GitHub repos (`Alartist40/*`) with SHA-256 `manifest.json` updates (`GET /api/updates/check`, `POST /api/updates/apply`).
  - Added `packaging/build-appimage.sh` (`x86_64` & `aarch64`), GitHub Actions CI for Linux AppImages + Windows `.exe`, auto-browser launch on `mazzaroth serve` (`--no-open` opt-out), and automatic local `llama-server` startup from `data/bin/` + `data/models/*.gguf`.
- **Universal Architectural UX (`ui/src/context/SuiteContext.tsx`, `ui/src/components/DraftingRulers.tsx`, `ui/src/components/ArchitecturalFrame.tsx`)**:
  - Unified 4 system themes (`Cream`, `Night`, `Terracotta`, `Amethyst`) across all 6 pillars, added mouse-tracking calibrated drafting rulers (`DraftingRulers.tsx`), custom SVG icons (`Icon.tsx`, replacing emoji slop), full EN / 日本語 translations, and 4 procedural WebAudio SFX profiles (`crystal`, `mechanical`, `wood`, `muted`).
- **Debloat & Shared Components (`ui/src/components/ReaderHighlightBar.tsx`)**:
  - Deleted unused dead code (`WorkspaceShell.tsx`) and extracted shared `<ReaderHighlightBar />` across `EgwWorkspace.tsx` and `JymWorkspace.tsx`; connected full Bible & EGW book covers and 122 EGW JSON books.

## [2026-12-11] 19 Cross-Pillar Immersion & Kid-Friendly Features
- **Astrolabe (`ConstellationsWorkspace.tsx`, `MapsWorkspace.tsx`)**: Added Celestial Dome 360° drag/zoom, `DISCOVERY` mode (`+15 XP`), Live Star-Hopping Laser Guide (`Polaris`, `Pleiades`, `Sirius` with `playStarHop`), Constellation Lore + `"Mark Seen Tonight"` sky logbook, `ECLIPSE & PHASE LAB` interactive Sun/Moon/Earth shadow scrubber, and persistent Offline Field Pin Stickers (`+CAMP`, `+WATER`, `+LOOKOUT`, `+STAR`) synced to the dome horizon.
- **Vesper (`BibleWorkspace.tsx`, `SanctuaryWalkthrough.tsx`, `EgwWorkspace.tsx`, `JymWorkspace.tsx`, `sfx.ts`)**: Added `Sanctuary 3D` interactive walkthrough, `MEMORY ECHO` word-blank verse trainer (`25% / 50% / 75%`), procedural WebAudio ambient soundscapes (`campfire`, `rain`, `wind`), chapter completion seals (`★ SEAL`), JYM `Field Decision Trees`, and interactive SVG `Knot-Tying Animator` (`Step 1 → 6` + rope tension slider for Square, Bowline, Clove, Taut-Line).
- **Nebula (`DatabaseWorkspace.tsx`, `NebulaWorkspace.tsx`)**: Added `▶ FOLLOW TRAIL` Story Mode camera tour, topic clustering `MAGNETS`, expanding node focus pulse rings, and Drop-to-Wiki animated SVG particle ingestion burst.
- **Nova (`NovaWorkspace.tsx`)**: Added kid-friendly 3D presets (`Tent`, `Compass`, `Rocket`, `Beacon`), `SNAP ON/OFF` `0.5`-unit grid snapping, `MODE: CLAY | BLUEPRINT | TURNTABLE`, `.PNG` snapshot export, and Biblical/Survival Diorama Challenges.
- **Spectra (`DatascienceWorkspace.tsx`, `SpectraWorkstation.tsx`)**: Added Daniel 2/7 `TIME-WHEEL` scrubber cross-linked to `CHRONICLE TIMELINE`, Kinship `SPOTLIGHT` + lifespan overlap bar, and 1-click `ELI10` plain-English chart narrator on reactive notebook blocks.
- **Solstice (`HabitsWorkspace.tsx`, `habitsReward.ts`)**: Added `SEAL BOOK` cross-app mastery stamp album (`getMasterySeals` / `recordMasterySeal`) and dynamic `Streak Lantern` SVG flame meter.

## [2026-12-13] Security Red-Team Hardening, 3D/SQLite Green-Energy Optimization & 18-App Flagship Expansion
- **10 Security & DoS Patches (`crates/core/src/db.rs`, `crates/server/src/routes/{updater,kids,maps,tts,lora,wiki,notes}.rs`, `crates/server/src/lib.rs`, `ui/src/workspaces/BibleWorkspace.tsx`)**:
  - Enforced canonical `data/` containment on `attach_database_pack` and `POST /api/packs/mount` (blocking arbitrary host SQLite exfiltration via `/api/datascience/sql`), blocked writable `PRAGMA ... = ...` and `LOAD_EXTENSION`, restricted `/api/updates/apply` to `Alartist40` GitHub origins with traversal-safe filenames, restricted `/maps/{filename}` strictly to canonical `.pmtiles` inside `maps_dir` and `/api/maps/fetch` custom `source` to `https://build.protomaps.com/*.pmtiles`, added 15 MB + `RIFF` WAV verification on `/api/tts/clone`, added `#[serde(alias = "content")]` + 2 MB cap on `/api/wiki/ingest` and 512 KB cap on `/api/notes`, added `nosniff` + `SAMEORIGIN` + 20 MB `DefaultBodyLimit`, and HTML-escaped printable study sheets.
- **CPU, RAM & 3D Green-Energy Optimizations (`crates/server/src/routes/status.rs`, `crates/cli/src/main.rs`, `ui/vite.config.ts`, `ui/src/components/Tabernacle3DExplorer.tsx`)**:
  - Replaced full-table `list_notes()`/`list_nodes()`/`list_links()` allocations in `/api/status` with `O(1)` `SELECT COUNT(*)` queries (`count_notes`, `count_links`).
  - Added `mazzaroth serve --low-ram` (4 MB SQLite cache cap, `mmap_size = 0`), `mazzaroth doctor --report`, `/api/storage`, `/api/storage/clean`, `/api/mzpacks`, `/api/doctor/report`, and `tools/optimize-covers.sh`.
  - Split `three` into `vendor-three` (`Tabernacle3DExplorer` `640 kB → 64.8 kB`), stopped 60 FPS React `setState` thrashing on stationary cameras in `Tabernacle3DExplorer`, added `document.hidden` + `perfMode` (`60/30/15 FPS`) throttling and recursive scene geometry/material disposal, and enriched Tabernacle Studio models (Exod 27:4 woven bronze grate & firewood logs; Exod 38:8 mirror-bronze laver medallions & water ripples).
- **Consolidated Astro Almanac & Flagship Workstation Expansion (`AstronomyAlmanacWorkspace.tsx`, `HeliosWorkspace.tsx`, `CadenceWorkspace.tsx`, `LedgerWorkspace.tsx`, `LoomWorkspace.tsx`, `LyraWorkspace.tsx`, `BotanyWorkspace.tsx`, `TutorialModal.tsx`)**:
  - Consolidated 2D/3D Celestial Dome, Interactive Keplerian Planetary Orrery, High-Detail Multi-Layer Vector Planets, Solar/Lunar Eclipse Time-Scrubber, and Night-Vision Red Mode into **Astro Almanac**.
  - Expanded **Helios** (24h Solar vs. Battery SoC SVG chart, appliance presets, inverter surge sizer, 3-season tilt protractor, cold-temp MPPT string builder, NEC AWG wire/fuse calculator, `.MD` BOM export), **Cadence** (8-hymn animated 5-line musical staff, transpose, chord pads, 15-key polyphonic organ/piano/strings/bell keyboard, swinging pendulum metronome + tap tempo, interval/triad ear training), **Ledger** (family calorie/water days-of-autonomy dashboard, 1-click `-`/`+` steppers, FIFO expiry alerts, 12-month seed planting calendar, 72h go-bag checklist), and **Loom** (multi-deck editor, bulk `Q | A` paste importer, 3D flip-card tester, auto-generated multiple-choice exam simulator, printable flashcard sheet, `.mzpack.json` import/export) with full 5-language (`EN/JA/ES/FR/PT`) and 4-theme parity.
- **Cadence Pure-Rust OMR, Grand Staff (`RH`/`LH`) & 14-Voice Sanctuary Audio (`crates/core/src/omr.rs`, `crates/server/src/routes/wiki.rs`, `ui/src/utils/cadenceAudio.ts`, `ui/src/utils/musicImport.ts`, `ui/src/workspaces/CadenceWorkspace.tsx`)**:
  - Built Pure-Rust Sheet Music OMR (`POST /api/cadence/omr`) with Otsu thresholding, staff-line & vertical stem stripping, beamed eighth-note detection, and beat-aligned `S/A/T/B` Grand Staff extraction, plus `.musicxml`/`.mid` drag-and-drop import and `.mid` export (`exportHymnToMidiBytes`).
  - Upgraded `DarkStaffRenderer` to 2-system paginated Grand Staff (`RH` Treble + `LH` Bass `𝄢` + ledger lines + `breve`/`dotted-eighth`/`triplet`/`32nd`/rests), added `LH`/`RH` keyboard indicators, `S/A/T/B` choir mixer, WebSerial ESP32 Piano LED sync, and a 14-voice Sanctuary Audio Engine with Cathedral Reverb + `getDiatonicHarmony`.





