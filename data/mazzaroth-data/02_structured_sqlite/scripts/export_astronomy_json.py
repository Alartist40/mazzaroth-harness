#!/usr/bin/env python3
"""Export astronomy.sqlite + HYG CSV to JSON.

Output: 04_json/astronomy/
  stars.json        -- [{id, name, ra, dec, mag, ...}]
  index.json
"""
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DB = ROOT / "02_structured_sqlite/astronomy.sqlite"
OUT = ROOT / "04_json/astronomy"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    stars = []
    for r in con.execute(
            "SELECT hyg_id, hip, hd, hr, proper_name, ra_deg, dec_deg, "
            "distance_pc, mag, abs_mag, spectral_type, constellation "
            "FROM stars ORDER BY mag"):
        stars.append({
            "id": r["hyg_id"], "name": r["proper_name"],
            "hip": r["hip"], "hd": r["hd"], "hr": r["hr"],
            "ra_deg": r["ra_deg"], "dec_deg": r["dec_deg"],
            "distance_pc": r["distance_pc"],
            "mag": r["mag"], "abs_mag": r["abs_mag"],
            "spectral": r["spectral_type"], "constellation": r["constellation"],
        })
    con.close()
    (OUT / "stars.json").write_text(
        json.dumps(stars, ensure_ascii=False, separators=(",", ":")))
    named = sum(1 for s in stars if s["name"])
    (OUT / "index.json").write_text(json.dumps({
        "source": "HYG Database v4.1",
        "url": "https://github.com/astronexus/HYG-Database",
        "license": "CC BY-SA 4.0",
        "retrieved": "2026-12-09",
        "units": {"ra_deg": "degrees", "dec_deg": "degrees",
                  "distance_pc": "parsecs"},
        "stars": len(stars), "named": named,
        "files": {"stars": "stars.json"},
    }, indent=2))
    print(f"astronomy JSON: {len(stars)} stars ({named} named)")


if __name__ == "__main__":
    main()
