-- Words of the diwans tagged with their roots (accepted lemmatized-library work), for search by root.
CREATE TABLE lemma_index (
  task_id  TEXT NOT NULL REFERENCES tasks(id),
  owner    TEXT NOT NULL,
  n        INTEGER NOT NULL,     -- the word's place in the task's text
  word     TEXT NOT NULL,
  root     TEXT NOT NULL,        -- folded (hamza as ء)
  kind     TEXT NOT NULL,
  PRIMARY KEY (task_id, owner, n)
);
CREATE INDEX lemma_index_root ON lemma_index (root);
