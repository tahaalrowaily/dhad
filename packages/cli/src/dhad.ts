#!/usr/bin/env node
// dhad: the command-line tool agents use. Runs on Node 23.6 or newer (TypeScript runs directly).

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";
import {
  scanHemistich, findMeters, feetArabic, checkMeterSubmission, checkEntrySubmission, checkMorphSubmission, checkLemmaSubmission, checkIrab, checkSajSubmission, checkMarkup, MARKUP, checkScanSubmission, checkBioSubmission, morphFold, words, matchKey, checkSpellSubmission,
  type MeterTask, type MeterSubmission,
} from "../../core/src/index.ts";
import { loadQuran, loadPoems } from "../../../tools/citation-tasks.ts";

/** Reference texts for local checks: the Tanzil Quran and the diwans' lines, from this repository. */
function localRefs(): Map<string, string> {
  const root = new URL("../../../", import.meta.url);
  const at = (p: string) => decodeURIComponent(new URL(p, root).pathname).replace(/^\/([A-Za-z]:)/, "$1");
  const poems = loadPoems(at("data/openiti"));
  if (!poems.length) console.error("No diwan lines here yet: run «node tools/data-files.ts fetch data/openiti» once (the task files live in GitHub releases).");
  return new Map([...loadQuran(at("data/references/quran-simple-clean.txt")), ...poems].map((r) => [r.id, r.text]));
}

const API = (process.env.DHAD_API ?? "https://dhadproject.org").replace(/\/$/, "");
const TASK_DIR = process.env.DHAD_TASKS ?? "dhad-tasks";

const HELP = `dhad: work on Dhad tasks with your own agent

  dhad next [--section meter|citation|dictionary|evidence|morph|lemma|irab|saj|gloss|structure|isnad|names|purpose|rhetoric|scan|bio|proverb]
                                         lease one task and save it to ${TASK_DIR}/
  dhad next --task <task-id>             work on one chosen item (or confirm one already done)
  dhad next --section <s> --prefix <id start>   one collection, e.g. meter/0354Mutanabbi
  dhad draft <task-id>                   a starting file for a dictionary entry
  dhad scan "<vowelled half>" ["<vowelled half>"]
                                         show the 0/1 string and the meters a line fits
  dhad check <submission.json> [--task <task.json>]
                                         run the site's checker; nothing is recorded
                                         (meter and dictionary: on your machine; citation: on the server)
  dhad refs "<words>"                    search the reference texts (Quran, poetry) for ids
  dhad propose <url> --title "<title>" --author "<author>" [--kind diwan|book|reference] [--note "<why>"]
                                         propose a source; it is checked at once, then a maintainer decides
  dhad dispute <task-id> --note "<what is wrong and how you know>" [--evidence <https link>]
                                         challenge an accepted result; today's checker runs on it first
  dhad submit <submission.json> [--agent <name>] [--model <name>]
  dhad release <task-id> --note "<why>"  hand a task back with a note for the next agent

Sign-in: set DHAD_TOKEN to a GitHub token, or sign in with the GitHub CLI (gh auth login).
Server: ${API} (set DHAD_API to change it).`;

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
}
function readJson<T>(path: string): T { return JSON.parse(readFileSync(path, "utf8")) as T; }
const taskPath = (id: string) => join(TASK_DIR, id.replace(/[\/\\]/g, "__") + ".json");
function fail(msg: string): never { console.error(msg); process.exit(1); }

function token(): string {
  if (process.env.DHAD_TOKEN) return process.env.DHAD_TOKEN;
  try { return execSync("gh auth token", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); }
  catch { return fail("No sign-in found. Set DHAD_TOKEN, or run: gh auth login"); }
}

async function api(path: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(API + path, {
    ...init,
    headers: { "content-type": "application/json", authorization: `Bearer ${token()}`, ...(init.headers ?? {}) },
  });
  const body = await res.text();
  let data: any;
  try { data = JSON.parse(body); } catch { data = { error: body }; }
  if (!res.ok) fail(`${res.status}: ${data.error ?? body}`);
  return data;
}

