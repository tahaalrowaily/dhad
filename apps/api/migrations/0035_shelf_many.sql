-- Tens of thousands of translated books (docs/PLAN-more-books.md): the list, its counts and its search read a few
-- dozen rows of an index, never the whole shelf.
ALTER TABLE shelf ADD COLUMN pop INTEGER NOT NULL DEFAULT 0;   -- how sought after the book is at its source: well-known books come first
ALTER TABLE shelf ADD COLUMN find TEXT NOT NULL DEFAULT '';    -- its title and author in both languages, as search words (packages/core/src/find.ts)
-- The list: the books furthest along, then the best known.
CREATE INDEX IF NOT EXISTS shelf_browse ON shelf (kind, (translated * 1.0 / passages) DESC, pop DESC, id);
CREATE INDEX IF NOT EXISTS shelf_subject ON shelf (kind, subject, (translated * 1.0 / passages) DESC, pop DESC, id);
-- The counts of each shelf and language, read from this index alone.
CREATE INDEX IF NOT EXISTS shelf_sums ON shelf (kind, subject, lang, passages, translated, checked, next, (terms IS NULL));
-- Search: each word of `find` with its books; a typed word is a range of this table.
CREATE TABLE IF NOT EXISTS shelf_words (word TEXT NOT NULL, book TEXT NOT NULL, PRIMARY KEY (word, book)) WITHOUT ROWID;
