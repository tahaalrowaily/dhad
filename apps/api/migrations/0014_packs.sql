-- Task texts moved to GitHub release files (packages/core/src/texts.ts, tools/pack-texts.ts). A pack
-- never changes: its address, size and SHA-256 are kept here, and task payloads point into it.
CREATE TABLE packs (
  id      INTEGER PRIMARY KEY,
  url     TEXT NOT NULL,
  bytes   INTEGER NOT NULL,
  sha256  TEXT NOT NULL
);
-- The slim copy of the tasks table that tools/pack-texts.ts --export fills; it replaces tasks in one step
-- (apps/api/migrations/swap-tasks.sql), after the statuses that changed meanwhile are copied over.
CREATE TABLE tasks_new (
  id            TEXT PRIMARY KEY,
  section       TEXT NOT NULL,
  payload       TEXT NOT NULL,
  price         INTEGER NOT NULL DEFAULT 10,
  status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','leased','done','unresolved')),
  known_answer  INTEGER NOT NULL DEFAULT 0,
  data_version  TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
