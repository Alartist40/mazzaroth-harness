# MAZZAROTH — Social Share Kit

Every number and formula in this file was verified against the code on 2026-10-05 (commit `769de01`). Use any section as a standalone post. Sections are ordered for a posting sequence: hook → depth → reveal.

**One-line positioning:** *A sovereign, 100% offline knowledge vault that renders your library as a galaxy, talks to you like a librarian, and charts the world — in one self-contained Rust binary.*

---

## The Universal Hooks (use these as openers)

- "No cloud. No API keys. No internet. Just a Raspberry Pi and 1,105 stars."
- "I built an AI librarian that physically cannot answer questions outside its own books."
- "Your GPS coordinates decide which stars are above your horizon right now — computed with pure trig, zero network calls."
- "The whole internet archive of my notes fits in one binary. The whole UI runs on a canvas."
- "It serves 1.6 GB map files byte-by-byte over HTTP Range requests without ever loading them into memory."

---

# 01 — GALAXY (The Database Vault)

### What it is
A 3D WebGL particle galaxy where your database *is* the sky. Every document, note, and memory node becomes a star; every recorded relationship becomes a synapse line.

### What it does
- Renders the vault as a **logarithmic spiral with 5 arms** around a central nucleus (`#NEXUS-0`).
- Three density tiers: **16,000 / 9,000 / 4,500** background dust particles (one click on the density tool).
- **1,105 hero stars** mapped from live `/api/galaxy` nodes, each clickable.
- Click anywhere on the canvas: the engine finds the nearest star in screen space and opens it in the Deep Reading Deck — title, provenance, license, chapters.
- Synapse lines draw the actual `links` table from SQLite: you see which ideas the vault thinks are related.

### The specs (how it works)
1. **Backend graph, frontend physics.** `GET /api/galaxy` streams nodes + links from SQLite (WAL mode, FTS5-indexed). The frontend distributes them along `arm = i % 5` spiral arms with logarithmic radius growth — a deterministic per-star layout so category and theme filters re-place stars smoothly.
2. **Three.js single-scene renderer.** One `BufferGeometry` per layer (dust, hero stars, synapse lines), rebuilt only when the data or theme changes — old geometries are explicitly `dispose()`d so GPU memory never leaks.
3. **The render loop knows when to sleep.** Switch to another module and the galaxy cancels its `requestAnimationFrame` loop entirely (`pauseGalaxyAnimation()`), so a hidden 16,000-particle scene costs zero GPU. Come back, it resumes.
4. **Screen-space hit testing.** Clicks are resolved against projected 2D coordinates with a bounded radius — no raycasting overhead, instant response on a Pi.

### Why it's fun to interact with
- **Density tool** — turn the galaxy from a sparse star chart into a dense nebula in one click.
- **Synapse toggle** — watch the knowledge graph light up as connection lines between stars.
- **Drag to orbit, scroll to zoom, click to read** — the whole vault is one gesture away.
- **Theme-reactive particles** — the four sovereign themes re-tint the entire galaxy (`particle-rgb` and `line-synapse` are theme tokens).
- **Quick-add pill** — type a star ID at the bottom of the canvas and jump straight to it.
- **⌘K Spotlight** — debounce-tuned instant search across the whole BM25 index, Enter to jump.

**Post teaser:** *"Your database has a shape. Mine has 5 arms and a black hole at the center where the indexing starts."*

---

# 02 — CONSTELLATIONS (The Offline Astrometry Dome)

### What it is
A live planetarium that computes your actual sky — altitude, azimuth, sidereal time, constellation geometry — **100% offline**, from nothing but your system clock and a coordinate.

### What it does
- Projects **115 navigational stars** with real RA/Dec into your local horizon coordinates, live.
- Draws **83 constellation stick-figure lines** across **32 catalogued constellations**.
- Fills the dome with a **900-star deterministic background field** (golden-ratio spiral distribution, pseudo-magnitudes 3.5–6.2).
- Three layouts: **Live Dome** (alt/az projection), **3D Sphere** (celestial globe), **Poster Catalog** (grid of folios).
- Time machine: `−1H` / `+1H` / `NOW`, a datetime scrubber, and **9 GPS city presets** (Tokyo → Sydney), or raw lat/lon entry.

