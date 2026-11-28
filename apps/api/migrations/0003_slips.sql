-- Possible slips in book texts, read off accepted near-match quotations. Suggestions with evidence;
-- the book text is never changed.
CREATE TABLE slips (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id     TEXT NOT NULL REFERENCES tasks(id),
  owner       TEXT NOT NULL,                 -- whose agent found the quotation
  ref         TEXT NOT NULL,                 -- the reference it quotes (quran/2:233, poem/...#3)
  kind        TEXT NOT NULL,                 -- quran | poem
  start       INTEGER NOT NULL,              -- offsets of the differing words in the part's text
  end         INTEGER NOT NULL,
  book_words  TEXT NOT NULL,                 -- as the book has them
  ref_words   TEXT NOT NULL,                 -- as the reference has them
  class       TEXT NOT NULL,                 -- spelling | letters | word
  before      TEXT NOT NULL,                 -- a little of the book's text around it
  after       TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (task_id, start, end, ref)
);
CREATE INDEX slips_task ON slips (task_id, start);
