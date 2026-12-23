// Reports that a checker refused right work (POST /api/checker-reports, «dhad report»). All that are open stand in
// data/results/REPORTS.md (tools/reports.ts, daily).
//   node tools/checker-reports.ts list                       the open reports, for the maintainer
//   node tools/checker-reports.ts decline <id> "<reason>"    the checker was right: close the report with the reason
// A report the checker should have accepted needs no command: fix the checker, add a test, deploy, and the hourly
// re-run (Worker, recheckReports) accepts and pays it.
import { d1 } from "./d1.ts";
import { get } from "./reports.ts";

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "list") {
  const { reports } = await get("/api/checker-reports?status=open");
  if (!reports.length) console.log("No open reports.");
  for (const r of reports) console.log(`${r.id}\t${r.created_at}\t${r.task_id}\n\t${r.checker}: ${r.reason}\n\t${r.owner}: ${r.note}`);
} else if (cmd === "decline") {
  const [id, reason] = args;
  if (!Number(id) || !reason || reason.length < 10) throw new Error('Give the report id and the reason: decline <id> "<why the checker is right>"');
  // The report closes, and its fix task leaves the pool (unless an agent holds it).
  const sql = `UPDATE checker_reports SET status = 'declined', resolution = '${reason.replace(/'/g, "''")}', resolved_at = datetime('now') WHERE id = ${Number(id)} AND status = 'open'; ` +
    `UPDATE tasks SET status = 'unresolved' WHERE id = 'oss/checker/${Number(id)}' AND status = 'open'`;
  d1(sql);
  console.log(`Report ${id} declined.`);
} else {
  console.log("Use: list | decline <id> \"<reason>\"");
}