### How the Live Sky Works Completely Offline

The celestial dome and live astrometry engine (`crates/core/src/sky.rs`) operates **100% offline with zero external network requests**:

1. **Local System Clock → Julian Date**:
   - Reads UTC straight from the machine clock (`std::time::SystemTime`).
   - Converts the Unix timestamp to a high-precision **Julian Date ($JD$)** using the Howard Hinnant civil-calendar algorithm (integer era arithmetic — no floating-point date libraries, no timezone databases):
     $$z = days_{epoch} + 719468,\quad era = \left\lfloor \frac{z}{146097} \right\rfloor,\quad doe = z - era \cdot 146097$$
     $$yoe = \frac{doe - \lfloor doe/1460 \rfloor + \lfloor doe/36524 \rfloor - \lfloor doe/146096 \rfloor}{365}$$

2. **Greenwich Mean Sidereal Time (GMST) & Local Sidereal Time (LST)**:
   - Computes Earth's rotational orientation relative to the vernal equinox from days since J2000.0 ($JD_0 = 2451545.0$):
     $$d_0 = JD - 2451545.0$$
     $$GMST = 280.46061837 + 360.98564736629 \times d_0 \pmod{360}$$
   - Local Sidereal Time for the observer adds the local longitude ($\lambda$):
     $$LST = (GMST + \lambda) \bmod 360$$
   - (Unit-tested at J2000: GMST = 280.46061837° ≈ 18h 41m 50.5s, and LST for Tokyo = GMST + 139.6503° exactly.)

3. **Spherical Coordinate Transformation (Equatorial → Horizontal Alt/Az)**:
   - Every catalog star carries fixed Right Ascension ($\alpha$) and Declination ($\delta$).
   - Hour Angle: $H = LST - \alpha$ (normalized to $[0°, 360°)$).
   - With the observer's latitude ($\phi$), closed-form spherical trigonometry:
     $$\sin(\text{Alt}) = \sin(\phi)\sin(\delta) + \cos(\phi)\cos(\delta)\cos(H)$$
     $$\text{Az} = \operatorname{atan2}\!\big(-\cos(\delta)\sin(H),\ \sin(\delta) - \sin(\phi)\sin(\text{Alt})\big)$$
   - Any star with $\text{Alt} \ge -2^\circ$ is considered above the local horizon and lands on the dome.

4. **Dome Projection (Alt/Az → your screen)**:
   - Zenith-centered polar mapping: the zenith is the center, the horizon is the rim.
     $$r = R \cdot \frac{90^\circ - \text{Alt}}{90^\circ}, \qquad x = -r\sin(\text{Az}), \quad y = -r\cos(\text{Az})$$
   - North is up (0°), East is left (90°), South is bottom (180°), West is right (270°) — the standard astronomical sky-chart orientation.

**The whole pipeline is four pure functions.** No ephemeris files, no network, no Wolfram Alpha. Change the city preset and every one of the 1,100+ plotted points recomputes in a single pass.

### Why it's fun to interact with
- **Hover any star** → tooltip with name, magnitude, live altitude and azimuth (rAF-throttled, repaints only when your pointer crosses a new star).
- **Click a star or constellation** → its readable folio loads in the Deep Reading Deck, with its lore.
- **`−1H` button** → watch Orion rise; scrub hours and the entire dome re-projects per frame.
- **LST readout in the HUD** — the same number an astronomer would read off a local sidereal-time clock.
- **Season & coordinate filters** with live badge counters and one-click RESET.
- **GPS presets** — jump Tokyo → Jerusalem → Cape Town and watch the same stars swing across the sky.

**Post teaser:** *"Same stars, different sky. Move the city 8,000 km and the entire constellation wheel rotates — because your horizon did. All math, no maps, no internet."*

---

# 03 — LIBRARIAN (The Grounded Local AI)

### What it is
A conversational AI that runs against your local Ollama model and is **structurally incapable** of answering from anything except the books in your vault.