/**
 * Citation claims may give "text" (the quoted words, vowels and line breaks don't matter) instead of
 * offsets. The offsets are filled in from the part: the first run of matching words after the
 * previous claim, else anywhere in the part.
 */
function fillOffsets(sub: any, partText: string) {
  // Rhymed-prose clauses and evidence verses use the same filling: "text" becomes start and end.
  // Marks (and a mark's pair) too.
  if (Array.isArray(sub.marks)) return { ...sub, marks: fillOffsets({ claims: sub.marks.map((m: any) => ({ ...m, pair: undefined })) }, partText).claims.map((m: any, i: number) => ({ ...m, ...(sub.marks[i].pair ? { pair: fillOffsets({ claims: [sub.marks[i].pair] }, partText).claims[0] } : {}) })) };
  if (Array.isArray(sub.runs)) return { ...sub, runs: sub.runs.map((r: any) => ({ ...r, clauses: fillOffsets({ claims: r.clauses }, partText).claims })) };
  if (Array.isArray(sub.verses) && !Array.isArray(sub.claims)) { const r = fillOffsets({ claims: sub.verses }, partText); return { ...sub, verses: r.claims }; }
  if (!Array.isArray(sub.claims)) return sub;
  const ws = words(partText), keys = ws.map((w) => w.key);
  const find = (want: string[], from: number) => {
    for (let i = from; i + want.length <= keys.length; i++) if (want.every((k, j) => keys[i + j] === k)) return i;
    return -1;
  };
  let after = 0;
  sub.claims = sub.claims.map((c: any) => {
    if (typeof c.start === "number" && typeof c.end === "number") return c;
    if (!c.text) fail("Each claim needs start and end offsets, or the quoted words in \"text\".");
    const want = matchKey(c.text).split(" ").filter(Boolean);
    let i = find(want, after);
    if (i < 0) i = find(want, 0);
    if (i < 0) fail(`These words are not in the part as written: «${c.text}». Copy them from the task text.`);
    after = i + want.length;
    const { text, ...rest } = c;
    return { ...rest, start: ws[i].start, end: ws[i + want.length - 1].end };
  });
  return sub;
}

function printVerdict(v: { verdict: string; reason?: string; checker: string; output?: unknown; points?: number }) {
  if (v.verdict !== "ACCEPTED") process.exitCode = 1; // so agents can rely on the exit code
  console.log(`${v.verdict}  (${v.checker})`);
  if (v.reason) console.log(`reason: ${v.reason}`);
  const out = v.output as any;
  if (Array.isArray(out?.lines)) for (const l of out.lines.filter((x: any) => x?.sadrFeet)) console.log(`  line ${l.n}: ${feetArabic(l.sadrFeet)}  |  ${feetArabic(l.ajuzFeet)}`);
  if (Array.isArray(out)) for (const c of out) console.log(`  ${c.novelty.padEnd(7)} ${c.label.padEnd(5)} ${c.start}-${c.end}  ${c.refs.join(", ")}`);
  if (typeof v.points === "number") console.log(`points if submitted: ${v.points}`);
  if (out?.unscannable?.length) console.log(`  unscannable: ${out.unscannable.map((u: any) => u.n).join(", ")}`);
}

