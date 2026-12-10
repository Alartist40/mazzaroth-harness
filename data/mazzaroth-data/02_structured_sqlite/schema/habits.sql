PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  cadence TEXT,
  target_count INTEGER DEFAULT 1,
  active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS checkins (
  id INTEGER PRIMARY KEY,
  task_id INTEGER NOT NULL REFERENCES tasks(id),
  completed_at TEXT NOT NULL,
  count INTEGER DEFAULT 1,
  note TEXT
);

CREATE TABLE IF NOT EXISTS streaks (
  task_id INTEGER PRIMARY KEY REFERENCES tasks(id),
  current INTEGER DEFAULT 0,
  best INTEGER DEFAULT 0,
  last_completed TEXT
);

CREATE TABLE IF NOT EXISTS xp_events (
  id INTEGER PRIMARY KEY,
  task_id INTEGER REFERENCES tasks(id),
  amount INTEGER NOT NULL,
  reason TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS checkins_task_time ON checkins (task_id, completed_at);
