# Off-Grid Knowledge Sources — Licensing, Pack Architecture & Implementation Plan

Snapshot date: **2026-12-18**. This document accompanies the JSON knowledge packs staged under
`documentation/data/work/` and installed into Mazzaroth under:

| Path | Tier | In git? | Purpose |
|---|---|---|---|
| `content/offgrid/` | Redistributable | yes | JSON `ContentDocument` prose for FTS |
| `content/offgrid-personal/` | Personal use only | **ignored** | JSON `ContentDocument` prose that cannot ship publicly |
| `resources/offgrid/` | Redistributable | yes (except iNaturalist JPEGs) | Structured JSON packs + open photos |
| `resources/offgrid-personal/` | Personal use only | **ignored** | YList, combined Japan flora, NC/ND ethnobotany |
| `data/mazzaroth.db` | Local build | ignored | Ingested FTS database (contains both tiers locally) |

All app-facing knowledge is **JSON-first**. PDFs, EPUBs and raw HTML/DjVu are source material only;
they are not served by the app and must not be linked from the UI as the primary reading experience.
Every pack carries provenance, and personal-use packs are never part of the public source tree or a
release artifact.

---

## 1. Distribution tiers and validation rules

Mazzaroth’s `ContentDocument::validate_provenance()` accepts only these permissive/public-domain tags
without extra flags:

- `public-domain`
- `cc0`
- `cc-by` (and versioned forms)
- `cc-by-sa` (and versioned forms)
- `gutenberg`

Anything else must be stored as:

```json
"license": "personal-use-only",
"personal_use_only": true
```

with the **real** licence recorded in `license_url` and `notes`. Strings containing `-nc`, `-nd`,
“noncommercial”, “proprietary”, “all rights reserved” or “unknown” are deliberately rejected by the
public ingest path. Attribution obligations for CC BY / CC BY-SA / PDL sources remain in force even
though the validator does not enforce them; see §2 and the attribution notes in each manifest.

Three practical tiers are used throughout the work products:

1. **Redistributable** — public-domain, CC0, CC BY, CC BY-SA, or PDL 1.0-compatible government data.
2. **Personal-use-only** — NC/ND, unclear-licence, or permission-pending material. Kept in
   `*-personal/` paths, excluded from releases, and generated locally by the user where needed.
3. **Excluded / permission-pending** — no pack is shipped; the source is watch-listed until terms are
   clarified.

---

## 2. Source and licence register

### 2.1 Medical and austere care

