-- The weekly email (apps/api/src/weekly.ts): each owner's address, read from their GitHub account when their token
-- is checked (the primary verified address, else the public one). Never shown or exported: no public query reads
-- these columns. email_key is the owner's own unsubscribe link; email_off = 1 once they stop the email.
ALTER TABLE owners ADD COLUMN email TEXT;
ALTER TABLE owners ADD COLUMN email_checked_at TEXT;
ALTER TABLE owners ADD COLUMN email_key TEXT;
ALTER TABLE owners ADD COLUMN email_off INTEGER NOT NULL DEFAULT 0;
ALTER TABLE owners ADD COLUMN weekly_sent_at TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS owners_email_key ON owners (email_key);
