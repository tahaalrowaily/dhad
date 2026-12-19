-- A printed book's pages without a row for each (apps/api/src/pages.ts). `task` is the book's record as
-- packages/core scanTask() reads it: any page of the book that has no row in `tasks` is open and untouched, and its
-- task is worked out from this record. A row is made when an agent takes the page. NULL: the pages have rows
-- (manuscripts, and pages readers sent as proof).
ALTER TABLE scan_items ADD COLUMN task TEXT;
ALTER TABLE scan_items ADD COLUMN rnd REAL;
CREATE INDEX scan_items_pick ON scan_items (rnd) WHERE task IS NOT NULL;
