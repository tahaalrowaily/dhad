// Two sections that read texts the site already holds.
//
// Rhymed prose (السجع): in the prose books, an agent marks runs of clauses that rhyme. The checker proves
// each clause is the book's own words, the clauses of a run follow one another, and they end on the same
// letter as read at a pause (ة read ه, a final alif of tanween dropped, ى read ا).
//
// Glosses of rare words (شرح الغريب): in a poem, an agent links a hard word to the dictionary entry that
// explains it, quoting the explaining words. The checker proves the word is in the line, it carries the
// root, the entry is that root's, and the quoted words are the entry's and name the root.

import { tellFaults } from "./faults.ts";
import { matchKey, stripMarks } from "./normalize.ts";
import { words } from "./baseline.ts";
import { carriesRoot } from "./dictionary.ts";
import { statedBabs } from "./morph.ts";

export const SAJ_CHECKER_VERSION = "saj-0.2.0";
export const GLOSS_CHECKER_VERSION = "gloss-0.2.0";

const reject = (checker: string) => (reason: string) => ({ verdict: "REJECTED" as const, reason, checker });

/** The letter a clause ends on when read at a pause (الوقف). */
export function pauseLetter(word: string): string {
  let s = matchKey(stripMarks(word)).replace(/ /g, "");
  if (s.length > 2 && s.endsWith("ا")) s = s.slice(0, -1); // تنوين النصب read at a pause, or a long alif of إطلاق
  return s.slice(-1).replace("ى", "ا");
}

export interface SajTask { id: string; section: "saj"; text: string }
export interface SajSubmission { task: string; runs: { clauses: { start: number; end: number }[] }[] }

export function checkSajSubmission(task: SajTask, sub: SajSubmission) {
  const no = reject(SAJ_CHECKER_VERSION);
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.runs)) return no("Send { task, runs: [{ clauses: [...] }] }.");
  if (sub.runs.length > 120) return no("At most 120 runs in one part.");
  let last = 0;
  const out: { clauses: [number, number][]; letter: string }[] = [], faults: string[] = [];
  // The runs in the order of the book, whatever order they were sent in.
  const runs = [...sub.runs].sort((a, b) => (a?.clauses?.[0]?.start ?? 0) - (b?.clauses?.[0]?.start ?? 0));
  for (const [ri, run] of runs.entries()) {
    const at = `run ${ri + 1}`, cs = run?.clauses ?? [];
    if (cs.length < 2 || cs.length > 20) { faults.push(`${at}: a run has 2 to 20 clauses`); continue; }
    let letter = "", why = "";
    const ends: string[] = [];
    for (const [ci, c] of cs.entries()) {
      if (!(Number.isInteger(c.start) && Number.isInteger(c.end) && c.start >= last && c.end > c.start && c.end <= task.text.length))
        { why = `${at}, clause ${ci + 1}: its place is outside the part, or overlaps what comes before (the clauses of a run go in order)`; break; }
      const gap = words(task.text.slice(last, c.start)).length;
      if (ci > 0 && gap > 3) { why = `${at}, clause ${ci + 1}: it does not follow the clause before (${gap} words between)`; break; }
      const ws = words(task.text.slice(c.start, c.end));
      if (ws.length < 2 || ws.length > 30) { why = `${at}, clause ${ci + 1}: a clause has 2 to 30 words`; break; }
      const l = pauseLetter(task.text.slice(c.start, c.end).slice(ws[ws.length - 1].start, ws[ws.length - 1].end));
      if (ci === 0) letter = l;
      else if (l !== letter) { why = `${at}, clause ${ci + 1}: it ends on «${l}», the run on «${letter}»`; break; }
      ends.push(matchKey(ws[ws.length - 1].key));
      last = c.end;
    }
    // The very same word twice is no rhyme («له … له»).
    if (!why && new Set(ends).size === 1) why = `${at}: its clauses end on one and the same word «${ends[0]}»; a rhyme needs two words`;
    if (why) { faults.push(why); continue; }
    out.push({ clauses: cs.map((c) => [c.start, c.end]), letter });
  }
  if (faults.length) return no(tellFaults(faults));
  return { verdict: "ACCEPTED" as const, checker: SAJ_CHECKER_VERSION, output: { runs: out } };
}

