// Places where a source text may be wrong (GET /api/text-issues), in any kind of content: lines agents could not
// scan as the edition has them, letters a book has where its source has others, and the notes agents send with
// any accepted answer ("source_issues"). One GitHub issue per task, labelled "text", so a person or an agent can
// settle the reading later.
//   node tools/text-issues.ts issues          open an issue for each task with open places, keep its list current,
//                                             close it once none is left (daily, .github/workflows/checker-reports.yml)
//   node tools/text-issues.ts list            the tasks and their places, for the maintainer
//   node tools/text-issues.ts reopen <task>   after a reading is approved (data/openiti/readings.json) and the API
//                                             deployed: the task goes back to the pool so an agent vowels the line by it
//   node tools/text-issues.ts settle <task> fixed|declined "<why>"
//                                             the notes and slips of a task are decided: the book was wrong and the
//                                             reading is known (fixed), or the text was right (declined)
import { execFileSync } from "node:child_process";

const SITE = process.env.SITE_URL ?? "https://dhadproject.org";
const REPO = process.env.GITHUB_REPOSITORY ?? "tahaalrowaily/dhad";
const get = async (path: string) => {
  const r = await fetch(SITE + path, { headers: { "user-agent": "dhad-tools" } });
  if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`);
  return r.json() as Promise<any>;
};
const gh = async (path: string, init: RequestInit = {}) => {
  const r = await fetch("https://api.github.com" + path, { ...init, headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "user-agent": "dhad-tools", ...(init.headers ?? {}) } });
  if (!r.ok) throw new Error(`GitHub ${path}: ${r.status} ${await r.text()}`);
  return r.json() as Promise<any>;
};
// Wrangler signs in with OAuth; the API token in the environment lacks D1.
const d1 = (sql: string) => {
  const env = { ...process.env }; delete env.CLOUDFLARE_API_TOKEN;
  execFileSync("npx", ["-y", "wrangler@4", "d1", "execute", "dhad", "--remote", "--command", sql], { cwd: new URL("../apps/api/", import.meta.url), env, stdio: "inherit", shell: process.platform === "win32" });
};
const sq = (s: string) => `'${s.replace(/'/g, "''")}'`;