| Pack / source | What was captured | Licence terms | Tier | Notes |
|---|---|---|---|---|
| **US Army ST 31-91B, Special Forces Medical Handbook (1982)** | 17 chapters, ~0.79M chars | US Government work, public domain | Redistributable | Historical field medicine; OCR text; not current clinical guidance |
| **Special Operations Forces Medical Handbook (2001)** | 35 chapters, ~1.82M chars | US Government work, public domain | Redistributable | Broad austere medicine; 2001 edition |
| **Emergency War Surgery, 5th US Revision (2018)** | 37 chapters, ~0.92M chars | US Government work, public domain | Redistributable | Trauma surgery reference; does not replace training |
| **TCCC Handbook v5 (2017)** | 6 chapters, ~0.15M chars | US Government work; approved for public release | Redistributable | Military trauma protocol; civilian use follows local EMS direction |
| **Ship’s Medicine Chest and Medical Aid at Sea (2003)** | 11 chapters, ~0.79M chars | US Government work, public domain | Redistributable | HHS/PHS publication |
| **Hesperian: Where There Is No Doctor (EN 2025, JA 2009), Where There Is No Dentist (2024), A Book for Midwives (2026), Disabled Village Children (2025)** | 5 books, 177 chapters, ~4.21M chars | Hesperian Open Copyright: free noncommercial copying with credit, but the notice asks prior permission for “any digital format” | **Personal-use-only pending permission** | Request written permission before redistributing JSON. Midwives `bm.pdf` was 404 and omitted. English WTND 2025 has no `bm.pdf` either (404). Figures omitted |
| **WHO Model List of Essential Medicines, 24th List (2025)** | 1 document, 28 sections, ~0.16M chars | WHO CC BY-NC-SA 3.0 IGO (noncommercial, share-alike) | **Personal-use-only** | Not accepted by open ingest because of `-nc`; real licence retained in notes |
| **WHO Model List of Essential Medicines for Children, 10th List (2025)** | 1 document, 19 sections, ~0.12M chars | WHO CC BY-NC-SA 3.0 IGO | **Personal-use-only** | Same caveat |
| **WHO Pocket Book of Hospital Care for Children, 2nd ed. (2013)** | 1 document, 125 sections, ~0.70M chars | WHO CC BY-NC-SA 3.0 IGO | **Personal-use-only** | Same caveat |
| **openFDA drug labels — curated common/essential medicines** | 100 generic medicines, 1,214 label sections, ~3.38M chars | openFDA data public domain / CC0 unless otherwise noted | **Redistributable (`cc0`)** | One label per medicine from the first 20,000-label bulk partition (2026-12-16 export). Fields truncated at 18k chars. 58 of 158 target names were not present in that partition (notably many injectables/oncology drugs and some cardiovascular drugs) |
| **MedlinePlus Health Topics XML** | 1,017 English topics in 8 documents, ~4.21M chars | Mixed: NLM-authored content is public domain, but third-party licensed content is mixed in | **Personal-use-only** | Default conservative classification; isolate NLM-only text before considering redistribution |
| **OpenStax: Anatomy & Physiology 2e; Microbiology; Pharmacology for Nurses** | 3 open textbooks, 94 chapters, ~8.66M chars | CC BY-NC-SA 4.0 | **Personal-use-only** | NC-SA disallows the public tier as configured |
| **FEMA *Are You Ready?* (2020, P-2064)** | 14 chunks, ~0.077M chars | US Government work, public domain | Redistributable | Ready.gov guide |
| **Ready.gov hazard pages + EPA emergency water disinfection** | 10 pages, ~0.052M chars | US Government works, public domain | Redistributable | Captured 2026-12-18. CDC pages returned HTTP 403 and were not included |
| **US Army FM 3-05.70 Survival (2002)** | 31 chapters, 532 sections, ~0.96M chars | US Government work, public domain | Redistributable | Replacement for older FM 21-76 |
| **ATP 3-50.21 Survival (2018)** | 9 chapters, 257 sections, ~0.49M chars | US Government work, public domain | Redistributable | Current US Army survival doctrine |
| **FM 4-25.11 First Aid (2002)** | 8 chapters, 61 sections, ~0.27M chars | US Government work, public domain | Redistributable | Military first-aid manual |
| **FM 21-10 Field Hygiene and Sanitation (2000)** | 5 chapters, 362 sections, ~0.14M chars | US Government work, public domain | Redistributable | Field sanitation |
| **Nuclear War Survival Skills (Kearny, 1987)** | 18 chapters, 156 sections, ~0.93M chars | Copyright notice allows reproduction only if all copyrighted material is reproduced **full-scale** with the notice | **Personal-use-only** | Reflowed JSON extraction is not a full-scale reproduction, so it does not satisfy the permission condition |
| **The Survivor Library catalogue** | 177 category links only (no books downloaded) | Individual items vary; site is third-party | **Catalogue/watch-list only** | Each historical item needs its own rights check before any ingest |

### 2.2 Herbal, ethnobotanical and traditional medicine

