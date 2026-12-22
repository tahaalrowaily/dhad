// Dictionaries as data: an entry of a classical dictionary, cut from a pinned OpenITI file, is split by
// an agent into typed pieces (headword, sense, verse, Quran…). The checker proves the split is lossless
// (the pieces rebuild the entry exactly), that headwords belong to the root, and that Quran and verse
// pieces match their references. Where one sense ends and the next begins is a judgement: two owners
// do each entry blind, and the site shows whether they agree.

import { tellFaults } from "./faults.ts";
import { matchKey, wordCount, stripMarks } from "./normalize.ts";
import { checkClaim } from "./citation.ts";

export const DICTIONARY_CHECKER_VERSION = "dictionary-0.2.0";

export const SEGMENT_TYPES = ["headword", "sense", "form", "example", "verse", "quran", "hadith", "authority", "see", "text"] as const;
export type SegmentType = (typeof SEGMENT_TYPES)[number];

export interface Segment { type: SegmentType; text: string; ref?: string }
export interface DictionaryTask { id: string; root: string; text: string; see?: boolean }
export interface DictionarySubmission { task: string; segments: Segment[] }

/**
 * The text of an entry as agents and readers see it: OpenITI's page and milestone markers removed,
 * continuation lines joined, paragraphs kept as line breaks. The same function is used everywhere,
 * so anyone can rebuild the text from the pinned file and the offsets.
 */
export function entryText(raw: string): string {
  return raw
    .replace(/PageV\d+P\d+/g, " ")
    .replace(/\bms\d+\b/g, " ")
    .replace(/\n~~/g, " ")
    .replace(/(^|\n)#+ ?/g, "\n")
    .split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).filter(Boolean).join("\n");
}

const WS = (s: string) => s.replace(/\s+/g, " ").trim();
const WEAK = /[اويىءأإآؤئة]/g;

/**
 * Does a word carry the root? Its strong letters must appear in order in the word. Weak letters and
 * hamza change shape or drop out in derivation, so they are not required.
 */
export function carriesRoot(word: string, root: string): boolean {
  // A doubled root's repeated letter may be written once (حبب in حبيك، مدد in مدّ).
  const strong = [...matchKey(root).replace(/ /g, "").replace(WEAK, "").replace(/(.)\1+/g, "$1")];
  const w = matchKey(word).replace(/ /g, "");
  let i = 0;
  for (const ch of w) if (ch === strong[i] || (i === strong.length - 1 && strong[i] === "ه" && HAMZA_FOR_HA.test(ch))) i++;
  return i === strong.length;
}

// A root's final ha may be written as a hamza: ماء from موه («والهمزة فيه مبدلة من الهاء في موضع اللام
// وأصله موه», Mukhtar al-Sihah, root موه), شاء (the plural of شاة) from شوه. Checker report 4.
const HAMZA_FOR_HA = /[ءؤئ]/;

export interface EntryVerdict { verdict: "ACCEPTED" | "REJECTED"; reason?: string; checker: string; output?: { counts: Record<string, number>; shape: string } }

/**
 * Checks a split entry. `refs` holds the reference texts the pieces name (Quran verses, poem lines).
 */
export function checkEntrySubmission(task: DictionaryTask, sub: DictionarySubmission, refs: Map<string, string>): EntryVerdict {
  const no = (reason: string): EntryVerdict => ({ verdict: "REJECTED", reason, checker: DICTIONARY_CHECKER_VERSION });
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}`);
  if (!Array.isArray(sub.segments) || !sub.segments.length) return no("segments must be a non-empty list");
  for (const [i, s] of sub.segments.entries()) {
    if (!SEGMENT_TYPES.includes(s?.type as SegmentType)) return no(`segment ${i + 1}: type must be one of ${SEGMENT_TYPES.join(", ")}`);
    if (typeof s.text !== "string" || !WS(s.text)) return no(`segment ${i + 1}: empty text`);
  }
  // Lossless: the pieces, in order, are the entry. Only the spaces between them may differ.
  const rebuilt = WS(sub.segments.map((s) => s.text).join(" ")), want = WS(task.text);
  if (rebuilt !== want) {
    let k = 0;
    while (k < rebuilt.length && rebuilt[k] === want[k]) k++;
    return no(`the segments do not rebuild the entry: they differ at character ${k} («${want.slice(Math.max(0, k - 15), k + 15)}»)`);
  }
  const faults: string[] = [];
  /** An entry's headword that carries the root; al-Qamus then heads a sense by what the verb is said of («و الزند: …»). */
  const headed = sub.segments.some((s) => s.type === "headword" && WS(s.text).split(" ").some((w) => carriesRoot(w, task.root)));
  for (const [i, s] of sub.segments.entries()) {
    const at = `segment ${i + 1} (${s.type})`;
    if (s.type === "headword") {
      const ws = WS(s.text).split(" ");
      if (ws.filter((w) => /[ء-ي]/.test(w)).length > 6) { faults.push(`${at}: a headword is at most six words; what explains it is a piece of its own`); continue; }
      // The root itself may be written as spaced letters («أ ب د»), as al-Razi heads his entries.
      const spaced = ws.length > 1 && ws.every((w) => matchKey(w).length === 1) && carriesRoot(ws.join(""), task.root);
      if (!spaced && !ws.some((w) => carriesRoot(w, task.root)) && !(headed && /^و(\s|[ء-ي])/.test(stripMarks(WS(s.text))))) { faults.push(`${at}: «${WS(s.text)}» does not carry the root ${task.root}`); continue; }
    }
    if (s.type === "quran") {
      if (!s.ref?.startsWith("quran/")) { faults.push(`${at}: give the verse, ref "quran/<sura>:<aya>"`); continue; }
      const r = checkClaim(s.text, { start: 0, end: s.text.length, kind: "quran", refs: [s.ref] }, refs);
      if (!r.ok) { faults.push(`${at}: ${r.reason}`); continue; }
    }
    if (s.type === "verse" && s.ref) {
      if (!s.ref.startsWith("poem/")) { faults.push(`${at}: a verse ref is "poem/…#n"`); continue; }
      const r = checkClaim(s.text, { start: 0, end: s.text.length, kind: "poem", refs: [s.ref] }, refs);
      if (!r.ok) { faults.push(`${at}: ${r.reason}`); continue; }
    }
    if (s.type === "verse" && wordCount(matchKey(s.text)) < 3) { faults.push(`${at}: a verse piece has at least three words`); continue; }
  }
  if (faults.length) return no(tellFaults(faults));
  // «جمع ظلة» alone explains its word: a form then does for the sense.
  if (!task.see && !sub.segments.some((s) => s.type === "sense" || s.type === "form")) return no("an entry needs at least one sense, or a form where all it says is the word's plural or its like");
  const counts: Record<string, number> = {};
  for (const s of sub.segments) counts[s.type] = (counts[s.type] ?? 0) + 1;
  return { verdict: "ACCEPTED", checker: DICTIONARY_CHECKER_VERSION, output: { counts, shape: entryShape(sub.segments) } };
}

/**
 * A fingerprint of a split: each piece's type and where it starts, in words. Two owners whose splits
 * have the same shape agree on the structure of the entry.
 */
export function entryShape(segments: Segment[]): string {
  let at = 0;
  return segments.map((s) => { const here = `${s.type}@${at}`; at += WS(s.text).split(" ").length; return here; }).join(",");
}
