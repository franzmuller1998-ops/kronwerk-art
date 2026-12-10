// Схема БД. Лежит в .mjs, чтобы её могли использовать и приложение, и scripts/seed.mjs.
export const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  handle        TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  bio           TEXT NOT NULL DEFAULT '',
  contact       TEXT NOT NULL DEFAULT '',
  created_at    INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS works (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  technique    TEXT NOT NULL DEFAULT '',
  year         INTEGER,
  size         TEXT NOT NULL DEFAULT '',
  image        TEXT,
  ai_generated INTEGER NOT NULL DEFAULT 0,
  status       TEXT NOT NULL DEFAULT 'not_for_sale'
               CHECK (status IN ('not_for_sale','available','reserved','sold')),
  price        INTEGER,
  likes_count  INTEGER NOT NULL DEFAULT 0,
  views_count  INTEGER NOT NULL DEFAULT 0,
  created_at   INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS works_user ON works(user_id);
CREATE INDEX IF NOT EXISTS works_created ON works(created_at DESC);

-- Один лайк на аккаунт.
CREATE TABLE IF NOT EXISTS likes (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  work_id    INTEGER NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (user_id, work_id)
);
CREATE INDEX IF NOT EXISTS likes_work_time ON likes(work_id, created_at);

-- Уникальный просмотр = один зритель (аккаунт или cookie) на работу за календарный день.
CREATE TABLE IF NOT EXISTS views (
  work_id    INTEGER NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  viewer_key TEXT NOT NULL,
  day        TEXT NOT NULL,
  PRIMARY KEY (work_id, viewer_key, day)
);
CREATE INDEX IF NOT EXISTS views_day ON views(day, work_id);

-- Снимки «Топа дня»: последний пересчёт за день остаётся в архиве.
CREATE TABLE IF NOT EXISTS top_daily (
  day         TEXT NOT NULL,
  rank        INTEGER NOT NULL,
  work_id     INTEGER NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  score       INTEGER NOT NULL,
  computed_at INTEGER NOT NULL,
  PRIMARY KEY (day, rank)
);
`
