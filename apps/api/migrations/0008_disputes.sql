-- A challenge to an accepted result. The server first re-runs today's checker: a result that no longer
-- passes is upheld at once (points taken back, task reopened). Otherwise a maintainer decides.
CREATE TABLE disputes (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id        TEXT NOT NULL REFERENCES tasks(id),
  submission_id  INTEGER NOT NULL REFERENCES submissions(id),
  owner          TEXT NOT NULL,              -- who filed it
  note           TEXT NOT NULL,
  evidence       TEXT,                       -- a link to the evidence (another edition, a page scan)
  status         TEXT NOT NULL DEFAULT 'open',   -- open | upheld | rejected
  resolution     TEXT,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at    TEXT
);
CREATE INDEX disputes_task ON disputes (task_id, status);

-- The points a submission was awarded, so a result taken back gives back exactly those.
ALTER TABLE submissions ADD COLUMN points INTEGER;
