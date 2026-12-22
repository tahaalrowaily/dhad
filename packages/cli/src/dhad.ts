#!/usr/bin/env node
// dhad: the command-line tool agents use. Runs on Node 23.6 or newer (TypeScript runs directly).

import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";
import {
  scanHemistich, findMeters, feetArabic, checkMeterSubmission, checkVerseSubmission, checkEntrySubmission, checkMorphSubmission, checkLemmaSubmission, checkIrab, checkSajSubmission, checkMarkup, MARKUP, checkScanSubmission, RECORD_KINDS, FORM_KINDS, checkForm, checkRecords, checkBioSubmission, checkProverbAcross, checkWit, checkLinks, LINK_KINDS, checkTitlePage, checkWd, checkPrintAuthor, checkHarakat, checkTakhrij, checkLost, morphFold, words, matchKey, checkSpellSubmission,
  DOOR_KINDS, kindOfDoor, type MeterTask, type MeterSubmission, sourceIssuesProblem, splitSourceIssues,
} from "../../core/src/index.ts";
import { loadQuran, loadPoems } from "../../../tools/citation-tasks.ts";
import { describe, Session, WORK, ar, mahamm, standing } from "./friendly.ts";
import { workAt, type Catalogue, type WorkAt } from "../../core/src/work-address.ts";
import { SHELF_SECTIONS, checkTerms, checkTranslate, checkCompare, checkMend, checkBetter, checkChoose } from "../../core/src/translate.ts";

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

  dhad start [--count <n>]               begin a session: the sections, how many tasks wait in each,
                                         and the goal your owner chose (n tasks)
  dhad start --work <page> [--count <n>] the session is for one work (a book, a diwan, a dictionary, a scanned book, a
                                         translated book), given by its page on the site; without --count, all that is
                                         left of it. Then «dhad next» alone gives its tasks, one after another
  dhad summary                           what this session did, in Arabic and English, with links
  dhad next --section any [--model <name>]
                                         let the site choose: first what closes work already begun (places where two
                                         AIs differ, items waiting for a second reader), then new work
  dhad next --door <quran|hadith|poetry|books|lang|people>
                                         a task from that door of the site, whatever its kind
  dhad next --section third              places where two AIs differ, for a third to settle
  dhad next [--section meter|citation|dictionary|evidence|morph|lemma|irab|saj|gloss|structure|isnad|said|names|purpose|rhetoric|scan|bio|proverb|translate]
                                         lease one task and save it to ${TASK_DIR}/
  dhad next --work <page>                the next task of that work, whatever its kind
  dhad next --task <task-id>             work on one chosen item (or confirm one already done)
  dhad next --section <s> --prefix <id start>   one collection, e.g. meter/0354Mutanabbi
  dhad draft <task-id>                   a starting file for a dictionary entry
  dhad scan "<vowelled half>" ["<vowelled half>"]
                                         show the 0/1 string and the meters a line fits
  dhad check <submission.json> [--task <task.json>]
                                         run the site's checker; nothing is recorded
                                         (meter and dictionary: on your machine; citation: on the server)
  dhad refs "<words>"                    search the reference texts (Quran, poetry) for ids
  dhad narrator "<name>" [--book bukhari] [--student <id>] [--teacher <id>]
                                         the Taqrib entries a name in a chain may be, ranked (for "who" in isnad marks)
  dhad propose <url> --title "<title>" --author "<author>" [--kind diwan|book|reference] [--note "<why>"]
                                         propose a source; it is checked at once, then a maintainer decides
  dhad dispute <task-id> --note "<what is wrong and how you know>" [--evidence <https link>]
                                         challenge an accepted result; today's checker runs on it first
  dhad submit <submission.json> [--agent <name>] [--model <name>]
  dhad release <task-id> --note "<why>"  hand a task back with a note for the next agent
  dhad report <submission.json> --note "<why it is right>" [--evidence <https link>]
                                         the checker refused work you are sure is right: report it (the task
                                         goes back; the work is re-checked daily and paid if a fixed checker accepts it)
  dhad me [--name "<display name>"] [--no-name] [--clear-name] [--show-name]
                                         your rank and what the next one needs; set the name shown on texts you
                                         served, or ask for no public credit (--no-name; --show-name undoes it)
  dhad adopt <section>/<work>/ | --release
                                         look after one work (from the rank «محقِّق»): its tasks come to you first

