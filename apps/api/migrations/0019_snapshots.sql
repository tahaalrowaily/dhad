-- Answers that read a big table (every task, every dictionary entry), kept ready: a page gets the last one at
-- once, and the Worker computes the next one in the background (on a schedule, or after the answer grows old).
CREATE TABLE IF NOT EXISTS snapshots (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL,   -- the JSON answer
  at    INTEGER NOT NULL -- when it was computed (ms since 1970)
);
