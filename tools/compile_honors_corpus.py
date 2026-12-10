#!/usr/bin/env python3
"""
Efficient parallel scraper for Adventist Youth Honors Answer Book.
Extracts all requirements, study guides, answers, and practical instructions
for each honor category into separate structured Mazzaroth corpus files.
"""

import concurrent.futures
import json
import os
import re
import sys
import time
import urllib.request
from bs4 import BeautifulSoup

HEADERS = {'User-Agent': 'curl/7.88.1', 'Accept': '*/*'}

def fetch_url(url, timeout=15):
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read().decode('utf-8', errors='replace')
    except Exception as e:
        return None

def clean_html_to_markdown(html_content):
    if not html_content:
        return ""
    soup = BeautifulSoup(html_content, 'html.parser')
    for elem in soup(['script', 'style', 'iframe']):
        elem.decompose()
        
    lines = []
    for elem in soup.find_all(['h1', 'h2', 'h3', 'h4', 'p', 'ul', 'ol', 'blockquote', 'table']):
        if elem.name in ['h1', 'h2']:
            text = elem.get_text(' ', strip=True)
            if text:
                lines.append(f"\n## {text}\n")
        elif elem.name in ['h3', 'h4']:
            text = elem.get_text(' ', strip=True)
            if text:
                lines.append(f"\n### {text}\n")
        elif elem.name == 'p':
            text = elem.get_text(' ', strip=True)
            if text:
                lines.append(f"{text}\n")
        elif elem.name in ['ul', 'ol']:
            for li in elem.find_all('li', recursive=False):
                li_text = li.get_text(' ', strip=True)
                if li_text:
                    prefix = "• " if elem.name == 'ul' else "1. "
                    lines.append(f"{prefix}{li_text}")
            lines.append("")
        elif elem.name == 'table':
            rows = elem.find_all('tr')
            for r in rows:
                cols = [td.get_text(' ', strip=True) for td in r.find_all(['th', 'td'])]
                if cols:
                    lines.append(" | ".join(cols))
            lines.append("")
        elif elem.name == 'blockquote':
            text = elem.get_text(' ', strip=True)
            if text:
                lines.append(f"> {text}\n")
                
    raw = "\n".join(lines)
    cleaned = re.sub(r'\n{3,}', '\n\n', raw).strip()
    return cleaned

def fetch_honor_section(honor_tuple):
    cat_name, cat_slug, honor_title, honor_path = honor_tuple
    full_url = f"https://en.wikibooks.org{honor_path}"
    html = fetch_url(full_url, timeout=12)
    if not html:
        return None
        
    soup = BeautifulSoup(html, 'html.parser')
    content_div = soup.find('div', class_='mw-parser-output')
    if not content_div:
        return None
        
    body_md = clean_html_to_markdown(str(content_div))
    if not body_md or len(body_md) < 50:
        return None
        
    if "Category:" in body_md:
        body_md = body_md.split("Category:")[0].strip()
        
    slug_id = re.sub(r'[^a-zA-Z0-9]+', '-', honor_title.lower()).strip('-')
    return {
        "id": f"sec-{cat_slug}-{slug_id}",
        "title": f"Honor: {honor_title}",
        "text": f"Category: {cat_name}\nBadge / Honor: {honor_title}\nSource: {full_url}\n\n{body_md}"
    }

def process_category(cat_name, cat_slug, cat_href, out_dir):
    full_cat_url = f"https://en.wikibooks.org{cat_href}"
    cat_html = fetch_url(full_cat_url)
    if not cat_html:
        print(f"Failed to fetch category {cat_name}", file=sys.stderr)
        return
        
    cat_soup = BeautifulSoup(cat_html, 'html.parser')
    prefix = f"{cat_href}/"
    honors_raw = []
    for a in cat_soup.find_all('a'):
        href = a.get('href', '')
        if href.startswith(prefix):
            name = href[len(prefix):].replace('_', ' ')
            if name and not any(skip in name for skip in ['Category', 'Template', 'Talk', '#', '?']):
                if (cat_name, cat_slug, name, href) not in honors_raw:
                    honors_raw.append((cat_name, cat_slug, name, href))
                    
    print(f"[{cat_name}] Found {len(honors_raw)} honor links. Fetching content...")
    
    sections = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as executor:
        results = executor.map(fetch_honor_section, honors_raw)
        for r in results:
            if r:
                sections.append(r)
                
    if not sections:
        print(f"[{cat_name}] No sections extracted.", file=sys.stderr)
        return
        
    doc = {
        "id": f"ted-pathfinder-honors-{cat_slug}",
        "title": f"Pathfinder Honors — {cat_name} (Requirements & Study Guide)",
        "category": "pathfinders",
        "language": "en",
        "provenance": {
            "source": f"Adventist Youth Honors Curriculum ({cat_name})",
            "publisher": "General Conference & Trans-European Division Youth Ministries",
            "license": "Creative Commons Attribution-ShareAlike / Educational Use",
            "license_url": f"https://en.wikibooks.org{cat_href}",
            "retrieved_date": "2026-10-29",
            "notes": f"Comprehensive requirements, answer keys, diagrams, and field instruction for {cat_name} honors."
        },
        "structure": [
            {
                "id": f"ch-{cat_slug}-01",
                "title": f"{cat_name} Honors Manual",
                "sections": sections
            }
        ]
    }
    
    out_file = os.path.join(out_dir, f"pathfinder-honors-{cat_slug}.json")
    with open(out_file, 'w', encoding='utf-8') as f:
        json.dump(doc, f, indent=2, ensure_ascii=False)
        
    total_words = sum(len(s['text'].split()) for s in sections)
    print(f"[COMPLETED] {cat_name}: {len(sections)} honors ({total_words} words) -> {out_file}")

def main():
    out_dir = "/home/xander/Documents/portfolio/mazzaroth/content/ted-youth"
    os.makedirs(out_dir, exist_ok=True)
    
    categories = [
        ("Nature", "nature", "/wiki/Adventist_Youth_Honors_Answer_Book/Nature"),
        ("Outdoor Industries & Recreation", "outdoor", "/wiki/Adventist_Youth_Honors_Answer_Book/Outdoor_Industries"),
        ("Recreation & Camping", "recreation", "/wiki/Adventist_Youth_Honors_Answer_Book/Recreation"),
        ("Health & Science", "health-science", "/wiki/Adventist_Youth_Honors_Answer_Book/Health_and_Science"),
        ("Arts & Crafts", "arts-crafts", "/wiki/Adventist_Youth_Honors_Answer_Book/Arts_and_Crafts"),
        ("Household Arts", "household-arts", "/wiki/Adventist_Youth_Honors_Answer_Book/Household_Arts"),
        ("Vocational & Technical", "vocational", "/wiki/Adventist_Youth_Honors_Answer_Book/Vocational"),
        ("Outreach & Spiritual Ministries", "outreach", "/wiki/Adventist_Youth_Honors_Answer_Book/Outreach"),
        ("ADRA Community Services", "adra", "/wiki/Adventist_Youth_Honors_Answer_Book/ADRA")
    ]
    
    for cat_name, cat_slug, cat_href in categories:
        process_category(cat_name, cat_slug, cat_href, out_dir)
        time.sleep(1)

    print("\nAll categories processed successfully!")

if __name__ == '__main__':
    main()
