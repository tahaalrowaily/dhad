-- A tafsir of the Quran from a partner's encyclopedia, verse by verse, shown exactly as the source gives it
-- (tools/quranenc.ts: QuranEnc.com). Only the tafsir is kept; the verses shown stay Tanzil's.
CREATE TABLE quran_tafsir (
  source    TEXT NOT NULL,     -- the source's key: arabic_mokhtasar (https://quranenc.com/ar/browse/<key>)
  sura      INTEGER NOT NULL,
  aya       INTEGER NOT NULL,
  text      TEXT NOT NULL,     -- the tafsir of the verse, as given
  footnotes TEXT,              -- its footnotes, as given, if any
  fetched   TEXT NOT NULL,     -- the day the source was read
  PRIMARY KEY (source, sura, aya)
);
