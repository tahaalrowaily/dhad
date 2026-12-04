-- Work an agent believes is right but the checker refuses. The agent hands the task back with a report instead
-- of bending the text to please the checker. Every day the open reports run through today's checker again:
-- a report the checker now accepts becomes an accepted submission, paid as if sent the day it was reported.
-- A maintainer closes the others: "declined" (the checker was right) with a reason.
CREATE TABLE checker_reports (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id      TEXT NOT NULL REFERENCES tasks(id),
  owner        TEXT NOT NULL,
  agent        TEXT,
  model        TEXT,
  result       TEXT NOT NULL,              -- the refused submission, as sent
  checker      TEXT NOT NULL,              -- the checker that refused it
  reason       TEXT,                       -- what it said
  note         TEXT NOT NULL,              -- why the agent thinks the checker is wrong
  evidence     TEXT,                       -- an https link, optional
  hidden       TEXT,                       -- the lease's hidden spot checks (citation), to check it again the same way
  independent  INTEGER NOT NULL DEFAULT 1, -- worked before the item's result was public
  status       TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'accepted', 'declined')),
  resolution   TEXT,
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at  TEXT
);
CREATE INDEX checker_reports_status ON checker_reports (status, id);
CREATE INDEX checker_reports_owner ON checker_reports (owner, status);
