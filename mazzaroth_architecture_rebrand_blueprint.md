# MAZZAROTH — Architecture, Rebrand & 3-Tier Blueprint

## 1. Finalized Greco-Roman & Latin Rebrand Matrix

Every module name is anchored in classical antiquity, astronomical instruments, or Roman civic infrastructure, avoiding modern software conflicts while carrying clear historical meaning.

| Legacy App | New Official Name | Origin & Meaning | Purpose & Narrative Rationale |
| :--- | :--- | :--- | :--- |
| **JYM Academy** | **Tiro** | **Latin** (*tīrō*): *"Young recruit, novice, or apprentice."* | Represents youth stepping into disciplined learning, Pathfinder honors, trailcraft, and foundational character building. |
| **Astro Almanac** | **Caelum** | **Latin** (*caelum*): *"The heavens, sky, or celestial vault."* | Represents the firmament, planetary motion, eclipses, and astronomical observation (*"The heavens declare the glory of God"*). |
| **Astrolabe** *(Maps Only)* | **Orbis** | **Latin** (*orbis terrārum*): *"The circle of the lands, world, or globe."* | Represents terrestrial geography, offline topography, and historical world mapping. |
| **Hermes** | **Cursus** | **Latin** (*Cursus Publicus*): *"The imperial relay and dispatch network."* | Represents reliable, resilient message transmission across off-grid LAN, Morse, and sneaker-net relays without central servers. |
| **Botany Atlas** | **Silvae** | **Latin** (*silvae*): *"Forests, woodlands, and living groves."* | Represents wild flora, foraging identification, herbal materia medica, and stewardship of creation. |
| **Pyxis** | **Logica** | **Greek / Latin** (*logikḗ*): *"The art of structured reasoning and order."* | Represents algorithmic thinking, structured programming, and foundational computer science. |
| **Field Ops** *(Pillar)* | **Pharos** | **Greek** (*Pháros*): *"The Lighthouse of Alexandria."* | Represents a guiding beacon and power source—uniting off-grid solar/battery energy management with emergency field communications. |

---

## 2. Three-Tier Suite Architecture (Kids · Casual · Pro)

To prevent cognitive overload, protect younger learners from offline AI hallucinations, and keep casual users comfortable without fear of breaking system internals, Mazzaroth enforces a strict **3-Tier Profile System** at the launcher level.

| Tier | Target Audience | AI & Model Policy | Visible Pillars & Modules | Restricted / Hidden Systems |
| :--- | :--- | :--- | :--- | :--- |
| **01 · KIDS** | Children & Juniors | **Strict Zero-AI Guardrail.** All generative/local LLM chat prompts disabled to prevent hallucinations. Deterministic, curated content only. | • **Sanctuary (Kids View)**: Illustrated Bible stories, audio hymns (*Cadence*), memory verses.<br>• **Academy (Tiro Mode)**: Pathfinder honors, knot animations, interactive quizzes, flashcards.<br>• **Caelum (Sky Explorer)**: Visual star dome & constellations.<br>• **Terra (Nature & Routes)**: *Silvae* plant cards & interactive Bible journey maps (*Orbis*). | • All offline LLMs & RAG chat<br>• *Atelier* raw vaults<br>• *Logica* coding tracks<br>• *Pharos* electrical/radio tools<br>• *Spectra*, *Chronos*, *Studio* |
| **02 · CASUAL** | Everyday Readers, Families & Homesteaders | **Grounded Reference AI.** Local AI enabled strictly with citation-locked RAG (Scripture, EGW, Hesperian medical/survival guides) so everyday users can research safely. | • **Sanctuary**: Full *Vesper* (66-Book Bible + EGW), *Spectra* visual diagrams, *Cadence* hymnal.<br>• **Atelier**: *Nebula* knowledge graph & *Athenaeum* PDF/book shelf.<br>• **Academy**: Full *Solstice* study studio, *Tiro*, and *Loom* study decks.<br>• **Caelum**: Full observatory & sabbatical/solar calendar (*Horologium*).<br>• **Terra**: Full *Orbis* maps, *Silvae* foraging/first-aid, and *Ledger* pantry/seed tracker.<br>• **Pharos (Guided)**: Solar/battery calculators & simplified LAN messaging. | • *Spectra* raw SQLite SQL console & data-science notebooks<br>• *Chronos* advanced chronological modeling<br>• *Logica* developer tracks<br>• *Studio* (*Nova* 3D mesh synth & *Lyra* voice cloning)<br>• System CLI & raw `.db` editors |
| **03 · PRO** | Developers, Researchers & Technical Operators | **Unrestricted Local Intelligence.** Full access to local LLMs, custom system prompts, RAG indexing, and voice synthesis. | **Full Unrestricted Suite:**<br>• Everything in *Casual*<br>• **Spectra Data Lab**: Live read/write SQLite analytics & notebooks<br>• **Chronos Engine**: Multi-lane prophetic & historical timeline modeling<br>• **Academy (Full)**: *Logica* coding academy & custom `.mazzpack` authoring<br>• **Studio**: *Nova* 3D `.OBJ` mesh studio & *Lyra* local voice cloning<br>• **Pharos (Full)**: Raw Morse/packet telemetry & system diagnostics | None — full root harness access with CLI (`⌘K`) and IPC inspection. |

