-- How the live tasks table was slimmed on 2026-11-29, after tools/pack-texts.ts --export filled tasks_new
-- (0014_packs.sql): each payload replaced in place, one section at a time (a swap by DROP and RENAME is
-- refused: D1 counts every child row of leases, slips, indexes… as broken when tasks is dropped).
-- Statuses are not touched, so work done meanwhile stays. Not a numbered migration.
UPDATE tasks SET payload = n.payload FROM tasks_new n WHERE n.id = tasks.id AND tasks.section = 'meter' AND tasks.payload <> n.payload;
-- … the same for every section, then:
DROP TABLE tasks_new;
