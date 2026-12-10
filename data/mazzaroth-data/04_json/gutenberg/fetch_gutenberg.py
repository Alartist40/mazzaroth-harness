#!/usr/bin/env python3
"""Fetch a small curated set of Project Gutenberg books as plain-text JSON.

Fixed, hand-picked list (no fuzzy search, no full mirror). Uses Gutendex for
metadata and the official Gutenberg text files. Strips the Gutenberg
header/footer from the stored text.

Output: 04_json/gutenberg/<slug>.json + index.json
"""
import json
import re
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "04_json/gutenberg"
UA = "mazzaroth-offline-data/1.0 (personal offline archive)"

# Hand-picked public-domain works relevant to off-grid life and study.
CURATED_IDS = [
    78112,   # Astronomy for beginners (Carrington)
    25267,   # Astronomy for Amateurs (Flammarion)
    28247,   # A Popular History of Astronomy (Clerke)
    40175,   # Physics (Tower, Cope)
    1228,    # On the Origin of Species (Darwin)
    944,     # The Voyage of the Beagle (Darwin)
    56021,   # Poisonous Snakes of Texas and First Aid (Werler)
    54216,   # The Mary Frances First Aid Book
    9550,    # Manual of Gardening (Bailey)
    22484,   # Gardening Indoors and Under Glass (Rockwell)
    22829,   # No Animal Food; and Nutrition and Diet (Wheldon)
    15237,   # The Chemistry of Food and Nutrition (Duncan)
]


def get(url, timeout=300):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:
            print(f"  retry {url}: {e}", flush=True)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"failed: {url}")


def strip_boilerplate(text):
    m = re.search(r"\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG.*?\*\*\*",
                  text, re.I | re.S)
    if m:
        text = text[m.end():]
    m = re.search(r"\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG", text, re.I)
    if m:
        text = text[:m.start()]
    return text.strip()


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "book"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    index = {"source": "Project Gutenberg", "url": "https://www.gutenberg.org",
             "catalog": "https://gutendex.com",
             "license": "Public domain in the US; Project Gutenberg terms",
             "retrieved": time.strftime("%Y-%m-%d"), "books": []}
    for gid in CURATED_IDS:
        meta = json.loads(get(f"https://gutendex.com/books/{gid}/"))
        fmts = meta.get("formats", {})
        txt_url = (fmts.get("text/plain; charset=utf-8")
                   or fmts.get("text/plain; charset=us-ascii")
                   or fmts.get("text/plain"))
        if not txt_url:
            print(f"  ! no text format for {gid}", flush=True)
            continue
        text = strip_boilerplate(get(txt_url).decode("utf-8", "replace"))
        if len(text) < 5000:
            print(f"  ! too short for {gid}", flush=True)
            continue
        doc = {
            "id": f"gutenberg-{gid}",
            "gutenberg_id": gid,
            "title": meta.get("title"),
            "authors": [a.get("name") for a in meta.get("authors", [])],
            "subjects": meta.get("subjects", []),
            "language": "en",
            "downloads": meta.get("download_count"),
            "url": f"https://www.gutenberg.org/ebooks/{gid}",
            "license": "Public domain (US); Project Gutenberg",
            "retrieved": index["retrieved"],
            "text": text,
        }
        fname = f"{slug(meta.get('title') or str(gid))}.json"
        (OUT / fname).write_text(
            json.dumps(doc, ensure_ascii=False, separators=(",", ":")))
        index["books"].append({
            "title": doc["title"], "authors": doc["authors"],
            "gutenberg_id": gid, "file": fname, "chars": len(text),
        })
        print(f"{gid}: {doc['title']} ({len(text):,} chars)", flush=True)
        time.sleep(0.5)
    index["count"] = len(index["books"])
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2))
    print(f"total: {index['count']} books")


if __name__ == "__main__":
    main()
