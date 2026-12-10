#!/usr/bin/env python3
"""Build 02_structured_sqlite/bible.sqlite from morphhb + Strong's sources.

Sources (read-only Tier 1):
  01_raw_archives/text/bible/morphhb/wlc/*.xml
  01_raw_archives/text/bible/strongs/hebrew/StrongHebrewG.xml
  01_raw_archives/text/bible/strongs/greek/StrongsGreekDictionaryXML_1.4/strongsgreek.xml

Run from the mazzaroth-data root or pass --root.
"""
import argparse
import re
import unicodedata
import sqlite3
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

OSIS = "{http://www.bibletechnologies.net/2003/OSIS/namespace}"

# (osis_id, name, testament, ordinal)
BOOKS = [
    ("Gen", "Genesis", "OT", 1), ("Exod", "Exodus", "OT", 2),
    ("Lev", "Leviticus", "OT", 3), ("Num", "Numbers", "OT", 4),
    ("Deut", "Deuteronomy", "OT", 5), ("Josh", "Joshua", "OT", 6),
    ("Judg", "Judges", "OT", 7), ("Ruth", "Ruth", "OT", 8),
    ("1Sam", "1 Samuel", "OT", 9), ("2Sam", "2 Samuel", "OT", 10),
    ("1Kgs", "1 Kings", "OT", 11), ("2Kgs", "2 Kings", "OT", 12),
    ("1Chr", "1 Chronicles", "OT", 13), ("2Chr", "2 Chronicles", "OT", 14),
    ("Ezra", "Ezra", "OT", 15), ("Neh", "Nehemiah", "OT", 16),
    ("Esth", "Esther", "OT", 17), ("Job", "Job", "OT", 18),
    ("Ps", "Psalms", "OT", 19), ("Prov", "Proverbs", "OT", 20),
    ("Eccl", "Ecclesiastes", "OT", 21), ("Song", "Song of Songs", "OT", 22),
    ("Isa", "Isaiah", "OT", 23), ("Jer", "Jeremiah", "OT", 24),
    ("Lam", "Lamentations", "OT", 25), ("Ezek", "Ezekiel", "OT", 26),
    ("Dan", "Daniel", "OT", 27), ("Hos", "Hosea", "OT", 28),
    ("Joel", "Joel", "OT", 29), ("Amos", "Amos", "OT", 30),
    ("Obad", "Obadiah", "OT", 31), ("Jonah", "Jonah", "OT", 32),
    ("Mic", "Micah", "OT", 33), ("Nah", "Nahum", "OT", 34),
    ("Hab", "Habakkuk", "OT", 35), ("Zeph", "Zephaniah", "OT", 36),
    ("Hag", "Haggai", "OT", 37), ("Zech", "Zechariah", "OT", 38),
    ("Mal", "Malachi", "OT", 39),
    ("Matt", "Matthew", "NT", 40), ("Mark", "Mark", "NT", 41),
    ("Luke", "Luke", "NT", 42), ("John", "John", "NT", 43),
    ("Acts", "Acts", "NT", 44), ("Rom", "Romans", "NT", 45),
    ("1Cor", "1 Corinthians", "NT", 46), ("2Cor", "2 Corinthians", "NT", 47),
    ("Gal", "Galatians", "NT", 48), ("Eph", "Ephesians", "NT", 49),
    ("Phil", "Philippians", "NT", 50), ("Col", "Colossians", "NT", 51),
    ("1Thess", "1 Thessalonians", "NT", 52), ("2Thess", "2 Thessalonians", "NT", 53),
    ("1Tim", "1 Timothy", "NT", 54), ("2Tim", "2 Timothy", "NT", 55),
    ("Titus", "Titus", "NT", 56), ("Phlm", "Philemon", "NT", 57),
    ("Heb", "Hebrews", "NT", 58), ("Jas", "James", "NT", 59),
    ("1Pet", "1 Peter", "NT", 60), ("2Pet", "2 Peter", "NT", 61),
    ("1John", "1 John", "NT", 62), ("2John", "2 John", "NT", 63),
    ("3John", "3 John", "NT", 64), ("Jude", "Jude", "NT", 65),
    ("Rev", "Revelation", "NT", 66),
]
BOOK_BY_OSIS = {b[0]: b for b in BOOKS}


def localname(tag):
    return tag.rsplit("}", 1)[-1]


def normalise_hebrew(text):
    """Strip niqqud/cantillation so searches work without pointing."""
    return "".join(c for c in text if unicodedata.category(c) != "Mn")


def coll_text(elem):
    """All descendant text, ignoring markup, normalised."""
    return re.sub(r"\s+", " ", "".join(elem.itertext())).strip()


def strongs_from_lemma(lemma):
    # morphhb lemma forms: "7225", "b/7225", "1254 a", "b/1254 a"
    parts = re.split(r"[/ ]+", lemma or "")
    nums = [p for p in parts if p.isdigit()]
    return "/".join(nums) if nums else None