export interface GlossTask { id: string; section: "gloss"; lines: { n: number; sadr: string; ajuz: string }[] }
export interface Gloss { n: number; half: "sadr" | "ajuz"; i: number; root: string; entry: string; explain: string }
export interface GlossSubmission { task: string; glosses: Gloss[] }

/** entries: dictionary task id → { root, text } for the entries the submission names. */
export function checkGlossSubmission(task: GlossTask, sub: GlossSubmission, entries: Map<string, { root: string; text: string }>) {
  const no = reject(GLOSS_CHECKER_VERSION);
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.glosses) || !sub.glosses.length) return no("Send { task, glosses: [{ n, half, i, root, entry, explain }] } with at least one gloss.");
  if (sub.glosses.length > 40) return no("At most 40 glosses in one poem.");
  const seen = new Set<string>(), out: any[] = [], faults: string[] = [];
  for (const [k, g] of sub.glosses.entries()) {
    const at = `gloss ${k + 1}`;
    const line = task.lines.find((l) => l.n === g.n);
    const half = line && (g.half === "sadr" || g.half === "ajuz") ? line[g.half].split(/\s+/).filter((w) => /[ء-يٱ]/.test(w)) : null; // a pause sign is not a word
    if (!half || !Number.isInteger(g.i) || !half[g.i]) { faults.push(`${at}: there is no word ${g.i} in line ${g.n} ${g.half} (words count from 0)`); continue; }
    const word = half[g.i], key = `${g.n}:${g.half}:${g.i}`;
    if (seen.has(key)) { faults.push(`${at}: «${word}» is glossed twice`); continue; }
    seen.add(key);
    if (!g.root || !carriesRoot(word, g.root)) { faults.push(`${at}: «${word}» does not carry the root «${g.root}»`); continue; }
    const e = entries.get(g.entry);
    if (!e) { faults.push(`${at}: unknown dictionary entry ${g.entry}`); continue; }
    if (matchKey(e.root).replace(/ /g, "") !== matchKey(g.root).replace(/ /g, "")) { faults.push(`${at}: ${g.entry} is the entry for «${e.root}», not «${g.root}»`); continue; }
    const ex = matchKey(g.explain ?? ""), n = ex.split(" ").filter(Boolean).length;
    if (n < 2 || n > 40) { faults.push(`${at}: quote 2 to 40 words of the entry that explain the word`); continue; }
    if (!(" " + matchKey(e.text) + " ").includes(" " + ex + " ")) { faults.push(`${at}: these words are not in the entry as written: «${g.explain}»`); continue; }
    if (!ex.split(" ").some((w) => carriesRoot(w, g.root))) { faults.push(`${at}: the quoted words should name the word or its root`); continue; }
    out.push({ key, word, root: g.root, entry: g.entry });
  }
  if (faults.length) return no(tellFaults(faults));
  return { verdict: "ACCEPTED" as const, checker: GLOSS_CHECKER_VERSION, output: { glosses: out } };
}

/** A long text as numbered lines of a few words, so that a word in it has a short address (line, word). The lines are
 *  the same each time they are made: 25 words each, in the text's own writing. */
const LINE = 25;
const wordSpans = (text: string) => [...text.matchAll(/\S+/g)].filter((m) => /[ء-يٱ]/.test(m[0])).map((m) => ({ start: m.index!, end: m.index! + m[0].length }));
export function proseLines(text: string): { n: number; sadr: string; ajuz: string }[] {
  const w = wordSpans(text), out: { n: number; sadr: string; ajuz: string }[] = [];
  for (let i = 0; i < w.length; i += LINE) out.push({ n: i / LINE + 1, sadr: text.slice(w[i].start, w[Math.min(i + LINE, w.length) - 1].end).replace(/\s+/g, " "), ajuz: "" });
  return out;
}
/** Where word i of line n stands in the text. */
export function prosePlace(text: string, at: { n: number; i: number }[]): ({ start: number; end: number } | null)[] {
  const w = wordSpans(text); return at.map((a) => w[(a.n - 1) * LINE + a.i] ?? null);
}
/** What a task leaves out of its stored row because it follows from its text: the lines of a text whose hard words are
 *  explained, the words of a narration whose roots are given, and the verb classes an entry names. */
