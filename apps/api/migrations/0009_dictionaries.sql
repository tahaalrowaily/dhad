-- An index of dictionary entries, so the pages can list roots without reading the entry texts.
CREATE TABLE dict_index (
  task_id  TEXT PRIMARY KEY REFERENCES tasks(id),
  base     TEXT NOT NULL,            -- the OpenITI version id of the dictionary
  root     TEXT NOT NULL,
  letter   TEXT NOT NULL,            -- the root's first letter (hamza forms as ء)
  part     INTEGER,                  -- for long entries read in parts
  parts    INTEGER
);
CREATE INDEX dict_index_letter ON dict_index (base, letter, task_id);
