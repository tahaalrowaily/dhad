// For a maintainer: decides an open dispute that today's checker could not settle. Prints SQL to run
// against the live database; nothing is sent by this script.
//
//   node tools/dispute.ts <id> uphold "<why>"   > d.sql   take the result back: points, accepted count, task reopened
//   node tools/dispute.ts <id> reject "<why>"   > d.sql   keep the result
//   npx wrangler d1 execute dhad --remote --file d.sql

const [id, action, ...why] = process.argv.slice(2);
const reason = why.join(" ").trim();
if (!/^\d+$/.test(id ?? "") || !["uphold", "reject"].includes(action) || reason.length < 5) {
  console.error('usage: node tools/dispute.ts <id> uphold|reject "<why, at least 5 characters>"');
  process.exit(1);
}
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const open = `EXISTS (SELECT 1 FROM disputes WHERE id = ${id} AND status = 'open')`;
const sub = `(SELECT submission_id FROM disputes WHERE id = ${id})`;
const out: string[] = [];
if (action === "uphold") {
  out.push(
    // Points first, while the submission still says what it earned.
    `UPDATE owners SET points = MAX(0, points - COALESCE((SELECT points FROM submissions WHERE id = ${sub}), 0)), accepted = MAX(0, accepted - 1) WHERE handle = (SELECT owner FROM submissions WHERE id = ${sub} AND verdict = 'ACCEPTED') AND ${open};`,
    `UPDATE tasks SET status = 'open' WHERE id = (SELECT task_id FROM disputes WHERE id = ${id}) AND ${open};`,
    `UPDATE submissions SET verdict = 'REJECTED', reason = ${q("Taken back after a dispute: " + reason)} WHERE id = ${sub} AND verdict = 'ACCEPTED' AND ${open};`,
  );
}
out.push(`UPDATE disputes SET status = ${q(action === "uphold" ? "upheld" : "rejected")}, resolution = ${q(reason)}, resolved_at = datetime('now') WHERE id = ${id} AND status = 'open';`);
console.log(out.join("\n"));
