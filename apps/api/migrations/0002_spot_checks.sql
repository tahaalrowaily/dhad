-- Hidden spot checks for citation parts: at lease time a few known quotations are left out of
-- "found"; the submission shows whether the agent found them again.
ALTER TABLE leases ADD COLUMN hidden TEXT;            -- JSON [{start, end}] left out of this lease

CREATE TABLE audits (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id     TEXT NOT NULL REFERENCES tasks(id),
  owner       TEXT NOT NULL REFERENCES owners(handle),
  hidden      INTEGER NOT NULL,                     -- quotations left out of the lease
  caught      INTEGER NOT NULL,                     -- of those, how many the agent found again
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX audits_owner ON audits (owner);
CREATE INDEX audits_task ON audits (task_id);
