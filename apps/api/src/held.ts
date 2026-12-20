// Tasks of a book taken off the site: their section is «held», which no one is ever given and no total counts. They are
// not deleted, because deleting a task makes the database read whole tables that name tasks, once for every task.
// To bring one back: UPDATE tasks SET section = substr(id, 1, instr(id, '/') - 1) WHERE id = …
export const HELD = "held";
/** The kind of work a task is, also when it is held: work done before its book was taken off still counts as that kind. */
export const SECTION_OF = `CASE t.section WHEN '${HELD}' THEN substr(t.id, 1, instr(t.id, '/') - 1) ELSE t.section END`;
