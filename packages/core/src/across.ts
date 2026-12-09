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

export const ACROSS_CHECKER_VERSION = "across-0.1.0";
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: ACROSS_CHECKER_VERSION });

/** Where a quoted passage stands in a text, word for word after folding; null when it is not there. */
export function findQuote(text: string, quote: string): { start: number; end: number } | null {
  const want = matchKey(quote).split(" ").filter(Boolean);
  if (!want.length) return null;
  const ws = words(text);
  outer: for (let i = 0; i + want.length <= ws.length; i++) {
    for (let j = 0; j < want.length; j++) if (ws[i + j].key !== want[j]) continue outer;
    return { start: ws[i].start, end: ws[i + want.length - 1].end };
  }
  return null;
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
    if (n < 5) return reject(`${c.id}: "story" is too short (at least five words)`);
    if (sameWords(story, c.proverb)) return reject(`${c.id}: "story" is the proverb itself; quote what the book says about it`);
    out.push({ id: c.id, same: true, story: { ...at, text: c.text.slice(at.start, at.end) } });
  }
  const missing = [...byId.keys()].filter((id) => !seen.has(id));
  if (missing.length) return reject(`answer every candidate; missing: ${missing.join(", ")}`);
  return { verdict: "ACCEPTED" as const, checker: ACROSS_CHECKER_VERSION, output: { matches: out } };
}
