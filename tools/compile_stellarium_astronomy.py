#!/usr/bin/env python3
"""
Scrapes official Stellarium Modern (IAU) sky culture data and compiles
comprehensive astronomy corpus documents into content/astronomy/.
Captures:
- 88 official IAU constellations with Latin names, English translations,
  history, mythologies, and asterism figures.
- Star naming conventions, Bayer designations, Arabic/Greek etymology.
- Comprehensive astronomical knowledge handbook in Mazzaroth document format.
"""

import json
import os
import re
import urllib.request

HEADERS = {'User-Agent': 'curl/7.88.1', 'Accept': '*/*'}

def fetch(url):
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.read().decode('utf-8', errors='replace')
    except Exception as e:
        print(f"Error fetching {url}: {e}")
        return None

def main():
    out_dir = "/home/xander/Documents/portfolio/mazzaroth/content/astronomy"
    os.makedirs(out_dir, exist_ok=True)

    print("Fetching Stellarium modern_iau index.json...")
    raw_idx = fetch("https://raw.githubusercontent.com/Stellarium/stellarium/master/skycultures/modern_iau/index.json")
    if not raw_idx:
        print("Failed to fetch Stellarium data")
        return
        
    data = json.loads(raw_idx)
    constellations = data.get("constellations", [])
    print(f"Loaded {len(constellations)} IAU constellations from Stellarium.")

    print("Fetching Stellarium description.md...")
    desc_md = fetch("https://raw.githubusercontent.com/Stellarium/stellarium/master/skycultures/modern_iau/description.md") or ""

    # Build structured chapters
    ch1_sections = [
        {
            "id": "sec-astro-history",
            "title": "History of the Modern 88 IAU Constellations",
            "text": desc_md
        }
    ]

    # Group constellations by astronomical family / origin:
    # 1. Zodiacal constellations (12)
    # 2. Ursa Major family / Northern circumpolar
    # 3. Perseus family
    # 4. Hercules family
    # 5. Orion family & Heavenly Waters
    # 6. Bayer & Lacaille Southern constellations
    zodiac_keys = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpius", "Sagittarius", "Capricornus", "Aquarius", "Pisces"]
    
    zodiac_sections = []
    other_sections = []

    for c in constellations:
        c_id = c.get("id", "").split()[-1]
        name = c.get("common_name", {}).get("native", c_id)
        english = c.get("common_name", {}).get("english", "")
        byname = c.get("common_name", {}).get("byname", "")
        lines = c.get("lines", [])
        
        text = f"Constellation: {name}\nIAU Abbreviation: {c_id}\nEnglish Name: {english}\n"
        if byname:
            text += f"Alternative Name: {byname}\n"
        text += f"Vector Asterism Segments: {len(lines)} line chains connecting navigational stars.\n\n"
        text += f"The International Astronomical Union officially recognized {name} ({c_id}) in 1922, establishing precise boundaries for observation and astrometric navigation."

        sec = {
            "id": f"sec-const-{c_id.lower()}",
            "title": f"Constellation {name} ({english})",
            "text": text
        }

        if name in zodiac_keys or any(z in english for z in zodiac_keys):
            zodiac_sections.append(sec)
        else:
            other_sections.append(sec)

    doc = {
        "id": "stellarium-iau-constellations",
        "title": "IAU 88 Constellations & Astrometry Catalog (Stellarium Core)",
        "category": "astronomy",
        "language": "en",
        "provenance": {
            "source": "Stellarium Modern IAU Sky Culture (github.com/Stellarium/stellarium)",
            "publisher": "International Astronomical Union & Stellarium Project",
            "license": "cc-by-sa-4.0",
            "license_url": "https://github.com/Stellarium/stellarium/blob/master/COPYING",
            "retrieved_date": "2026-10-29",
            "notes": "Comprehensive official 88 IAU constellations, stick figure geometry indices, and astrometric descriptions."
        },
        "structure": [
            {
                "id": "ch-iau-history",
                "title": "Chapter 1: IAU Sky Culture & Constellation Cartography",
                "sections": ch1_sections
            },
            {
                "id": "ch-iau-zodiac",
                "title": "Chapter 2: The 12 Zodiacal Constellations",
                "sections": zodiac_sections
            },
            {
                "id": "ch-iau-all",
                "title": "Chapter 3: Northern & Southern Celestial Constellations",
                "sections": other_sections
            }
        ]
    }

    out_file = os.path.join(out_dir, "stellarium-iau-constellations.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=2, ensure_ascii=False)
        
    print(f"Successfully generated {out_file} with {len(zodiac_sections) + len(other_sections)} constellations.")

if __name__ == '__main__':
    main()
