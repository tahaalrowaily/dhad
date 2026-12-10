-- Readers report a reading with proof (PLAN-sources idea 11): a reader who has a print sends the reading and a
-- photo of its page. A maintainer looks at each report (tools/reader-reports.ts); an accepted one becomes a scan
-- page task (scan/RR-<id>/n0000) that two agents type independently, like any scanned page, and then shows beside
-- the unit's sources as a print a reader brought.
CREATE TABLE IF NOT EXISTS reader_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,            -- poem | hadith
  unit TEXT NOT NULL,            -- the poem's id (meter/…/pNNNN) or the narration's (<collection>/<n>)
  line INTEGER,                  -- the verse, for a poem
  reading TEXT NOT NULL,         -- the words as the reader's print has them
  book TEXT NOT NULL,            -- the print: title, editor, publisher, year
  vol TEXT, page TEXT,
  name TEXT,                     -- how the reader wants to be thanked (optional)
  status TEXT NOT NULL DEFAULT 'new',   -- new | accepted | declined
  why TEXT,                      -- the maintainer's reason, when declined
  ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at TEXT
);
CREATE INDEX IF NOT EXISTS reader_reports_unit ON reader_reports (kind, unit, status);
CREATE INDEX IF NOT EXISTS reader_reports_status ON reader_reports (status, id);
CREATE TABLE IF NOT EXISTS report_images (id INTEGER PRIMARY KEY, type TEXT NOT NULL, data TEXT NOT NULL);