| Pack / source | What was captured | Licence terms | Tier | Notes |
|---|---|---|---|---|
| **King’s American Dispensatory (1898, Felter & Lloyd)** | 595 entries, 3,205 sections, ~5.04M chars, 5 documents | Original 1898 text public domain in the US; transcription by Henriette Kress with attribution | **Redistributable (`public-domain`)** | Historical 19th-century materia medica; not modern clinical guidance |
| **Dr. Duke’s Phytochemical and Ethnobotanical Databases** | 7 tables: 2,376 taxa; 82,873 ethnobotany reports; 104,388 phytochemistry rows; 29,585 chemicals; 2,432 activities; 2,920 common names; 2,043 references | CC0 (USDA Ag Data Commons / Figshare DOI 10.15482/USDA.ADC/1239279) | **Redistributable (`cc0`)** | Retained useful tables only; amount fields are source text because units/ranges are mixed |
| **KampoDB (University of Toyama)** | 298 formulas, 180 crude drugs, 3,002 compounds | CC BY-SA 4.0 | **Redistributable (`cc-by-sa`)** | Share-alike applies to derived tables; attribution required. No protein-interaction tables retained |
| **A Modern Herbal (Maud Grieve, 1931)** | 594 headings, 688 sections, ~1.93M chars | US copyright term for this 1931 work is scheduled to expire on 2027-01-01; snapshot taken in 2026. OCR from Internet Archive item `herbal-dictionary` | **Personal-use-only until 2027 PD status is confirmed** | Verify copyright renewal/edition and archive terms before reclassification |
| **Japanese Pharmacopoeia 18th Edition — Crude Drugs and Related Drugs** | 327 entries/sections, ~1.47M chars | MHLW/PMDA copyright; free access is not a reuse licence | **Personal-use-only** | Extracted per PDF column; some running heads/split lines remain. Official quality-control standards, not a self-treatment guide |
| **WHO Monographs on Selected Medicinal Plants, Vols. 1–2** | 58 monographs + front matter, ~1.48M chars | WHO CC BY-NC-SA 3.0 IGO (assumed standard WHO terms; verify per item) | **Personal-use-only** | Vols. 3–4 not fetched: IRIS download was blocked (403). Add later via an accessible official mirror |
| **Osawa (2024), traditional wild food plants of Japan** | 268 taxa / 87 families; 7 top-reported species; 28 medicinal-use rows | CC BY-NC-ND 4.0 | **Personal-use-only** | No derivatives or redistribution without permission. Japanese-script name columns were mojibake in the PDF text layer and omitted |
| **YList / BG Plants (2021-05-14 snapshot)** | 39,713 rows: 21,186 accepted, 17,688 synonyms, 425 broad, 180 narrow, 234 misapplied | No explicit reuse licence on site; copyright K. Yonekura & T. Kajita | **Personal-use-only; contact authors for permission** | Essential for Japanese-name ↔ scientific-name lookup |
| **World Flora Online Plant List 2026-06 (Japan subset)** | 15,821 rows matching YList names, from accepted-taxa ChecklistBank export (454,689 rows; dataset 2004) | CC0 (DOI 10.5281/zenodo.7460141) | **Redistributable (`cc0`)** | Direct WFO site was Cloudflare-blocked; ChecklistBank mirror used |
| **GBIF GreenList ver. 2.02rc** | 8,944 checklist names | CC BY 4.0 (DOI 10.15468/kv5pb8) | **Redistributable** | Wild flowering plants of Japan; attribute Ito 2026 |
| **GBIF TNS vascular plant specimens** | 556,461 occurrences; top 1,000 species; 47 prefecture values | CC BY 4.0 (DOI 10.15468/6rld6e) | **Redistributable** | Occurrence facet aggregates, not raw records |
| **GBIF Plant distribution data with photograph** | 5,305 occurrences; 488 species; 7 province values | CC BY 4.0 (DOI 10.15468/cpqys7) | **Redistributable** | Attribute Ito 2022 |
| **GBIF MOE National Survey vegetation** | 197,353 occurrence records; top 1,000 species; 45 prefectures | CC BY 4.0 (DOI 10.15468/nuj587) | **Redistributable** | Attribute Biodiversity Center of Japan, MOE 2025 |
| **GBIF Flora of Japan Specimen Database** | 4,498 occurrences; 170 species | CC BY-NC 4.0 (DOI 10.15468/cvykvk) | **Personal-use-only** | NC data; stored with personal-use files |
| **MOE Japan 5th Red List (vascular plants, current)** | 2,222 taxa: EX 26, EW 10, CR 539, EN 526, VU 700, NT 377, DD 44 | MOE site states PDL 1.0 (Government Standard Terms of Use 2.0 compatible; CC BY 4.0 compatible), attribution + modification notice | **Redistributable** | Attribution: 出典：環境省ホームページ（https://www.env.go.jp/press/press_04578.html）を加工して作成. 5th list supersedes 2020 list |
| **iNaturalist Japan plant sample** | 57,854 matching observations; 1,588 sampled observations / 824 species; 450 species with 570 medium JPEGs | Per-photo CC0 (122), CC BY (427), CC BY-SA (21); attribution, observer and observation URL stored per photo | **Redistributable (JSON; images present locally, ignored by git)** | Vote-ordered sample, not random/complete. Medium derivatives only |
| **Combined `flora-japan-combined.json`** | 21,186 accepted YList taxa joined by exact normalized scientific name | Mixed; contains YList (unclear), CC BY-NC and CC BY-NC-ND inputs | **Personal-use-only** | Coverage: WFO 13,871; any GBIF aggregate 1,379; GreenList 4,598; Red List 2,016; ethnobotany 237; iNaturalist 379 |

