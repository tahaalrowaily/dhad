-- Human reviewers (PLAN-sources idea 7): a named scholar or editor reads a unit against a print and signs.
-- People apply (reviewers.html → POST /api/reviewers/apply); the maintainer approves them (tools/reviewers.ts),
-- which gives each one a key to sign with. Reviews are public; an application's contact stays private.
CREATE TABLE IF NOT EXISTS reviewers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,            -- as shown with each review
  title TEXT NOT NULL,           -- the post or qualification shown: «أستاذ الأدب العربي، جامعة …»
  field TEXT NOT NULL,           -- poetry | hadith | language
  proof TEXT NOT NULL,           -- published work, editions, a page about them: what the maintainer checks
  contact TEXT NOT NULL,         -- private: how the maintainer reaches them
  status TEXT NOT NULL DEFAULT 'applied',  -- applied | approved | declined | withdrawn
  why TEXT,
  key_hash TEXT,                 -- sha256 of the signing key, set when approved
  ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at TEXT
);
CREATE INDEX IF NOT EXISTS reviewers_status ON reviewers (status, id);
CREATE UNIQUE INDEX IF NOT EXISTS reviewers_key ON reviewers (key_hash) WHERE key_hash IS NOT NULL;
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reviewer INTEGER NOT NULL REFERENCES reviewers (id),
  kind TEXT NOT NULL,            -- poem | hadith
  unit TEXT NOT NULL,
  line INTEGER,
  verdict TEXT NOT NULL,         -- same (the text here is the print's, letter for letter) | differs (with the print's wording) | cannot (the print is not at hand for this part)
  print TEXT NOT NULL,           -- the print or manuscript the reviewer read it against
  vol TEXT, page TEXT,
  wording TEXT,                  -- the print's wording where it differs
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS reviews_unit ON reviews (kind, unit);
