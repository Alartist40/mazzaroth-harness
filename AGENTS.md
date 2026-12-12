# AGENTS.md — Mazzaroth Project Conventions & Permissions

## 1. Project Overview

Mazzaroth is a sovereign, local-first cognitive memory daemon, MCP server, and 6-pillar modular knowledge & celestial suite built in Rust (Axum + SQLite FTS5) with a TypeScript + React + Canvas frontend (`ui/` → `web/dist/`).

### Repository Architecture

- `crates/`: Rust workspace — `core` (SQLite FTS5 persistence, `--low-ram` SBC PRAGMA tuning, config, notes, provenance, PMTiles reader, closed-form offline astrometry engine `sky.rs`, scripture/constellation loaders), `server` (Hardened Axum HTTP API with Gzip compression, `nosniff`/`SAMEORIGIN`/CSP headers & 20 MB body cap: `/api/status`, `/api/galaxy`, `/api/search`, `/api/read`, `/api/tree`, `/api/sky`, `/api/ask`, `/api/maps`, `/api/maps/fetch`, `DELETE /api/maps/{file}`, `/api/habits`, `/api/bible/state`, `/api/datascience/stats`, `/api/academy/*`, `/api/tts`, `/api/stt`, `/api/lora/*`, `/api/storage`, `/api/storage/clean`, `/api/mzpacks`, `/api/doctor/report`, `/api/updates/*`), `cli` (`mazzaroth` binary: `serve [--low-ram]`, `ingest`, `doctor [--report]`, `reindex`, `export`, `import`, `reset-pin`, `maps fetch/list` — auto-opens browser on `serve` unless `--no-open`).
- `ui/`: TypeScript + React + Tailwind v4 frontend (18 modular apps in `ui/src/workspaces/`, shared components in `ui/src/components/`, compiled into `web/dist/` with dedicated `vendor-three` Rollup chunking) powering the 6 flagship pillars + 12 sovereign companion apps:
  - `nebula`: 3D Galaxy/Neuron Vault (Story Mode trails, topic magnets, Black Hole mode), Claude-Office 5-Room Librarian AI, Bento Discover News & Drop-to-Wiki.
  - `astrolabe`: Dedicated Sovereign Cartography & Biblical Atlas (PMTiles Globe, 12 Biblical Landmarks, 12-stop Historical Journey Trails with offline TTS narration, Naismith’s Rule hiking bearing/time, 4D Barometer).
  - `almanac` (**Astro Almanac**): Unified Astronomy Hub — 2D/3D Full-Sphere Celestial Dome, Keplerian Planetary Orrery & 8-Planet Detailed Vector Atlas, Solar/Lunar Eclipse Time-Scrubber, Messier/Lunar/Meteor catalogs & Red Night-Vision Mode.
  - `vesper`: 66-Book Bible + Strong's Lexicon + 21 EGW Daily Devotionals (7,699 readings) + 8 EGW Bible Commentaries (574 sections) + Printable Study Sheets, High-Detail 3D Tabernacle & Sacred Objects Studio, and 122 EGW Books.
  - `jym`: Standalone Junior Youth Ministry & Pathfinder Honors (Grades, Field Decision Trees, 6-Step Knot-Tying Vector Animator, Morse & Survival Kit Builder).
  - `spectra`: Bible Cross-Reference Chord, Prophecy Time-Wheel, Expanded Kinship Genealogy + Timeline Sync, 14-Era Chronicle Timeline & Reactive SQLite/Python Workstation.
  - `solstice`: Academy Flashcards/Quizzes & Daily GitHub-Style Habit Grids (Mastery Seal Book, Streak Lantern).
  - `nova`: Procedural 3D Creation Studio (Pathfinder/Sanctuary Blueprint Templates, Snap Grid, Clay/Blueprint/Turntable, `.OBJ`/`.PNG` export) & Live Sprite-Sheet Cropper/Animator.
  - Companion Sovereign Apps: `orion` (Kids Turn-Based Battle Crossword, Speed Reader, Speak to Beat, Verse Scramble, Star-Hopper Memory, Morse Dash, Botany Triage, Timeline Sorter, 4P Family Trivia, Daily Quests, Hero Armory & 12-Card Binder), `library` (**Athenaeum** Wooden Bookshelf + Local PDF Reader + Spine Progress Ribbons + Nebula FTS5 Indexer), `botany` (**Botany Atlas** Visual Leaf/Flower/Season ID Matrix + Vault & Foraging Safety), `field` (**Chronos & Hermes** AES-256-GCM Encrypted Field Journal, 2-Way Morse Paddle & Reticulum/LoRa Bridge), `lyra` (Offline Pocket-TTS Voice Cloning & Handy STT Studio), `pyxis` (30-Day Python Interactive Code Tracer), `helios` (24h Off-Grid Solar, Tilt, MPPT & AWG Wire Workstation), `cadence` (Animated Staff Hymnal, Polyphonic Organ/Piano Keyboard, Pendulum Metronome & Ear Training), `ledger` (Household Calorie/Water Autonomy, 12-Month Seed Calendar & 72h Go-Bag), and `loom` (Bulk Flashcard/Quiz/.mzpack Authoring Studio).
