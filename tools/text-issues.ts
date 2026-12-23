// Places where a source text may be wrong (GET /api/text-issues), in any kind of content: lines agents could not
// scan as the edition has them, letters a book has where its source has others, and the notes agents send with
// any accepted answer ("source_issues"). All that are open stand in data/results/REPORTS.md (tools/reports.ts, daily), so
// a person or an agent can settle the reading later.
//   node tools/text-issues.ts list            the tasks and their places, for the maintainer
//   node tools/text-issues.ts reopen <task>   after a reading is approved (data/openiti/readings.json) and the API
//                                             deployed: the task goes back to the pool so an agent vowels the line by it
//   node tools/text-issues.ts settle <task> fixed|declined "<why>"
//                                             the notes and slips of a task are decided: the book was wrong and the
//                                             reading is known (fixed), or the text was right (declined)
import { d1 } from "./d1.ts";
import { get } from "./reports.ts";

const sq = (s: string) => `'${s.replace(/'/g, "''")}'`;

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "list") {
  const { issues: tasks } = await get("/api/text-issues");
  if (!tasks.length) console.log("Nothing open.");
  for (const t of tasks) { console.log(`${t.task}\t${t.page}`); for (const p of t.places) console.log(`\t[${p.kind}] ${p.where}: ${p.text ?? ""}\n\t   ${p.what}${p.reading ? ` → ${p.reading}` : ""}`); }
} else if (cmd === "reopen") {
  const [task] = args;
  if (!/^(meter|verse|evidence)\//.test(task ?? "")) throw new Error("Give a meter/…, verse/… or evidence/… task id.");
  d1(`UPDATE tasks SET status = 'open' WHERE id = ${sq(task)} AND status = 'done'`);
  console.log(`${task} is open again.`);
} else if (cmd === "settle") {
  const [task, outcome, why] = args;
  if (!task || (outcome !== "fixed" && outcome !== "declined") || !why || why.length < 10) throw new Error('Use: settle <task> fixed|declined "<why, 10 characters or more>"');
  d1(`UPDATE source_issues SET status = ${sq(outcome)}, resolution = ${sq(why)} WHERE task_id = ${sq(task)} AND status = 'open'; ` +
    `UPDATE slips SET settled = ${sq(`${outcome}: ${why}`)} WHERE task_id = ${sq(task)} AND settled IS NULL`);
  console.log(`${task}: settled (${outcome}).`);
} else {
  console.log('Use: list | reopen <task> | settle <task> fixed|declined "<why>"');
}
