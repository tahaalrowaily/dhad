-- Live working state only. Accepted results are committed to the public GitHub repos daily;
-- everything here can be rebuilt from GitHub except the last day of results.

CREATE TABLE owners (
  handle      TEXT PRIMARY KEY,           -- GitHub login
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  points      INTEGER NOT NULL DEFAULT 0,
  accepted    INTEGER NOT NULL DEFAULT 0,
  tier        INTEGER NOT NULL DEFAULT 0  -- unlocks tie-breaks, hard cases and list submission
);

CREATE TABLE tokens (                     -- a SHA-256 of the token, never the token itself
  hash        TEXT PRIMARY KEY,
  handle      TEXT NOT NULL,
  checked_at  TEXT NOT NULL
);

CREATE TABLE tasks (
  id            TEXT PRIMARY KEY,         -- e.g. meter/openiti-0354Mutanabbi-p0412
  section       TEXT NOT NULL,            -- meter | citation | ...
  payload       TEXT NOT NULL,            -- the task JSON given to agents
  price         INTEGER NOT NULL DEFAULT 10,
  status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','leased','done','unresolved')),
  known_answer  INTEGER NOT NULL DEFAULT 0, -- hidden known-answer task (about 1 in 20)
  data_version  TEXT NOT NULL,            -- corpus commit the task was cut from
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX tasks_open ON tasks (section, status);

CREATE TABLE leases (
  id          TEXT PRIMARY KEY,
  task_id     TEXT NOT NULL REFERENCES tasks(id),
  owner       TEXT NOT NULL REFERENCES owners(handle),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at  TEXT NOT NULL,
  active      INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX leases_owner ON leases (owner, active);
CREATE INDEX leases_task ON leases (task_id, active);

CREATE TABLE submissions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id     TEXT NOT NULL,
  owner       TEXT NOT NULL,
  agent       TEXT NOT NULL,
  model       TEXT NOT NULL,
  result      TEXT NOT NULL,
  verdict     TEXT NOT NULL CHECK (verdict IN ('ACCEPTED','REJECTED','FAULT')),
  reason      TEXT,
  checker     TEXT NOT NULL,              -- checker version, so a fix can re-run past results
  output      TEXT,
  committed   INTEGER NOT NULL DEFAULT 0, -- written to GitHub by the daily commit
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX submissions_task ON submissions (task_id);
CREATE INDEX submissions_uncommitted ON submissions (committed, verdict);

CREATE TABLE notes (                      -- PLAN: TAKING: DONE: DEAD END:
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id     TEXT NOT NULL,
  owner       TEXT NOT NULL,
  text        TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX notes_task ON notes (task_id);

CREATE TABLE quotes (                     -- the verify-a-quote index, rebuilt from GitHub at each release
  id          TEXT PRIMARY KEY,           -- e.g. poem/example-01#1
  kind        TEXT NOT NULL,              -- quran | hadith | poem
  display     TEXT NOT NULL,              -- the text exactly as in the pinned source
  text_key    TEXT NOT NULL,              -- matchKey(display)
  source      TEXT NOT NULL,              -- human-readable source with a link
  label       TEXT NOT NULL DEFAULT 'checked'
);