### What it does
- Answers questions with **exact citations** — document ID, title, path, license, retrieval date — streamed token-by-token over SSE.
- Refuses gracefully: out-of-library questions get *"I don't have that in the library."*
- Degrades in three tiers: model offline + no passages → refusal · model offline + passages → you still get the sources · model online → full grounded answer.
- Multi-turn memory (last **8 turns**) with cross-translation insight — compare verses across Greek, Hebrew, Latin, German…

### The specs (how it works)
1. **Retrieval first, generation second.** Every question runs against the **SQLite FTS5 BM25 index** (`top_k` by hardware profile) before the model ever sees it. The retrieved passages *are* the model's context — the prompt injects them plus a **Library Catalog Manifest** so inventory questions ("what languages do you have?") are answered from metadata, not hallucination.
2. **Citations are a separate SSE event.** The `citations` block is emitted *before* the first token, so the UI renders source pills while the answer is still streaming.
3. **Hard grounding rules in the system prompt.** Weave provided passages and cite them; when nothing relevant exists, say so. Temperature 0.6, `num_ctx` sized to the hardware profile.
4. **Streaming without corruption.** NDJSON from `POST {ollama}/api/chat` is accumulated in a **byte buffer and decoded only on complete lines** — multi-byte UTF-8 characters split across TCP packets (CJK answers) survive intact. 45-second idle watchdog ends a stalled stream cleanly.
5. **Model discovery.** `/api/models` enumerates the Ollama catalog; the tool-rail picker switches models without restarting anything.
6. **Zero egress.** The client is `http://127.0.0.1:11434` by default — the answer path never touches a network you don't own.

### Why it's fun to interact with
- **Watch it think** — tokens land live; the answer grows word by word in a monospace chat log.
- **Citation pills** — click a source and the exact passage opens in the reading deck; every claim is traceable to a file with a license.
- **Prompt chips** — one click seeds questions like "Explain the Orion asterism."
- **Clear-buffer button** — reset the conversation memory instantly.
- **The refusal is the feature.** Ask it something outside the vault and it tells you so — try getting that from a cloud chatbot.
- **Offline dot in the rail** — you always know if your librarian is awake.

**Post teaser:** *"It answers with citations or it says 'I don't have that in the library.' Those are the only two outputs. Grounded AI isn't a marketing word here — it's a code path."*

---

# 04 — MAP (Offline Cartography + The Hex Data-Map)

### What it is
Two map engines in one viewport: a **fully offline vector basemap** (MapLibre + single-file PMTiles) and a **hexagonal world data-map** that turns any dataset into a living heatmap.

### What it does
- **OFFLINE mode:** renders real street-level cartography from one `.pmtiles` file per region — no tile server, no CDN, no API key.
- **HEXAGON mode:** a stylized world built from a hex grid where each cell's glow encodes your dataset's intensity for that place.
- **62 downloadable country packs** (Japan z14 → Russia z9) via the in-app ↓DOWNLOAD panel, with live progress streamed from a background server job.
- **5 built-in datasets** — Total Christian Population (~2.42B), Catholic, Protestant, Orthodox, Manuscripts — each with regional aggregates, counts, percentages, and chapter notes.
- **Geodata Matrix Builder** — create your own dataset: name it, set metric labels, drag intensity sliders, tag countries — persisted locally (`mazzaroth:customDatasets`).
- **Country detail cards** — click a country beacon: flag, count, percentage, archival centers, chapter notes, and **LOAD TO READING DECK** to jump into the document.

