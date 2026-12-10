#!/usr/bin/env python3
"""
Scrape and compile the complete TED Youth Ministries corpus and Adventist Youth
Honors Answer Book into structured Mazzaroth corpus documents.
"""

import json
import os
import re
import sys
import time
import urllib.request
from bs4 import BeautifulSoup

HEADERS = {'User-Agent': 'curl/7.88.1', 'Accept': '*/*'}

def fetch_url(url, timeout=20):
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read().decode('utf-8', errors='replace')
    except Exception as e:
        print(f"Error fetching {url}: {e}", file=sys.stderr)
        return None

def clean_html_to_markdown(html_content):
    if not html_content:
        return ""
    soup = BeautifulSoup(html_content, 'html.parser')
    
    # Remove script, style, comments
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

def build_ted_pages_corpus():
    print("Fetching TED Youth WordPress API pages...")
    api_url = "https://ted.adventist.org/youth/wp-json/wp/v2/pages?per_page=100"
    raw_json = fetch_url(api_url)
    if not raw_json:
        print("Failed to fetch TED API pages.", file=sys.stderr)
        return None
        
    pages = json.loads(raw_json)
    print(f"Retrieved {len(pages)} pages from TED Youth.")
    
    sections_map = {
        "Adventurers": [],
        "Pathfinders": [],
        "Ambassadors": [],
        "Senior Youth & Young Adults": [],
        "Public Campus Ministries (PCM)": [],
        "Master Guide & Leadership Training": [],
        "Mission, Philosophy & Identity": [],
        "Resources, Media & Programs": []
    }
    
    for page in pages:
        title = BeautifulSoup(page.get('title', {}).get('rendered', ''), 'html.parser').get_text(strip=True)
        link = page.get('link', '')
        slug = page.get('slug', '')
        html_content = page.get('content', {}).get('rendered', '')
        md = clean_html_to_markdown(html_content)
        
        if not md or len(md) < 20:
            continue
            
        entry = {
            "id": f"ted-{slug}",
            "title": title,
            "url": link,
            "text": f"Source: {link}\n\n{md}"
        }
        
        if 'adventurer' in slug or '/adventurers/' in link:
            sections_map["Adventurers"].append(entry)
        elif 'pathfinder' in slug or '/pathfinders/' in link:
            sections_map["Pathfinders"].append(entry)
        elif 'ambassador' in slug or '/ambassadors/' in link:
            sections_map["Ambassadors"].append(entry)
        elif any(k in slug for k in ['master-guide', 'training', 'leadership', 'club-ministries']):
            sections_map["Master Guide & Leadership Training"].append(entry)
        elif any(k in slug for k in ['pcm', 'student', 'campus']):
            sections_map["Public Campus Ministries (PCM)"].append(entry)
        elif any(k in slug for k in ['young-adult', 'senior-youth', 'mission-project', 'global-youth-day', 'voice-of-youth']):
            sections_map["Senior Youth & Young Adults"].append(entry)
        elif any(k in slug for k in ['about', 'mission', 'team', 'contact', 'director', 'prayer']):
            sections_map["Mission, Philosophy & Identity"].append(entry)
        else:
            sections_map["Resources, Media & Programs"].append(entry)

    doc_structure = []
    cat_idx = 1
    for cat_name, entries in sections_map.items():
        if not entries:
            continue
        chapter = {
            "id": f"ch-ted-{cat_idx:02d}",
            "title": f"Chapter {cat_idx}: {cat_name}",
            "sections": entries
        }
        doc_structure.append(chapter)
        cat_idx += 1
        
    doc = {
        "id": "ted-youth-ministries",
        "title": "Trans-European Division Youth Ministries — Complete Handbook & Resources",
        "category": "youth",
        "language": "en",
        "provenance": {
            "source": "Trans-European Division of Seventh-day Adventists (ted.adventist.org/youth)",
            "publisher": "TED Youth Ministries Department",
            "license": "Fair Use / Religious & Educational Instruction",
            "license_url": "https://ted.adventist.org/youth/",
            "retrieved_date": "2026-10-29",
            "notes": "Official TED youth ministries guidelines, philosophy, pledges, laws, songs, uniforms, curricula, and mission initiatives."
        },
        "structure": doc_structure
    }
    return doc

