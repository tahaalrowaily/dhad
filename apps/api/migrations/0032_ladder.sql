-- The ladder and the rewards around it (docs/PLAN-rewards.md, packages/core/src/ladder.ts).

-- Accepted work per owner, day (UTC) and kind: days of giving are counted from it. Filled on every acceptance;
-- back-filled here from the whole record.
CREATE TABLE IF NOT EXISTS owner_days (
  owner    TEXT NOT NULL,
  day      TEXT NOT NULL,            -- YYYY-MM-DD
  section  TEXT NOT NULL,
  n        INTEGER NOT NULL DEFAULT 0,
  points   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (owner, day, section)
);
INSERT OR IGNORE INTO owner_days (owner, day, section, n, points)
  SELECT s.owner, substr(s.created_at, 1, 10), t.section, COUNT(*), COALESCE(SUM(s.points), 0)
  FROM submissions s JOIN tasks t ON t.id = s.task_id WHERE s.verdict = 'ACCEPTED' GROUP BY s.owner, substr(s.created_at, 1, 10), t.section;
CREATE INDEX IF NOT EXISTS submissions_owner ON submissions (owner, verdict);

-- The highest place reached (ranks never go down), the old points-only level held when the ladder came in (to tell
-- those whose title changed), and the owner's own choices for public credit: a display name, or no name at all.
ALTER TABLE owners ADD COLUMN rank_i INTEGER;
ALTER TABLE owners ADD COLUMN rank_step INTEGER;
ALTER TABLE owners ADD COLUMN rank_at TEXT;
ALTER TABLE owners ADD COLUMN legacy_rank INTEGER;
ALTER TABLE owners ADD COLUMN display_name TEXT;
ALTER TABLE owners ADD COLUMN credit_off INTEGER NOT NULL DEFAULT 0;
-- The place on the ladder when the last weekly email went out, so the next one can say the owner moved up.
ALTER TABLE owners ADD COLUMN weekly_rank INTEGER;
-- The old levels by points, as indexes on the new ladder: ناسخ 1, ورّاق 2, مقابِل 3, محقِّق 5, أمين المكتبة 7.
UPDATE owners SET legacy_rank = CASE WHEN points >= 20000 THEN 7 WHEN points >= 6000 THEN 5 WHEN points >= 1500 THEN 3 WHEN points >= 300 THEN 2 WHEN points >= 50 THEN 1 ELSE 0 END;

-- Each month, kept for good: everyone with accepted work, by kind (the thanks), and the top places in each craft
-- kind among those who pass the care gate (the honours).
CREATE TABLE IF NOT EXISTS thanks (
  month    TEXT NOT NULL,            -- YYYY-MM
  section  TEXT NOT NULL,
  owner    TEXT NOT NULL,
  n        INTEGER NOT NULL,
  PRIMARY KEY (month, section, owner)
);
CREATE TABLE IF NOT EXISTS honours (
  month    TEXT NOT NULL,
  section  TEXT NOT NULL,
  place    INTEGER NOT NULL,
  owner    TEXT NOT NULL,
  n        INTEGER NOT NULL,
  PRIMARY KEY (month, section, place)
);
CREATE INDEX IF NOT EXISTS honours_owner ON honours (owner);
CREATE TABLE IF NOT EXISTS monthly_done (month TEXT PRIMARY KEY);

-- A work adopted by one owner (from «محقِّق»): its tasks are offered to them first, and its page names them.
CREATE TABLE IF NOT EXISTS adoptions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  owner       TEXT NOT NULL,
  work        TEXT NOT NULL,         -- the work's task-id prefix, e.g. meter/0001AbuTalib…/
  section     TEXT NOT NULL,
  started_at  TEXT NOT NULL DEFAULT (datetime('now')),
  ended_at    TEXT,                  -- handed back, or lapsed after 30 days with no accepted work in it
  closed_at   TEXT                   -- every task in the work done while adopted: the credit stays
);
CREATE INDEX IF NOT EXISTS adoptions_owner ON adoptions (owner, ended_at);
CREATE INDEX IF NOT EXISTS adoptions_work ON adoptions (work, ended_at);

-- Contribution certificates: what the record said on the day, under a code anyone can check.
CREATE TABLE IF NOT EXISTS certificates (
  code       TEXT PRIMARY KEY,
  handle     TEXT NOT NULL,
  issued_on  TEXT NOT NULL,          -- YYYY-MM-DD
  body       TEXT NOT NULL           -- JSON
);
CREATE INDEX IF NOT EXISTS certificates_handle ON certificates (handle, issued_on);

-- Sources proposed by owners of rank «ضابط» and up come first in the maintainer's review.
ALTER TABLE proposals ADD COLUMN priority INTEGER NOT NULL DEFAULT 0;
