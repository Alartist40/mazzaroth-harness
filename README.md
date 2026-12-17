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

## 5. Modular 18-App Sovereign Ecosystem (3 Family Access Tiers)

Core harness: `Alartist40/mazzaroth-harness`. Standalone 6-pillar repositories synced via `./tools/sync-app-repos.sh`:
- **`nebula`** — 3D Galaxy/Neuron Vault (11,600+ nodes, Story Mode trails, Black Hole mode), Claude-Office 5-Room Librarian AI, Bento Discover News & Drop-to-Wiki
- **`astrolabe`** — Dedicated Sovereign Cartography & Biblical Atlas (PMTiles Globe, 12 Biblical Landmarks, 12-stop Historical Journey Trails with offline TTS narration, Naismith’s Rule hiking bearing/time, 4D Barometer)
- **`almanac` (Astro Almanac)** — Unified Astronomy Hub: 2D/3D Full-Sphere Celestial Dome, Keplerian Planetary Orrery & Detailed 8-Planet Vector Atlas, Solar/Lunar Eclipse Time-Scrubber, Messier/Lunar/Meteor catalogs & Red Night-Vision Mode
- **`vesper`** — 66-Book Bible + Strong's Lexicon + 21 EGW Daily Devotionals (7,699 readings) + 8 EGW Bible Commentaries (574 sections) + Printable Study Sheets, High-Detail 3D Tabernacle & Sacred Objects Studio, and 122 EGW Books
- **`jym`** — Standalone Junior Youth Ministry & Pathfinder Honors (Grades, Field Decision Trees, 6-Step Knot-Tying Animator, Morse & Survival Kit Builder)
- **`spectra`** — Bible Chord, Prophecy Time-Wheel, Expanded Kinship Genealogy + Chronicle Timeline Sync, 14-Era Chronicle Documentary & Reactive SQLite/Python Notebook
- **`solstice`** — Academy Flashcards/Quizzes & Daily GitHub-Style Habit Grids (Mastery Seal Stamp Book & Streak Lantern)
- **`nova`** — Procedural 3D Creation Studio (Pathfinder/Sanctuary Blueprint Templates, Snap Grid, Clay/Blueprint/Turntable, `.OBJ`/`.PNG` export) & Live Sprite-Sheet Animator
- **Companion Sovereign Apps** — **`orion`** (Kids Turn-Based Battle Crossword, Speed Reader, Speak to Beat, Verse Scramble, Star-Hopper Memory, Morse Dash, Botany Triage, Timeline Sorter, 4P Family Trivia, Daily Quests, Hero Armory & 12-Card Binder), **`library` (Athenaeum)** (Wooden Bookshelf, Local PDF Reader, Spine Progress Ribbons & Nebula Indexer), **`botany` (Botany Atlas)** (Visual Leaf/Flower/Season ID Matrix + Foraging Safety), **`field` (Chronos & Hermes)** (AES-256-GCM Encrypted Journal, 2-Way Morse Keyer & Reticulum/LoRa Bridge), **`lyra`** (Offline Pocket-TTS Voice Cloning & Handy STT Studio), **`pyxis`** (30-Day Python Interactive Code Tracer), **`helios`** (24h Off-Grid Solar, Tilt, MPPT & AWG Wire Workstation), **`cadence`** (Animated Staff Hymnal, Polyphonic Organ/Piano Keyboard, Pendulum Metronome & Ear Training), **`ledger`** (Household Calorie/Water Autonomy, 12-Month Seed Calendar & 72h Go-Bag), and **`loom`** (Bulk Flashcard/Quiz/`.mzpack` Authoring Studio).

All 18 apps inherit **3 Family Access Tiers** (`Kid`, `Casual`, `Pro` with Parent PIN + `mazzaroth reset-pin`), **4 universal themes** (`Cream`, `Night`, `Terracotta`, `Amethyst`), **calibrated drafting rulers**, **5 languages** (`EN`, `JA`, `ES`, `FR`, `PT`), **⌘K global search**, **Hardware Frame-Rate Governor** (`60 / 30 / 15 FPS`), and **procedural WebAudio SFX**.

Large offline datasets (`>100 MB` SQLite, PMTiles, GGUF) are distributed via **GitHub Releases** (up to 2 GB per release asset) and indexed in `manifest.json` rather than committed into git history.

Bundled offline archives under `resources/` (gitignored large files, served at `/resources/`):
- `resources/pdf/` — 122 Ellen G. White book PDFs, linked from the EGW reader (`egw-index.json`).
- `resources/catalogs/egw-devotionals/epub/` and `.../egw-commentaries/epub/` — 20 + 8 source EPUBs, linked from the Bible devotional reader and commentary drawer.
- `resources/gcyouth/{english,spanish}/` — 97 English + 54 Spanish official Pathfinder / Adventurer / Master Guide / youth-leader PDFs, browsable in the JYM workspace (**Official Manuals** tab).
- `resources/hymnals/` — 10 Adventist hymnals (5,397 hymns JSON + sheet-music PDFs), browsed in Cadence.
- `resources/terra-silvae/` — 305 plant species / 846 regional photos, browsed in Botany.

---

## 6. Repository Layout

```text
mazzaroth/
├── crates/              # Rust workspace (core, server, cli)
├── ui/                  # TypeScript + React frontend source
├── web/dist/            # Compiled production UI bundle
├── resources/           # Book covers, JSON catalogs & offline archives (see below)
├── content/             # Ingestible JSON corpora (egw, wikipedia, gutenberg, ...)
├── data/                # Live mazzaroth.db, models/, bin/, updates/ (gitignored)
├── maps/                # Offline PMTiles vector maps (gitignored)
├── packaging/           # AppImage build script (x86_64 & aarch64)
├── .github/workflows/   # Automated Linux AppImage + Windows .exe CI
├── manifest.json        # Release & per-module update manifest
└── tools/               # Sync & data utilities
```