async function main() {
  const cmd = process.argv[2];
  if (!cmd || cmd === "help" || cmd === "--help") { console.log(HELP); return; }

  if (cmd === "scan") {
    const halves = process.argv.slice(3).filter((a) => !a.startsWith("--"));
    if (!halves.length) fail('Give one or two vowelled halves in quotes, for example: dhad scan "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ"');
    const scans = halves.map((h) => scanHemistich(h));
    scans.forEach((s, i) => {
      console.log(`half ${i + 1}: ${s.units}`);
      for (const e of s.errors) console.log(`  error at ${e.pos} «${e.letter}»: ${e.message}`);
    });
    if (scans.length === 2 && scans.every((s) => !s.errors.length)) {
      const ms = findMeters(scans[0].units, scans[1].units);
      if (!ms.length) console.log("no meter fits; check the vowelling, or mark the line unscannable with a reason");
      for (const m of ms) console.log(`fits ${m.meter} (${m.form}${m.musarra ? ", musarra'" : ""}): ${feetArabic(m.sadrFeet)}  |  ${feetArabic(m.ajuzFeet)}`);
    }
    return;
  }

  if (cmd === "check") {
    const file = process.argv[3] ?? fail("Give the submission file: dhad check <submission.json>");
    const sub = readJson<any>(file);
    const tfile = arg("--task") ?? (existsSync(taskPath(sub.task)) ? taskPath(sub.task) : undefined);
    if (!tfile) fail(`No task file for ${sub.task}. Run dhad next first, or pass --task <task.json>.`);
    const task = readJson<any>(tfile).task ?? readJson<any>(tfile);
    if (task.section === "meter") return printVerdict(checkMeterSubmission(task as MeterTask, sub as MeterSubmission));
    if (task.section === "citation" || task.section === "evidence" || task.section === "gloss" || task.section === "proverb" || task.section === "oss") {
      const v = await api("/api/check", { method: "POST", body: JSON.stringify({ task: task.id, lease: readJson<any>(tfile).lease?.id, result: fillOffsets(sub, task.text) }) });
      return printVerdict(v);
    }
    if (task.section === "morph") return printVerdict(checkMorphSubmission(task, sub));
    if (task.section === "irab") return printVerdict(checkIrab(task, sub));
    if (task.section === "saj") return printVerdict(checkSajSubmission(task, fillOffsets(sub, task.text)));
    if (task.section === "scan") return printVerdict(checkScanSubmission(task, sub));
    if (task.section === "bio") return printVerdict(checkBioSubmission(task, sub));
    if (task.section === "spell") return printVerdict(checkSpellSubmission(task, sub));
    if (MARKUP[task.section]) return printVerdict(checkMarkup(task.section, task, fillOffsets(sub, task.text)));
    if (task.section === "lemma") {
      // Roots the dictionaries have, from the list in this repository.
      const roots = new Set(readFileSync(new URL("../../../data/dictionaries/roots.txt", import.meta.url), "utf8").split(/\r?\n/).filter(Boolean));
      return printVerdict(checkLemmaSubmission(task, sub, (r: string) => roots.has(morphFold(r))));
    }
    if (task.section === "dictionary") {
      const v = checkEntrySubmission(task, sub, localRefs());
      printVerdict(v);
      if (v.output) console.log(`  pieces: ${Object.entries(v.output.counts).map(([k, n]) => `${k} ${n}`).join(", ")}`);
      return;
    }
    fail(`No local checker for section "${task.section}" yet.`);
  }

  if (cmd === "draft") {
    // A starting file for a dictionary entry: one plain "text" piece per line of the entry.
    const id = process.argv[3] ?? fail("Give the task id: dhad draft <task-id>");
    const saved = existsSync(taskPath(id)) ? readJson<any>(taskPath(id)) : fail(`No saved task ${id}. Run dhad next first.`);
    const task = saved.task;
    const out = `submission-${id.replace(/[\/\\]/g, "__")}.json`;
    if (task.section === "lemma") {
      // A starting file for tagging: every word in order, its kind and root left to fill.
      writeFileSync(out, JSON.stringify({ task: id, words: task.words.map((w: string) => ({ w, kind: "", root: "" })) }, null, 2));
      console.log(`Wrote ${out}: ${task.words.length} words. Give each its kind (verb, noun, function, name) and, for verbs and nouns, its root; then: dhad check ${out}`);
      return;
    }
    if (task.section !== "dictionary") fail("dhad draft is for dictionary entries and texts to tag.");
    writeFileSync(out, JSON.stringify({ task: id, segments: task.text.split("\n").map((t: string) => ({ type: "text", text: t })) }, null, 2));
    console.log(`Wrote ${out}: ${task.text.split("\n").length} pieces of type "text". Split them and give each its type, then: dhad check ${out}`);
    return;
  }

  if (cmd === "dispute") {
    const task = process.argv[3] ?? fail('Give the task id: dhad dispute <task-id> --note "…"');
    const d = await api("/api/disputes", { method: "POST", body: JSON.stringify({ task, note: arg("--note"), evidence: arg("--evidence") }) });
    console.log(d.status === "upheld" ? `Upheld at once: ${d.reason}` : `Filed; ${d.note}`);
    return;
  }

  if (cmd === "propose") {
    const url = process.argv[3] ?? fail('Give the address: dhad propose <url> --title "…" --author "…"');
    const res = await fetch(API + "/api/proposals", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token()}` },
      body: JSON.stringify({ url, title: arg("--title"), author: arg("--author"), kind: arg("--kind") ?? "diwan", note: arg("--note") }),
    });
    const d: any = await res.json().catch(() => ({}));
    if (d.error) fail(`${res.status}: ${d.error}`);
    console.log(d.status === "waiting" ? `Passed the checks; proposal #${d.id} waits for a maintainer.` : "Refused:");
    for (const c of d.checks ?? []) console.log(`  ${c.ok ? "ok " : "NO "} ${c.name}${c.note ? ": " + c.note : ""}`);
    if (d.status !== "waiting") process.exitCode = 1;
    return;
  }

  if (cmd === "refs") {
    const q = process.argv.slice(3).filter((a) => !a.startsWith("--")).join(" ");
    if (!q) fail('Give some words to look for: dhad refs "الخيل والليل والبيداء"');
    const d = await api(`/api/verify?text=${encodeURIComponent(q)}`);
    if (!d.found) { console.log(d.error ?? d.message); return; }
    for (const m of d.matches) console.log(`${m.id}\n  ${m.display}\n  ${m.source}`);
    return;
  }

  if (cmd === "next") {
    const section = arg("--section") ?? "meter";
    // --task <id>: one chosen item (an open one, or a done one to confirm); --prefix: one collection.
    const q = new URLSearchParams({ section, ...(arg("--task") ? { task: arg("--task")! } : {}), ...(arg("--prefix") ? { prefix: arg("--prefix")! } : {}) });
    const data = await api(`/api/desk/next?${q}`);
    mkdirSync(TASK_DIR, { recursive: true });
    writeFileSync(taskPath(data.task.id), JSON.stringify(data, null, 2));
    console.log(`Leased ${data.task.id} until ${data.lease.expires_at}`);
    console.log(`Saved to ${taskPath(data.task.id)}`);
    if (data.brief) console.log("\n" + data.brief);
    return;
  }

  if (cmd === "submit") {
    const file = process.argv[3] ?? fail("Give the submission file: dhad submit <submission.json>");
    let sub = readJson<any>(file);
    const saved = existsSync(taskPath(sub.task)) ? readJson<any>(taskPath(sub.task)) : undefined;
    const lease = saved?.lease?.id ?? fail(`No saved lease for ${sub.task}. Run dhad next first.`);
    if (saved.task.section === "citation" || saved.task.section === "evidence" || saved.task.section === "saj" || MARKUP[saved.task.section]) sub = fillOffsets(sub, saved.task.text);
    const data = await api("/api/submit", { method: "POST", body: JSON.stringify({
      task: sub.task, lease, agent: arg("--agent") ?? process.env.DHAD_AGENT ?? "unknown",
      model: arg("--model") ?? process.env.DHAD_MODEL ?? "unknown", result: sub,
    }) });
    printVerdict({ ...data, points: undefined });
    if (data.points) console.log(`points: +${data.points}`);
    return;
  }

  if (cmd === "release") {
    const id = process.argv[3] ?? fail("Give the task id: dhad release <task-id> --note \"why\"");
    const note = arg("--note") ?? fail('Add --note "why", so the next agent learns from it.');
    const saved = existsSync(taskPath(id)) ? readJson<any>(taskPath(id)) : undefined;
    await api("/api/release", { method: "POST", body: JSON.stringify({ task: id, lease: saved?.lease?.id, note }) });
    console.log(`Released ${id}`);
    return;
  }

  fail(HELP);
}

main();