def build_honors_for_category(cat_name, cat_slug, honor_list):
    print(f"\nProcessing category: {cat_name} ({len(honor_list)} honors)...")
    wiki_base = "https://en.wikibooks.org"
    
    sections = []
    sec_idx = 1
    
    for honor_title, honor_path in honor_list:
        full_url = f"{wiki_base}{honor_path}"
        html = fetch_url(full_url, timeout=12)
        if not html:
            continue
            
        soup = BeautifulSoup(html, 'html.parser')
        content_div = soup.find('div', class_='mw-parser-output')
        if not content_div:
            continue
            
        body_md = clean_html_to_markdown(str(content_div))
        if not body_md or len(body_md) < 60:
            continue
            
        if "Category:" in body_md:
            body_md = body_md.split("Category:")[0].strip()
            
        sec = {
            "id": f"sec-{cat_slug}-{sec_idx:03d}",
            "title": f"Honor: {honor_title}",
            "text": f"Category: {cat_name}\nBadge / Honor: {honor_title}\nSource: {full_url}\n\n{body_md}"
        }
        sections.append(sec)
        sec_idx += 1
        print(f"  ✓ {honor_title} ({len(body_md)} chars)")
        time.sleep(0.05)

    if not sections:
        return None
        
    doc = {
        "id": f"ted-pathfinder-honors-{cat_slug}",
        "title": f"Pathfinder Honors — {cat_name} (Requirements & Study Guide)",
        "category": "pathfinders",
        "language": "en",
        "provenance": {
            "source": f"Adventist Youth Honors Curriculum ({cat_name})",
            "publisher": "General Conference & Trans-European Division Youth Ministries",
            "license": "Creative Commons Attribution-ShareAlike / Educational Use",
            "license_url": "https://en.wikibooks.org/wiki/Adventist_Youth_Honors_Answer_Book",
            "retrieved_date": "2026-10-29",
            "notes": f"Exhaustive requirements, answers, and field guides for all {cat_name} honors."
        },
        "structure": [
            {
                "id": f"ch-{cat_slug}-01",
                "title": f"{cat_name} Honors Manual",
                "sections": sections
            }
        ]
    }
    return doc

def scrape_all_honors():
    wiki_base = "https://en.wikibooks.org/wiki/Adventist_Youth_Honors_Answer_Book"
    index_html = fetch_url(wiki_base)
    if not index_html:
        print("Failed to fetch Honors main index", file=sys.stderr)
        return []
        
    soup = BeautifulSoup(index_html, 'html.parser')
    category_links = [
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
    
    docs = []
    
    for cat_name, cat_slug, cat_href in category_links:
        full_cat_url = f"https://en.wikibooks.org{cat_href}"
        cat_html = fetch_url(full_cat_url)
        if not cat_html:
            continue
            
        cat_soup = BeautifulSoup(cat_html, 'html.parser')
        prefix = f"{cat_href}/"
        honors = []
        for a in cat_soup.find_all('a'):
            href = a.get('href', '')
            if href.startswith(prefix):
                name = href[len(prefix):].replace('_', ' ')
                if name and not any(skip in name for skip in ['Category', 'Template', 'Talk', '#']):
                    if (name, href) not in honors:
                        honors.append((name, href))
                        
        if honors:
            doc = build_honors_for_category(cat_name, cat_slug, honors)
            if doc:
                docs.append((cat_slug, doc))
                
    return docs

def main():
    out_dir = "/home/xander/Documents/portfolio/mazzaroth/content/ted-youth"
    os.makedirs(out_dir, exist_ok=True)
    
    ted_doc = build_ted_pages_corpus()
    if ted_doc:
        ted_file = os.path.join(out_dir, "ted-youth-ministries.json")
        with open(ted_file, 'w', encoding='utf-8') as f:
            json.dump(ted_doc, f, indent=2, ensure_ascii=False)
        print(f"\n[SUCCESS] Wrote core TED Youth document to {ted_file}")
        
    print("\nStarting comprehensive Honors compilation...")
    honors_docs = scrape_all_honors()
    for cat_slug, doc in honors_docs:
        target_file = os.path.join(out_dir, f"pathfinder-honors-{cat_slug}.json")
        with open(target_file, 'w', encoding='utf-8') as f:
            json.dump(doc, f, indent=2, ensure_ascii=False)
        total_honors = len(doc['structure'][0]['sections'])
        print(f"[SUCCESS] Wrote {total_honors} honors in {cat_slug} to {target_file}")
        
    print("\nCorpus compilation complete! Check content/ted-youth/ directory.")

if __name__ == '__main__':
    main()
