#!/usr/bin/env python3
"""Export bible.sqlite to compact per-book JSON for the app.

Output: 04_json/bible/
  index.json          -- metadata + book list
  books/<osis>.json   -- verses with word-level morphology
  lexicon.json        -- Strong's Hebrew/Greek entries
"""
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DB = ROOT / "02_structured_sqlite/bible.sqlite"
OUT = ROOT / "04_json/bible"

BOOK_ORDER = [
    "Gen", "Exod", "Lev", "Num", "Deut", "Josh", "Judg", "Ruth", "1Sam", "2Sam",
    "1Kgs", "2Kgs", "1Chr", "2Chr", "Ezra", "Neh", "Esth", "Job", "Ps", "Prov",
    "Eccl", "Song", "Isa", "Jer", "Lam", "Ezek", "Dan", "Hos", "Joel", "Amos",
    "Obad", "Jonah", "Mic", "Nah", "Hab", "Zeph", "Hag", "Zech", "Mal",
    "Matt", "Mark", "Luke", "John", "Acts", "Rom", "1Cor", "2Cor", "Gal", "Eph",
    "Phil", "Col", "1Thess", "2Thess", "1Tim", "2Tim", "Titus", "Phlm", "Heb",
    "Jas", "1Pet", "2Pet", "1John", "2John", "3John", "Jude", "Rev",
]


def main():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    (OUT / "books").mkdir(parents=True, exist_ok=True)

    books = {r["osis_id"]: dict(r) for r in con.execute(
        "SELECT id, osis_id, name, testament, ordinal FROM books")}

    # Preload all words grouped by verse id
    words_by_verse = {}
    for w in con.execute(
            "SELECT verse_id, position, surface, lemma, strongs, morphology "
            "FROM words ORDER BY verse_id, position"):
        words_by_verse.setdefault(w["verse_id"], []).append({
            "pos": w["position"], "surface": w["surface"],
            "lemma": w["lemma"], "strongs": w["strongs"],
            "morph": w["morphology"],
        })

    index_books = []
    total_verses = 0
    for osis in BOOK_ORDER:
        b = books.get(osis)
        if not b:
            continue
        verses = []
        for v in con.execute(
                "SELECT id, chapter, verse, text, text_norm FROM verses "
                "WHERE book_id=? ORDER BY chapter, verse", (b["id"],)):
            verses.append({
                "chapter": v["chapter"], "verse": v["verse"],
                "text": v["text"], "text_norm": v["text_norm"],
                "words": words_by_verse.get(v["id"], []),
            })
        doc = {"osis": osis, "name": b["name"], "testament": b["testament"],
               "ordinal": b["ordinal"], "verses": verses}
        (OUT / "books" / f"{osis}.json").write_text(
            json.dumps(doc, ensure_ascii=False, separators=(",", ":")))
        index_books.append({"osis": osis, "name": b["name"],
                            "testament": b["testament"], "ordinal": b["ordinal"],
                            "verses": len(verses), "file": f"books/{osis}.json"})
        total_verses += len(verses)

    lexicon = [dict(r) for r in con.execute(
        "SELECT strongs, language, lemma, transliteration, definition FROM lexicon "
        "ORDER BY language, strongs")]
    (OUT / "lexicon.json").write_text(
        json.dumps(lexicon, ensure_ascii=False, separators=(",", ":")))

    index = {
        "translation": {"id": "wlc", "title": "Westminster Leningrad Codex (OSHB)",
                        "language": "he", "license": "CC BY 4.0",
                        "source_url": "https://github.com/openscriptures/morphhb",
                        "retrieved": "2026-12-09"},
        "books": index_books,
        "verses": total_verses,
        "lexicon_entries": len(lexicon),
        "files": {"lexicon": "lexicon.json"},
    }
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2))
    con.close()
    print(f"bible JSON: {len(index_books)} books, {total_verses} verses, "
          f"{len(lexicon)} lexicon entries")


if __name__ == "__main__":
    main()
