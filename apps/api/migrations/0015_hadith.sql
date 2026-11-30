-- The hadith collections split into single narrations (tools/hadith-split.ts), and the same text across
-- collections (tools/hadith-links.ts). Chains and texts live in the release packs; payload points into them.
CREATE TABLE IF NOT EXISTS hadiths (
  id TEXT PRIMARY KEY,          -- bukhari/35, muslim/105-2
  col TEXT NOT NULL,            -- bukhari, muslim, abudawud, tirmidhi, nasai, ibnmajah, malik, ahmad
  n INTEGER NOT NULL,           -- the edition's hadith number
  k INTEGER NOT NULL,           -- 1, or the place among narrations sharing that number
  book TEXT,                    -- كتاب
  chapter TEXT,                 -- باب
  payload TEXT NOT NULL         -- { _body: { isnad, matn, comment? } }
);
CREATE INDEX IF NOT EXISTS hadiths_col_n ON hadiths (col, n, k);
CREATE TABLE IF NOT EXISTS hadith_links (
  a TEXT NOT NULL, b TEXT NOT NULL,
  score REAL NOT NULL,          -- share of the shorter text's word pairs found in the other, weighted by rarity
  label TEXT NOT NULL,          -- same (0.85 or more) | near (0.6 or more)
  PRIMARY KEY (a, b)
);