---

## 3. Pack schemas

### 3.1 `ContentDocument` (prose / FTS)

All files in `content/offgrid*/` follow `docs/SCHEMA.md`:

```json
{
  "id": "unique-doc-id",
  "title": "Display title",
  "category": "medical | survival | herbal | flora-japan",
  "language": "en | ja",
  "provenance": {
    "source": "URL / archive item / citation",
    "publisher": "Publisher",
    "license": "public-domain | cc0 | cc-by | cc-by-sa | personal-use-only",
    "license_url": "https://...",
    "retrieved_date": "2026-12-18",
    "notes": "Extraction caveats, historical status, safety notice",
    "personal_use_only": false
  },
  "structure": [
    {
      "id": "ch-001",
      "title": "Chapter or entry title",
      "sections": [
        { "id": "ch-001-s-01", "title": "Section title", "text": "..." }
      ]
    }
  ]
}
```

Chapters are sized to be meaningful reading units; long prose is chunked around 6,000–7,000
characters. `title_path` in the FTS index is `Document > Chapter > Section`.

### 3.2 Structured packs under `resources/offgrid/`

- **Dr. Duke** (`herbal/dr-dukes/`): `taxa.json`, `ethnobotany.json`, `phytochemistry.json`,
  `chemicals.json`, `activities.json`, `common-names.json`, `references.json`, `index.json`.
  Join keys are documented in `index.json`.
- **Kampo** (`herbal/kampo/`): `formulas.json` (Japanese name, crude-drug links, compound links,
  enriched disease/pathway summaries), `crude-drugs.json`, `compounds.json`, `index.json`.
- **Japan flora** (`japan-flora/`):
  - `wfo/japan-subset.json` — `{metadata, records}` with `wfo_id`, `scientific_name`, `rank`,
    `family`, `parent_id`, YList name/status.
  - `gbif/greenlist-checklist.json`, `gbif/tns.json`, `gbif/plant-distribution.json`,
    `gbif/moe-vegetation.json` — checklist records or occurrence aggregates
    (`occurrence_count`, `top_species`, `provinces`, `top_species_by_prefecture`, citation/DOI).
  - `redlist-japan-5th-vascular.json` — `{metadata, records}` with `category`, `category_en`,
    `category_ja`, `japanese_name`, `scientific_name`.
  - `inaturalist/japan-plants.json` — per species: taxon id, names, sample count, months, photos
    with file path, licence, attribution, observer, observation URL. Images live under
    `inaturalist/images/` locally and are git-ignored.
- **Personal-use structured** (`resources/offgrid-personal/japan-flora/`): `ylist.json`,
  `flora-japan-combined.json`, `ethnobotany-wild-food-japan.json`, `gbif/flora-of-japan.json`.

Recommended stable join rules:

1. Normalize scientific names with NFKC, collapse whitespace, unify `×` to `x`.
2. Join YList accepted rows to WFO / GBIF / Red List / iNaturalist by exact normalized name.
3. Never treat fuzzy or synonym matches as accepted without showing confidence and source.
4. Keep the original source name string alongside any normalized key.
5. In the UI, display licence and attribution per field/source, not only per document.

---

## 4. Integration completed in Mazzaroth

### 4.1 Files installed

- 17 redistributable `ContentDocument` JSON files in `content/offgrid/` (~16 MB).
- 24 personal-use `ContentDocument` JSON files in `content/offgrid-personal/` (~26 MB, ignored).
- Structured packs in `resources/offgrid/` (~127 MB including ~70 MB iNaturalist JPEGs) and
  `resources/offgrid-personal/` (~36 MB, ignored).
- Consolidated manifests copied to `resources/offgrid/manifest-<workstream>.json`; full work
  products and `NOTES.md` live in `documentation/data/work/`.