---

## 3. Architectural Optimization & Minimization Strategy

### A. Data-Driven Course Cartridges (`.mazzpack`) in *Academy*
* **Single Universal Player**: Instead of building separate UIs for *Tiro*, *Logica*, *Solstice*, and *Loom*, *Academy* uses **one unified course engine** with four standardized templates: `Lesson Reader`, `Interactive Quiz`, `Flashcard Deck`, and `Step-by-Step Visual Guide`.
* **Tier-Aware Filtering**: Each `.mazzpack` carries a metadata tag (`tier: kids | casual | pro`), automatically showing *Tiro* honors to Kids while unlocking *Logica* coding packs in Pro.

### B. Full-Screen *Orbis* Map + Layer Toggles & Bottom-Sheet Drawer in *Terra*
* **Primary Canvas**: Keep the offline *Orbis* map full-screen at all times to eliminate sub-app navigation.
* **Quick Layer Toggle Bar**:
  * **Historical & Biblical Routes Overlay**: Toggleable vector paths and event markers tracing the **Exodus of Israel**, **Ministry Journeys of Jesus**, **Missionary Voyages of Paul**, and ancient empires—clickable for scripture and historical context.
  * **Field & Sustenance Layers**: Toggle *Silvae* regional flora pins and *Ledger* supply/cache markers directly over local terrain.
* **Slide-Up Bottom Drawer**: Houses the *Silvae* plant/first-aid lookup cards and *Ledger* pantry/seed inventory without leaving the map view.

### C. Minimalist Logo Rules (1 Bust + 1 Prop)
* **Negative Space**: Maintain 35–40% open solid background with corner `+` drafting crosshairs only.
* **Single Defining Prop**: Pair each distinct classical bust/angle with **one clean symbolic prop** (e.g., a celestial sphere for *Caelum*, a globe/compass ring for *Orbis*, a lighthouse beacon ray for *Pharos*, a botanical branch for *Silvae*) so icons stay sharp and unmistakable at small launcher sizes.

---

## 4. Core Cross-Suite Enhancements

* **1-Tap SOS "Field Card" Drawer**: Accessible inside *Terra* and *Pharos* (and simplified for *Kids* safety) — provides instant CPR/triage trees, water purification ratios, and automated Morse distress keying.
* **Cross-App URI Deep Linking**:
  * `mazzaroth://terra/route?id=paul-2nd-journey` (Clicking a passage in *Sanctuary* opens the route overlay directly on the *Orbis* map).
  * `mazzaroth://chronos/epoch?year=1844` (Clicking a prophetic milestone in *Sanctuary* jumps to the *Chronos* timeline in Pro mode).
  * `mazzaroth://academy/pack?id=tiro-knots` (Launches a `.mazzpack` cartridge straight from *Atelier* or *Sanctuary*).