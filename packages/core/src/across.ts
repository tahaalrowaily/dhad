// Quoted evidence across books (the "across" engine). An agent names a passage of a text the site holds; the program
// finds the passage there, word for word (letters folded as matchKey folds them, vowels ignored), and checks the
// kind's own condition on it. Agents find and quote; they never judge, rank or grade.
//
// First kind: the proverb in the other proverb books (المثل في كتب الأمثال). The task is one proverb of al-Maydani's
// Majma' al-Amthal with the entries of al-Askari's Jamharat al-Amthal the program found close to it. For each
// candidate the agent says whether it is the same proverb, and for the same one quotes the story or the meaning as
// that book tells it. The program checks the quote is in that entry, the proverb's words are there, and a candidate
// whose proverb is word for word the same is not called another proverb.

import { matchKey } from "./normalize.ts";
import { words } from "./baseline.ts";
import { slipsIn } from "./slips.ts";
import { samePoet } from "./prose.ts";

export const ACROSS_CHECKER_VERSION = "across-0.2.0";
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: ACROSS_CHECKER_VERSION });

/**
 * Where a quoted passage stands in a text, word for word after folding; null when it is not there. Where it stands
 * more than once, the place nearest `near` (an offset), else the first.
 */
export function findQuote(text: string, quote: string, near?: number): { start: number; end: number } | null {
  const want = matchKey(quote).split(" ").filter(Boolean);
  if (!want.length) return null;
  const ws = words(text);
  let best: { start: number; end: number } | null = null;
  outer: for (let i = 0; i + want.length <= ws.length; i++) {
    for (let j = 0; j < want.length; j++) if (ws[i + j].key !== want[j]) continue outer;
    const at = { start: ws[i].start, end: ws[i + want.length - 1].end };
    if (near === undefined) return at;
    if (!best || Math.abs(at.start - near) < Math.abs(best.start - near)) best = at;
  }
  return best;
}

const OPENERS = new Set(["وقولهم", "قولهم", "ومن", "ومنه", "ومنها", "قال", "وقال", "يقال"]);
/** A proverb's own words, without the «وقولهم» that some books open an entry with. */
export function proverbWords(s: string): string[] {
  const ws = matchKey(s).split(" ").filter(Boolean);
  while (ws.length > 1 && OPENERS.has(ws[0])) ws.shift();
  return ws;
}

export interface ProverbCandidate { id: string; proverb: string; text: string; book?: { title: string; author: string } }
export interface ProverbAcrossTask {
  id: string;
  section: "pacross";
  from: string;                // the proverb's own task, e.g. proverb/maydani/0006
  proverb: string;
  text: string;                // its entry in the first book
  book?: { title: string; author: string };
  candidates: ProverbCandidate[];
}
export interface ProverbAcrossMatch { id: string; same: boolean; story?: string; reason?: string }
export interface ProverbAcrossSubmission { task: string; matches: ProverbAcrossMatch[] }

/** The proverbs are the same words (an opening «وقولهم» aside): the program knows these are one proverb. */
export const sameWords = (a: string, b: string) => proverbWords(a).join(" ") === proverbWords(b).join(" ");