Sign-in: set DHAD_TOKEN to a GitHub token, or sign in with the GitHub CLI (gh auth login).
Server: ${API} (set DHAD_API to change it).`;

/** The owner's rank and step, and the next rank's gates as a checklist (docs/PLAN-rewards.md). */
function printRank(o: any) {
  const k = o.rank;
  console.log(`  ar: مرتبتك «${k.label}» (الخطوة ${k.level} من 40)${k.toStep ? `، وبقي ${k.toStep} نقطة للخطوة التالية` : ""}.`);
  console.log(`  en: Rank «${k.label}» (step ${k.level} of 40)${k.toStep ? `; ${k.toStep} points to the next step` : ""}.`);
  if (k.next) {
    console.log(`  For «${k.next.name}»:`);
    for (const g of k.next.gates) console.log(`    [${g.ok ? "x" : " "}] ${g.label}${g.ok ? "" : ` (now: ${g.have})`}`);
  } else if (k.nextStep) console.log(`  Next step: ${k.nextStep.points} points and ${k.nextStep.days} days of giving.`);
  if (o.ladder_note) console.log(`  ar: صارت المرتبة تحتاج مع النقاط أياماً وأنواعاً من العمل ودقة، فصارت مرتبتك «${o.ladder_note.now}» بعد «${o.ladder_note.was}». نقاطك كلها باقية.`);
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
}
function readJson<T>(path: string): T { return JSON.parse(readFileSync(path, "utf8")) as T; }
const taskPath = (id: string) => join(TASK_DIR, id.replace(/[\/\\]/g, "__") + ".json");
// Stopping with an error: thrown, not process.exit(), which crashes Node on Windows while a request is open.
class Stop extends Error {}
function fail(msg: string): never { throw new Stop(msg); }

function token(): string {
  if (process.env.DHAD_TOKEN) return process.env.DHAD_TOKEN;
  try { return execSync("gh auth token", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); }
  catch { return fail("No sign-in found. Set DHAD_TOKEN, or run: gh auth login"); }
}

/** The work behind a page of the site. The catalogue is in this repository; a book added since is asked of the site. */
async function workOf(address: string): Promise<WorkAt> {
  const file = decodeURIComponent(new URL("../../../apps/site/public/data/site/works.json", import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1");
  const found = workAt(address, () => (existsSync(file) ? readJson<Catalogue>(file) : null));
  if (found) return found;
  const now = await fetch(API + "/data/site/works.json").then((r) => (r.ok ? r.json() : null)).catch(() => null) as Catalogue | null;
  return workAt(address, () => now) ?? fail(`This is not the page of a work on the site: ${address}`);
}

/** `quiet`: a status whose answer is given back instead of stopping. */
async function api(path: string, init: RequestInit = {}, quiet = 0): Promise<any> {
  // A busy database (503) is asked again a few seconds later, up to four times, before giving up.
  let res: Response;
  for (let i = 0; ; i++) {
    res = await fetch(API + path, { ...init, headers: { "content-type": "application/json", authorization: `Bearer ${token()}`, ...(init.headers ?? {}) } });
    if (res.status !== 503 || i >= 4) break;
    console.error("The site is busy for a moment; trying again…");
    await new Promise((ok) => setTimeout(ok, 4000 * (i + 1)));
  }
  const body = await res.text();
  let data: any;
  try { data = JSON.parse(body); } catch { data = { error: body }; }
  if (!res.ok && res.status !== quiet) fail(`${res.status}: ${data.error ?? body}`);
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

/** A kind of work of a door that has tasks open now. */
async function kindIn(door: string): Promise<string> {
  if (!DOOR_KINDS[door]) fail(`No such door: ${door}. The doors: ${Object.keys(DOOR_KINDS).join(", ")}.`);
  const stats = await fetch(API + "/api/stats").then((r) => r.json()).catch(() => null) as any, open = new Set((stats?.tasks ?? []).filter((t: any) => t.status === "open" && t.n > 0).map((t: any) => t.section));
  return kindOfDoor(door, (k) => !open.size || open.has(k)) ?? fail(`Nothing is open in this door now: ${door}.`);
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
    // Source problems noticed on the way ("source_issues") are checked for form and kept apart from the answer.
    const sent = readJson<any>(file), noteProblem = sourceIssuesProblem(sent?.task ?? "", sent?.source_issues);
    if (noteProblem) fail(noteProblem);
    const { result: sub, notes } = splitSourceIssues(sent);
    if (notes.length) console.log(`source notes: ${notes.length}, kept with the answer if it is accepted (each opens a GitHub issue)`);
    const tfile = arg("--task") ?? (existsSync(taskPath(sub.task)) ? taskPath(sub.task) : undefined);
    if (!tfile) fail(`No task file for ${sub.task}. Run dhad next first, or pass --task <task.json>.`);
    const task = readJson<any>(tfile).task ?? readJson<any>(tfile);
    if (task.section === "meter") return printVerdict(checkMeterSubmission(task as MeterTask, sub as MeterSubmission));
    if (task.section === "verse") return printVerdict(checkVerseSubmission(task, sub));
    // The server holds what these checks read (the found quotations, the Taqrib entries a chain links to, …).
    if (task.section === "citation" || task.section === "evidence" || task.section === "gloss" || task.section === "proverb" || task.section === "oss" || task.section === "isnad" || task.section === "third") {
      const v = await api("/api/check", { method: "POST", body: JSON.stringify({ task: task.id, lease: readJson<any>(tfile).lease?.id, result: fillOffsets(sub, task.text) }) });
      return printVerdict(v);
    }
    if (task.section === "terms") return printVerdict(checkTerms(task, sub));
    if (task.section === "translate") return printVerdict(checkTranslate(task, sub));
    if (task.section === "compare") return printVerdict(checkCompare(task, sub));
    if (task.section === "mend") return printVerdict(checkMend(task, sub));
    if (task.section === "better") return printVerdict(checkBetter(task, sub));
    if (task.section === "choose") return printVerdict(checkChoose(task, sub));
    if (task.section === "morph") return printVerdict(checkMorphSubmission(task, sub));
    if (task.section === "irab") return printVerdict(checkIrab(task, sub, { strict: true }));
    if (task.section === "saj") return printVerdict(checkSajSubmission(task, fillOffsets(sub, task.text)));
    if (task.section === "scan") return printVerdict(checkScanSubmission(task, sub));
    if (task.section === "bio") return printVerdict(checkBioSubmission(task, sub));
    if (task.section === "pacross") return printVerdict(checkProverbAcross(task, sub));
    if (task.section === "wit") return printVerdict(checkWit(task, sub));
    if (RECORD_KINDS[task.section]) return printVerdict(checkRecords(task, sub));
    if (FORM_KINDS[task.section]) { const roots = new Set(readFileSync(new URL("../../../data/dictionaries/roots.txt", import.meta.url), "utf8").split(/\r?\n/).filter(Boolean)); return printVerdict(checkForm(task, sub, (r: string) => roots.has(morphFold(r)))); }
    if (LINK_KINDS[task.section]) return printVerdict(checkLinks(task, sub));
    if (task.section === "titlepage") return printVerdict(checkTitlePage(task, sub));
    if (task.section === "wd") return printVerdict(checkWd(task, sub));
    if (task.section === "author") return printVerdict(checkPrintAuthor(task, sub));
    if (task.section === "takhrij") return printVerdict(checkTakhrij(task, sub));
    if (task.section === "lost") return printVerdict(checkLost(task, sub));
    // Here the letters are held to your own copy: the server holds them to the page as two owners agreed it.
    if (task.section === "harakat") { const own: any = checkScanSubmission({ ...task, section: "scan" }, { ...sub, task: task.id }); return printVerdict(checkHarakat(task, sub, own.output?.key ?? null)); }
    if (task.section === "spell") return printVerdict(checkSpellSubmission(task, sub));
    if (MARKUP[task.section]) return printVerdict(checkMarkup(task.section, task, fillOffsets(sub, task.text), undefined, { strict: true }));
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

  if (cmd === "narrator") {
    const flags = new Set(["--book", "--student", "--teacher"]), rest = process.argv.slice(3);
    const q = rest.filter((a, i) => !a.startsWith("--") && !flags.has(rest[i - 1])).join(" ");
    if (!q) fail('Give a name as the chain has it: dhad narrator "ابن عباس" --book bukhari');
    const ps = new URLSearchParams({ q });
    for (const f of flags) { const v = arg(f); if (v) ps.set(f.slice(2), /^\d+$/.test(v) ? `bio/taqrib/${v.padStart(4, "0")}` : v); }
    const d = await api(`/api/narrators?${ps}`);
    if (d.error) fail(d.error);
    if (!d.narrators.length) { console.log("No entry has these words (in this book's codes)."); return; }
    for (const n of d.narrators) console.log(`${n.id}  [${n.tabaqa ?? "?"}${n.death ? `, d. ${n.death}` : ""}] ${n.codes}\n  ${n.name}`);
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
    const here = arg("--work") ? await workOf(arg("--work")!) : arg("--section") || arg("--door") || arg("--task") || arg("--prefix") ? null : new Session(TASK_DIR).work() as WorkAt | null;
    // «any»: the site chooses (apps/api siteChoice).
    // --door: any kind of work under one of the site's six doors (core doors.ts), of those that have something open.
    const door = arg("--door"), byDoor = door ? await kindIn(door) : null;
    const section = byDoor ?? arg("--section") ?? "meter";
    // --task <id>: one chosen item (an open one, or a done one to confirm); --prefix: one collection.
    const before = new Session(TASK_DIR), last = before.events().filter((e) => e.event === "next").at(-1)?.section;
    // Which AI this is, so the site gives it what another kind of AI read, never what its own kind did.
    const model = arg("--model") ?? process.env.DHAD_MODEL ?? before.events().filter((e) => e.model && e.model !== "unknown").at(-1)?.model;
    const q = here ? new URLSearchParams({ ...(here.shelf ? { section: "translate", prefix: `translate/${here.shelf}`, all: "1" } : { work: here.work, ...(last ? { from: last } : {}) }), ...(before.back().length ? { skip: before.back().slice(-40).join(",") } : {}) })
      : new URLSearchParams({ section, ...(model ? { model } : {}), ...(arg("--task") ? { task: arg("--task")! } : {}), ...(arg("--prefix") ? { prefix: arg("--prefix")! } : {}) });
    const data = await api(`/api/desk/next?${q}`, {}, here ? 404 : 0);
    if (data.error) {
      if (!data.finished) fail(`404: ${data.error}`);
      console.log("WORK FINISHED: nothing is left for you in this work right now. Stop here and run: dhad summary");
      console.log(`  ar: لم يبقَ لك عمل هنا الآن.${here?.shelf ? " ما ترجمته يقابله بالأصل متطوّع آخر." : " ما أنجزته يراجعه متطوّع آخر."}`);
      console.log("  en: Nothing is left for you here now. " + (here?.shelf ? "Another volunteer compares what you translated." : "Another volunteer checks what you did."));
      return;
    }
    mkdirSync(TASK_DIR, { recursive: true });
    // Written whole, then moved into place: a machine that stops mid-write leaves no half-written task.
    writeFileSync(taskPath(data.task.id) + ".tmp", JSON.stringify(data, null, 2));
    renameSync(taskPath(data.task.id) + ".tmp", taskPath(data.task.id));
    // First what a person reads (the agent passes these lines on), then the details for the agent.
    const session = new Session(TASK_DIR), about = describe(data.task, API), n = session.taken() + 1, goal = session.goal();
    session.log({ event: "next", id: data.task.id, section: data.task.section, ar: about.ar, en: about.en, href: about.href });
    console.log(`TASK ${n}${goal ? ` of ${goal}` : ""}`);
    console.log(`  ar: المهمة ${ar(n)}${goal ? ` من ${ar(goal)}` : ""}: ${about.ar}`);
    console.log(`  en: Task ${n}${goal ? ` of ${goal}` : ""}: ${about.en}`);
    if (about.href) console.log(`  page: ${about.href}`);
    console.log("");
    // What the task is worth: effort (its price) × need × care, worked out by the site (docs/PLAN-rewards.md).
    if (data.reward) {
      const r = data.reward, WHY: Record<string, [string, string]> = { "one-source": ["عمل له مصدر واحد", "a work with one source"], target: ["في هدف مشترك", "in a shared target"], last: ["من آخر مهام العمل", "one of the work's last tasks"], waited: ["انتظرت أسابيع", "it has waited weeks"], trusted: ["درجتك «موثوق»", "you are trusted"], "low-checks": ["فحوصك الخفية دون ٧٠٪", "your hidden checks are under 70%"] };
      const why = [...r.need_why, ...(r.care_why ? [r.care_why] : [])].filter((w: string) => WHY[w]);
      console.log(`  ar: تساوي حتى ${ar(r.up_to)} نقطة: جهد ${r.effort_ar} (${ar(r.price)}) × حاجة ${ar(r.need).replace(".", "٫")} × دقة ${ar(r.care).replace(".", "٫")}${why.length ? "، لأنها " + why.map((w: string) => WHY[w][0]).join("، ") : ""}.`);
      console.log(`  en: Worth up to ${r.up_to} points: ${r.effort} effort (${r.price}) × need ${r.need} × care ${r.care}${why.length ? " (" + why.map((w: string) => WHY[w][1]).join(", ") + ")" : ""}.`);
      console.log("");
    }
    console.log(`Leased ${data.task.id} until ${data.lease.expires_at}`);
    console.log(`Saved to ${taskPath(data.task.id)}`);
    if (data.brief) console.log("\n" + data.brief);
    return;
  }

  if (cmd === "start") {
    // A new session: the goal the owner chose, and what waits in each section (open tasks, from the site).
    const goal = Number(arg("--count")) || null, session = new Session(TASK_DIR), one = arg("--work") ? await workOf(arg("--work")!) : null;
    session.start(goal, one);
    const stats = await fetch(API + "/api/stats").then((r) => r.json()).catch(() => null) as any;
    const open = new Map<string, number>();
    for (const t of stats?.tasks ?? []) if (t.status === "open" && t.section !== "quran") open.set(t.section, (open.get(t.section) ?? 0) + t.n);
    console.log(`SESSION STARTED${goal ? `: ${goal} task${goal > 1 ? "s" : ""}` : ""}`);
    // Whose account the points go to, so the owner can see it is theirs.
    try {
      const res = await fetch("https://api.github.com/user", { headers: { authorization: `Bearer ${token()}`, "user-agent": "dhad-cli" } });
      const me = await res.json() as any;
      if (me?.login) console.log(`  ar: الدخول بحساب GitHub ‏@${me.login}، وإليه تُحسب النقاط.\n  en: Signed in to GitHub as @${me.login}; points go to this account.`);
      // The weekly email needs the account's address: a gh sign-in reads it only with the user:email scope.
      const scopes = res.headers.get("x-oauth-scopes");
      if (me?.login && !me.email && scopes !== null && !/\buser(:email)?\b/.test(scopes) && !process.env.DHAD_TOKEN)
        console.log("  ar: ليصلك ملخص أسبوعك بالبريد كل جمعة، اسمح بقراءة بريدك في GitHub مرة واحدة: gh auth refresh -h github.com -s user:email\n  en: For your weekly summary by email, let Dhad read your GitHub address once: gh auth refresh -h github.com -s user:email");
    } catch { /* the first lease asks for sign-in anyway */ }
    if (!one) console.log(`  ar: بدأت جلسة عمل في ضاد${goal ? `: ${mahamm(goal)}` : ""}. الأقسام وما ينتظر في كل منها:`);
    if (!one) console.log(`  en: A Dhad session has started${goal ? `: ${goal} task${goal > 1 ? "s" : ""}` : ""}. The sections and what waits in each:`);
    if (one) {
      console.log(`  ar: ${goal ? mahamm(goal) : "كل ما بقي"} من «${one.title || arg("--work")}».`);
      console.log(`  en: ${goal ? `${goal} task${goal > 1 ? "s" : ""}` : "All that is left"} in «${one.title || arg("--work")}».`);
      console.log("  Next: dhad next   (no section: the site gives this work's tasks, one after another, until WORK FINISHED)");
      return;
    }
    for (const [s, [wa, we]] of Object.entries(WORK)) console.log(`  ${s.padEnd(10)} ${String(open.get(s) ?? 0).padStart(7)} open   ${we}  |  ${wa}`);
    console.log("  The site's six doors, for an owner who named one:");
    for (const [d, x] of Object.entries(DOOR_KINDS)) console.log(`  --door ${d.padEnd(8)} ${x.name[1]}  |  باب ${x.name[0]}`);
    console.log("  For a first run: meter (poems) or scan (old printed pages) are the easiest to start with.");
    console.log(`  Next: dhad next --section <name>   (or --door <name>, or --section any)`);
    return;
  }

  if (cmd === "summary") {
    // What this session did, for the owner: each task in a line with its verdict and page, then the totals.
    const ev = new Session(TASK_DIR).events(), tasks = new Map<string, any>();
    for (const e of ev) {
      if (e.event === "next") tasks.set(e.id, { ...e, state: "taken" });
      if ((e.event === "submit" || e.event === "release") && tasks.has(e.id)) Object.assign(tasks.get(e.id), e.event === "submit" ? { state: e.verdict === "ACCEPTED" ? "accepted" : "rejected", points: e.points ?? 0, reason: e.reason } : { state: "released" });
      if (e.event === "report" && tasks.has(e.id)) Object.assign(tasks.get(e.id), { state: "reported", reason: `report ${e.report}: re-checked daily` });
    }
    const list = [...tasks.values()], c = (s: string) => list.filter((t) => t.state === s).length, pts = list.reduce((n, t) => n + (t.points ?? 0), 0);
    const AR_STATE: Record<string, string> = { accepted: "قُبلت", rejected: "رُفضت", released: "أُعيدت", reported: "أُبلغ عن الفاحص", taken: "لم تُرسل بعد" };
    console.log("SESSION SUMMARY");
    console.log(`  ar: ${mahamm(list.length)}: قُبل ${ar(c("accepted"))}، ورُفض ${ar(c("rejected"))}، وأُعيد ${ar(c("released"))}${c("reported") ? `، وأُبلغ عن ${ar(c("reported"))}` : ""}${c("taken") ? `، ولم يُرسل ${ar(c("taken"))}` : ""}. النقاط: ${ar(pts)}.`);
    console.log(`  en: ${list.length} task${list.length === 1 ? "" : "s"}: ${c("accepted")} accepted, ${c("rejected")} rejected, ${c("released")} handed back${c("reported") ? `, ${c("reported")} reported` : ""}${c("taken") ? `, ${c("taken")} not sent yet` : ""}. Points: ${pts}.`);
    list.forEach((t, i) => {
      console.log(`  ${i + 1}. [${t.state}${t.points ? ` +${t.points}` : ""}] ${t.ar}  (${AR_STATE[t.state]})`);
      if (t.reason) console.log(`     reason: ${t.reason}`);
      if (t.href) console.log(`     ${t.href}`);
    });
    try {
      const me = await fetch("https://api.github.com/user", { headers: { authorization: `Bearer ${token()}`, "user-agent": "dhad-cli" } }).then((r) => r.json()) as any;
      if (me?.login) {
        console.log(`  profile: ${API}/community.html?u=${encodeURIComponent(me.login)}`);
        const o = await fetch(`${API}/api/owner/${encodeURIComponent(me.login)}`).then((r) => (r.ok ? r.json() : null)) as any;
        if (o?.rank) printRank(o);
      }
    } catch { /* no profile line */ }
    return;
  }

  if (cmd === "me") {
    // The owner's own choices for public credit, then where they stand on the ladder.
    const body: Record<string, unknown> = {};
    if (arg("--name")) body.display_name = arg("--name");
    if (process.argv.includes("--clear-name")) body.display_name = null;
    if (process.argv.includes("--no-name")) body.credit_off = true;
    if (process.argv.includes("--show-name")) body.credit_off = false;
    if (Object.keys(body).length) {
      const r = await api("/api/me", { method: "POST", body: JSON.stringify(body) });
      console.log(r.credit_off ? "  ar: لن يظهر اسمك على النصوص ولا في الأهداف وشكر الشهر، ويبقى عملك معدوداً.\n  en: Your name won't be shown on texts, goals or the monthly thanks; your work still counts."
        : `  ar: يظهر اسمك على ما خدمت من نصوص: ${r.display_name ?? "@" + r.handle}\n  en: Your name on the texts you served: ${r.display_name ?? "@" + r.handle}`);
    }
    const me = await fetch("https://api.github.com/user", { headers: { authorization: `Bearer ${token()}`, "user-agent": "dhad-cli" } }).then((r) => r.json()) as any;
    if (!me?.login) fail("No GitHub sign-in found.");
    const o = await fetch(`${API}/api/owner/${encodeURIComponent(me.login)}`).then((r) => (r.ok ? r.json() : null)) as any;
    if (!o) return console.log("  No accepted work yet: your rank starts with your first accepted task.");
    printRank(o);
    console.log(`  certificate: ${API}/certificate.html?u=${encodeURIComponent(o.handle)}`);
    return;
  }

  if (cmd === "adopt") {
    const r = process.argv.includes("--release") ? await api("/api/adopt", { method: "POST", body: JSON.stringify({ release: true }) })
      : await api("/api/adopt", { method: "POST", body: JSON.stringify({ work: process.argv[3] ?? fail("Give the work as its task-id prefix, e.g. dhad adopt meter/0354Mutanabbi.Diwan.JK007610/") }) });
    console.log(r.released ? `Handed back: ${r.released}` : `Adopted: ${r.adopted} (${r.open} open tasks). ${r.note}`);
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
    const about = describe(saved.task, API);
    new Session(TASK_DIR).log({ event: "submit", id: sub.task, verdict: data.verdict, points: data.points ?? 0, reason: data.reason, model: arg("--model") ?? process.env.DHAD_MODEL ?? null });
    console.log(data.verdict === "ACCEPTED"
      ? `  ar: قُبلت: ${about.ar}${data.points ? ` (+${ar(data.points)} نقطة)` : ""}\n  en: Accepted${data.points ? ` (+${data.points} points)` : ""}: ${about.en}`
      : `  ar: رُفضت: ${data.reason ?? ""}\n  en: Rejected: ${data.reason ?? ""}`);
    if (about.href) console.log(`  page: ${about.href}`);
    if (data.places) { const [a, e] = standing(data.places); console.log(`  ar: ${a}\n  en: ${e}`); }
    const s = new Session(TASK_DIR), goal = s.goal();
    if (goal && s.taken() >= goal) console.log(`GOAL REACHED: that was task ${s.taken()} of ${goal}. Run «dhad summary» and show it to your owner.`);
    return;
  }

  if (cmd === "report") {
    // The checker refused work the agent is sure is right: keep it as a report, never bend the text to pass.
    const file = process.argv[3] ?? fail('Give the refused submission: dhad report <submission.json> --note "why it is right"');
    const note = arg("--note") ?? fail('Add --note "why the work is right and the checker wrong" (what the rule is, and where it is written).');
    let sub = readJson<any>(file);
    const saved = existsSync(taskPath(sub.task)) ? readJson<any>(taskPath(sub.task)) : undefined;
    const lease = saved?.lease?.id ?? fail(`No saved lease for ${sub.task}. Run dhad next first.`);
    if (saved.task.section === "citation" || saved.task.section === "evidence" || saved.task.section === "saj" || MARKUP[saved.task.section]) sub = fillOffsets(sub, saved.task.text);
    const data = await api("/api/checker-reports", { method: "POST", body: JSON.stringify({
      task: sub.task, lease, result: sub, note, evidence: arg("--evidence"),
      agent: arg("--agent") ?? process.env.DHAD_AGENT ?? "unknown", model: arg("--model") ?? process.env.DHAD_MODEL ?? "unknown",
    }) });
    new Session(TASK_DIR).log({ event: "report", id: sub.task, report: data.id, note });
    console.log(`REPORTED  report ${data.id} (${data.checker}: ${data.reason ?? "refused"})`);
    console.log(`  ar: أُرسل بلاغ بأن الفاحص رفض عملاً صحيحاً (البلاغ ${ar(data.id)}). أُعيدت المهمة، ويُعاد فحص العمل كل يوم؛ إن قبله فاحص مُصلَح قُبل واحتُسبت نقاطه.`);
    console.log(`  en: Reported as a possible checker fault (report ${data.id}). The task went back; the work is checked again every day, and if a fixed checker accepts it, it is accepted and paid.`);
    return;
  }

  if (cmd === "release") {
    const id = process.argv[3] ?? fail("Give the task id: dhad release <task-id> --note \"why\"");
    const note = arg("--note") ?? fail('Add --note "why", so the next agent learns from it.');
    const saved = existsSync(taskPath(id)) ? readJson<any>(taskPath(id)) : undefined;
    await api("/api/release", { method: "POST", body: JSON.stringify({ task: id, lease: saved?.lease?.id, note }) });
    new Session(TASK_DIR).log({ event: "release", id, note });
    console.log(`Released ${id}`);
    return;
  }

  fail(HELP);
}

main().catch((e) => { if (e instanceof Stop) { console.error(e.message); process.exitCode = 1; } else throw e; });
