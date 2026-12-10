# 04_json/bible — Hebrew Bible Morphology + Lexicon

Generated from `../../01_raw_archives/text/bible/{morphhb,strongs}` by
`../../02_structured_sqlite/scripts/build_bible.py` and `export_bible_json.py`.

- `index.json` — translation metadata, 66-book list, counts, `lexicon.json` link.
- `books/<osis>.json` — 66 files; verses with `text`, `text_norm`, and `words[]`
  carrying `surface`, `lemma`, `strongs`, `morph`.
- `lexicon.json` — 8,674 Strong's Hebrew/Greek entries.

**Overlap:** Mazzaroth already ships 66 languages of verse text in
`mazzaroth/galaxy/data/bibles/` (711 MB, plain text, no morphology). Do not load
the verse text here twice. The unique value is the word-level layer
(`words[]`) and `lexicon.json`.

Join key: `(osis, chapter, verse)`.