### 4.2 Ingested database

Local build after ingest:

- 41 new documents (17 redistributable + 24 personal-use), 776 documents total.
- 88,764 chunks total; `integrity_check` OK.
- The redistributable ingest ran separately first and produced 752 documents, confirming the
  public tree works without the personal-use directory.

Commands:

```bash
cd mazzaroth
cargo build --release
./target/release/mazzaroth ingest content/offgrid              # public-safe corpus
./target/release/mazzaroth ingest content/offgrid-personal     # local/personal corpus only
./target/release/mazzaroth doctor
```

### 4.3 Backend/UI hooks added

- `list_academy_sources` now includes `herbal` and `flora-japan`.
- Galaxy view assigns colours and star kinds for the two new categories.
- Ask routing recognises the new categories and a new **Field Herbalist** worker profile whose
  instructions explicitly separate historical/traditional claims from modern clinical evidence and
  require toxic-lookalike/contraindication warnings.
- Database workspace lists “Herbal & Materia Medica” and “Japan Flora” folders.
- `.gitignore` excludes `content/offgrid-personal/`, `resources/offgrid-personal/` and the
  iNaturalist image directory.

### 4.4 Search smoke test

- `yarrow`, `aconite`, `artemisinin`, `diarrhea`, `アラビアゴム` and `herbal` return relevant chunks.
- Japanese matching is still weak: the current `porter unicode61` tokenizer can match an exact
  token such as `アラビアゴム` but does not segment mixed Japanese prose (for example `甘草` returned
  0 hits in a quick check). See §6.

---

## 5. Implementation suggestions for Mazzaroth

### 5.1 Data loading and indexing

1. Add a lightweight startup/CLI step that validates every JSON in `content/offgrid*/` and records
   SHA-256 plus provenance tier in `ingest_log`; refuse to ingest personal-use files when
   `--public-only` is passed.
2. Expose structured packs through a resource index endpoint (e.g. `/resources/offgrid/manifest.json`)
   rather than hard-coding file paths in the UI.
3. Build a unified `offgrid-index.json` at install time containing species aliases, formula names,
   drug generic names, category and licence pointers; keep the large tables separate and lazy-loaded.
4. Add a build/packaging script that excludes `*-personal/` paths and the personal JSON from
   release artifacts, with a `--with-personal` opt-in for private local builds.
5. Compress optional packs with zstd and support content-addressed delta updates for USB/off-grid
   sneakernet refresh.

### 5.2 Search and Japanese-language retrieval

1. Replace or supplement `porter unicode61` with a **trigram** FTS5 table (or dual index) for CJK.
2. If binary size allows, add **Lindera + IPADIC** tokenization for Japanese queries, plus a
   character-ngram fallback for mixed kanji/kana and OCR noise.
3. Normalize queries and text: NFKC, hiragana↔katakana folding, full-width→half-width, romaji
   variants, old/new kanji forms, and long-vowel variants.
4. Build an alias/synonym expansion table from YList accepted names + Japanese aliases, Kampo
   formula/crude-drug names, Red List names and ethnobotany romaji names. Expand queries across
   Japanese, scientific and English names (e.g. 甘草 → カンゾウ → Glycyrrhiza uralensis).
5. Weight `title_path` and document titles higher than body text; support filters for category,
   language, licence tier, Red List category and “has image”.
6. Add a spelling-tolerant mode for OCR text (edit distance or trigram similarity), while keeping
   exact mode for drug names and plant epithets.
7. Precompute scientific-name and Japanese-name tokens at ingest time so FTS queries do not have to
   run expensive normalization at request time.

### 5.3 Japan Flora / Botany workspace

- Species card: Japanese name, scientific name + author, family, order, ecology, Red List badge,
  WFO link, GreenList status, occurrence aggregates, iNaturalist photos.
- Show distribution as a prefecture list/bar chart with source labels and note the facet caps
  (top 1,000 GBIF species; top-25 species cross-tabs).
- Separate badges for **edible**, **medicinal**, **poisonous/unknown** and never mark a plant as
  edible solely from an aggregate; require the cited ethnobotany/foraging source and show the
  exact use/part/preparation.
