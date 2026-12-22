// Applies the settling rules (core settle.ts) to work already on record: closes what two AIs of two families agree on,
// opens a third reader's task for the places in dispute, and marks what waits for a second reader so it is given first.
//   node tools/settle-backfill.ts <submissions.json> <out.sql> [--missed missed.json]
//   node tools/d1-import.ts <out.sql> --per 200 --pause 5
// submissions.json: the accepted work, as the API's export gives it ({ task_id, owner, model, result, output }, oldest
// first). missed.json: [{ task_id, owner }] whose hidden check was missed; that work is left out, as the server does.
// Every statement is guarded (AND status = 'open') and safe to run twice. No points are changed and nothing is removed.
import { readFileSync, writeFileSync } from "node:fs";
import { SETTLED, standingOf, familyOf, tally, type Reading } from "../packages/core/src/settle.ts";
import { thirdTask } from "../packages/core/src/third.ts";

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
export interface Sub { task_id: string; owner: string; model: string; result: any; output: any }

export function backfill(subs: Sub[], missed: { task_id: string; owner: string }[] = []) {
  const out = new Set(missed.map((m) => m.task_id + " " + m.owner)), items = new Map<string, Reading[]>();
  for (const s of subs) if (!out.has(s.task_id + " " + s.owner)) items.set(s.task_id, [...(items.get(s.task_id) ?? []), { owner: s.owner, family: familyOf(s.model), result: s.result, output: s.output }]);
  const sql: string[] = [], n = { items: 0, closed: 0, thirds: 0, places: 0, waiting: 0 }, by: Record<string, { items: number; closed: number; thirds: number; waiting: number }> = {};
  for (const [id, readings] of items) {
    const section = id.startsWith("dict/") ? "dictionary" : id.split("/")[0];
    if (!SETTLED.has(section)) continue;
    const st = standingOf(section, readings), b = (by[section] ??= { items: 0, closed: 0, thirds: 0, waiting: 0 }); n.items++; b.items++;
    if (st.closed) { n.closed++; b.closed++; sql.push(`UPDATE tasks SET status = 'done' WHERE id = ${q(id)} AND section = ${q(section)} AND status = 'open';`); continue; }
    if (st.waiting) { n.waiting++; b.waiting++; sql.push(`UPDATE tasks SET rnd = CASE WHEN rnd < -1 THEN rnd + 1 WHEN rnd < 0 THEN rnd ELSE COALESCE(rnd, 0.5) - 1 END WHERE id = ${q(id)} AND section = ${q(section)} AND status = 'open';`); continue; }
    const t = thirdTask(id, section, st.places)!, { price, ...payload } = t; n.thirds++; b.thirds++; n.places += tally(st.places).open;
    // The third's task, also for an item closed before places were compared; an open item then steps aside for it.
    sql.push(`INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version, status) SELECT ${q(t.id)}, 'third', ${q(JSON.stringify(payload))}, ${price}, ${q("from " + id)}, 'open' WHERE EXISTS (SELECT 1 FROM tasks WHERE id = ${q(id)} AND status IN ('open', 'done'));`,
      `UPDATE tasks SET status = 'unresolved' WHERE id = ${q(id)} AND section = ${q(section)} AND status = 'open' AND EXISTS (SELECT 1 FROM tasks WHERE id = ${q(t.id)});`);
  }
  return { sql, n, by };
}

if (import.meta.main) {
  const [src, to] = process.argv.slice(2), at = process.argv.indexOf("--missed");
  if (!src || !to) { console.error("usage: node tools/settle-backfill.ts <submissions.json> <out.sql> [--missed missed.json]"); process.exit(1); }
  const r = backfill(JSON.parse(readFileSync(src, "utf8")), at > 0 ? JSON.parse(readFileSync(process.argv[at + 1], "utf8")) : []);
  writeFileSync(to, r.sql.join("\n") + "\n");
  console.log(r.n); console.table(r.by); console.log(`${r.sql.length} statements in ${to}`);
}
