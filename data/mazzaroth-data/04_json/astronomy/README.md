# 04_json/astronomy — Stars

Generated from `../../01_raw_archives/astronomy/hyg/CURRENT/hygdata_v41.csv` by
`../../02_structured_sqlite/scripts/build_astronomy.py` and
`export_astronomy_json.py`.

- `index.json` — source, license, counts, units.
- `stars.json` — 119,626 stars sorted by apparent magnitude; 465 with proper
  names. RA/Dec in degrees, distance in parsecs.

JPL Horizons responses stay in `../../01_raw_archives/astronomy/horizons/`; add
them to `stars.json`'s sibling files or a future `ephemeris.json` only when you
have a fixed date range to ship.