export function withWords(task: any): any {
  if (typeof task?.text !== "string") return task;
  if (task.section === "gloss" && !task.lines) task.lines = task.hadith ? [{ n: 1, sadr: task.text, ajuz: "" }] : proseLines(task.text);
  if (task.section === "lemma" && !task.words) task.words = task.text.replace(/[﴿﴾]/g, " ").split(/\s+/).filter((w: string) => /[ء-يٱ]/.test(w));
  if (task.section === "morph" && !task.states_bab) task.states_bab = statedBabs(task.text);
  return task;
}

/** The rhymed-prose task for a prose book part (the citation map's parts). */
export function sajFrom(t: any) {
  const { id, section, price, found, ...rest } = t;
  return { ...rest, id: id.replace(/^citation\//, "saj/"), section: "saj" as const, price: 20 };
}
/** The gloss task for a poem (the meter tasks' poems). */
export function glossFrom(t: any) {
  const { id, section, price, ...rest } = t;
  return { ...rest, id: id.replace(/^meter\//, "gloss/"), section: "gloss" as const, price: 10 };
}

// Poets by the names books call them (كنية، لقب، اسم), for telling a second attribution from the same poet.
export const POET_NAMES: Record<string, string[]> = {
  "المتنبي": ["المتنبي", "ابو الطيب", "ابي الطيب", "احمد بن الحسين"],
  "أبو تمام": ["ابو تمام", "ابي تمام", "الطائي", "حبيب بن اوس"],
  "البحتري": ["البحتري", "ابو عبادة", "ابي عبادة", "الوليد بن عبيد"],
  "أبو فراس الحمداني": ["ابو فراس", "ابي فراس", "الحمداني"],
  "أبو العتاهية": ["ابو العتاهية", "ابي العتاهية"],
  "الإمام الشافعي": ["الشافعي"],
  "ابن زيدون": ["ابن زيدون"],
  "عمرو بن مالك": ["الشنفرى", "الشنفري", "عمرو بن مالك"],
};
const GENERIC = /^(الشاعر|اخر|الاخر|بعضهم|القائل|رجل|بعض|الراجز|الاول|ايضا|فيه|في|له|لي)$/;

/** The poet a book names just before a quotation («قال النابغة :»), or null if it names none or a generic one. */
export function poetNamed(before: string): string | null {
  // «قال النابغة :» or «قال أبو نواس (من الطويل):» right before the quotation: the colon must be there.
  const raw = before.replace(/~~|#/g, " ").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ");
  const m = /(?:^|\s)(?:قال|وقال|أنشد|وأنشد|أنشدنا|أنشدني|لقول|كقول)\s+([^:،.؛]{2,40}?)\s*:\s*$/.exec(raw);
  if (!m) return null;
  const ws = matchKey(m[1]).split(" ").filter((w) => !/^(يصف|يمدح|يهجو|يرثي|رحمه|الله|تعالي|تعالى)$/.test(w));
  if (!ws.length || ws.length > 4 || GENERIC.test(ws[0])) return null;
  if (/^ف/.test(ws[0]) && ws[0].length > 3) return null; // «فأحسن»، «فأحال»: the book goes on talking
  // Commentary, not a name: «هذا المعنى أيضاً»، «أخذه»، «قوله».
  if (ws.some((w) => /^(هذا|هذه|ذلك|في|ما|اذا|اخذ|اخذه|قوله|وقوله|المعني|المعنى|ايضا|فيه|منه|لا|ان|قد|كما|حين|لما|بعد|قبل|يقول)$/.test(w))) return null;
  return ws.join(" ");
}

/** Is this name one of the poet's names? */
export function samePoet(named: string, poet: string): boolean {
  const n = matchKey(named).replace(/ /g, ""), names = (POET_NAMES[poet] ?? [poet]).map((x) => matchKey(x).replace(/ /g, ""));
  return names.some((x) => n.includes(x) || x.includes(n));
}
