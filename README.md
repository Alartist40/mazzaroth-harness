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

# 2. Run Rust backend (auto-opens http://127.0.0.1:8080)
cd .. && cargo run --release --bin mazzaroth -- serve

# 3. Ingest JSON books/articles into data/mazzaroth.db
cargo run --release --bin mazzaroth -- ingest content/egw
```

---

## 5. Modular 6-Pillar App Ecosystem

Core harness: `Alartist40/mazzaroth-harness`. Standalone pillar repositories (synced via `./tools/sync-app-repos.sh`):
- **`nebula`** — 3D Galaxy/Neuron Vault (Story Mode trails, topic clustering magnets, node pulse rings), Librarian AI, Research & Drop-to-Wiki (particle ingestion burst)
- **`astrolabe`** — Offline PMTiles Earth Globe (field pin stickers syncing GPS coordinates) & Celestial Alt/Az Sky Dome (Discovery Mode, Star-Hopping laser guide, Constellation lore & sky logbook, Eclipse & Moon Phase lab)
- **`vesper`** — 66-Book Bible + Strong's Lexicon (Memory Echo word-blank trainer, 3D Sanctuary walkthrough, procedural campfire/rain/wind soundscapes, chapter seals), 122 EGW Books & JYM Curriculum (Pathfinder grades, Field Decision Trees, Knot-Tying Step Animator)
- **`spectra`** — Bible Chord, Prophecy Time-Wheel scrubber, Kinship Spotlight & Chronicle Timeline + Live Read-Only SQLite SQL & Python Reactive Notebook (`ELI10` chart narrator)
- **`solstice`** — Academy Flashcards/Quizzes & Daily GitHub-Style Habit Grids (Cross-App Mastery Seal Stamp Book & dynamic Streak Lantern)
- **`nova`** — Procedural 3D Creation Studio (kid-friendly presets, Snap Grid, Clay/Blueprint/Turntable shutter, Diorama Challenges, `.OBJ` & `.PNG` export)

All 6 pillars inherit the **universal theme system** (`Cream`, `Night`, `Terracotta`, `Amethyst`), **calibrated drafting rulers**, **EN / 日本語** localization, **⌘K global search**, and **procedural WebAudio SFX**.

Large offline datasets (`>100 MB` SQLite, PMTiles, GGUF) are distributed via **GitHub Releases** (up to 2 GB per release asset) and indexed in `manifest.json` rather than committed into git history.

---

## 6. Repository Layout

```text
mazzaroth/
├── crates/              # Rust workspace (core, server, cli)
├── ui/                  # TypeScript + React frontend source
├── web/dist/            # Compiled production UI bundle
├── resources/           # Book covers & lazy JSON catalogs
├── content/             # Ingestible JSON corpora (egw, wikipedia, gutenberg, ...)
├── data/                # Live mazzaroth.db, models/, bin/, updates/ (gitignored)
├── maps/                # Offline PMTiles vector maps (gitignored)
├── packaging/           # AppImage build script (x86_64 & aarch64)
├── .github/workflows/   # Automated Linux AppImage + Windows .exe CI
├── manifest.json        # Release & per-module update manifest
└── tools/               # Sync & data utilities
```
