-- Which reading a slip's evidence favours: 'ref' (the reference or the other edition), 'book', or NULL
-- when the evidence does not say. For quotations the reference is authoritative, so it is 'ref'.
ALTER TABLE slips ADD COLUMN likely TEXT;
UPDATE slips SET likely = 'ref' WHERE kind IN ('quran', 'poem');
