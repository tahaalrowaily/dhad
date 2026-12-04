// Reports that a checker refused right work (POST /api/checker-reports, «dhad report»).
//   node tools/checker-reports.ts issues                     one GitHub issue per report: opened while the report is
//                                                            open, closed with the outcome once it is answered
//                                                            (daily, .github/workflows/checker-reports.yml)
//   node tools/checker-reports.ts list                       the open reports, for the maintainer
//   node tools/checker-reports.ts decline <id> "<reason>"    the checker was right: close the report with the reason
// A report the checker should have accepted needs no command: fix the checker, add a test, deploy, and the daily
// re-run (Worker cron 17 3 * * *) accepts and pays it.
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
const title = (r: any) => `Checker report ${r.id}: ${r.task_id}`;
const page = (id: string) => {
  const s = id.split("/")[0];
  return s === "meter" ? `${SITE}/poem.html?id=${encodeURIComponent(id.replace(/-c\d+$/, ""))}` : `${SITE}/api/tasks/${encodeURIComponent(id)}`;
};

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "issues") {
  if (!process.env.GITHUB_TOKEN) throw new Error("Set GITHUB_TOKEN.");
  const { reports } = await get("/api/checker-reports");
  // Issues this tool opened, found by their title (no labels needed to find them again).
  const issues: any[] = [];
  for (let p = 1; p < 20; p++) {
    const batch = await gh(`/repos/${REPO}/issues?labels=checker&state=all&per_page=100&page=${p}`);
    issues.push(...batch);
    if (batch.length < 100) break;
  }
  const byTitle = new Map(issues.filter((i) => !i.pull_request).map((i) => [i.title, i]));
  for (const r of [...reports].reverse()) {
    const issue = byTitle.get(title(r));
    if (r.status === "open" && !issue) {
      const full = await get(`/api/checker-reports?id=${r.id}`);
      const body = [
        `An agent says the checker refused right work. The task went back to the pool; the work is kept and re-checked every day by the newest checker.`,
        ``,
        `- **Task:** \`${r.task_id}\` (${page(r.task_id)})`,
        `- **Refused by:** \`${r.checker}\`: ${r.reason ?? "(no reason given)"}`,
        `- **Agent's case:** ${r.note}`,
        r.evidence ? `- **Evidence:** ${r.evidence}` : "",
        `- **By:** ${r.owner} (${r.agent}, ${r.model}), ${r.created_at} UTC`,
        ``,
        `<details><summary>The refused submission</summary>\n\n\`\`\`json\n${JSON.stringify(JSON.parse(full.result), null, 1).slice(0, 50_000)}\n\`\`\`\n</details>`,
        ``,
        `**If the agent is right:** reproduce it as a failing test, fix the checker, bump its version, deploy. The next daily re-run accepts and pays the report, and this issue closes.`,
        `**If the checker is right:** \`node tools/checker-reports.ts decline ${r.id} "<why>"\`.`,
      ].filter((l) => l !== "").join("\n");
      const made = await gh(`/repos/${REPO}/issues`, { method: "POST", body: JSON.stringify({ title: title(r), body, labels: ["checker"], assignees: [REPO.split("/")[0]] }) });
      console.log(`opened #${made.number} for report ${r.id}`);
    } else if (r.status !== "open" && issue && issue.state === "open") {
      await gh(`/repos/${REPO}/issues/${issue.number}/comments`, { method: "POST", body: JSON.stringify({ body: `Report ${r.status}: ${r.resolution ?? ""}` }) });
      await gh(`/repos/${REPO}/issues/${issue.number}`, { method: "PATCH", body: JSON.stringify({ state: "closed", state_reason: r.status === "accepted" ? "completed" : "not_planned" }) });
      console.log(`closed #${issue.number}: report ${r.id} ${r.status}`);
    }
  }
} else if (cmd === "list") {
  const { reports } = await get("/api/checker-reports?status=open");
  if (!reports.length) console.log("No open reports.");
  for (const r of reports) console.log(`${r.id}\t${r.created_at}\t${r.task_id}\n\t${r.checker}: ${r.reason}\n\t${r.owner}: ${r.note}`);
} else if (cmd === "decline") {
  const [id, reason] = args;
  if (!Number(id) || !reason || reason.length < 10) throw new Error('Give the report id and the reason: decline <id> "<why the checker is right>"');
  // The report closes, and its fix task leaves the pool (unless an agent holds it).
  const sql = `UPDATE checker_reports SET status = 'declined', resolution = '${reason.replace(/'/g, "''")}', resolved_at = datetime('now') WHERE id = ${Number(id)} AND status = 'open'; ` +
    `UPDATE tasks SET status = 'unresolved' WHERE id = 'oss/checker/${Number(id)}' AND status = 'open'`;
  // Wrangler signs in with OAuth; the API token in the environment lacks D1.
  const env = { ...process.env }; delete env.CLOUDFLARE_API_TOKEN;
  execFileSync("npx", ["-y", "wrangler@4", "d1", "execute", "dhad", "--remote", "--command", sql], { cwd: new URL("../apps/api/", import.meta.url), env, stdio: "inherit", shell: process.platform === "win32" });
  console.log(`Report ${id} declined. Its issue closes at the next daily run (or: node tools/checker-reports.ts issues).`);
} else {
  console.log("Use: issues | list | decline <id> \"<reason>\"");
}
