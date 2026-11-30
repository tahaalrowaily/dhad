-- The scanned books, one row each, so the list does not read every page task (a book has hundreds).
CREATE TABLE IF NOT EXISTS scan_items (
  id      TEXT PRIMARY KEY,         -- the archive.org identifier
  title   TEXT NOT NULL,
  author  TEXT,
  year    TEXT,                     -- the printed year CE
  press   TEXT,
  pages   INTEGER NOT NULL,
  died    INTEGER                   -- the author's death year AH, when known
);
