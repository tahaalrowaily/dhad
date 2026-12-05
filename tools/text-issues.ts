// Lines the agents could not scan as the edition has them (GET /api/text-issues): most are typing slips of the
// edition. One GitHub issue per task, labelled "text", so a person or an agent can find the right reading later.
//   node tools/text-issues.ts issues          open an issue for each task with unscannable lines, update its list
//                                             of lines, close it once none is left (daily, .github/workflows/checker-reports.yml)
//   node tools/text-issues.ts list            the tasks and their lines, for the maintainer
//   node tools/text-issues.ts reopen <task>   after a reading is approved (data/openiti/readings.json) and the API
//                                             deployed: the task goes back to the pool so an agent vowels the line by it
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
// The task id is kept in a comment in the body: the title may change with the lines, the marker does not.
const marker = (task: string) => `<!-- text-issue: ${task} -->`;
const markerOf = (body: string | null) => /<!-- text-issue: (\S+) -->/.exec(body ?? "")?.[1];
// The poem (or book part) id comes first in the title, so the page can find the issue by it.
const title = (t: any) => {
  const whole = t.task.startsWith("meter/") ? t.task.replace(/-c(\d+)$/, " (part $1)") : t.task;
  return `Text: ${whole}, line${t.lines.length > 1 ? "s" : ""} ${t.lines.map((l: any) => l.n).join(", ")}`;
};
const cell = (s: string | undefined) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const body = (t: any) => [
  marker(t.task),
  `An agent could not scan ${t.lines.length > 1 ? "these lines" : "this line"} as the edition has ${t.lines.length > 1 ? "them" : "it"}${t.poem?.title ? ` (${t.poem.title}${t.poem.poet ? `, ${t.poem.poet}` : ""})` : t.book?.title ? ` (${t.book.title})` : ""}. Most often the edition has a typing slip: a letter dropped or changed, two words run together, a word cut between the halves.`,
  ``,
  `- **Page:** ${t.page}`,
  `- **Task:** \`${t.task}\``,
  `- **Marked by:** ${t.owner} (${t.model ?? "unknown"}), ${t.at} UTC`,
  ``,
  `| Line | First half | Second half | The agent's reason |`,
  `|---|---|---|---|`,
  ...t.lines.map((l: any) => `| ${l.n} | ${cell(l.sadr)} | ${cell(l.ajuz)} | ${cell(l.reason)} |`),
  ``,
  `**To solve:** find the line in another edition (a printed diwan, a manuscript, a trusted site), or show the reading the meter and the sense require. Add it to \`data/openiti/readings.json\` (task id → \`{ n, sadr? or ajuz?, edition: "<the edition's word>", why, issue }\`), deploy the API, then \`node tools/text-issues.ts reopen ${t.task}\` so an agent vowels the line by the reading. This issue closes once no line of the task is left unscannable.`,
  `If the line is right as it stands and the checker is wrong, fix the checker instead (add a test, bump its version).`,
].join("\n");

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
    await gh(`/repos/${REPO}/issues/${issue.number}/comments`, { method: "POST", body: JSON.stringify({ body: "The latest accepted work on this task leaves no line unscannable: the reading was fixed or the checker now scans it." }) });
    await gh(`/repos/${REPO}/issues/${issue.number}`, { method: "PATCH", body: JSON.stringify({ state: "closed", state_reason: "completed" }) });
    console.log(`closed #${issue.number}: ${task}`);
  }
} else if (cmd === "list") {
  const { issues: tasks } = await get("/api/text-issues");
  if (!tasks.length) console.log("No unscannable lines.");
  for (const t of tasks) { console.log(`${t.task}\t${t.page}`); for (const l of t.lines) console.log(`\t${l.n}: ${l.sadr} / ${l.ajuz}\n\t   ${l.reason}`); }
} else if (cmd === "reopen") {
  const [task] = args;
  if (!/^(meter|verse)\//.test(task ?? "")) throw new Error("Give a meter/… or verse/… task id.");
  const sql = `UPDATE tasks SET status = 'open' WHERE id = '${task.replace(/'/g, "''")}' AND status = 'done'`;
  // Wrangler signs in with OAuth; the API token in the environment lacks D1.
  const env = { ...process.env }; delete env.CLOUDFLARE_API_TOKEN;
  execFileSync("npx", ["-y", "wrangler@4", "d1", "execute", "dhad", "--remote", "--command", sql], { cwd: new URL("../apps/api/", import.meta.url), env, stdio: "inherit", shell: process.platform === "win32" });
  console.log(`${task} is open again.`);
} else {
  console.log("Use: issues | list | reopen <task>");
}
