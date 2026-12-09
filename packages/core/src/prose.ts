// Two sections that read texts the site already holds.
//
// Rhymed prose (السجع): in the prose books, an agent marks runs of clauses that rhyme. The checker proves
// each clause is the book's own words, the clauses of a run follow one another, and they end on the same
// letter as read at a pause (ة read ه, a final alif of tanween dropped, ى read ا).
//
// Glosses of rare words (شرح الغريب): in a poem, an agent links a hard word to the dictionary entry that
// explains it, quoting the explaining words. The checker proves the word is in the line, it carries the
// root, the entry is that root's, and the quoted words are the entry's and name the root.

import { matchKey, stripMarks } from "./normalize.ts";
import { words } from "./baseline.ts";
import { carriesRoot } from "./dictionary.ts";

export const SAJ_CHECKER_VERSION = "saj-0.1.0";
export const GLOSS_CHECKER_VERSION = "gloss-0.1.1";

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
  const out: { clauses: [number, number][]; letter: string }[] = [];
  for (const [ri, run] of sub.runs.entries()) {
    const at = `run ${ri + 1}`, cs = run?.clauses ?? [];
    if (cs.length < 2 || cs.length > 20) return no(`${at}: a run has 2 to 20 clauses`);
    let letter = "";
    for (const [ci, c] of cs.entries()) {
      if (!(Number.isInteger(c.start) && Number.isInteger(c.end) && c.start >= last && c.end > c.start && c.end <= task.text.length))
        return no(`${at}, clause ${ci + 1}: its place is outside the part, or overlaps what comes before (runs and clauses go in order)`);
      const gap = words(task.text.slice(last, c.start)).length;
      if (ci > 0 && gap > 3) return no(`${at}, clause ${ci + 1}: it does not follow the clause before (${gap} words between)`);
      const ws = words(task.text.slice(c.start, c.end));
      if (ws.length < 2 || ws.length > 30) return no(`${at}, clause ${ci + 1}: a clause has 2 to 30 words`);
      const l = pauseLetter(task.text.slice(c.start, c.end).slice(ws[ws.length - 1].start, ws[ws.length - 1].end));
      if (ci === 0) letter = l;
      else if (l !== letter) return no(`${at}, clause ${ci + 1}: it ends on «${l}», the run on «${letter}»`);
      last = c.end;
    }
    out.push({ clauses: cs.map((c) => [c.start, c.end]), letter });
  }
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
  const seen = new Set<string>(), out: any[] = [];
  for (const [k, g] of sub.glosses.entries()) {
    const at = `gloss ${k + 1}`;
    const line = task.lines.find((l) => l.n === g.n);
    const half = line && (g.half === "sadr" || g.half === "ajuz") ? line[g.half].split(/\s+/).filter((w) => /[ء-يٱ]/.test(w)) : null; // a pause sign is not a word
    if (!half || !Number.isInteger(g.i) || !half[g.i]) return no(`${at}: there is no word ${g.i} in line ${g.n} ${g.half} (words count from 0)`);
    const word = half[g.i], key = `${g.n}:${g.half}:${g.i}`;
    if (seen.has(key)) return no(`${at}: «${word}» is glossed twice`);
    seen.add(key);
    if (!g.root || !carriesRoot(word, g.root)) return no(`${at}: «${word}» does not carry the root «${g.root}»`);
    const e = entries.get(g.entry);
    if (!e) return no(`${at}: unknown dictionary entry ${g.entry}`);
    if (matchKey(e.root).replace(/ /g, "") !== matchKey(g.root).replace(/ /g, "")) return no(`${at}: ${g.entry} is the entry for «${e.root}», not «${g.root}»`);
    const ex = matchKey(g.explain ?? ""), n = ex.split(" ").filter(Boolean).length;
    if (n < 2 || n > 40) return no(`${at}: quote 2 to 40 words of the entry that explain the word`);
    if (!(" " + matchKey(e.text) + " ").includes(" " + ex + " ")) return no(`${at}: these words are not in the entry as written: «${g.explain}»`);
    if (!ex.split(" ").some((w) => carriesRoot(w, g.root))) return no(`${at}: the quoted words should name the word or its root`);
    out.push({ key, word, root: g.root, entry: g.entry });
  }
  return { verdict: "ACCEPTED" as const, checker: GLOSS_CHECKER_VERSION, output: { glosses: out } };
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