- Add “lookalike / toxicity / pregnancy / allergy / medication interaction” warning panel and
  links to authoritative local sources (Japan Poison Information Center, MOE Red List, local
  public-health office).
- Lazy-load photo thumbnails as WebP/AVIF derivatives with licence/observer/observation credit
  overlay; cache on disk; keep attribution when exporting.

### 5.4 Herbal workspace

- Three panes: **search** (Japanese/English/scientific/chemical), **plant or formula card**, and
  **evidence/provenance**.
- Plant card merges King’s/Grieve/JP18/WHO text, Dr Duke activity/ethnobotany tables, Kampo
  crude-drug links, Red List status and modern drug-label cautions.
- Formula card shows Kampo composition, linked crude drugs, compounds, and disease/pathway
  enrichment with clear “database association, not clinical evidence” framing.
- Add evidence labels: “historical source (pre-1950)”, “pharmacopoeial standard (quality only)”,
  “ethnobotanical survey”, “FDA label text”, “WHO guidance”, “database association”.
- Add quick filters for “toxic”, “pregnancy warning”, “interaction warning”, “Red List”. These
  should be conservative and cite their source field.

### 5.5 Medical and survival workspaces

- Render FDA drug labels as structured cards (indications, dosing, boxed warning, contraindications,
  interactions, storage) with a persistent “label may be outdated; confirm local guidance” banner.
- Show EML/EMLc lists as checkable local stock/planning references, not as prescribing advice.
- Add quick field cards from FM 4-25.11, TCCC, FM 21-10 and Ready.gov: bleeding, airway, hypothermia,
  heat illness, water disinfection, sanitation, earthquake/tsunami/flood/radiation checklists.
- Add a “localise” layer for Japanese public hazards and emergency contacts; keep US manuals
  labelled as US military doctrine.

### 5.6 Safety, legal and provenance UX

- Put a non-dismissible but compact safety footer on every medical/herbal answer: “Educational
  reference only; not medical advice; call emergency services where available.”
- Never generate doses for plants, children, pregnancy or animals from an unverified source.
- Display source, publisher, licence, retrieval date and personal-use status for every result.
- Provide an attribution/export dialog for CC BY / CC BY-SA / PDL material, and a clear warning
  that personal-use packs cannot be exported or included in shared snapshots.
- Keep historical texts visibly dated; do not let 19th-century or military OCR prose appear as
  current clinical guidance.
- Record a simple audit of which pack version is installed and which licences apply.

### 5.7 Packaging and low-resource design

- Ship a small “core” pack by default; offer opt-in regional/optional packs (Japan flora,
  herbal tables, iNaturalist photos, personal-use extras).
- Use zstd-compressed JSON for optional packs and stream/decompress on demand; keep FTS rows
  compact in SQLite.
- Serve photo thumbnails from disk with HTTP caching and range requests; avoid decoding large
  originals.
- Add a pack integrity/verify command and a one-click “remove personal-use packs” action so users
  can sanitise a device before sharing it.

---

## 6. Additional datasets worth acquiring next

### 6.1 Medical and austere care

- **WHO** (request permission or use as personal-use): EML/EMLc updates, WHO Pocket Book updates,
  *Surgical Care at the District Hospital*, *Basic Malaria Microscopy*, IMAI/IMCI materials.
- **Hesperian** (request written digital redistribution permission): Spanish/other-language WTND,
  *Where Women Have No Doctor*, *Helping Children Who Are Deaf/Blind*, *A Book for Midwives* back
  matter, and images/diagrams as optimized assets.
- **Medecins Sans Frontieres (MSF)** *Clinical Guidelines*, *Essential Drugs*, *Obstetrics* and
  *Tuberculosis* guides — check licence (often CC BY-NC-SA or permission-based).
- **NLM**: isolate public-domain NLM-only content from MedlinePlus; add PubMed Health/Bookshelf
  public-domain titles if terms permit; RxNorm/DailyMed APIs for structured drug data.
- **FDA/openFDA**: periodic full label refresh; MAUDE/FDA Adverse Event Reporting; food-safety and
  medical-device recalls; nutrition/Dietary Supplements labels.
- **CDC/EPA/FEMA**: CDC water/food/hazard pages (capture with a browser-like fetch or official
  API); EPA drinking-water and sanitation guides; FEMA P-320/P-361 safe rooms.
