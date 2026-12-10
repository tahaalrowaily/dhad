-- «Where the evidence is thin» (PLAN-sources idea 5, tools/trust-gap.ts): one row per unit whose text no other print
-- agrees with. gap 2: no other print holds it (one source only); gap 1: the prints hold it but differ from it.
-- /api/desk/next offers open tasks on these units first, the higher gap first, at random within a level.
CREATE TABLE IF NOT EXISTS gaps (
  unit TEXT PRIMARY KEY,   -- meter/<diwan>/pNNNN, or <collection>/<n> for a narration
  kind TEXT NOT NULL,      -- poem | hadith
  gap INTEGER NOT NULL,
  rnd REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS gaps_pick ON gaps (kind, gap, rnd);
