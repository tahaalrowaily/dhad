-- Vowel-marking programs (tools/vowel-programs.ts): a public GitHub repository at a fixed commit, run by
-- the vowel-programs Action with no network. registered_at is the server's clock: a program is scored only
-- on verses accepted after it.
CREATE TABLE programs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  owner         TEXT NOT NULL,
  name          TEXT NOT NULL,
  repo          TEXT NOT NULL,              -- owner/name on GitHub
  commit_sha    TEXT NOT NULL,
  dir           TEXT NOT NULL DEFAULT '',   -- where in the repository to run
  run           TEXT NOT NULL,              -- the command: reads hemistichs on stdin, writes them vowelled
  image         TEXT NOT NULL,              -- python | node
  withdrawn     INTEGER NOT NULL DEFAULT 0,
  registered_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (repo, commit_sha, dir, run)
);
CREATE INDEX programs_owner ON programs (owner, withdrawn);