- **Sphere Handbook / IFRC / UNHCR** public-health and shelter standards (check licences).
- **Japan-specific**: PMDA package inserts (日本語), 厚労省 食品中毒・感染症情報, 国立感染症研究所
  (NIID) surveillance, 日本中毒情報センター public guidance, 救急蘇生ガイド (JRC), local
  disaster medical manuals (check PDL 1.0 applicability and attribution).

### 6.2 Survival, preparedness and fieldcraft

- **FEMA** Independent Study / Ready.gov Spanish/Japanese pages, *Ready Business*, hazard-specific
  annexes.
- **USDA/USFS/NOAA/USGS**: wildland fire, weather safety, water purification and water-source data.
- **US Army/DoD** public manuals: FM 21-76 (historical), FM 3-05.70 updates, TC 4-02.1 First Aid,
  FM 4-25.13 Casualty Care, field engineering and shelter manuals, nuclear/chemical/biological
  survival references whose distribution is unlimited.
- **Sphere/IFRC** water, sanitation, shelter and food-security chapters.
- **Internet Archive / Survivor Library**: verify item-by-item public-domain status (pre-1930 US
  works, US government works) before ingesting selected manuals; keep catalogue-only until cleared.
- **Japan local hazard data**: 気象庁 (JMA) warning/typhoon/earthquake pages, 国土地理院 (GSI) hazard
  maps (check GSI terms), 内閣府防災, municipal evacuation guides; incorporate as region packs.

### 6.3 Herbal, ethnobotanical and Japan flora

- **YList permission** from authors for CC BY or written reuse; then move Japanese-name mapping to
  the redistributable tier.
- **JP18 / PMDA**: request permission for a structured crude-drug dataset; otherwise keep the
  personal-use extraction and add JP19 updates when published.
- **WHO monographs vols. 3–4** via an accessible official source; also WHO *Quality Control Methods
  for Medicinal Plant Materials*.
- **KampoDB**: refresh via API, add protein-interaction tables if useful; keep CC BY-SA attribution.
- **Dr Duke**: refresh and add skipped tables (dosage, assays, yields) if useful.
- **Plants For A Future**, **Useful Tropical Plants**, **PROTA**, **Native American Ethnobotany**
  (check each licence), **Kew POWO** (CC BY), **GBIF** full species downloads, **iNaturalist**
  larger random samples with open licences.
- **Japan**: 環境省 外来種リスト, 植生図, レッドリスト全分類群, 林野庁/農研機構 plant databases,
  薬用植物園 and university botanical garden catalogues, 日本生薬学会, 漢方製剤添付文書 (PMDA);
  prefer PDL 1.0 or official CC terms.
- **Poisonous plants**: Japan MHLW food-poisoning case data and poison-plant warnings, regional
  public-health pages; pair every edible/medicinal entry with a toxicity/lookalike field.
- **Images**: Wikimedia Commons open-licence plant photos, iNaturalist open photos, GBIF media;
  store attribution, licence and source URL per image and generate WebP/AVIF thumbnails.

---

## 7. How this helps Mazzaroth surpass Project NOMAD

Project NOMAD is positioned around a Docker-based, Debian-first stack (Kiwix/Kolibri/Ollama/Qdrant)
with heavier hardware assumptions. Mazzaroth’s differentiators should be:

1. **Single binary, no Docker**: install and run on very low-RAM laptops, Raspberry Pi-class SBCs
   and off-grid devices; optional packs instead of a mandatory multi-container stack.
2. **Compact JSON + zstd packs**: smaller, structured, queryable content than bulk PDF/EPUB/ZIM
   libraries, with per-field provenance and licence metadata.
3. **Integrated field workflows**: medical cards, survival protocols, herbal/Japan-flora species
   cards and maps in one UI, rather than separate readers and search silos.
4. **Japanese-first discovery**: alias table + trigram/Lindera search across Japanese, scientific
   and English names; prefecture-level distribution and Red List status in the same card.
5. **Safety-aware answers**: evidence labels, historical-vs-modern separation, toxicity/lookalike
   warnings and licence-tier guardrails built into retrieval, not left to the user.