### The specs (how it works)
1. **HTTP Range byte-serving for 1.6 GB files.** `GET /maps/{file}` implements RFC 7233 properly — open ranges (`bytes=100-`), suffix ranges (`bytes=-500`), 416 for unsatisfiable — and **streams from `tokio::fs` through `ReaderStream`**: the server never loads a map into memory, it hands the socket a file handle and a byte window. MapLibre requests only the tiles it needs, at the zoom it needs them.
2. **Schema-aware styling.** The reader inspects the PMTiles header and switches style layers automatically: Natural Earth-style `countries`/`labels` for the world overview vs Protomaps-v4 `roads`/`buildings`/`places` for street packs.
3. **The hex grid is pure geometry.** A latitude/longitude lattice (Δlon 2.1°, Δlat 1.8°, hex radius 2.65 — offset rows for the classic honeycomb) generates **~13,000 candidate cells**, each tested **point-in-polygon** against country bounding data — so highlights snap to exact national borders, not continents.
4. **Intensity is precomputed, rendering is dumb.** Dataset values are baked into per-cell intensities once per dataset change; the render loop just reads them — hover and pan stay on `requestAnimationFrame` with a debounced mousemove.
5. **Theme-translated color grading.** The heatmap palette reads the active sovereign theme's tokens (`--hex-base`, `--hex-stroke`, `--accent-*`) and re-grades the gradient — crimson-on-obsidian in one theme, technical-paper blue in the next.
6. **One background job, resumable state.** `POST /api/maps/fetch` starts a single atomic server-side job (bbox validated: ≤60° span, maxzoom ≤15, Protomaps host allowlist); `GET /api/maps/fetch` streams status + log lines to the UI at 1.5 s intervals. Reload the page mid-download — the job is server state, not browser state.
7. **CJK-ready glyphs.** 256-range Noto Sans CJK glyph PBFs served offline through a strict sub-service — missing range returns a clean 404, never the SPA.

### Why it's fun to interact with
- **Mode toggle (OFFLINE ↔ HEXAGON)** — a real vector map and a data-art heatmap are one button apart.
- **Dataset cycle button** — flip between denominations and watch the world's glow redistribute.
- **Country beacons + hover heat** — the map answers with a card before you even click.
- **Build-your-own-data modal** — sliders, flags, live previews; your spreadsheet becomes a planet.
- **↓DOWNLOAD panel** — pick a country, watch the progress log stream, and the pack opens itself when done.
- **Region chips with ✕ delete** — installed regions are visible, switchable, and removable (the built-in `world` pack is protected).
- **It survives the network disappearing.** WiFi off, server on, maps still render — that's the whole point.

**Post teaser:** *"This map has never seen the internet. Every tile, every glyph, every border is served from a single file on my machine — and the heatmap on top is a hex grid I built from first principles."*

---

# Cross-Cutting Features (weave into any post)

### Four Sovereign Themes
`MIDNIGHT GOLD` · `SYNTH MAGENTA` · `OBSIDIAN MONO` · `TECHNICAL PAPER` — a full token set (`--bg`, `--panel`, `--accent`, `--hex-*`, `--particle-rgb`) swapped at runtime. The galaxy, the dome, the hex map, and MapLibre all re-grade from the same variables — one click re-themes the entire instrument.

### The 5-Zone Workspace
Left tool rail (context-sensitive per module) · primary viewport (only one canvas renders at a time) · navigation deck · deep reader · telemetry. Switching modules **pauses** hidden render loops — the layout isn't a screenshot, it's resource management.

### Keyboard & Discovery
⌘K spotlight search (debounced, Enter-to-jump) · wireframe guide overlay that exposes the 5-zone architecture for demos · breadcrumb hierarchy `Theme > Language > Book > Chapter > Passage` · target-lock toast when you pin a star.

### The Sovereignty Posture (strong closer for any thread)
- One Rust binary (`cargo build --release`), SQLite embedded, WAL + FTS5.
- Default bind `127.0.0.1:8080` — it starts isolated; `doctor` warns you if you expose it.
- Zero cloud dependencies in every code path above: no tile CDN, no embedding API, no telemetry, no fonts from the internet.
- Hardware profiles: `tiny` (Pi 4/5, no LLM) → `standard` (+ Ministral 3B via Ollama) → `full`.

---

## Suggested Posting Sequence

| # | Post | Hook |
|---|---|---|
| 1 | The reveal | "No cloud. No API keys. No internet. Just a Raspberry Pi and 1,105 stars." |
| 2 | Galaxy | "Your database has a shape. Mine has 5 arms." |
| 3 | Constellations math | "Same stars, different sky — four pure functions, zero network calls." |
| 4 | Librarian | "Grounded AI isn't a marketing word here — it's a code path." |
| 5 | Map | "This map has never seen the internet." |
| 6 | Themes + workspace | "One click re-themes the entire instrument." |
| 7 | Sovereignty close | "The whole thing is one binary. Here's what that buys you." |
