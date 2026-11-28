// A reader for al-Qamus al-Muhit. Its entries are not marked with their roots: the chapter (باب) gives
// a root's last letter and the section (فصل) its first, and each paragraph opens with the headword.
// The middle letters are read off the headword; a paragraph whose headword does not fit its chapter
// and section continues the entry before it.

import { matchKey } from "../packages/core/src/index.ts";
import type { Entry } from "./dictionary-tasks.ts";

const NAMES: Record<string, string> = {
  "الهمزة": "ء", "الألف": "ء", "الباء": "ب", "التاء": "ت", "الثاء": "ث", "الجيم": "ج", "الحاء": "ح", "الخاء": "خ",
  "الدال": "د", "الذال": "ذ", "الراء": "ر", "الزاي": "ز", "الزاء": "ز", "السين": "س", "الشين": "ش", "الصاد": "ص",
  "الضاد": "ض", "الطاء": "ط", "الظاء": "ظ", "العين": "ع", "الغين": "غ", "الفاء": "ف", "القاف": "ق", "الكاف": "ك",
  "اللام": "ل", "الميم": "م", "النون": "ن", "الهاء": "ه", "الواو": "و", "الياء": "ي",
};
const HAMZA = /[ءأإآؤئ]/g;
/** Letters compared loosely: every hamza is one letter; in the last chapter و and ي share a place. */
// Hamza is made one letter before matchKey, which would otherwise turn أ into a plain ا and lose it.
export const fold = (s: string) => matchKey(s.replace(/آ/g, "ءا").replace(HAMZA, "ء")).replace(/ /g, "");
const same = (a: string, b: string[]) => b.includes(a) || (a === "ا" && b.includes("ء")) || (a === "ى" && b.includes("ي"));

/**
 * The root a headword gives in a chapter (last letters) and a section (first letter), or null when it
 * does not fit there. Prefixes (the article, a verb's or noun's added letters) come before the first
 * letter; long vowels between the radicals are dropped unless a radical is needed.
 */
export function qamusRoot(word: string, first: string, last: string[], context = ""): string | null {
  let w = fold(word);
  if (w.startsWith("ال") && w.length > 3) w = w.slice(2);
  const i = [...w].findIndex((c) => same(c, [first]));
  if (i < 0 || i > 2) return null;
  let j = -1;
  for (let k = w.length - 1; k > i; k--) if (same(w[k], last)) { j = k; break; }
  if (j < 0) {
    // A doubled root written once: «دب» in باب الباء فصل الدال is د ب ب.
    if (w.length - i === 2 && same(w[i + 1], last)) return w[i] + w[i + 1] + w[i + 1];
    return null;
  }
  const mid = w.slice(i + 1, j);
  let core = mid.replace(/[اوي](?=.)/g, (m, at) => (at === 0 && mid.length === 1 ? m : "")).replace(/[اوي]$/, "");
  if (!core && mid) {
    // A hollow root («شاد»): the ا stands for و or ي. The rest of the line usually shows which
    // («شاد الحائط يشيده»); with no sign, و.
    if (mid[0] === "ا") {
      const ctx = fold(context), f = w[i], l = w[j];
      const y = ctx.indexOf(f + "ي" + l), v = ctx.indexOf(f + "و" + l);
      core = y >= 0 && (v < 0 || y < v) ? "ي" : "و";
    } else core = mid[0];
  }
  const root = w[i] + core + w[j];
  if (root.length === 2) return root + root[1];
  return root.length >= 3 && root.length <= 5 ? root : null;
}

/** The entries of al-Qamus, each with the root read off its headword. */
export function findQamusEntries(text: string): Entry[] {
  const head = text.indexOf("#META#Header#End#");
  const from = head >= 0 ? text.indexOf("\n", head) + 1 : 0;
  const out: Entry[] = [];
  let last: string[] | null = null, first: string | null = null, cur: Entry | null = null;
  const close = (at: number) => { if (cur) { cur.end = at; out.push(cur); cur = null; } };
  const re = /^# (.*)$/gm;
  re.lastIndex = from;
  for (let m; (m = re.exec(text)); ) {
    const line = m[1].replace(/PageV\d+P\d+/g, "").replace(/^\|\s*/, "").trim();
    const bab = /^باب (ال\S+)(?: و(ال\S+))?\s*$/.exec(line);
    if (bab) { close(m.index); last = [NAMES[bab[1]], NAMES[bab[2] ?? ""]].filter(Boolean); first = null; continue; }
    const fasl = /^فصل (ال\S+)\s*$/.exec(line);
    if (fasl) { close(m.index); first = NAMES[fasl[1]] ?? null; continue; }
    if (!last || !first) continue;
    const word = (line.match(/[ء-ي]+/) ?? [""])[0];
    const root = word ? qamusRoot(word, first, last, line.slice(0, 200)) : null;
    if (root && (!cur || root !== cur.root)) { close(m.index); cur = { root, start: m.index, end: m.index }; }
    // Otherwise the paragraph continues the current entry.
  }
  close(text.length);
  return out;
}
