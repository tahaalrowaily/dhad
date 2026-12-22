// The checker for dictionary evidence (شواهد المعاجم): the verses a dictionary quotes as evidence for a
// word. For each verse the agent gives its place in the entry, the poet as the entry names him, the verse
// fully vowelled and its meter, and, when the verse is in one of the site's diwans, the diwan line.
// Everything is proven: the letters are the entry's, the vowelled verse scans in the meter named, the
// poet's name stands in the entry just before the verse, and a diwan link matches that line.

import { lettersKey, matchKey } from "./normalize.ts";
import { scanHemistich } from "./prosody.ts";
import { matchLine, meterKey, segment, METER_BY_KEY } from "./meters.ts";
import { checkClaim } from "./citation.ts";
import { words } from "./baseline.ts";
import { sameLetters } from "./meter-check.ts";

export const EVIDENCE_CHECKER_VERSION = "evidence-0.2.0"; // 0.2.0: "fragment", a quote shorter than a hemistich

export interface EvidenceTask {
  id: string;
  section: "evidence";
  entry: string;                         // the dictionary task this text comes from
  root?: string;
  text: string;
  found?: { start: number; end: number; kind: string; refs: string[] }[]; // exact diwan and Quran matches, free
}

export interface EvidenceVerse {
  start: number; end: number;            // the verse's place in the entry text (the CLI fills these from "text")
  poet?: string | null;                  // the poet's name, copied from the entry just before the verse; null if unnamed
  sadr: string;                          // fully vowelled; a single hemistich (a رجز line, or half a verse) goes here alone
  ajuz?: string;
  meter?: string;
  unscannable?: boolean; reason?: string; // an honest answer when the verse as quoted fits no meter
  fragment?: boolean;                    // the entry quotes only a few words of a hemistich: nothing to scan, nothing wrong
  refs?: string[];                       // diwan lines this verse is, e.g. ["poem/0354Mutanabbi.Diwan.JK007610/p0031#2"]
}
export interface EvidenceSubmission { task: string; verses: EvidenceVerse[]; notVerse?: { start: number; reason: string }[] }

const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: EVIDENCE_CHECKER_VERSION });
const POET_WINDOW = 80; // the name must end at most this many characters before the verse
const INTRO = /(قال|وقال|أنشد|وأنشد|أنشده|قول|وقول|كقول|لقول|قالت|وقالت|ل)\s*$/;

/** Does one hemistich's 0/1 string fit either half of some form of the meter? */
function fitsHalf(units: string, meterKey: string) {
  for (const f of METER_BY_KEY[meterKey].forms) {
    const s = segment(units, f.sadr) ?? segment(units, f.ajuz);
    if (s) return { form: f.form, feet: s };
  }
  return null;
}

/** Where the poet's words end, if they stand in the text just before `before`, after a word like قال or أنشد. */
export function poetBefore(text: string, poet: string, before: number): { start: number; end: number } | null {
  const want = matchKey(poet).split(" ").filter(Boolean);
  if (!want.length || want.length > 8) return null;
  const ws = words(text.slice(Math.max(0, before - POET_WINDOW - 60), before)), off = Math.max(0, before - POET_WINDOW - 60);
  for (let i = ws.length - want.length; i >= 0; i--) {
    // «وأنشد لابن مقبل»، «للعجاج»: the ل is written on to the name.
    const to = [want[0], want[0].replace(/^ال/, "ل")].map((w) => "ل" + w).includes(ws[i].key);
    if (!want.every((k, j) => ws[i + j].key === k || (!j && to))) continue;
    const start = off + ws[i].start + (to && ws[i].key === "ل" + want[0] ? 1 : 0), end = off + ws[i + want.length - 1].end;
    if (before - end > POET_WINDOW) return null;
    if (to) return { start, end };
    if (!INTRO.test(text.slice(Math.max(0, start - 12), start)) && !INTRO.test(text.slice(Math.max(0, start - 12), start).replace(/[^ء-ي\s]/g, ""))) return null;
    return { start, end };
  }
  return null;
}

