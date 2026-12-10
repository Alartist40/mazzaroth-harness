PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS translations (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  language TEXT NOT NULL,
  license TEXT,
  source_url TEXT,
  retrieved_date TEXT
);

CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY,
  translation_id TEXT NOT NULL REFERENCES translations(id),
  osis_id TEXT NOT NULL,
  name TEXT NOT NULL,
  testament TEXT,
  ordinal INTEGER NOT NULL,
  UNIQUE (translation_id, osis_id)
);

CREATE TABLE IF NOT EXISTS verses (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES books(id),
  chapter INTEGER NOT NULL,
  verse INTEGER NOT NULL,
  text TEXT NOT NULL,
  text_norm TEXT NOT NULL,
  UNIQUE (book_id, chapter, verse)
);

CREATE TABLE IF NOT EXISTS words (
  id INTEGER PRIMARY KEY,
  verse_id INTEGER NOT NULL REFERENCES verses(id),
  position INTEGER NOT NULL,
  surface TEXT,
  lemma TEXT,
  strongs TEXT,
  morphology TEXT
);

CREATE TABLE IF NOT EXISTS lexicon (
  strongs TEXT PRIMARY KEY,
  language TEXT,
  lemma TEXT,
  transliteration TEXT,
  definition TEXT
);

CREATE VIRTUAL TABLE IF NOT EXISTS verses_fts USING fts5(
  text_norm,
  content='verses',
  content_rowid='id',
  tokenize='unicode61'
);

CREATE TABLE IF NOT EXISTS user_notes (
  id INTEGER PRIMARY KEY,
  verse_id INTEGER REFERENCES verses(id),
  note TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS words_verse ON words (verse_id);
CREATE INDEX IF NOT EXISTS words_strongs ON words (strongs);
