-- The narrator index for chains of narrators (الأسانيد): one row per entry of Ibn Hajar's Taqrib al-Tahdhib, as
-- packages/core/src/isnad.ts reads it (narratorOf). GET /api/narrators and `dhad narrator` rank names against it;
-- the checker itself reads the entry's own text (the bio task). Filled by tools/narrator-index.ts.
CREATE TABLE narrators (
  id      TEXT PRIMARY KEY,               -- bio/taqrib/NNNN, the bio task of the entry
  name    TEXT NOT NULL,                  -- the entry's first words, for showing
  key     TEXT NOT NULL,                  -- the name part, letters only (matchKey)
  nick    TEXT NOT NULL DEFAULT '[]',     -- nicknames found in the entry (JSON list)
  kunya   TEXT NOT NULL DEFAULT '[]',     -- kunyas found in the entry (JSON list)
  codes   TEXT NOT NULL DEFAULT '',       -- book codes, space-separated (خ م د ت س ق ع …)
  tabaqa  INTEGER,                        -- generation (generationOf), null where the entry states none
  death   INTEGER                         -- year of death AH, where the program reads one
);