6. **Provenance and compliance by construction**: validator-enforced licence tags, git-ignored
   personal tiers, public-only release builds, attribution export and audit logs.
7. **Low-energy offline operation**: local FTS, lazy-loaded structured JSON and thumbnails, no
   mandatory vector DB or LLM for search; optional embeddings/LLM only when hardware allows.
8. **Sneakernet update path**: checksummed delta packs via USB/SD card, integrity verify and
   one-click removal of personal data before sharing a device.
9. **Localisation layer**: Japanese public-hazard guidance and emergency contacts alongside the
   US-origin field manuals, with clear jurisdiction labels.

---

## 8. Known limitations and pending work

- **Hesperian permission** is not yet requested; its packs remain personal-use-only.
- **WHO EML/Pocket Book** are NC-SA; WHO monographs volumes 3–4 were not fetched (IRIS 403).
- **MedlinePlus** mixes public-domain and third-party content; a per-topic NLM-only extraction is
  still needed before it could be moved to the redistributable tier.
- **OpenStax** is CC BY-NC-SA and stays personal-use.
- **iNaturalist sample** is vote-ordered, not random or exhaustive; image attribution must be
  retained. JPEGs are local but excluded from git; a release pack should regenerate WebP thumbnails.
- **GBIF aggregates** are facet-capped (top 1,000 species; per-prefecture cross-tabs only top 25),
  and exact-name matching may miss synonyms/subspecies.
- **YList** has no explicit licence; the combined Japan flora file therefore stays personal-use
  even though several of its inputs are open.
- **JP18** is a copyrighted government standard; prepared text may contain column/page artifacts.
- **Grieve (1931)** is expected to enter the US public domain on 2027-01-01, but that date and the
  source-scan terms should be re-verified before moving it to the public tier.
- **Japanese FTS** still needs trigram/Lindera work; the current tokenizer only reliably matches
  exact tokens such as katakana/kanji strings without spaces.
- **CDC** pages were blocked during capture (HTTP 403); add them later via official bulk/API access.
- **Survivor Library** is catalogue-only; no third-party book files were ingested.
- The canonical raw downloads were held outside the repository under `/tmp/opencode/`; the work
  JSON and manifests are reproducible from the scripts in `documentation/data/work/tools/` and the
  source URLs recorded in the manifests. Re-download and re-run conversion scripts if raw sources
  are needed again.

---

## 9. Attribution quick reference

- **US Government works**: public domain in the US; cite agency and title.
- **Hesperian**: “© Hesperian Health Guides; used for personal noncommercial study only.”
- **WHO**: “© World Health Organization; CC BY-NC-SA 3.0 IGO; personal-use-only extract.”
- **OpenStax**: “© OpenStax; CC BY-NC-SA 4.0; personal-use-only extract.”
- **MedlinePlus**: “Source: MedlinePlus / US National Library of Medicine; mixed content, personal-use-only extract.”
- **King’s American Dispensatory**: “Felter & Lloyd, 1898; transcription by Henriette Kress; public domain.”
- **Dr. Duke**: cite USDA Ag Data Commons DOI 10.15482/USDA.ADC/1239279; CC0.
- **KampoDB**: cite Institute of Natural Medicine, University of Toyama; CC BY-SA 4.0.
- **Grieve**: cite Maud Grieve, *A Modern Herbal* (1931); OCR via Internet Archive.
- **JP18**: cite Ministry of Health, Labour and Welfare / PMDA; personal-use-only.
- **YList**: 米倉浩司・梶田忠 (2003-) 「BG Plants 和名−学名インデックス」(YList), http://ylist.info.
- **WFO Plant List 2026-06**: CC0; DOI 10.5281/zenodo.7460141.
- **GBIF**: cite each dataset’s DOI in its metadata; CC BY 4.0 except Flora of Japan (CC BY-NC 4.0).
- **MOE Red List**: 出典：環境省ホームページ（press_04578）を加工して作成; PDL 1.0.
- **iNaturalist**: per-photo attribution/observer/observation URL; CC0/CC BY/CC BY-SA.
- **Osawa (2024)**: CC BY-NC-ND 4.0; personal-use-only; no derivatives.
- **NWSS**: copyright Cresson H. Kearny; personal-use-only extraction pending full-scale notice compliance.
