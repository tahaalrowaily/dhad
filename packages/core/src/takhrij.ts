// «الرواية في كتب أخرى» (takhrij): the program pairs a narration with narrations of the other collections whose
// text (matn) shares most of its words. The agent reads each pair's chains and says whether both end in the same
// Companion, copying the Companion's name from each chain as it stands. No grading, ever: the result only says
// where else the narration is found, through the same Companion.

import { tellFaults } from "./faults.ts";
import { matchKey } from "./normalize.ts";
import { findQuote } from "./across.ts";

export const TAKHRIJ_CHECKER_VERSION = "takhrij-0.4.0"; // 0.4.0: «سعدا» is «سعد», a man named two ways ("two_names"), every fault at once; 0.3.0: one name shorter than the other (زيد بن خالد، زيد بن خالد الجهني)
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: TAKHRIJ_CHECKER_VERSION });

export interface TakhrijNarration { id: string; isnad: string; matn: string }
export interface TakhrijTask { id: string; section: "takhrij"; unit: TakhrijNarration; candidates: (TakhrijNarration & { share: number })[] }

/** A Companion's name folded for comparing: honorifics out, «أبي/أبا» as «أبو», «بن» and «ابن» alike. */
export const companionKey = (s: string) => matchKey(String(s))
  .replace(/ ?رضي الله (تعالي )?(عنه|عنها|عنهما|عنهم)/g, "")
  .split(" ").map((w) => w.replace(/^(ابي|ابا)$/, "ابو").replace(/^ابن$/, "بن").replace(/^و?عن$/, "")).filter(Boolean).join(" ");

const sameCompanion = (a: string, b: string) => {
  // «أن سعدًا قال»: the alif of the accusative is no letter of the name.
  const bare = (s: string) => companionKey(s).split(" ").map((w) => (w.length > 3 ? w.replace(/ا$/, "") : w)).join(" ");
  const x = bare(a), y = bare(b);
  if (!x || !y) return false;
  if (x === y || x.endsWith(" " + y) || y.endsWith(" " + x)) return true;
  // «زيد بن خالد» and «زيد بن خالد الجهني», «علي» and «علي بن أبي طالب», «عائشة» and «عائشة أم المؤمنين»: one is the
  // opening of the other. «عبد الله» alone is many men, so there the reader must say no.
  const opens = (s: string, l: string) => l.startsWith(s + " ") && !/^(عبد( \S+)?|ابو|ام|بن)( بن)?$/.test(s);
  if (opens(x, y) || opens(y, x)) return true;
  // «ابن عمر» and «عبد الله بن عمر»: the same last two words.
  const tail = (s: string) => s.split(" ").slice(-2).join(" ");
  return x.split(" ").length >= 2 && y.split(" ").length >= 2 && tail(x) === tail(y);
};

/** «عمرو بن سلمة عن أبيه»: the chain names him by his kin, and only a reader can say who he is. */
const KIN = /^و?(ابيه|ابيها|ابي|جده|جدها|امه|امها|عمه|عمته|خاله|خالته|اخيه|ابيهما)$/;
/** In the second half of the chain: the Companion stands at its end (a chain with «ح» has several ends). */
const inChain = (isnad: string, name: string) => {
  const q = findQuote(isnad, name, isnad.length);
  return q && q.end >= isnad.length * 0.35 ? q : null;
};

export function checkTakhrij(task: TakhrijTask, sub: any) {
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.links)) return reject('Send { task, links: [{ id, same, ours, theirs }] }, one for each candidate.');
  const out: any[] = [], seen = new Set<string>(), faults: string[] = [];
  for (const a of sub.links) {
    const c = task.candidates.find((x) => x.id === String(a?.id));
    if (!c) { faults.push(`«${a?.id}» is not one of this task's candidates`); continue; }
    if (seen.has(c.id)) { faults.push(`${c.id} is answered twice`); continue; }
    seen.add(c.id);
    if (typeof a.same !== "boolean") { faults.push(`${c.id}: say "same": true or false`); continue; }
    const n = (s: unknown) => matchKey(String(s ?? "")).split(" ").filter(Boolean).length;
    if (n(a.ours) < 1 || n(a.ours) > 8 || n(a.theirs) < 1 || n(a.theirs) > 8) { faults.push(`${c.id}: "ours" and "theirs" are the Companion's name as each chain gives it (1 to 8 words)`); continue; }
    const qo = inChain(task.unit.isnad, a.ours), qt = inChain(c.isnad, a.theirs);
    if (!qo) { faults.push(`${c.id}: "ours" is not word for word near the end of this narration's chain`); continue; }
    if (!qt) { faults.push(`${c.id}: "theirs" is not word for word near the end of ${c.id}'s chain`); continue; }
    // «أبو هريرة» and «عبد الرحمن بن صخر»: one man under two names is the reader's to say, and a second reader's to confirm.
    if (a.same && a.two_names !== true && !KIN.test(companionKey(a.ours)) && !KIN.test(companionKey(a.theirs)) && !sameCompanion(a.ours, a.theirs)) { faults.push(`${c.id}: «${a.ours}» and «${a.theirs}» are not one name; if you are sure they are one man named two ways, add "two_names": true, and if not, say "same": false`); continue; }
    out.push({ id: c.id, ref: c.id, same: a.same, ours: task.unit.isnad.slice(qo.start, qo.end), theirs: c.isnad.slice(qt.start, qt.end), share: c.share, ...(a.same && a.two_names === true && !sameCompanion(a.ours, a.theirs) ? { two_names: true } : {}) });
  }
  if (faults.length) return reject(tellFaults(faults));
  const missing = task.candidates.filter((c) => !seen.has(c.id)).map((c) => c.id);
  if (missing.length) return reject(`answer every candidate; missing: ${missing.join(", ")}`);
  return { verdict: "ACCEPTED" as const, checker: TAKHRIJ_CHECKER_VERSION, output: { unit: task.unit.id, links: out } };
}
