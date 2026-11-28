-- Many owners per item. A lease remembers whether the item's work was already public when it was
-- taken; the submission keeps it, so trust can tell independent work from confirmations made later.
ALTER TABLE leases ADD COLUMN after_public INTEGER NOT NULL DEFAULT 0;
ALTER TABLE submissions ADD COLUMN independent INTEGER NOT NULL DEFAULT 1;