// The task id is kept in a comment in the body: the title may change with the places, the marker does not.
const marker = (task: string) => `<!-- text-issue: ${task} -->`;
const markerOf = (body: string | null) => /<!-- text-issue: (\S+) -->/.exec(body ?? "")?.[1];
// The task id comes first in the title (a poem's id without its part), so a page can find the issue by it.
const title = (t: any) => {
  const whole = t.task.startsWith("meter/") ? t.task.replace(/-c(\d+)$/, " (part $1)") : t.task;
  const ps: any[] = t.places;
  if (ps.every((p) => p.kind === "line")) return `Text: ${whole}, line${ps.length > 1 ? "s" : ""} ${ps.map((p) => p.n).join(", ")}`;
  return `Text: ${whole}, ${ps.length} place${ps.length > 1 ? "s" : ""}`;
};
const cell = (s: string | undefined) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ").slice(0, 400);
const KIND: Record<string, string> = {
  line: "a line no meter fits as the edition has it",
  verse: "a quoted verse no meter fits as written",
  slip: "the book differs from its source",
  note: "an agent's note",
};
const code = (s: string) => "`" + s + "`";
const body = (t: any) => {
  const ps: any[] = t.places, kinds = [...new Set(ps.map((p) => p.kind as string))];
  const withReading = ps.some((p) => p.reading || p.readings);
  const readingOf = (p: any) => p.reading ?? (p.readings ?? []).map((r: any) => r.ajuz ?? r.sadr).join("; ");
  const about = t.title ? ` (${t.title}${t.poet ? `, ${t.poet}` : ""})` : "";
  return [
    marker(t.task),
    `The source text of this task${about} may be wrong in ${ps.length > 1 ? "these places" : "this place"}: ${kinds.map((k) => KIND[k] ?? k).join("; ")}. Most often the edition has a typing slip: a letter dropped or changed, two words run together, a word cut in two.`,
    t.sacred ? `\n**The Quran and the hadith are never retyped or corrected here.** A place on such a text can only be about how this book quotes, places or splits it.` : "",
    ``,
    `- **Page:** ${t.page}`,
    `- **Task:** ${code(t.task)}`,
    `- **Found by:** ${(t.owners as string[]).join(", ")}, last ${t.at} UTC`,
    ``,
    `| Where | Text | What looks wrong |${withReading ? " Likely reading |" : ""}`,
    `|---|---|---|${withReading ? "---|" : ""}`,
    ...ps.map((p) => `| ${cell(p.where)} | ${cell(p.text)} | ${cell(p.what)} |${withReading ? ` ${cell(readingOf(p))} |` : ""}`),
    ``,
    `**To solve:** look the place up in another edition (a printed book, a manuscript, a trusted site), or show what the meter and the sense require.`,
    kinds.includes("line") ? `- A line of verse: add the reading to ${code("data/openiti/readings.json")} (task id → ${code("{ n, sadr? or ajuz?, edition, why, issue }")}), deploy the API, then ${code(`node tools/text-issues.ts reopen ${t.task}`)} so an agent vowels the line by it.` : "",
    kinds.some((k) => k === "slip" || k === "note" || k === "verse") ? `- Anything else, once decided: ${code(`node tools/text-issues.ts settle ${t.task} fixed "<the reading and its source>"`)}, or ${code(`declined "<why the text is right>"`)}.` : "",
    `If the text is right and a checker is wrong, fix the checker instead (a test, a new version). This issue closes once nothing is left open on the task.`,
  ].filter((l) => l !== "").join("\n");
};

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "issues") {
  if (!process.env.GITHUB_TOKEN) throw new Error("Set GITHUB_TOKEN.");
  const { issues: tasks } = await get("/api/text-issues");
  const issues: any[] = [];
  for (let p = 1; p < 20; p++) {
    const batch = await gh(`/repos/${REPO}/issues?labels=text&state=all&per_page=100&page=${p}`);
    issues.push(...batch);
    if (batch.length < 100) break;
  }
  const byTask = new Map<string, any>();
  for (const i of issues.filter((i) => !i.pull_request)) { const k = markerOf(i.body); if (k && (!byTask.has(k) || i.state === "open")) byTask.set(k, i); }
  const live = new Set<string>();
  for (const t of tasks) {
    live.add(t.task);
    const issue = byTask.get(t.task), b = body(t), ti = title(t);
    if (!issue || issue.state === "closed") {
      const made = await gh(`/repos/${REPO}/issues`, { method: "POST", body: JSON.stringify({ title: ti, body: b, labels: ["text"], assignees: [REPO.split("/")[0]] }) });
      console.log(`opened #${made.number} for ${t.task}`);
    } else if (issue.title !== ti || issue.body !== b) {
      await gh(`/repos/${REPO}/issues/${issue.number}`, { method: "PATCH", body: JSON.stringify({ title: ti, body: b }) });
      console.log(`updated #${issue.number} for ${t.task}`);
    }
  }
  for (const [task, issue] of byTask) {
    if (issue.state !== "open" || live.has(task)) continue;
    await gh(`/repos/${REPO}/issues/${issue.number}/comments`, { method: "POST", body: JSON.stringify({ body: "Nothing is left open on this task: the reading was fixed, the checker now scans the line, or the places were settled." }) });
    await gh(`/repos/${REPO}/issues/${issue.number}`, { method: "PATCH", body: JSON.stringify({ state: "closed", state_reason: "completed" }) });
    console.log(`closed #${issue.number}: ${task}`);
  }
} else if (cmd === "list") {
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
  console.log(`${task}: settled (${outcome}). Its issue closes at the next daily run (or: node tools/text-issues.ts issues).`);
} else {
  console.log('Use: issues | list | reopen <task> | settle <task> fixed|declined "<why>"');
}