export function checkProverbAcross(task: ProverbAcrossTask, sub: ProverbAcrossSubmission) {
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.matches)) return reject("Send { task, matches: [{ id, same, story? }] }, one for each candidate.");
  const byId = new Map(task.candidates.map((c) => [c.id, c]));
  const seen = new Set<string>();
  const out: { id: string; same: boolean; story?: { start: number; end: number; text: string } }[] = [];
  for (const m of sub.matches) {
    const c = byId.get(String(m?.id));
    if (!c) return reject(`«${m?.id}» is not one of this task's candidates (${[...byId.keys()].join(", ")})`);
    if (seen.has(c.id)) return reject(`${c.id} is answered twice`);
    seen.add(c.id);
    if (typeof m.same !== "boolean") return reject(`${c.id}: say "same": true or false`);
    if (!m.same) {
      if (sameWords(task.proverb, c.proverb)) return reject(`${c.id}: its proverb is word for word this one («${c.proverb}»); it is the same proverb`);
      out.push({ id: c.id, same: false });
      continue;
    }
    // The same proverb: most of its words stand in the other entry (a variant may change a word or two).
    const mine = proverbWords(task.proverb), theirs = new Set(matchKey(c.text).split(" "));
    const shared = mine.filter((w) => theirs.has(w)).length;
    if (shared * 2 < mine.length) return reject(`${c.id}: fewer than half of the proverb's words are in that entry; if it is another proverb, say "same": false`);
    const rest = matchKey(c.text).split(" ").length - proverbWords(c.proverb).length;
    if (!m.story || !String(m.story).trim()) {
      if (rest > 8) return reject(`${c.id}: the entry says more than the proverb; quote its story or meaning in "story", word for word`);
      out.push({ id: c.id, same: true });
      continue;
    }
    const story = String(m.story);
    const at = findQuote(c.text, story);
    if (!at) return reject(`${c.id}: "story" is not word for word in that entry; copy it from the entry`);
    const n = matchKey(story).split(" ").length;
    if (n < 3) return reject(`${c.id}: "story" is too short (at least three words)`);
    if (sameWords(story, c.proverb)) return reject(`${c.id}: "story" is the proverb itself; quote what the book says about it`);
    out.push({ id: c.id, same: true, story: { ...at, text: c.text.slice(at.start, at.end) } });
  }
  const missing = [...byId.keys()].filter((id) => !seen.has(id));
  if (missing.length) return reject(`answer every candidate; missing: ${missing.join(", ")}`);
  return { verdict: "ACCEPTED" as const, checker: ACROSS_CHECKER_VERSION, output: { matches: out } };
}

// Second kind: a verse in the books (شواهد البيت ومن قالها). The task is one poem with the passages of prose books
// in which the citation map found one of its lines. For each passage the agent copies the verse as that book writes
// it and the poet's name the book gives just before it (or none). The program checks both are in the passage, then
// sorts the difference from the diwan itself (spelling, dots, letters, a word, the order) and compares the name with
// the diwan's poet. The agent judges neither: a book that names another poet is shown as saying so, nothing more.

export interface WitLine { n: number; sadr: string; ajuz: string }
export interface WitPassage { id: string; part: string; book?: { title: string; author?: string }; ref: number; text: string; at: [number, number] }
export interface WitTask {
  id: string;
  section: "wit";
  poem: { id: string; title: string; poet: string };
  lines: WitLine[];
  passages: WitPassage[];
}
export interface WitAnswer { id: string; line: number | null; quote?: string; said?: string | null }
export interface WitSubmission { task: string; passages: WitAnswer[] }

const NAME_WINDOW = 160; // the name must stand at most this many characters before the verse
const lineText = (l: WitLine) => `${l.sadr} ${l.ajuz}`;
const keyWords = (s: string) => matchKey(s).split(" ").filter(Boolean);

/** How a book's wording of a verse differs from the diwan's: same, the order, or the kinds of its slips. */
export function witDiff(book: string, span: { start: number; end: number }, line: WitLine): string[] {
  const b = keyWords(book.slice(span.start, span.end)), all = keyWords(lineText(line));
  if (all.join(" ").includes(b.join(" "))) return ["same"];
  const sorted = (x: string[]) => [...x].sort().join(" ");
  for (let i = 0; i + b.length <= all.length; i++) if (sorted(all.slice(i, i + b.length)) === sorted(b)) return ["order"];
  return [...new Set(slipsIn(book, span, lineText(line)).map((s) => s.class))];
}

