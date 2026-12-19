# SOURCING.md — Legal Knowledge Sourcing Guide

This document outlines legal, copyright-clean sources for content ingested into the Librarian Box.

## 1. Non-Negotiable Provenance Policy

Ingestion will reject any document missing source, publisher, license, or retrieval date.
Valid license tags:
- `public-domain`: Works where copyright has expired (pre-1929 in the US) or US Federal Government works (17 U.S.C. § 105).
- `cc0`: Creative Commons zero dedicated works.
- `cc-by` / `cc-by-sa`: Permissive Creative Commons requiring attribution.
- `gutenberg`: Works from Project Gutenberg covered by their public domain terms.
- `personal-use-only`: Documents for private use; never bundled in redistributable releases.

## 2. Approved Public Domain Repositories

| Domain | Content Description | License | Source / Reference |
|---|---|---|---|
| **Survival & Preparedness** | US Army FM 21-76 / FM 3-05.70, FM 4-25.11 (First Aid), FEMA Emergency Handbooks | Public Domain (US Gov) | [govinfo.gov](https://www.govinfo.gov), [archive.org](https://archive.org) |
| **Agriculture & Flora** | USDA Plant Identification & Foraging Manuals, Forest Service Guides | Public Domain (US Gov) | [usda.gov](https://www.usda.gov) |
| **Health & Medical** | US military/field medical manuals (ST 31-91B, SOF Medical Handbook, Emergency War Surgery, TCCC, Ship's Medicine Chest, FM 4-25.11); MedlinePlus Health Topics | Public Domain (US Gov); MedlinePlus is mixed NLM + third-party content and is held as `personal-use-only` | [medlineplus.gov](https://medlineplus.gov) |
| **Classical Literature & Science** | Project Gutenberg Texts (Pre-1929 works: Shakespeare, Darwin, Newton, Faraday, Plato) | Public Domain | [gutenberg.org](https://www.gutenberg.org) |
| **Scripture & Philosophy** | King James Version (KJV), World English Bible (WEB), ASV 1901, Young's Literal Translation (YLT), Brenton Septuagint | Public Domain | Verified PD Bible text sources |
| **Astronomy & Celestial Lore** | Star Navigation & Celestial Lore Handbook (Astrometry, Polar Alignment, Sight Reduction, Constellations) | Public Domain (USNO / NOAA / Bowditch) | [thenauticalalmanac.com](https://thenauticalalmanac.com), [navcen.uscg.gov](https://www.navcen.uscg.gov) |
| **Cartography & Maps** | OpenStreetMap regional map extractions in `.pmtiles` vector format | ODbL / Open Data | [protomaps.com](https://protomaps.com), [overturemaps.org](https://overturemaps.org) |
| **Herbal & Materia Medica** | King's American Dispensatory (1898, via Henriette Kress); Dr. Duke's Phytochemical & Ethnobotanical Databases (USDA, CC0); KampoDB (CC BY-SA 4.0) | Public Domain / CC0 / CC BY-SA 4.0 | [henriettes-herb.com](https://henriettes-herb.com/eclectic/kings/index.html), [data.nal.usda.gov](https://data.nal.usda.gov/dataset/dr-dukes-phytochemical-and-ethnobotanical-databases) |
| **Japan Flora** | WFO Plant List 2026-06 (CC0); GBIF GreenList/TNS/Plant distribution/MOE vegetation (CC BY 4.0); MOE 5th Red List (PDL 1.0, attribution + modification notice); iNaturalist open photos (per-photo CC0/BY/SA) | Public Domain / CC0 / CC BY 4.0 / PDL 1.0 | See [docs/OFFGRID_KNOWLEDGE_SOURCES.md](OFFGRID_KNOWLEDGE_SOURCES.md) for exact DOIs, URLs and attribution text |

## 3. Off-Grid Knowledge Packs (Medical, Survival, Herbal, Japan Flora)

Full licensing table, schemas, implementation plan and acquisition targets live in
[**docs/OFFGRID_KNOWLEDGE_SOURCES.md**](OFFGRID_KNOWLEDGE_SOURCES.md). Staged work products and
per-workstream manifests/NOTES are in `documentation/data/work/`.

- **Redistributable** JSON (`public-domain`, `cc0`, `cc-by`, `cc-by-sa`) lives in `content/offgrid/`
  (ContentDocuments) and `resources/offgrid/` (structured packs). Attribution obligations for
  CC BY / CC BY-SA / PDL 1.0 sources still apply and must be preserved in the app.
- **Personal-use-only** JSON lives in gitignored `content/offgrid-personal/` and
  `resources/offgrid-personal/`. Do not commit these directories or include them in releases. For
  ContentDocuments use `"license": "personal-use-only"` with `"personal_use_only": true` and record
  the real licence in `provenance.notes` / `license_url`.
- Raw PDFs/EPUBs/DjVu are source material only; the app exposes JSON (ContentDocuments and
  structured JSON) plus optimized images, never PDF libraries.

## 4. Copyright Caution List

- **Modern Bible Translations** (NIV, ESV, NKJV, NLT) are strictly proprietary and copyrighted. Do NOT ingest unless licensed for personal use (`personal-use-only`).
- **Where There Is No Doctor / other Hesperian guides**: Hesperian Open Copyright allows free
  noncommercial copying with credit, but asks prior permission for “any digital format”; keep
  `personal-use-only` pending written permission.
- **WHO publications** (EML/EMLc, Pocket Book, Selected Medicinal Plant Monographs): standard
  terms are CC BY-NC-SA 3.0 IGO — `personal-use-only`.
- **OpenStax** textbooks and **MedlinePlus** health topics are held as `personal-use-only`
  (CC BY-NC-SA 4.0; mixed NLM/third-party licensing respectively).
- **Japanese Pharmacopoeia (JP18)** crude drugs: government standard but copyrighted; free access
  is not a reuse licence — `personal-use-only`.
- **YList / BG Plants**: no explicit reuse licence (© K. Yonekura & T. Kajita); `personal-use-only`
  and contact authors for permission.
- **Grieve, A Modern Herbal (1931)**: US copyright expected to expire 2027-01-01; currently
  `personal-use-only` pending confirmation and review of the Internet Archive/OCR transcription.
- **Osawa (2024) ethnobotany**: CC BY-NC-ND 4.0 (no derivatives/redistribution) —
  `personal-use-only`.
- **GBIF Flora of Japan Specimen Database**: CC BY-NC 4.0 — `personal-use-only`; separate from the
  CC BY 4.0 GBIF datasets.
- **Nuclear War Survival Skills (Kearny, 1987)**: reproduction permitted only if copyrighted
  material is reproduced full-scale with notice; reflowed JSON extraction is `personal-use-only`.
- **MOE 5th Red List**: PDL 1.0 / CC BY 4.0-compatible, but requires attribution and a modification
  notice: 出典：環境省ホームページ（https://www.env.go.jp/press/press_04578.html）を加工して作成.
- **Survivor Library**: catalogue links only; individual historical books require item-by-item
  public-domain/licence verification before ingest.
