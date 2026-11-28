-- Owners are tied to GitHub's numeric account id, which never changes; the login is only a label.
-- A renamed account keeps its record, and a newcomer who takes an old login gets a record of their own.
ALTER TABLE owners ADD COLUMN gh_id INTEGER;
CREATE UNIQUE INDEX owners_gh_id ON owners (gh_id) WHERE gh_id IS NOT NULL;
