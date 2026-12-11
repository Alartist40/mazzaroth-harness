# AGENTS.md — Mazzaroth Project Conventions & Permissions

## 1. Project Overview

Mazzaroth is a sovereign, local-first cognitive memory daemon, MCP server, and 6-pillar modular knowledge & celestial suite built in Rust (Axum + SQLite FTS5) with a TypeScript + React + Canvas frontend (`ui/` → `web/dist/`).

### Repository Architecture

- `crates/`: Rust workspace — `core` (SQLite FTS5 persistence, config, notes, provenance, PMTiles reader, closed-form offline astrometry engine `sky.rs`, scripture/constellation loaders), `server` (Axum HTTP API: `/api/status`, `/api/galaxy`, `/api/search`, `/api/read`, `/api/tree`, `/api/sky`, `/api/ask`, `/api/maps`, `/api/maps/fetch`, `DELETE /api/maps/{file}`, `/api/habits`, `/api/bible/state`, `/api/datascience/stats`, `/api/academy/*`, `/api/tts`, `/api/updates/*`), `cli` (`mazzaroth` binary: `serve`, `ingest`, `doctor`, `optimize`, `export`, `import`, `maps fetch/list` — auto-opens browser on `serve` unless `--no-open`).
- `ui/`: TypeScript + React + Tailwind v4 frontend (16 workspaces in `ui/src/workspaces/`, 9 shared components in `ui/src/components/`, compiled into `web/dist/`) powering the 6-pillar suite:
  - `nebula`: 3D Galaxy/Neuron Vault (Story Mode trails, topic magnets), Librarian AI, Research & Drop-to-Wiki (particle burst).
  - `astrolabe`: Offline PMTiles Earth Globe (field pin stickers) & Celestial Alt/Az Sky Dome (Discovery Mode, Star-Hopper laser guide, Eclipse & Phase Lab).
  - `vesper`: 66-Book Bible + Strong's Lexicon (Memory Echo, Sanctuary 3D Walkthrough, procedural ambient soundscapes), 122 EGW Books & JYM Curriculum (Field Decision Trees, Knot-Tying Step Animator).
  - `spectra`: Bible Chord/Prophecy Time-Wheel/Kinship Spotlight/Chronicle Timeline + Reactive SQLite SQL & Python Workbench (`ELI10` narrator).
  - `solstice`: Academy Flashcards/Quizzes & Daily Habit Grids (Cross-App Mastery Seal Book, Streak Lantern).
  - `nova`: Procedural 3D Creation Studio (Snap Grid, Clay/Blueprint/Turntable shutter, Diorama Challenges, `.OBJ` & `.PNG` export).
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
