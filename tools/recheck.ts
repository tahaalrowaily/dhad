// Re-runs today's checkers over every accepted result on the live site, so a change to a checker can
// never leave wrong data marked as checked. Writes a report; a result that no longer passes is listed
// with the reason, for review (nothing is changed on the site by this script).
//
//   node tools/recheck.ts [--api https://dhadproject.org] [--out data/results/RECHECK.md]

import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  checkMeterSubmission, checkCitationSubmission, checkEntrySubmission, checkMorphSubmission, checkLemmaSubmission, checkEvidenceSubmission, checkIrab, irabTaskFrom, checkSajSubmission, withWords, checkGlossSubmission, sajFrom, glossFrom, checkMarkup, markupFrom, MARKUP, checkScanSubmission, checkBioSubmission, checkProverbSubmission, morphFold, METER_CHECKER_VERSION, CITATION_CHECKER_VERSION, DICTIONARY_CHECKER_VERSION,
} from "../packages/core/src/index.ts";
import { loadQuran, loadPoems } from "./citation-tasks.ts";
import { expandEvidence } from "./evidence-tasks.ts";
import { scanTasks } from "./scan-tasks.ts";
import { lemmaTask } from "./lemma-tasks.ts";

export interface Row { id: number; task_id: string; owner: string; checker: string; created_at: string; result: any }
export interface Finding { id: number; task: string; owner: string; was: string; now: string; reason: string }

/**
 * Every task payload kept in the repository, by id. `books`: only the book parts of these books (a task id's second
 * part, «0255Jahiz.Bukhala.Shamela0010501»): the thousands of OpenITI books do not fit in memory at once, and a
 * re-check needs only the books that have results.
 */
