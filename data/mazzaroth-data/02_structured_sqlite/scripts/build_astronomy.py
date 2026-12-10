#!/usr/bin/env python3
"""Build 02_structured_sqlite/astronomy.sqlite from the HYG catalog.

Source: 01_raw_archives/astronomy/hyg/CURRENT/hygdata_v41.csv
HYG right ascension is in decimal hours; we store degrees.
"""
import argparse
import csv
import sqlite3
from pathlib import Path


def num(v):
    try:
        f = float(v)
        return f
    except (TypeError, ValueError):
        return None


def build(root, db):
    src = root / "01_raw_archives/astronomy/hyg/CURRENT/hygdata_v41.csv"
    if not src.exists():
        raise SystemExit(f"missing {src}")
    con = sqlite3.connect(db)
    con.executescript((root / "02_structured_sqlite/schema/astronomy.sql").read_text())
    rows = []
    with src.open(newline="", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            ra_h = num(r.get("ra"))
            rows.append((
                r.get("id"), int(float(r["hip"])) if r.get("hip") else None,
                int(float(r["hd"])) if r.get("hd") else None,
                int(float(r["hr"])) if r.get("hr") else None,
                r.get("proper") or None,
                ra_h * 15.0 if ra_h is not None else None,
                num(r.get("dec")),
                num(r.get("plx")) if r.get("plx") else None,
                num(r.get("dist")),
                num(r.get("mag")), num(r.get("absmag")),
                r.get("spect") or None, r.get("con") or None,
            ))
    con.executemany(
        "INSERT OR REPLACE INTO stars(hyg_id,hip,hd,hr,proper_name,ra_deg,dec_deg,"
        "parallax_mas,distance_pc,mag,abs_mag,spectral_type,constellation) "
        "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", rows)
    con.commit()
    n = con.execute("SELECT count(*) FROM stars").fetchone()[0]
    named = con.execute("SELECT count(*) FROM stars WHERE proper_name IS NOT NULL").fetchone()[0]
    con.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    con.close()
    print(f"stars: {n}  named: {named}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    a = ap.parse_args()
    build(a.root, a.root / "02_structured_sqlite/astronomy.sqlite")