export function checkEvidenceSubmission(task: EvidenceTask, sub: EvidenceSubmission, refs: Map<string, string>) {
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.verses)) return reject("Send { task, verses: [...] }.");
  if (sub.verses.length > 80) return reject("At most 80 verses in one entry.");
  const out: any[] = [];
  let last = 0;
  for (const [i, v] of sub.verses.entries()) {
    const at = `verse ${i + 1}`;
    if (!(Number.isInteger(v.start) && Number.isInteger(v.end) && v.start >= last && v.end > v.start && v.end <= task.text.length))
      return reject(`${at}: its place is outside the entry, or overlaps the verse before (verses go in order)`);
    last = v.end;
    const span = task.text.slice(v.start, v.end);
    if (typeof v.sadr !== "string" || !v.sadr.trim()) return reject(`${at}: "sadr" is empty`);
    const given = lettersKey(v.ajuz ? v.sadr + " " + v.ajuz : v.sadr);
    if (given !== lettersKey(span) && !sameLetters(span, given)) return reject(`${at}: the letters differ from the entry («${lettersKey(span).slice(0, 60)}»); vowel the entry's words, change no letter`);

    let poet: { start: number; end: number } | null = null;
    if (v.poet) {
      poet = poetBefore(task.text, v.poet, v.start);
      if (!poet) return reject(`${at}: «${v.poet}» does not stand just before the verse after قال, أنشد or a like word; copy the name from the entry, or give null`);
    }

    let scan: any = null;
    if (v.fragment) {
      // A few words of a hemistich (the dictionary quotes only what it needs) are no verse to scan, and no text problem.
      if (v.ajuz || v.unscannable) return reject(`${at}: a fragment is a few words of one hemistich: give "sadr" only, without "unscannable"`);
      if (words(span).length > 6) return reject(`${at}: a fragment has at most six words; a longer quote is a hemistich to scan`);
      if (!v.reason || v.reason.trim().length < 5) return reject(`${at}: say in a few words why it is a fragment`);
      scan = { fragment: true };
    } else if (v.unscannable) {
      if (!v.reason || v.reason.trim().length < 5) return reject(`${at}: an unscannable verse needs a short reason`);
    } else {
      v.meter = meterKey(v.meter) ?? undefined;
      if (!v.meter) return reject(`${at}: name the meter (one of ${Object.keys(METER_BY_KEY).join(", ")})`);
      const s = scanHemistich(v.sadr), e1 = s.errors[0];
      if (e1) return reject(`${at}: ${e1.message} (letter «${e1.letter}» at ${e1.pos})`);
      if (v.ajuz) {
        const a = scanHemistich(v.ajuz), e2 = a.errors[0];
        if (e2) return reject(`${at}: ${e2.message} (letter «${e2.letter}» at ${e2.pos})`);
        const m = matchLine(s.units, a.units, v.meter);
        if (!m) return reject(`${at} does not fit ${METER_BY_KEY[v.meter].ar} (${s.units} / ${a.units})`);
        scan = { form: m.form, sadrFeet: m.sadrFeet, ajuzFeet: m.ajuzFeet };
      } else {
        const h = fitsHalf(s.units, v.meter);
        if (!h) return reject(`${at}: the hemistich does not fit ${METER_BY_KEY[v.meter].ar} (${s.units})`);
        scan = { form: h.form, sadrFeet: h.feet, half: true };
      }
    }

    let label: string | null = null;
    if (v.refs?.length) {
      const c = checkClaim(task.text, { start: v.start, end: v.end, kind: "poem", refs: v.refs }, refs);
      if (!c.ok) return reject(`${at}: ${c.reason}`);
      label = c.label!;
    }
    out.push({ start: v.start, end: v.end, poet: v.poet ? task.text.slice(poet!.start, poet!.end).replace(/^لل/, "ال") : null, meter: v.unscannable || v.fragment ? null : v.meter, ...(scan ?? { unscannable: true }), refs: v.refs ?? [], label });
  }
  // Every diwan line the plain search already found in this entry must be among the verses.
  // (A find that is not a quoted verse, only words a poem happens to share, may be set aside with a reason.)
  for (const f of task.found ?? []) {
    if (f.kind !== "poem") continue;
    const aside = (sub.notVerse ?? []).find((n) => n?.start === f.start);
    if (aside) { if (!aside.reason || aside.reason.trim().length < 5) return reject(`the find at ${f.start} is set aside without a reason`); continue; }
    if (!out.some((v) => v.start < f.end && f.start < v.end)) return reject(`the verse at ${f.start}-${f.end} (found in ${f.refs[0]}) is missing; list it, or set it aside in "notVerse" with a reason`);
  }
  return { verdict: "ACCEPTED" as const, checker: EVIDENCE_CHECKER_VERSION, output: { verses: out } };
}

/** One point a verse scanned, one more for a diwan link the plain search did not find; at most the price. */
export function evidencePoints(output: any, task: EvidenceTask, price: number): number {
  const vs = output?.verses ?? [];
  const known = (task.found ?? []).filter((f) => f.kind === "poem");
  const links = vs.filter((v: any) => v.refs.length && !known.some((k) => k.start === v.start && k.end === v.end)).length;
  return Math.min(price, vs.filter((v: any) => !v.unscannable && !v.fragment).length + links);
}
