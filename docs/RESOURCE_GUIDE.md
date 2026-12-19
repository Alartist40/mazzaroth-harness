# Mazzaroth Resource & Media Engineering Guide

Use this reference whenever creating or importing assets (`resources/`, `content/`, `ui/`) so Mazzaroth stays fast, green-energy efficient, and lightweight on old PCs and Raspberry Pi SBCs.

---

## 1. SVG (Vector) vs. Raster Images (WebP / JPG / PNG)

| Criteria | **SVG (Vector)** | **Raster (WebP / JPG / PNG)** |
| --- | --- | --- |
| **File Size & Storage** | **Tiny (1–15 KB)** for icons, diagrams, UI, planets, botanical silhouettes. | **Larger (30–400 KB+)**; scales with pixel dimensions. |
| **CPU & RAM (Static)** | Very low RAM; cheapest for simple/moderate paths (`<200` nodes) and infinitely crisp on HiDPI/4K screens. | Zero layout math once decoded, but decoded bitmap sits in GPU/RAM (`W × H × 4` bytes). |
| **CPU & Green Energy (Animated)** | **Dynamic & interactive** (hover states, `--mz-*` theme color inheritance, moving needles/planets) with minimal power if kept under ~150–200 elements. *Caveat: avoid heavy SVG `<filter>` blurs or 1,000+ DOM nodes.* | Better for 60 FPS full-screen painted art/photos because GPU blits a single texture. |
| **Visual Style** | Ideal for **Mazzaroth’s architectural/technical aesthetic** (diagrams, planets, icons, rulers, instruments). | Ideal for **artwork & photography** (painted book covers, biblical landmark photos, pixel-art sprites). |

### Practical Rule for Mazzaroth
- **Use SVG** for all UI icons, planets, instruments, charts, leaf morphology badges, and architectural overlays (inherits all 4 themes automatically and costs almost 0 KB).
- **Use compressed WebP/JPG (`<= 420px` wide)** for painted book covers, biblical landmark photos, and sprite sheets. Run `./tools/optimize-covers.sh` after adding new covers (originals are safely backed up in `resources/_originals_backup/`).

---

## 2. Pre-Rendered Video (`.mp4` / WebM) vs. Real-Time 3D Models (Three.js / Procedural Mesh)

| Criteria | **Pre-Rendered Video (`.mp4` / WebM)** | **Real-Time 3D Models (Three.js / Procedural Mesh)** |
| --- | --- | --- |
| **Storage Size** | **Heavy (5–50 MB per 1-min clip)**. Adds up quickly across 66 Bible books. | **Ultra-Light (10–100 KB)** of procedural geometry or JSON/Pipe/OBJ instructions. |
| **CPU & GPU Load** | **Very Low** (hardware video decoder handles playback; near-zero CPU). | **Higher while orbiting/animating**, **near-zero when paused/stationary** (with `document.hidden` + `perfMode` 15/30/60 FPS throttling). |
| **Interactivity** | **Passive** (play/pause/scrub only). Cannot inspect back faces or click parts. | **Fully Interactive** (360° orbit, zoom, cutaway layers, clickable hotspots, live quizzes). |
| **Visual Fidelity** | **Cinematic** (actors, atmospheric lighting, complex scenes at fixed decode cost). | **Technical / Architectural** (CAD, blueprints, cutaways, infinitely sharp at 4K). |

### Practical Rule for Mazzaroth
- **Use 3D Models** for spatial learning & inspection: Tabernacle & Sacred Objects, 3D Celestial Sphere, Planetary Orrery, and **Nova** (`Pipe DSL`, `.OBJ`/`.STL`, `.SVG` blueprints).
- **Use Short Compressed Video (`.mp4` H.264/VP9, 480p–720p, 24–30 fps)** only for linear storytelling & real-world field demos (Bible/EGW story clips, Pathfinder knot/first-aid demonstrations, documentary reels).

## 3. Off-Grid JSON Packs (`resources/offgrid/`)

Structured packs (Dr. Duke tables, KampoDB formulas/crude drugs/compounds, WFO Japan subset, GBIF
aggregates, MOE Red List, iNaturalist plant JSON) are static JSON served under `/resources/`. Keep
them lazy-loaded and compact:

- Lazy-load only the table needed by the active card/view; do not bundle all JSON into the main JS
  bundle.
- Public JSON that requires attribution (CC BY / CC BY-SA / PDL 1.0) must display or retain its
  attribution and licence metadata from the pack's `metadata`/manifest fields.
- iNaturalist JPEGs are open-licensed but are excluded from git; generate/optimize WebP/AVIF
  thumbnails at build time and retain per-photo licence, observer and observation URL.
- Never place personal-use-only content in `resources/offgrid/`; it belongs in gitignored
  `resources/offgrid-personal/`. See `docs/OFFGRID_KNOWLEDGE_SOURCES.md` for full terms.
