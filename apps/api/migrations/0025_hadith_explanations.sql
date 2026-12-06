-- Explanations of a narration from a partner's encyclopedia, shown on its page exactly as the source gives them
-- (tools/hadeethenc.ts: HadeethEnc.com, matched to the narration by the collection its reference names and by text).
CREATE TABLE hadith_explanations (
  hadith   TEXT NOT NULL,   -- bukhari/1, muslim/105-2
  source   TEXT NOT NULL,   -- hadeethenc
  ext_id   TEXT NOT NULL,   -- the source's own id (https://hadeethenc.com/ar/browse/hadith/<id>)
  score    REAL NOT NULL,   -- share of the source's text found in this narration (0.6 to 1)
  payload  TEXT NOT NULL,   -- the source's fields as given: title, hadeeth, attribution, explanation, hints, words_meanings, reference
  fetched  TEXT NOT NULL,   -- the day the source was read
  PRIMARY KEY (hadith, source, ext_id)
);
