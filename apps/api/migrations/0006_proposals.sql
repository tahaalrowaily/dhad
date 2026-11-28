-- Sources proposed by people or their agents. Only proposals that pass every automatic check are kept;
-- a maintainer then accepts them (status 'accepted') and cuts their tasks.
CREATE TABLE proposals (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  key         TEXT NOT NULL UNIQUE,         -- the source itself (see packages/core/src/sources.ts)
  url         TEXT NOT NULL,
  host        TEXT NOT NULL,
  kind        TEXT NOT NULL,                -- diwan | book | reference
  title       TEXT NOT NULL,
  author      TEXT NOT NULL,
  note        TEXT,
  owner       TEXT,                         -- GitHub handle when proposed with a sign-in
  checks      TEXT NOT NULL,                -- JSON [{name, ok, note}]
  status      TEXT NOT NULL DEFAULT 'waiting',
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
