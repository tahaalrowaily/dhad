-- A random key per task, so an open task can be picked fairly without reading the section: rowids have gaps
-- (sections were seeded at different times), and a random rowid lands after a gap far more often.
ALTER TABLE tasks ADD COLUMN rnd REAL;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 0 AND rowid <= 100000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 100000 AND rowid <= 200000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 200000 AND rowid <= 300000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 300000 AND rowid <= 400000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 400000 AND rowid <= 500000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 500000 AND rowid <= 600000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 600000 AND rowid <= 700000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 700000 AND rowid <= 800000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 800000 AND rowid <= 900000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 900000 AND rowid <= 1000000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 1000000 AND rowid <= 1100000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 1100000 AND rowid <= 1200000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 1200000 AND rowid <= 1300000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid > 1300000 AND rowid <= 1400000;
UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rnd IS NULL;
CREATE INDEX IF NOT EXISTS tasks_pick ON tasks (section, status, rnd);
CREATE TRIGGER IF NOT EXISTS tasks_rnd AFTER INSERT ON tasks WHEN NEW.rnd IS NULL BEGIN UPDATE tasks SET rnd = abs(random() % 1000000000) / 1000000000.0 WHERE rowid = NEW.rowid; END;