def build_lexicon(con, hebrew_xml, greek_xml):
    rows = []
    for path, lang in ((hebrew_xml, "hebrew"), (greek_xml, "greek")):
        if not path.exists():
            print(f"  ! missing {path}", file=sys.stderr)
            continue
        tree = ET.parse(path)
        for div in tree.iter():
            if localname(div.tag) != "div" or div.get("type") != "entry":
                continue
            sid = None
            lemma = None
            xlit = None
            for w in div.iter():
                if localname(w.tag) == "w" and w.get("ID"):
                    sid = w.get("ID")
                    lemma = lemma or w.get("lemma")
                    xlit = xlit or w.get("xlit")
                    break
            if not sid:
                continue
            # first <w> may be nested; grab attributes from first w with lemma
            for w in div.iter():
                if localname(w.tag) == "w":
                    lemma = lemma or w.get("lemma")
                    xlit = xlit or w.get("xlit")
                    if lemma:
                        break
            items = [coll_text(i) for i in div if localname(i.tag) == "list"
                     for i in i if localname(i.tag) == "item"]
            notes = []
            for n in div:
                if localname(n.tag) == "note":
                    t = coll_text(n)
                    if t:
                        notes.append(f"{n.get('type','')}: {t}" if n.get("type") else t)
            definition = " ".join(items) if items else " ".join(notes)
            rows.append((sid, lang, lemma, xlit, definition.strip()))
    con.executemany(
        "INSERT OR REPLACE INTO lexicon(strongs,language,lemma,transliteration,definition) "
        "VALUES (?,?,?,?,?)", rows)
    return len(rows)


def build_bible(root, db_path):
    wlc = root / "01_raw_archives/text/bible/morphhb/wlc"
    hebrew_xml = root / "01_raw_archives/text/bible/strongs/hebrew/StrongHebrewG.xml"
    greek_xml = (root / "01_raw_archives/text/bible/strongs/greek/"
                 "StrongsGreekDictionaryXML_1.4/strongsgreek.xml")

    schema = (root / "02_structured_sqlite/schema/bible.sql").read_text()
    con = sqlite3.connect(db_path)
    con.executescript(schema)

    con.execute(
        "INSERT OR REPLACE INTO translations(id,title,language,license,source_url,retrieved_date) "
        "VALUES ('wlc','Westminster Leningrad Codex (OSHB)','he','CC BY 4.0',"
        "'https://github.com/openscriptures/morphhb','2026-12-09')")

    con.executemany(
        "INSERT OR REPLACE INTO books(id,translation_id,osis_id,name,testament,ordinal) "
        "VALUES (?,?,?,?,?,?)",
        [(i + 1, "wlc", b[0], b[1], b[2], b[3]) for i, b in enumerate(BOOKS)])
    book_id = {b[0]: i + 1 for i, b in enumerate(BOOKS)}

    xml_files = sorted(wlc.glob("*.xml"))
    if not xml_files:
        sys.exit(f"no WLC XML found in {wlc}")

    verses = []
    words = []
    skipped_books = []
    for path in xml_files:
        osis_book = path.stem
        if osis_book not in BOOK_BY_OSIS:
            skipped_books.append(osis_book)
            continue
        bid = book_id[osis_book]
        tree = ET.parse(path)
        for v in tree.iter():
            if localname(v.tag) != "verse":
                continue
            ref = v.get("osisID") or ""
            m = re.match(r"[^.]+\.(\d+)\.(\d+)$", ref)
            if not m:
                continue
            ch, vs = int(m.group(1)), int(m.group(2))
            verse_text = coll_text(v)
            verses.append((bid, ch, vs, verse_text, normalise_hebrew(verse_text)))
            pos = 0
            for w in v.iter():
                if localname(w.tag) != "w":
                    continue
                pos += 1
                words.append((bid, ch, vs, pos, coll_text(w),
                              w.get("lemma"), strongs_from_lemma(w.get("lemma")),
                              w.get("morph")))

    con.executemany(
        "INSERT INTO verses(book_id,chapter,verse,text,text_norm) VALUES (?,?,?,?,?)", verses)
    con.commit()
    # map (book,ch,vs) -> verse id
    vid = {(r[0], r[1], r[2]): r[3] for r in con.execute(
        "SELECT book_id,chapter,verse,id FROM verses")}
    con.executemany(
        "INSERT INTO words(verse_id,position,surface,lemma,strongs,morphology) "
        "VALUES (?,?,?,?,?,?)",
        [(vid[(b, c, v)], p, s, l, st, mo) for (b, c, v, p, s, l, st, mo) in words])

    # rebuild FTS from verses
    con.execute("INSERT INTO verses_fts(verses_fts) VALUES('rebuild')")
    con.commit()

    lex_count = build_lexicon(con, hebrew_xml, greek_xml)
    con.commit()

    nv = con.execute("SELECT count(*) FROM verses").fetchone()[0]
    nw = con.execute("SELECT count(*) FROM words").fetchone()[0]
    nl = con.execute("SELECT count(*) FROM lexicon").fetchone()[0]
    con.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    con.close()
    print(f"books: {len(BOOKS)}  verses: {nv}  words: {nw}  lexicon: {lex_count}")
    if skipped_books:
        print("skipped:", ", ".join(skipped_books))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", type=Path,
                    default=Path(__file__).resolve().parents[2])
    args = ap.parse_args()
    build_bible(args.root, args.root / "02_structured_sqlite/bible.sqlite")
