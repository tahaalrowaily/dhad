-- A narration's place in its book (document order) and its chapter's place: hadith numbers repeat in places,
-- so chapters and pages go by these.
ALTER TABLE hadiths ADD COLUMN pos INTEGER;
ALTER TABLE hadiths ADD COLUMN ch INTEGER;
CREATE INDEX IF NOT EXISTS hadiths_col_pos ON hadiths (col, pos);