export function loadTasks(root = "data", books?: Set<string>): Map<string, any> {
  const tasks = new Map<string, any>();
  const dirs = ["openiti", "citation", "examples", "heritage"].map((d) => join(root, d));
  if (existsSync(join(root, "morph"))) for (const d of readdirSync(join(root, "morph"), { withFileTypes: true })) if (d.isDirectory()) dirs.push(join(root, "morph", d.name));
  const dict = join(root, "dictionaries");
  if (existsSync(dict)) for (const d of readdirSync(dict, { withFileTypes: true })) if (d.isDirectory()) dirs.push(join(dict, d.name));
  for (const d of dirs) {
    if (!existsSync(d)) continue;
    for (const f of readdirSync(d)) {
      if (!/tasks(-\d+)?\.json$/.test(f)) continue;
      if (books && f.endsWith(".citation-tasks.json") && !books.has(f.replace(".citation-tasks.json", ""))) continue;
      for (const t of JSON.parse(readFileSync(join(d, f), "utf8")).tasks ?? []) tasks.set(t.id, t);
    }
  }
  // Scanned pages, from the list of scanned items.
  if (existsSync(join(root, "scans", "items.json"))) for (const t of scanTasks(join(root, "scans", "items.json"))) tasks.set(t.id, t);
  // Rhymed-prose and gloss tasks are made from the book parts and the poems.
  for (const t of [...tasks.values()]) {
    if (t.section === "citation") {
      const x = sajFrom(t); tasks.set(x.id, x);
      for (const s of ["names", "gloss"]) { const y = withWords({ ...x, id: x.id.replace(/^saj\//, s + "/"), section: s }); tasks.set(y.id, y); } // tools/open-layers.ts
    }
    if (t.section === "meter") { const x = glossFrom(t); tasks.set(x.id, x); const l = lemmaTask(t); tasks.set(l.id, l); }
    for (const sec of Object.keys(MARKUP)) if ((MARKUP[sec].on === "part" && t.section === "citation") || (MARKUP[sec].on === "poem" && t.section === "meter")) { const x = markupFrom(sec, t); tasks.set(x.id, x); }
  }
  // Evidence tasks keep only their finds; the text is the dictionary task's.
  const ev = join(root, "evidence");
  if (existsSync(ev)) for (const d of readdirSync(ev, { withFileTypes: true })) if (d.isDirectory())
    for (const f of readdirSync(join(ev, d.name)).filter((f) => f.endsWith(".json")))
      for (const l of JSON.parse(readFileSync(join(ev, d.name, f), "utf8")).tasks ?? []) { const dict = tasks.get(l.entry); if (dict) tasks.set(l.id, expandEvidence(l, dict)); }
  return tasks;
}

/** One result through today's checker for its task's section. */
export function checkOne(t: any, result: any, tasks: Map<string, any>, refs: Map<string, string>, roots: Set<string>, bios: Map<string, string>): { verdict: string; reason?: string; checker: string } {
  const r = { result };
  return t.section === "meter" ? checkMeterSubmission(t, r.result)
      : t.section === "citation" ? checkCitationSubmission(t.id, t.text, r.result, refs)
      : t.section === "dictionary" ? checkEntrySubmission(t, r.result, refs)
      : t.section === "morph" ? checkMorphSubmission(t, r.result)
      : t.section === "lemma" ? checkLemmaSubmission(t, r.result, (x: string) => roots.has(morphFold(x)))
      : t.section === "evidence" ? checkEvidenceSubmission(t, r.result, refs)
      : t.section === "irab" ? checkIrab(t, r.result)
      : t.section === "scan" ? checkScanSubmission(t, r.result)
      : t.section === "bio" ? checkBioSubmission(t, r.result)
      : t.section === "proverb" ? checkProverbSubmission(t, r.result, refs)
      : MARKUP[t.section] ? checkMarkup(t.section, t, r.result, bios)
      : t.section === "saj" ? checkSajSubmission(t, r.result)
      : t.section === "gloss" ? checkGlossSubmission(t, r.result, new Map([...tasks.values()].filter((d) => d.section === "dictionary" && (r.result?.glosses ?? []).some((g: any) => g.entry === d.id)).map((d) => [d.id, { root: d.root, text: d.text }])))
      : { verdict: "FAULT", reason: `no checker for ${t.section}`, checker: "recheck" };
}

export const biosOf = (tasks: Map<string, any>) => new Map([...tasks.values()].filter((x) => x.section === "bio").map((x) => [x.id, x.text] as [string, string]));

export function recheck(rows: Row[], tasks: Map<string, any>, refs: Map<string, string>, roots: Set<string> = new Set()): { checked: number; missing: string[]; failed: Finding[] } {
  const failed: Finding[] = [], missing: string[] = [];
  let checked = 0;
  const bios = biosOf(tasks);
  for (const r of rows) {
    const t = tasks.get(r.task_id);
    if (!t) { missing.push(r.task_id); continue; }
    checked++;
    const v = checkOne(t, r.result, tasks, refs, roots, bios);
    if (v.verdict !== "ACCEPTED") failed.push({ id: r.id, task: r.task_id, owner: r.owner, was: r.checker, now: v.checker, reason: v.reason ?? v.verdict });
  }
  return { checked, missing, failed };
}

/** Every accepted result on the site, the tasks they answer (from the repository) and the references. */
export async function gather(api: string) {
  const rows: Row[] = [];
  for (let after = 0; ; ) {
    // A busy database answers 503 for a moment: ask again before giving up.
    let res = await fetch(`${api}/api/export?after=${after}`);
    for (let i = 1; i <= 6 && (res.status === 503 || res.status === 429); i++) { await new Promise((ok) => setTimeout(ok, i * 5000)); res = await fetch(`${api}/api/export?after=${after}`); }
    if (!res.ok) throw new Error(`export failed: ${res.status}`);
    const page = (await res.json()) as { results: Row[]; next: number | null };
    rows.push(...page.results);
    if (!page.next) break;
    after = page.next;
  }
  const refs = new Map([...loadQuran("data/references/quran-simple-clean.txt"), ...loadPoems("data/openiti")].map((r) => [r.id, r.text]));
  const roots = new Set(readFileSync("data/dictionaries/roots.txt", "utf8").split(/\r?\n/).filter(Boolean));
  // Parsing tasks are made from accepted vowelling, so they are rebuilt here from the meter results.
  const tasks = loadTasks("data", new Set(rows.map((r) => String(r.task_id).split("/")[1])));
  for (const r of rows) {
    const mt = tasks.get(r.task_id);
    if (mt?.section !== "meter") continue;
    const mv = checkMeterSubmission(mt, r.result);
    const it = mv.verdict === "ACCEPTED" ? irabTaskFrom(r.task_id, mt.poem, r.result, mv.output) : null;
    if (it && !tasks.has(it.id)) tasks.set(it.id, it);
  }
  return { rows, tasks, refs, roots };
}

async function main() {
  const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  const api = arg("--api", "https://dhadproject.org").replace(/\/$/, ""), out = arg("--out", "data/results/RECHECK.md");
  const { rows, tasks, refs, roots } = await gather(api);
  const { checked, missing, failed } = recheck(rows, tasks, refs, roots);
  writeFileSync(out, [
    "# Re-check of accepted results", "",
    `Every accepted result on the site, checked again with today's checkers (${METER_CHECKER_VERSION}, ${CITATION_CHECKER_VERSION}, ${DICTIONARY_CHECKER_VERSION}).`,
    "Written by `tools/recheck.ts` (GitHub Action `recheck`), whenever a checker changes and once a week.", "",
    `- Results checked: ${checked}`,
    `- Still passing: ${checked - failed.length}`,
    `- No longer passing: ${failed.length}`,
    ...(missing.length ? [`- Task not found in the repository: ${missing.length}`] : []), "",
    ...(failed.length ? ["| Submission | Task | Owner | Accepted by | Reason now |", "| --- | --- | --- | --- | --- |",
      ...failed.map((f) => `| ${f.id} | \`${f.task}\` | ${f.owner} | ${f.was} | ${f.reason.replace(/\|/g, "/")} |`), ""] : ["Nothing to review.", ""]),
  ].join("\n"));
  console.log(`${checked} checked, ${failed.length} no longer pass, ${missing.length} tasks missing`);
}

if (import.meta.main) main().catch((e) => { console.error(e); process.exit(1); });
