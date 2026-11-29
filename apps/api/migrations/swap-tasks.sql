-- Run once, after tools/pack-texts.ts --export has filled tasks_new (0014_packs.sql): the slim table takes
-- the place of tasks. Work done since the export is carried over: statuses that changed, and tasks
-- added meanwhile (grammar tasks open as vowellings are accepted). Not a numbered migration.
PRAGMA defer_foreign_keys = true;
UPDATE tasks_new SET status = (SELECT t.status FROM tasks t WHERE t.id = tasks_new.id)
  WHERE status <> (SELECT t.status FROM tasks t WHERE t.id = tasks_new.id);
INSERT INTO tasks_new SELECT * FROM tasks WHERE id NOT IN (SELECT id FROM tasks_new);
DROP TABLE tasks;
ALTER TABLE tasks_new RENAME TO tasks;
CREATE INDEX tasks_open ON tasks (section, status);