- `web/`: Production compiled bundle (`web/dist/`), vendored offline assets (`vendor/`), and complete 256-range Klokantech Noto Sans CJK glyph PBFs (`fonts/Noto Sans Regular/`).
- `resources/`: Bible & EGW book covers and lazy-loaded JSON catalogs (`resources/catalogs/`).
- `data/`: Live database `data/mazzaroth.db` (CLI `--db` default), `data/models/` (`.gguf` for auto-started `llama-server`), `data/bin/`, `data/updates/` (gitignored).
- `maps/`: Offline vector tiles served at `/maps/{filename}` (`world.pmtiles` + street packs, gitignored).
- `content/`: Seed & ingested corpus JSON (`content/pd-demo/`, `content/egw/`, `content/ja/`, etc.) consumed by `mazzaroth ingest`.
- `packaging/` & `.github/workflows/`: Automated Linux AppImage (`x86_64`, `aarch64`), Windows `.exe`, and SHA-256 `manifest.json` release pipeline.
- `tools/`: Sync (`tools/sync-app-repos.sh`) & ingestion utility scripts.
- `docs/`: Reference docs — `SCHEMA.md`, `SOURCING.md`, `AUDIT.md`, `ECLIPTIC_1.7B_MODEL_CARD.md`, `MAZZAROTH_MODEL_TRAINING_SPEC.md`, `contract-probes.txt`.
- Root harness: `PLAN.md`, `GATES.md`, `IMPLEMENT.md`, `README.md`, `AGENTS.md`, `manifest.json`, `install.sh`.

## 2. Tool Permissions & Rules

### Allowed (Auto)
- Reading, searching, analyzing all files in `crates/`, `web/`, `docs/`, `content/`, `tools/`, `galaxy/data/`, `constellation/data/`.
- Running cargo commands (`cargo check`, `cargo test`, `cargo build`).
- Updating documentation and gate ledgers (`PLAN.md`, `GATES.md`, `IMPLEMENT.md`, `docs/AUDIT.md`, `README.md`).

### Restricted / Ask First
- Destructive operations (`rm -rf`, force resets, schema deletions).
- Modifying core database schema without backward-compatible migrations.
- Adding heavy external runtime dependencies when stdlib/minimal code suffices.

### Not Allowed
- Reintroducing native desktop GUI crates (`eframe`, `egui`, `glow`, `winit`). The architecture is strictly committed to the single unified web visualizer surface.
- Adding unrequested abstractions, speculative framework bloat, or complex build tooling.

## 3. Engineering Disciplines & Verification

- **Harness Engineering**: `PLAN.md`, `GATES.md`, `IMPLEMENT.md` must be kept live throughout tasks.
- **Completion Gates**: Verify every outcome against executable `CHECK:` commands and real `EXPECT:` tokens before checking boxes.
- **Ladder of Minimal Code**: YAGNI → Reuse existing pattern → Stdlib → Native feature → Minimal code.
- **Escalation Rule**: If blocked outside permitted scope or facing architectural ambiguity, stop and describe the blocker clearly.
