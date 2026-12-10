#!/usr/bin/env python3
"""Fetch a curated set of Wikipedia articles as plain-text JSON.

Uses the public `action=raw` endpoint (wikitext) and converts it to plain text
with mwparserfromhell. No ZIM, no images, no full dump.

Reads 04_json/wikipedia/topics.json, writes 04_json/wikipedia/<topic>/<slug>.json
plus an index.json.

Usage:
    python3 fetch_curated_wikipedia.py [--lang en] [--delay 1.0]
"""
import argparse
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import mwparserfromhell

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "04_json/wikipedia"
UA = ("mazzaroth-offline-data/1.0 "
      "(personal offline research archive; contact: local user)")


def fetch_raw(lang, title, depth=0):
    if depth > 3:
        return title, None
    url = (f"https://{lang}.wikipedia.org/w/index.php?"
           + urllib.parse.urlencode({"title": title, "action": "raw"}))
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                text = r.read().decode("utf-8", "replace")
            break
        except urllib.error.HTTPError as e:
            if e.code != 429:
                return title, None
            wait = 10 * (attempt + 1)
            print(f"  429 on {title}, waiting {wait}s", flush=True)
            time.sleep(wait)
    else:
        return title, None

    m = re.match(r"\s*#REDIRECT\s*\[\[([^\]|#]+)", text, re.I)
    if m:
        return fetch_raw(lang, m.group(1).strip(), depth + 1)
    return title, text


def to_plain(wikitext):
    code = mwparserfromhell.parse(wikitext)
    # Drop common non-prose templates/refs wholesale.
    for tag in code.filter_tags(matches=lambda t: str(t.tag).lower() in {
            "ref", "references", "gallery", "math", "timeline"}):
        try:
            code.remove(tag)
        except ValueError:
            pass
    text = code.strip_code(normalize=True, collapse=True)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    return text.strip()


def slug(title):
    s = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return s or "article"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", default="en")
    ap.add_argument("--delay", type=float, default=1.0)
    args = ap.parse_args()

    topics = json.loads((OUT / "topics.json").read_text())
    index = {"language": args.lang, "source": "Wikipedia",
             "license": "CC BY-SA 4.0",
             "url": f"https://{args.lang}.wikipedia.org",
             "retrieved": time.strftime("%Y-%m-%d"), "topics": {}}
    total = 0
    chars = 0
    for topic, titles in topics.items():
        tdir = OUT / topic
        tdir.mkdir(parents=True, exist_ok=True)
        entries = []
        for requested in titles:
            real, wikitext = fetch_raw(args.lang, requested)
            if not wikitext:
                print(f"  ! missing: {requested}", flush=True)
                continue
            text = to_plain(wikitext)
            if len(text) < 200:
                print(f"  ! too short: {requested}", flush=True)
                continue
            fname = f"{slug(requested)}.json"
            page_url = (f"https://{args.lang}.wikipedia.org/wiki/"
                        + urllib.parse.quote(real.replace(" ", "_")))
            doc = {
                "id": f"wp-{args.lang}-{slug(requested)}",
                "title": real,
                "requested_title": requested,
                "topic": topic,
                "language": args.lang,
                "url": page_url,
                "license": "CC BY-SA 4.0",
                "source": "Wikipedia",
                "retrieved": index["retrieved"],
                "text": text,
            }
            (tdir / fname).write_text(
                json.dumps(doc, ensure_ascii=False, separators=(",", ":")))
            entries.append({"title": real, "file": f"{topic}/{fname}",
                            "chars": len(text), "url": page_url})
            total += 1
            chars += len(text)
            time.sleep(args.delay)
        index["topics"][topic] = entries
        print(f"{topic}: {len(entries)} articles", flush=True)
    index["articles"] = total
    index["chars"] = chars
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2))
    print(f"total: {total} articles, {chars:,} chars", flush=True)


if __name__ == "__main__":
    main()
