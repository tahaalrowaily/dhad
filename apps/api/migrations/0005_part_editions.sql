-- A book part as another edition has it, for reading side by side. Quotations are marked on the
-- task's own edition only; here the words that differ between the editions are listed.
CREATE TABLE part_editions (
  task_id  TEXT NOT NULL REFERENCES tasks(id),
  edition  TEXT NOT NULL,          -- edition/<OpenITI version id>
  label    TEXT NOT NULL,
  source   TEXT NOT NULL,          -- JSON: repo, commit, path, license, range
  text     TEXT NOT NULL,
  diffs    TEXT NOT NULL,          -- JSON [{start, end, other}] in this text's offsets
  PRIMARY KEY (task_id, edition)
);
