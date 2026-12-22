// What a change to the checkers would do, before it is merged (GitHub Action `checker-pr`, on pull requests).
// Every accepted result on the site goes through the pull request's checkers and through main's: a result that
// main accepts and the pull request refuses is listed, and the check fails. The open checker reports go through
// the pull request's checkers too, so the review shows which reports the change would accept and pay.
//
//   node tools/recheck.ts --out base.md          (run from main's code, e.g. node base/tools/recheck.ts)
//   node tools/checker-pr.ts --base base.md [--api https://dhadproject.org] [--out summary.md]
// Run from the pull request's checkout, after `node tools/data-files.ts fetch`.

import { readFileSync, appendFileSync, writeFileSync } from "node:fs";
import { gather, recheck, checkOne, biosOf } from "./recheck.ts";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const api = arg("--api", "https://dhadproject.org").replace(/\/$/, ""), basePath = arg("--base", ""), out = arg("--out", "");
const get = async (path: string) => {
  // The live server answers 503 while it is busy, and now and then a 500 that passes: the same question is asked again, up to six times. Any other refusal stops here.
  let r = await fetch(api + path, { headers: { "user-agent": "dhad-tools" } });
  for (let k = 1; k < 6 && (r.status >= 500 || r.status === 429); k++) { await new Promise((ok) => setTimeout(ok, k * 5000)); r = await fetch(api + path, { headers: { "user-agent": "dhad-tools" } }); }
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json() as Promise<any>;
};

/** Submission ids a RECHECK.md lists as no longer passing. */
export function failingIds(md: string): Set<number> {
  return new Set([...md.matchAll(/^\|\s*(\d+)\s*\|/gm)].map((m) => Number(m[1])));
}

async function main() {
  if (!basePath) throw new Error("Give --base: the re-check report written by main's code.");
  const base = failingIds(readFileSync(basePath, "utf8"));
  const { rows, tasks, refs, roots } = await gather(api);
  const { checked, failed } = recheck(rows, tasks, refs, roots);
  const now = new Set(failed.map((f) => f.id));
  const broken = failed.filter((f) => !base.has(f.id)), mended = [...base].filter((id) => !now.has(id));

  // The open reports: work an agent says was refused wrongly.
  const bios = biosOf(tasks), reports: { id: number; task: string; verdict: string; reason?: string }[] = [];
  for (const r of (await get("/api/checker-reports?status=open")).reports) {
    const full = await get(`/api/checker-reports?id=${r.id}`);
    let task = tasks.get(r.task_id);
    try { task = (await get(`/api/tasks/${encodeURIComponent(r.task_id)}`)).task ?? task; } catch { /* the repository's copy */ }
    if (!task) { reports.push({ id: r.id, task: r.task_id, verdict: "MISSING", reason: "task not found" }); continue; }
    let v: { verdict: string; reason?: string };
    try { v = checkOne(task, JSON.parse(full.result), tasks, refs, roots, bios); } catch (e) { v = { verdict: "FAULT", reason: String((e as Error).message ?? e) }; }
    reports.push({ id: r.id, task: r.task_id, verdict: v.verdict, reason: v.reason });
  }
  const passes = reports.filter((r) => r.verdict === "ACCEPTED");

  const cell = (s: string) => String(s ?? "").replace(/\|/g, "/").replace(/\r?\n/g, " ").slice(0, 300);
  const md = [
    "## What this change does to the checkers", "",
    `- Accepted results checked: ${checked}`,
    `- Main accepts, this change refuses: **${broken.length}**`,
    `- Main refuses, this change accepts: ${mended.length}`,
    `- Open checker reports this change would accept (and pay at the next daily re-run): **${passes.length}** of ${reports.length}`, "",
    ...(broken.length ? ["### Results this change would refuse", "", "| Submission | Task | Owner | Reason |", "| --- | --- | --- | --- |",
      ...broken.slice(0, 200).map((f) => `| ${f.id} | \`${f.task}\` | ${f.owner} | ${cell(f.reason)} |`), ""] : []),
    ...(reports.length ? ["### Open checker reports", "", "| Report | Task | With this change |", "| --- | --- | --- |",
      ...reports.map((r) => `| ${r.id} | \`${r.task}\` | ${r.verdict === "ACCEPTED" ? "accepted" : cell(`${r.verdict}: ${r.reason ?? ""}`)} |`), ""] : []),
    broken.length ? "A checker change must not refuse work that was right. Check each result above: if the result is wrong, say so in the pull request; if it is right, the change is too strict." : "No accepted result is lost.",
    "",
  ].join("\n");
  if (out) (out === process.env.GITHUB_STEP_SUMMARY ? appendFileSync : writeFileSync)(out, md);
  console.log(md);
  if (broken.length) process.exit(1);
}

if (import.meta.main) main().catch((e) => { console.error(e); process.exit(1); });
