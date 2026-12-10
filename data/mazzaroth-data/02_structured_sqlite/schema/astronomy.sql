PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS stars (
  id INTEGER PRIMARY KEY,
  hyg_id TEXT UNIQUE,
  hip INTEGER,
  hd INTEGER,
  hr INTEGER,
  proper_name TEXT,
  ra_deg REAL,
  dec_deg REAL,
  parallax_mas REAL,
  distance_pc REAL,
  mag REAL,
  abs_mag REAL,
  spectral_type TEXT,
  constellation TEXT
);

CREATE TABLE IF NOT EXISTS constellations (
  abbr TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  boundary_json TEXT
);

CREATE TABLE IF NOT EXISTS ephemeris (
  id INTEGER PRIMARY KEY,
  body TEXT NOT NULL,
  observer TEXT,
  utc TEXT NOT NULL,
  ra_deg REAL,
  dec_deg REAL,
  distance_au REAL,
  magnitude REAL,
  source TEXT,
  UNIQUE (body, observer, utc)
);

CREATE INDEX IF NOT EXISTS stars_ra_dec ON stars (ra_deg, dec_deg);
CREATE INDEX IF NOT EXISTS stars_mag ON stars (mag);
CREATE INDEX IF NOT EXISTS ephemeris_body_time ON ephemeris (body, utc);
