-- Source problems agents note while doing any task (a slip of the edition, words run together, a garbled line, a
-- page out of place), kept with an accepted answer. Each task with open notes gets a GitHub issue (label "text");
-- a maintainer closes a note once the reading is settled ('fixed') or the text was right ('declined').
CREATE TABLE source_issues (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id     TEXT NOT NULL REFERENCES tasks(id),
  owner       TEXT NOT NULL,
  where_at    TEXT NOT NULL,              -- where it is: a line number, a word, an offset
  what        TEXT NOT NULL,              -- what looks wrong, and why
  reading     TEXT,                       -- the likely right text (never on the Quran or the hadith)
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fixed', 'declined')),
  resolution  TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (task_id, owner, where_at, what)
);
CREATE INDEX source_issues_open ON source_issues (status, task_id);

-- A slip found while matching quotations is settled like a note: 'fixed' (the book was wrong, the reading is
-- known) or 'declined' (a real variant, not a slip). Settled slips leave the GitHub issue.
ALTER TABLE slips ADD COLUMN settled TEXT;
