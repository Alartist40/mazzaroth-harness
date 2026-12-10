#!/usr/bin/env python3
"""
Scrape and compile medical & biological educational content from https://armandoh.org/
via its WordPress REST API and public video pages (chapters + full transcripts)
into structured Mazzaroth ContentDocument JSON files.
"""

import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date
from bs4 import BeautifulSoup, NavigableString, Tag

BASE_API = "https://armandoh.org/wp-json/wp/v2"
HEADERS = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36", "Accept": "*/*"}
CACHE_DIR = "/tmp/armandoh_wp_cache"
VIDEO_HTML_CACHE = os.path.join(CACHE_DIR, "video_html")
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "content", "armandoh")


def fetch_raw(url, retries=3, timeout=30):
    for attempt in range(retries):
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                hdrs = {k.lower(): v for k, v in resp.headers.items()}
                return resp.read().decode("utf-8", errors="replace"), hdrs
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None, {}
            if attempt == retries - 1:
                print(f"HTTP {e.code} on {url}", file=sys.stderr)
        except Exception as e:
            if attempt == retries - 1:
                print(f"Error on {url}: {e}", file=sys.stderr)
        time.sleep(1.0 * (attempt + 1))
    return None, {}


def fetch_all_paginated(endpoint, per_page=100):
    os.makedirs(CACHE_DIR, exist_ok=True)
    full_cache = os.path.join(CACHE_DIR, f"all_{endpoint}.json")
    if os.path.exists(full_cache):
        with open(full_cache, "r", encoding="utf-8") as f:
            items = json.load(f)
            print(f"[cache] {endpoint}: {len(items)} items")
            return items

    items = []
    page = 1
    total_pages = 1
    while page <= total_pages:
        url = f"{BASE_API}/{endpoint}?per_page={per_page}&page={page}"
        raw, hdrs = fetch_raw(url)
        if not raw:
            break
        data = json.loads(raw)
        if page == 1:
            total_pages = int(hdrs.get("x-wp-totalpages", 1))
            total_items = hdrs.get("x-wp-total", "?")
            print(f"[fetch] {endpoint}: {total_items} items across {total_pages} pages")
        if not data:
            break
        items.extend(data)
        print(f"  {endpoint} page {page}/{total_pages} (+{len(data)})", flush=True)
        page += 1
        if page <= total_pages:
            time.sleep(0.15)

    with open(full_cache, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False)
    return items


def slugify(text):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or "general"


def clean_text(raw):
    return html.unescape(re.sub(r"\s+", " ", raw or "")).strip()


def html_to_markdown(raw_html):
    if not raw_html:
        return ""
    soup = BeautifulSoup(raw_html, "html.parser")
    for tag in soup(["script", "style", "iframe", "noscript", "svg"]):
        tag.decompose()

    lines = []

    def walk(node):
        if isinstance(node, NavigableString):
            return
        if not isinstance(node, Tag):
            return
        name = node.name.lower()

        if name in ("h1", "h2"):
            t = clean_text(node.get_text(" ", strip=True))
            if t:
                lines.append(f"\n## {t}\n")
        elif name in ("h3", "h4", "h5", "h6"):
            t = clean_text(node.get_text(" ", strip=True))
            if t:
                lines.append(f"\n### {t}\n")
        elif name == "p":
            t = clean_text(node.get_text(" ", strip=True))
            if t:
                lines.append(f"{t}\n")
        elif name in ("ul", "ol"):
            for idx, li in enumerate(node.find_all("li", recursive=False), 1):
                t = clean_text(li.get_text(" ", strip=True))
                if t:
                    prefix = "- " if name == "ul" else f"{idx}. "
                    lines.append(f"{prefix}{t}")
            lines.append("")
        elif name == "dl":
            for child in node.children:
                if isinstance(child, Tag):
                    cname = child.name.lower()
                    t = clean_text(child.get_text(" ", strip=True))
                    if not t:
                        continue
                    if cname == "dt":
                        lines.append(f"**{t}**")
                    elif cname == "dd":
                        lines.append(f"  {t}\n")
        elif name == "table":
            for row in node.find_all("tr"):
                cols = [clean_text(c.get_text(" ", strip=True)) for c in row.find_all(["th", "td"])]
                if any(cols):
                    lines.append(" | ".join(cols))
            lines.append("")
        elif name == "blockquote":
            t = clean_text(node.get_text(" ", strip=True))
            if t:
                lines.append(f"> {t}\n")
        elif name == "figcaption":
            t = clean_text(node.get_text(" ", strip=True))
            if t:
                lines.append(f"*{t}*\n")
        else:
            for child in node.children:
                walk(child)

    walk(soup)
    out = "\n".join(lines)
    out = re.sub(r"\n{3,}", "\n\n", out).strip()
    return out


def make_provenance(notes):
    return {
        "source": "https://armandoh.org/",
        "publisher": "Armando Hasudungan",
        "license": "personal-use-only",
        "license_url": "https://armandoh.org/",
        "retrieved_date": date.today().isoformat(),
        "personal_use_only": True,
        "notes": notes,
    }


def resolve_terms(ids, term_map):
    if not ids:
        return []
    return [term_map[i] for i in ids if i in term_map]


def build_metadata_header(item, term_maps, extra_lines=None):
    meta_parts = []
    for key, label in [
        ("specialty", "Specialty"),
        ("knowledge_domain", "Knowledge Domain"),
        ("subject", "Subject"),
        ("body_system", "Body System"),
        ("anatomical_region", "Anatomical Region"),
        ("clinical_context", "Clinical Context"),
    ]:
        vals = resolve_terms(item.get(key), term_maps.get(key, {}))
        if vals:
            meta_parts.append(f"{label}: {', '.join(vals)}")
    link = item.get("link", "")
    if link:
        meta_parts.append(f"Source: {link}")
    if extra_lines:
        meta_parts.extend(extra_lines)
    return "\n".join(meta_parts)


def build_section_text(item, term_maps):
    md = html_to_markdown(item.get("content", {}).get("rendered", ""))
    if not md:
        md = html_to_markdown(item.get("excerpt", {}).get("rendered", ""))
    if not md:
        return ""
    header = build_metadata_header(item, term_maps)
    return f"{header}\n\n{md}".strip() if header else md


def fetch_video_page_details(item):
    """Fetch public video HTML page and extract chapters, full transcript, and YouTube ID."""
    vid_id = item["id"]
    os.makedirs(VIDEO_HTML_CACHE, exist_ok=True)
    cache_file = os.path.join(VIDEO_HTML_CACHE, f"{vid_id}.html")

    raw_html = None
    if os.path.exists(cache_file):
        with open(cache_file, "r", encoding="utf-8") as f:
            raw_html = f.read()
    else:
        url = item.get("link")
        if url:
            raw_html, _ = fetch_raw(url, retries=2, timeout=25)
            if raw_html:
                with open(cache_file, "w", encoding="utf-8") as f:
                    f.write(raw_html)

    if not raw_html:
        return vid_id, [], "", None

    soup = BeautifulSoup(raw_html, "html.parser")

    # Chapters
    chapters = []
    for btn in soup.select("button.mux-chapter-item"):
        title_el = btn.select_one(".mux-chapter-title")
        ts_el = btn.select_one(".mux-chapter-timestamp")
        ctitle = clean_text(title_el.get_text(" ", strip=True)) if title_el else ""
        cts = clean_text(ts_el.get_text(" ", strip=True)) if ts_el else ""
        if ctitle:
            chapters.append(f"- [{cts}] {ctitle}" if cts else f"- {ctitle}")

    # Transcript segments -> readable paragraphs
    segments = []
    for btn in soup.select("button.mux-transcript-segment"):
        ts_el = btn.select_one(".mux-transcript-timestamp")
        tx_el = btn.select_one(".mux-transcript-text")
        ts = clean_text(ts_el.get_text(" ", strip=True)) if ts_el else ""
        tx = clean_text(tx_el.get_text(" ", strip=True)) if tx_el else ""
        if tx:
            segments.append((ts, tx))

    transcript_paragraphs = []
    if segments:
        buf = []
        para_start_ts = segments[0][0]
        for idx, (ts, tx) in enumerate(segments, 1):
            buf.append(tx)
            # Group ~8 segments or sentence-ending ~500 chars into clean paragraphs
            joined = " ".join(buf)
            if len(joined) >= 500 and tx.endswith((".", "?", "!")):
                prefix = f"[{para_start_ts}] " if para_start_ts else ""
                transcript_paragraphs.append(f"{prefix}{joined}")
                buf = []
                if idx < len(segments):
                    para_start_ts = segments[idx][0]
        if buf:
            prefix = f"[{para_start_ts}] " if para_start_ts else ""
            transcript_paragraphs.append(f"{prefix}{' '.join(buf)}")

    yt_match = re.search(r"(?:youtube\.com/embed/|youtu\.be/|youtube\.com/watch\?v=)([A-Za-z0-9_-]{11})", raw_html)
    yt_url = f"https://www.youtube.com/watch?v={yt_match.group(1)}" if yt_match else None

    return vid_id, chapters, "\n\n".join(transcript_paragraphs), yt_url


def write_doc(filename, doc_id, title, structure, notes):
    doc = {
        "id": doc_id,
        "title": title,
        "category": "medical",
        "language": "en",
        "provenance": make_provenance(notes),
        "structure": structure,
    }
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, filename)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
    sec_count = sum(len(c["sections"]) for c in structure)
    print(f"[wrote] {filename}: {len(structure)} chapters, {sec_count} sections")
    return path


def compile_diseases(diseases, term_maps):
    by_spec = defaultdict(list)
    for item in diseases:
        specs = resolve_terms(item.get("specialty"), term_maps["specialty"])
        primary = specs[0] if specs else "General & Multisystem"
        by_spec[primary].append(item)

    major_groups = {}
    misc_items = []
    for spec, items in sorted(by_spec.items()):
        if len(items) >= 8:
            major_groups[spec] = items
        else:
            misc_items.extend((spec, it) for it in items)

    written = []
    for spec, items in major_groups.items():
        sections = []
        for it in sorted(items, key=lambda x: clean_text(x["title"]["rendered"])):
            t = clean_text(it["title"]["rendered"])
            txt = build_section_text(it, term_maps)
            if t and txt:
                sections.append({"id": f"disease-{it['id']}", "title": t, "text": txt})
        if not sections:
            continue
        slug = slugify(spec)
        if len(sections) > 20:
            am = [s for s in sections if s["title"][0].upper() <= "M"]
            nz = [s for s in sections if s["title"][0].upper() > "M"]
            structure = []
            if am:
                structure.append({"id": f"{slug}-am", "title": f"{spec} (A–M)", "sections": am})
            if nz:
                structure.append({"id": f"{slug}-nz", "title": f"{spec} (N–Z)", "sections": nz})
        else:
            structure = [{"id": slug, "title": spec, "sections": sections}]
        written.append(
            write_doc(
                f"armandoh-diseases-{slug}.json",
                f"armandoh-diseases-{slug}",
                f"Armando Hasudungan — {spec} Diseases",
                structure,
                f"Disease monographs in {spec} from armandoh.org",
            )
        )

    if misc_items:
        by_sub = defaultdict(list)
        for spec, it in misc_items:
            t = clean_text(it["title"]["rendered"])
            txt = build_section_text(it, term_maps)
            if t and txt:
                by_sub[spec].append({"id": f"disease-{it['id']}", "title": t, "text": txt})
        structure = [
            {"id": slugify(spec), "title": spec, "sections": sorted(secs, key=lambda s: s["title"])}
            for spec, secs in sorted(by_sub.items())
            if secs
        ]
        if structure:
            written.append(
                write_doc(
                    "armandoh-diseases-other-specialties.json",
                    "armandoh-diseases-other-specialties",
                    "Armando Hasudungan — Other Medical Specialties & Diseases",
                    structure,
                    "Disease monographs across additional specialties from armandoh.org",
                )
            )
    return written


def compile_clinical(clinical_items, term_maps):
    by_letter = defaultdict(list)
    for it in sorted(clinical_items, key=lambda x: clean_text(x["title"]["rendered"])):
        t = clean_text(it["title"]["rendered"])
        txt = build_section_text(it, term_maps)
        if not (t and txt):
            continue
        ch = t[0].upper()
        bucket = "A–F" if ch <= "F" else ("G–M" if ch <= "M" else ("N–S" if ch <= "S" else "T–Z"))
        by_letter[bucket].append({"id": f"clinical-{it['id']}", "title": t, "text": txt})

    structure = [
        {"id": f"clinical-{slugify(k)}", "title": f"Clinical Presentations ({k})", "sections": v}
        for k, v in sorted(by_letter.items())
        if v
    ]
    return write_doc(
        "armandoh-clinical-presentations.json",
        "armandoh-clinical-presentations",
        "Armando Hasudungan — Clinical Presentations",
        structure,
        "40 clinical presentation guides from armandoh.org",
    )


def compile_videos(videos, term_maps):
    print(f"[videos] Fetching chapters & transcripts for {len(videos)} video pages (12 workers)...", flush=True)
    details = {}
    with ThreadPoolExecutor(max_workers=12) as pool:
        futs = {pool.submit(fetch_video_page_details, v): v["id"] for v in videos}
        done = 0
        with_tx = 0
        for fut in as_completed(futs):
            vid_id, chapters, transcript, yt_url = fut.result()
            details[vid_id] = (chapters, transcript, yt_url)
            if transcript:
                with_tx += 1
            done += 1
            if done % 100 == 0 or done == len(videos):
                print(f"  videos fetched: {done}/{len(videos)} (with transcripts: {with_tx})", flush=True)

    # Group videos by primary specialty or knowledge domain
    by_group = defaultdict(list)
    for it in sorted(videos, key=lambda x: clean_text(x["title"]["rendered"])):
        t = clean_text(it["title"]["rendered"])
        if not t:
            continue
        desc = html_to_markdown(it.get("content", {}).get("rendered", "")) or html_to_markdown(
            it.get("excerpt", {}).get("rendered", "")
        )
        chapters, transcript, yt_url = details.get(it["id"], ([], "", None))
        extra = [f"YouTube: {yt_url}"] if yt_url else []
        header = build_metadata_header(it, term_maps, extra_lines=extra)

        parts = []
        if header:
            parts.append(header)
        if desc:
            parts.append(f"## Overview\n\n{desc}")
        if chapters:
            parts.append("## Chapters\n\n" + "\n".join(chapters))
        if transcript:
            parts.append(f"## Lecture Transcript\n\n{transcript}")

        full_text = "\n\n".join(parts).strip()
        if not (desc or transcript or chapters):
            continue

        specs = resolve_terms(it.get("specialty"), term_maps["specialty"])
        domains = resolve_terms(it.get("knowledge_domain"), term_maps["knowledge_domain"])
        group = specs[0] if specs else (domains[0] if domains else "General Medical Sciences")
        by_group[group].append({"id": f"video-{it['id']}", "title": t, "text": full_text})

    # Split large groups into separate documents; smaller groups (<15) into armandoh-videos-other-topics.json
    written = []
    other_groups = []
    for group, secs in sorted(by_group.items()):
        if len(secs) >= 15:
            slug = slugify(group)
            if len(secs) > 25:
                am = [s for s in secs if s["title"][0].upper() <= "M"]
                nz = [s for s in secs if s["title"][0].upper() > "M"]
                structure = []
                if am:
                    structure.append({"id": f"videos-{slug}-am", "title": f"{group} (A–M)", "sections": am})
                if nz:
                    structure.append({"id": f"videos-{slug}-nz", "title": f"{group} (N–Z)", "sections": nz})
            else:
                structure = [{"id": f"videos-{slug}", "title": group, "sections": secs}]
            written.append(
                write_doc(
                    f"armandoh-videos-{slug}.json",
                    f"armandoh-videos-{slug}",
                    f"Armando Hasudungan — {group} Video Lectures",
                    structure,
                    f"Video lecture summaries, chapters, and transcripts in {group} from armandoh.org",
                )
            )
        else:
            other_groups.append({"id": f"videos-{slugify(group)}", "title": group, "sections": secs})

    if other_groups:
        written.append(
            write_doc(
                "armandoh-videos-other-topics.json",
                "armandoh-videos-other-topics",
                "Armando Hasudungan — Additional Video Lectures",
                other_groups,
                "Video lecture summaries, chapters, and transcripts across additional topics from armandoh.org",
            )
        )
    return written


def compile_glossary(glossary_items, term_maps):
    by_letter = defaultdict(list)
    for it in sorted(glossary_items, key=lambda x: clean_text(x["title"]["rendered"]).lower()):
        t = clean_text(it["title"]["rendered"])
        txt = build_section_text(it, term_maps)
        if not (t and txt):
            continue
        first = t[0].upper()
        letter = first if "A" <= first <= "Z" else "0–9"
        by_letter[letter].append({"id": f"glossary-{it['id']}", "title": t, "text": txt})

    structure = [
        {"id": f"glossary-{slugify(k)}", "title": f"Glossary: {k}", "sections": v}
        for k, v in sorted(by_letter.items())
        if v
    ]
    return write_doc(
        "armandoh-medical-glossary.json",
        "armandoh-medical-glossary",
        "Armando Hasudungan — Medical & Biological Glossary",
        structure,
        "Comprehensive medical & biological glossary from armandoh.org",
    )


def main():
    term_maps = {}
    for tax in ["specialty", "body_system", "knowledge_domain", "subject", "anatomical_region", "clinical_context"]:
        items = fetch_all_paginated(tax)
        term_maps[tax] = {x["id"]: clean_text(x["name"]) for x in items}

    diseases = fetch_all_paginated("disease")
    clinical = fetch_all_paginated("clinical")
    videos = fetch_all_paginated("video")
    glossary = fetch_all_paginated("glossary")

    # Remove superseded single-file video summary if present
    old_vid = os.path.join(OUT_DIR, "armandoh-video-lectures.json")
    if os.path.exists(old_vid):
        os.remove(old_vid)

    compile_diseases(diseases, term_maps)
    compile_clinical(clinical, term_maps)
    compile_videos(videos, term_maps)
    compile_glossary(glossary, term_maps)
    print("Done compiling armandoh.org corpus into", OUT_DIR)


if __name__ == "__main__":
    main()