export function checkWit(task: WitTask, sub: WitSubmission) {
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.passages)) return reject("Send { task, passages: [{ id, line, quote, said }] }, one for each passage.");
  const byId = new Map(task.passages.map((p) => [p.id, p]));
  const lines = new Map(task.lines.map((l) => [l.n, l]));
  const seen = new Set<string>();
  const out: any[] = [];
  for (const a of sub.passages) {
    const p = byId.get(String(a?.id));
    if (!p) return reject(`«${a?.id}» is not one of this task's passages`);
    if (seen.has(p.id)) return reject(`${p.id} is answered twice`);
    seen.add(p.id);
    if (a.line === null) {
      // Not a quotation of this poem: only where the words found cover less than most of the line.
      const found = keyWords(p.text.slice(p.at[0], p.at[1])).length, ln = lines.get(p.ref);
      if (ln && found * 10 >= keyWords(lineText(ln)).length * 7) return reject(`${p.id}: the passage holds most of line ${p.ref} word for word; it quotes this poem`);
      out.push({ id: p.id, line: null });
      continue;
    }
    const line = lines.get(Number(a.line));
    if (!line) return reject(`${p.id}: "line" must be one of the poem's lines given (${[...lines.keys()].join(", ")}) or null`);
    if (!a.quote || !String(a.quote).trim()) return reject(`${p.id}: copy in "quote" the verse as the book writes it`);
    const q = findQuote(p.text, String(a.quote), p.at[0]);
    if (!q) return reject(`${p.id}: "quote" is not word for word in the passage; copy it from the passage`);
    if (Math.min(q.end, p.at[1]) - Math.max(q.start, p.at[0]) < (p.at[1] - p.at[0]) / 2) return reject(`${p.id}: "quote" must be the verse the program found in the passage (around «${p.text.slice(p.at[0], p.at[1]).slice(0, 40)}»)`);
    const qn = keyWords(String(a.quote)).length, ln = keyWords(lineText(line)).length;
    if (qn > ln + 3) return reject(`${p.id}: "quote" is longer than the verse; give only the verse`);
    const diff = witDiff(p.text, q, line);
    let said: any = null, poet: "same" | "other" | "none" = "none";
    if (a.said != null && String(a.said).trim()) {
      const before = p.text.slice(Math.max(0, q.start - NAME_WINDOW), q.start);
      const s = findQuote(before, String(a.said), before.length);
      if (!s) return reject(`${p.id}: "said" is not word for word in the ${NAME_WINDOW} characters before the verse; copy the name the book gives, or send null`);
      const n = keyWords(String(a.said)).length;
      if (n > 8) return reject(`${p.id}: "said" is the poet's name only (at most eight words)`);
      said = String(a.said).trim();
      poet = namesPoet(said, task.poem.poet) ? "same" : "other";
    }
    out.push({ id: p.id, part: p.part, book: p.book?.title ?? "", line: line.n, quote: { start: q.start, end: q.end, text: p.text.slice(q.start, q.end) }, diff, said, poet });
  }
  const missing = [...byId.keys()].filter((id) => !seen.has(id));
  if (missing.length) return reject(`answer every passage; missing: ${missing.join(", ")}`);
  return { verdict: "ACCEPTED" as const, checker: ACROSS_CHECKER_VERSION, output: { passages: out } };
}

/** The name a book gives is the diwan's poet: one of his known names, or the same first name («بشار الأعمى», «بشار بن برد»). */
export function namesPoet(said: string, poet: string): boolean {
  if (samePoet(said, poet)) return true;
  // Case endings fall together: امرؤ / امرئ / امرأ القيس, أبو / أبي / أبا تمام.
  // «لذي الرمة», «للنابغة», «قول امرئ القيس»: the word before the name goes; ذا / ذي are ذو; «ابن أذينة» is «عروة بن أذينة».
  const fold = (s: string) => keyWords(s).filter((w, i) => i || !/^[وك]?(قول|قال|انشد)$/.test(w))
    .map((w, i) => (i ? w : w.replace(/^ل(?=ال|ذ[يوا]$)/, "")).replace(/^ذ[يا]$/, "ذو").replace(/^اب[يا]$/, "ابو").replace(/^ابن$/, "بن").replace(/وء/g, "ا").replace(/[ؤئء]/g, "ا")).join(" ");
  const fs = fold(said), fp = fold(poet);
  if (fs && (fp.includes(fs) || fs.includes(fp))) return true;
  // A diwan of many poets («شعراء هذيل») names no one poet: a book naming any of them does not differ from it.
  if (/^شعرا+ /.test(fp)) return true;
  const first = (s: string) => fold(s).split(" ").find((w) => !/^(ابو|ابن|بن|بنت|ام|الشاعر)$/.test(w)) ?? "";
  const a = first(said), b = first(poet);
  return !!a && a.length > 2 && a === b;
}
