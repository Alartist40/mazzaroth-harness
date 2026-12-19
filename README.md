# Mazzaroth — Sovereign Offline Knowledge & Celestial Suite

Mazzaroth is a local-first, offline-capable knowledge daemon and modular workspace suite built in **Rust (Axum + SQLite FTS5)** with a **TypeScript + React + Canvas** web interface.

---

## 1. Download & Launch (End Users)

Download the build for your computer from [**GitHub Releases**](https://github.com/Alartist40/mazzaroth-harness/releases/latest):

| Platform | File | How to Launch |
| --- | --- | --- |
| **Linux (Intel/AMD 64-bit)** | `Mazzaroth-x86_64.AppImage` | `chmod +x Mazzaroth-x86_64.AppImage` → double-click (or run `./Mazzaroth-x86_64.AppImage`) |
| **Linux (ARM64 / Raspberry Pi)** | `Mazzaroth-aarch64.AppImage` | `chmod +x Mazzaroth-aarch64.AppImage` → double-click |
| **Windows (64-bit)** | `Mazzaroth-x86_64-windows.exe` | Double-click `Mazzaroth-x86_64-windows.exe` |

**Automatic Browser Launch:** When you launch Mazzaroth, it starts the local server on `http://127.0.0.1:8080` and **automatically opens your browser**. Pass `--no-open` if running on a headless server.

---

## 2. In-App Updates (Launcher & Modules)

Mazzaroth includes an ArtCraft-style, SHA-256-verified manifest updater:
1. Open the Mazzaroth Launcher and click the **`ALL UP TO DATE`** / **`UPDATE`** button in the toolbar.
2. Mazzaroth fetches `manifest.json` from GitHub Releases, compares your Launcher and module versions, verifies every downloaded package's **SHA-256 checksum**, and stages updates atomically in `data/updates/`.

### Publishing a New Release (Maintainer)
Push a version tag to build Linux `x86_64` AppImage, Linux `aarch64` AppImage, Windows `.exe`, and signed `manifest.json` automatically via GitHub Actions:
```bash
git tag v0.1.0
git push origin v0.1.0
```
To build an AppImage locally on Linux:
```bash
./packaging/build-appimage.sh x86_64   # or aarch64
```

---

## 3. Local Offline AI (`llama.cpp` — Zero Ollama Required)

Mazzaroth supports **local `llama.cpp` (`llama-server`)** directly with zero external daemon setup:
1. Place the `llama-server` binary (from [ggml-org/llama.cpp releases](https://github.com/ggml-org/llama.cpp/releases)) into `data/bin/llama-server` (Windows: `data/bin/llama-server.exe`).
2. Place any `.gguf` model into `data/models/`.
3. Launch Mazzaroth — it auto-starts `llama-server` on `127.0.0.1:8081` and routes `/api/ask` to it automatically (falling back to Ollama `11434` or offline SQLite FTS5 search if no LLM is running).

---

## 4. Development & Data Ingestion

```bash
# 1. Build frontend (outputs to web/dist/)
cd ui && npm install && npm run build

# 2. Run Rust backend (auto-opens http://127.0.0.1:8080; add --low-ram on 2 GB SBCs)
cd .. && cargo run --release --bin mazzaroth -- serve

# 3. Run zero-telemetry redacted diagnostic report (for user support)
cargo run --release --bin mazzaroth -- doctor --report

# 4. Ingest JSON books/articles into data/mazzaroth.db
cargo run --release --bin mazzaroth -- ingest content/egw
```

---

## 5. Consolidated 9-Pillar Sovereign Ecosystem + Community Launcher

Mazzaroth consolidates the suite into **9 core pillars** (`v0.0.0`, trial status explicitly badged on modules in active development) plus **7 opt-in open-source Community apps**:

### Core Pillars (`Alartist40/mazzaroth-harness`)
- **`Nebula`** — 3D Galaxy/Neuron Vault (projects thousands of SQLite + structured Herbal, Kampo, Terra Silvae, Japan Flora & GC Youth nodes), Librarian AI (5-Room Office), Discover News, Drop-to-Wiki (`TRIAL`) & Athenaeum Library (wooden shelf + balanced 2-page PDF/book reader, Herbal/Pathfinder aisles, auto-layout)
- **`Terra`** — Offline/Online/Bible Cartography (`Orbis` maps with layered-blue vector styling & gold arterial highways, **Satellite 3D Story Trail Player** with 10 narrated journeys incl. Jesus, Paul, Exodus, Abraham, Elijah, David, Nehemiah, Seven Churches & Reformation, 1-click Scripture badge → Sanctuary deep-link, opt-in `3D MTNS` Terrarium DEM elevation proxy cached offline at `/api/maps/tile/dem/`, curved trails, God's Eye View callout pins, Study Tabs + Printable Study Cards, PMTiles regional packs, GPS/GPX tools), **Silvae** Botany Atlas (`TRIAL`, 305 species / 846 photos + Kampo/King's lookup), & **Ledger** Pantry (`TRIAL`)
- **`Sanctuary`** — 66-Book Bible (interactive shelf + Strong's Lexicon + 21 EGW Daily Devotionals / 7,699 readings + 8 EGW Bible Commentaries / 574 sections + 3D Tabernacle), 122-Book EGW Archive (shelf + linked PDFs), & **Cadence** Hymnal (`TRIAL`, 10 hymnals / 5,397 hymns + Rust OMR)
- **`Spectra`** (`TRIAL`) — Bible Cross-Reference Chord, Prophecy Time-Wheel, Kinship Genealogy, 14-Era Chronicle Timeline & Reactive SQLite/Python Data Science Workstation (5 verified live SQL analytics presets + `.CSV` export over `mazzaroth.db`)
- **`Academy`** (`TRIAL`) — Consolidated learning & evaluation suite: 30-Day **Pyxis** Python Tracer, **12 JYM / Pathfinder Courses** (36 full lessons + live vault lookup + 151 Official GC Youth PDFs + 1:1 knot diagrams), **Helios** Off-Grid Solar, **10 Evaluation Quiz/Flashcard Decks** (with 100% offline SQLite deck synthesis when no LLM is running) & **Loom** `.mzpack` Authoring
- **`Studio`** (`TRIAL`) — Procedural 3D Mesh Synthesizer (Nephron/Sculta `/api/cad/generate` + 6 offline multi-part recipes, `.OBJ`/`.PNG` export) & **Lyra** offline voice/STT studio
- **`Pharos`** (`TRIAL`) — Field Ops: `01 · Chronos` Encrypted AES-256-GCM Journal + Off-Grid Triage Lookup, `02 · Hermes` 2-Way Morse Keyer + Reticulum/LoRa Bridge, & `03 · Ops & Waypoints` (72-Hour Readiness SOP Checklist + live synced Terra Orbis GPS waypoints)
- **`Orion`** (`TRIAL`) — Kids & Family Hub: **6 Biblical Hero Classes** (`Prophet`, `Crusader`, `Samaritan`, `Berean Scribe`, `Shepherd`, `Pathfinder`), **4-Column Habitica RPG Board** (`Habits`, `Dailies`, `Boss Quests`, `Gold Market & Stables` with 8 Eggs / 5 Elixirs / 8 Boss Chapters), Battle Crossword, Speed Reader, Speak to Beat, Verse Scramble & **8-Game Arcade** (incl. *Scripture Book Order Sprint* & *Pathfinder Survival Blitz*)
- **`Caelum`** — Interactive 2D/3D Celestial Dome, Keplerian Planetary Orrery, 8-Planet Vector Atlas, Eclipse Time-Scrubber & Messier/Meteor Catalogs

### Community Open-Source Apps (Opt-In, Pro/Casual)
- **ArtCraft** (`storytold`), **God's Eye View** (`bilawalsidhu`, managed localhost preview on `:5179`), **Kiwix Offline**, **Organic Maps**, **Stellarium Web**, **Podman & Desktop**, and **qBittorrent**.

All apps inherit **3 Family Access Tiers** (`Kid`, `Casual`, `Pro` with Parent PIN + `mazzaroth reset-pin`), **4 universal themes** (`Cream`, `Night`, `Terracotta`, `Amethyst`), **calibrated scroll-synced drafting rulers**, **5 languages** (`EN`, `JA`, `ES`, `FR`, `PT`), **⌘K global search**, **Hardware Frame-Rate Governor**, and **procedural WebAudio SFX**.

Large offline datasets (`>100 MB` SQLite, PMTiles, GGUF) are distributed via **GitHub Releases** and indexed in `manifest.json` rather than committed into git history.

Bundled offline archives under `resources/` and `content/` (personal-use packs gitignored):
- `data/mazzaroth.db` — **776 documents / 88,764 FTS5 chunks** (public-only ingest: 752 docs; includes `content/offgrid/` medical, survival & King's American Dispensatory herbal packs).
- `resources/offgrid/` — Dr. Duke's CC0 herbal tables (7), Kampo formulas/crude drugs/compounds, and Japan flora checklists/photos.
- `resources/pdf/` — 122 Ellen G. White book PDFs, linked from the EGW reader (`egw-index.json`).
- `resources/catalogs/egw-devotionals/epub/` and `.../egw-commentaries/epub/` — 20 + 8 source EPUBs, linked from the Bible devotional reader and commentary drawer.
- `resources/gcyouth/{english,spanish}/` — 97 English + 54 Spanish official Pathfinder / Adventurer / Master Guide / youth-leader PDFs, browsable in **Academy → JYM → Official Manuals**.
- `resources/hymnals/` — 10 Adventist hymnals (5,397 hymns JSON + sheet-music PDFs), browsed in **Sanctuary → Cadence**.
- `resources/terra-silvae/` — 305 plant species / 846 regional photos, browsed in **Terra → Silvae**.
- `docs/OFFGRID_KNOWLEDGE_SOURCES.md` — Canonical source, license, redistribution tier & schema register.
- `docs/MISSING_RESOURCES_PLACEHOLDERS.md` — Exact auto-wired image/sprite/diagram placeholder paths ready for custom artwork drop-in.

---

## 6. Repository Layout

```text
mazzaroth/
├── crates/              # Rust workspace (core, server, cli)
├── ui/                  # TypeScript + React frontend source
├── web/dist/            # Compiled production UI bundle
├── resources/           # Book covers, JSON catalogs & offline archives (see below)
│   ├── offgrid/            # Redistributable structured JSON packs (herbal, Japan flora)
│   └── offgrid-personal/   # Gitignored personal-use packs (never in releases)
├── content/             # Ingestible JSON corpora (egw, wikipedia, gutenberg, offgrid, ...)
│   └── offgrid-personal/   # Gitignored personal-use JSON packs (never in releases)
├── data/                # Live mazzaroth.db, models/, bin/, updates/ (gitignored)
├── maps/                # Offline PMTiles vector maps (gitignored)
├── packaging/           # AppImage build script (x86_64 & aarch64)
├── .github/workflows/   # Automated Linux AppImage + Windows .exe CI
├── manifest.json        # Release & per-module update manifest
└── tools/               # Sync & data utilities
```
