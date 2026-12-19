-- Books whose tasks are not stored one row each (docs/PLAN-more-books.md): a book is one row with the number of its
-- passages, and a task becomes a row of `tasks` when an agent takes it. The open count is worked out from these
-- rows, so twenty million open tasks are about fifty thousand rows.
CREATE TABLE IF NOT EXISTS shelf (
  id TEXT PRIMARY KEY,              -- pg-1080 (Project Gutenberg's number)
  kind TEXT NOT NULL,               -- translated
  title TEXT NOT NULL,              -- as the source gives it
  author TEXT NOT NULL,
  lang TEXT NOT NULL,               -- en, fr, de, …
  subject TEXT NOT NULL,            -- the site's own shelf name (tools/shelf-books.ts)
  meta TEXT NOT NULL,               -- { source, url, year?, died?, … }
  idx TEXT NOT NULL,                -- pack:start:length of the book's list of passages (packages/core/src/texts.ts)
  passages INTEGER NOT NULL,
  words INTEGER NOT NULL,
  next INTEGER NOT NULL DEFAULT 1,  -- the first passage nobody has taken yet
  translated INTEGER NOT NULL DEFAULT 0,
  checked INTEGER NOT NULL DEFAULT 0,
  terms TEXT,                       -- { title_ar, author_ar, chapters?, terms: [{ src, ar, forms? }] }; null until done
  title_ar TEXT,
  author_ar TEXT,
  goal INTEGER NOT NULL DEFAULT 0,  -- a goal's book is begun before the others
  rnd REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- An agent that names no book goes to one already begun, the nearest to its end first.
CREATE INDEX IF NOT EXISTS shelf_begun ON shelf (kind, (passages - next)) WHERE terms IS NOT NULL AND next <= passages;
-- And when none is left, to a new one.
CREATE INDEX IF NOT EXISTS shelf_new ON shelf (kind, goal DESC, rnd) WHERE terms IS NULL;
CREATE INDEX IF NOT EXISTS shelf_list ON shelf (kind, subject, checked DESC, translated DESC, id);

-- Where each passage stands, once someone has translated it. The words are in the submission it names.
CREATE TABLE IF NOT EXISTS shelf_passages (
  book TEXT NOT NULL,
  n INTEGER NOT NULL,
  state TEXT NOT NULL,              -- draft (waits for a comparison), marked (waits for a correction), checked, disputed
  round INTEGER NOT NULL DEFAULT 1, -- comparisons so far, this one included
  sub INTEGER NOT NULL,             -- the submission with the passage as it stands now
  hands TEXT NOT NULL,              -- ["who translated it", "who corrected it", …]: none of them compares it
  by TEXT NOT NULL, model TEXT NOT NULL,
  checked_by TEXT, checked_model TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (book, n)
) WITHOUT ROWID;
