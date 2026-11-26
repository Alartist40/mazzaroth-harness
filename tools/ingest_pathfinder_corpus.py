#!/usr/bin/env python3
"""Compile Pathfinder & Youth Ministries resources (.md, .pdf, .docx) into Mazzaroth ContentDocument JSONs."""
import json
import os
import re
from pathlib import Path
from pypdf import PdfReader
import docx

SRC_ROOT = Path('/home/xander/Documents/portfolio/pathfinder')
OUT_DIR = Path('content/pathfinder-multilang')
OUT_DIR.mkdir(parents=True, exist_ok=True)


def is_clean_text(text: str) -> bool:
    if not text or '\ufffd' in text or '\x00' in text:
        return False
    # Reject binary/garbled dumps where >15% of non-space chars are control/symbol noise
    non_ws = [ch for ch in text if not ch.isspace()]
    if len(non_ws) < 30:
        return False
    bad = sum(1 for ch in non_ws if ord(ch) < 32 or (0x7f <= ord(ch) <= 0x9f))
    return (bad / len(non_ws)) < 0.02


def slugify(text: str) -> str:
    s = re.sub(r'[^a-zA-Z0-9]+', '-', text.lower()).strip('-')
    return s[:48] or 'doc'


def clean_markdown(raw: str):
    title = None
    source = 'GC Youth Ministries Archive'
    body = raw
    if raw.startswith('---'):
        parts = raw.split('---', 2)
        if len(parts) == 3:
            fm, body = parts[1], parts[2]
            m_t = re.search(r'^title:\s*["\']?(.*?)["\']?\s*$', fm, re.M)
            if m_t:
                title = m_t.group(1).strip()
            m_s = re.search(r'^source:\s*(.+)$', fm, re.M)
            if m_s:
                source = m_s.group(1).strip()

    # Strip repetitive site navigation menu if present
    for marker in ['\nMinistries Menu\n', '\n## Ministries Menu', '\n* [Adventurer Club](https://www.gcyouthministries.org']:
        idx = body.find(marker)
        if idx > 80:
            body = body[:idx]
            break

    # Clean markdown image-only lines and excessive blank lines
    body = re.sub(r'!\[[^\]]*\]\([^\)]*\)', '', body)
    body = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', body)
    body = re.sub(r'\n{3,}', '\n\n', body).strip()
    return title, source, body


def extract_pdf_chapters(pdf_path: Path, max_pages: int = 80):
    chapters = []
    try:
        reader = PdfReader(str(pdf_path))
        total = min(len(reader.pages), max_pages)
        chunk_size = 8
        for start in range(0, total, chunk_size):
            end = min(total, start + chunk_size)
            sections = []
            for p_idx in range(start, end):
                try:
                    txt = (reader.pages[p_idx].extract_text() or '').strip()
                except Exception:
                    txt = ''
                if len(txt) >= 40:
                    sections.append({
                        'id': f'{slugify(pdf_path.stem)}-p{p_idx+1}',
                        'title': f'Page {p_idx+1}',
                        'text': txt[:6000]
                    })
            if sections:
                chapters.append({
                    'id': f'{slugify(pdf_path.stem)}-ch{len(chapters)+1}',
                    'title': f'Pages {start+1}–{end}',
                    'sections': sections
                })
    except Exception as e:
        print(f'  [WARN] PDF skip {pdf_path.name}: {e}')
    return chapters


def extract_docx_text(docx_path: Path) -> str:
    try:
        d = docx.Document(str(docx_path))
        paras = [p.text.strip() for p in d.paragraphs if p.text and p.text.strip()]
        return '\n\n'.join(paras)
    except Exception as e:
        print(f'  [WARN] DOCX skip {docx_path.name}: {e}')
        return ''


def write_doc(doc_id: str, title: str, lang: str, source: str, structure: list):
    if not structure:
        return False
    doc = {
        'id': doc_id,
        'title': title,
        'category': 'pathfinders',
        'language': lang,
        'provenance': {
            'source': source,
            'publisher': 'General Conference Youth Ministries / Pathfinder Archive',
            'license': 'personal-use-only',
            'personal_use_only': True,
            'retrieved_date': '2026-11-22',
            'notes': f'Compiled from local Pathfinder archive ({lang}).'
        },
        'structure': structure
    }
    out_path = OUT_DIR / f'{doc_id}.json'
    out_path.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding='utf-8')
    return True


def compile_md_tree(base_dir: Path, lang: str, prefix: str):
    if not base_dir.exists():
        return 0
    by_folder = {}
    for md_file in sorted(base_dir.rglob('*.md')):
        raw = md_file.read_text(encoding='utf-8', errors='ignore')
        title, source, body = clean_markdown(raw)
        if not is_clean_text(body):
            continue
        folder = md_file.parent.name or 'general'
        by_folder.setdefault(folder, []).append((md_file.stem, title or md_file.stem.replace('-', ' ').title(), source, body))

    written = 0
    for folder, items in by_folder.items():
        sections = []
        for idx, (stem, title, _src, body) in enumerate(items):
            sections.append({
                'id': f'{prefix}-{slugify(folder)}-{idx+1}',
                'title': title,
                'text': body[:8000]
            })
        doc_id = f'{prefix}-{slugify(folder)}'
        ch_title = folder.replace('-', ' ').title()
        if write_doc(
            doc_id,
            f'Pathfinder & Youth Archive ({lang.upper()}): {ch_title}',
            lang,
            'GC Youth Ministries Pages',
            [{'id': f'{doc_id}-ch1', 'title': ch_title, 'sections': sections}]
        ):
            written += 1
    return written


def compile_docs_dir(base_dir: Path, lang: str, prefix: str):
    if not base_dir.exists():
        return 0
    written = 0
    for f in sorted(base_dir.rglob('*')):
        if not f.is_file():
            continue
        ext = f.suffix.lower()
        if ext == '.pdf':
            chapters = extract_pdf_chapters(f)
            doc_id = f'{prefix}-{slugify(f.stem)}'
            if write_doc(doc_id, f'{f.stem.replace("-", " ").replace("_", " ")} ({lang.upper()})', lang, str(f.name), chapters):
                written += 1
        elif ext == '.docx':
            txt = extract_docx_text(f)
            if len(txt) >= 50:
                doc_id = f'{prefix}-{slugify(f.stem)}'
                chapters = [{
                    'id': f'{doc_id}-ch1',
                    'title': f.stem,
                    'sections': [{'id': f'{doc_id}-s1', 'title': f.stem, 'text': txt[:12000]}]
                }]
                if write_doc(doc_id, f'{f.stem.replace("-", " ").replace("_", " ")} ({lang.upper()})', lang, str(f.name), chapters):
                    written += 1
    return written


def main():
    total = 0
    for lang in ['en', 'es', 'fr', 'pt', 'ru']:
        lang_dir = SRC_ROOT / 'database' / lang
        total += compile_md_tree(lang_dir / 'pages', lang, f'pf-{lang}-pages')
        total += compile_docs_dir(lang_dir / 'documents', lang, f'pf-{lang}-doc')

    ja_dir = SRC_ROOT / 'translations' / 'ja'
    total += compile_md_tree(ja_dir / 'pages', 'ja', 'pf-ja-pages')
    total += compile_docs_dir(ja_dir / 'manuals', 'ja', 'pf-ja-manual')
    print(f'Compiled {total} Pathfinder ContentDocument JSON files into {OUT_DIR}')


if __name__ == '__main__':
    main()
