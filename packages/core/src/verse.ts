// Verses inside books (أبيات الكتب): the lines a prose book quotes, vowelled as that book's edition has them and
// scanned. A run of verses can join two poems the author quoted one after the other, so each line is checked on
// its own by the meter checker and may name its own meter. A line where «...» turns out to be an ellipsis in prose
// is answered "not a verse"; a real verse the edition has garbled is "unscannable"; both with a reason.

import { checkMeterSubmission, rawiy, type MeterTask } from "./meter-check.ts";
import { meterKey } from "./meters.ts";
import { tellFaults } from "./faults.ts";

export const VERSE_CHECKER_VERSION = "verse-0.3.0"; // 0.3.0: every fault at once, a half that stops on a doubled letter; 0.2.1: a final ya after fatha reads as the alif maqsura (meter-0.8.1); 0.2.0: the meter checker's licences (meter-0.8.0), نقل الحركة in the Alfiyya

export interface VerseLine { n: number; sadr: string; ajuz: string; at: [number, number] }
export interface VerseTask { id: string; section: "verse"; part: string; lines: VerseLine[]; meter_hint?: string }
export interface VerseAnswer { n: number; sadr?: string; ajuz?: string; meter?: string; unscannable?: boolean; not_verse?: boolean; reason?: string }
export interface VerseSubmission { task: string; meter?: string; lines: VerseAnswer[] }

const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: VERSE_CHECKER_VERSION });

export function checkVerseSubmission(task: VerseTask, sub: VerseSubmission) {
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.lines) || !sub.lines.length)
    return reject('Send { task, meter?, lines: [{ n, sadr, ajuz, meter? }] }: every line vowelled (a line may name its own meter), or { n, not_verse: true, reason } for prose, or { n, unscannable: true, reason } for a verse no meter fits as written.');
  const byN = new Map(sub.lines.map((l) => [l.n, l]));
  const lines: { n: number; meter: string; form: string; sadrFeet: string[]; ajuzFeet: string[]; musarra: boolean; rawiy: string }[] = [];
  const unscannable: { n: number; reason: string }[] = [], notVerse: { n: number; reason: string }[] = [], faults: string[] = [];
  for (const line of task.lines) {
    const r = byN.get(line.n);
    if (!r) { faults.push(`line ${line.n} is missing`); continue; }
    if (r.not_verse || r.unscannable) {
      if (!r.reason || r.reason.trim().length < 5) { faults.push(`line ${line.n}: say in a few words why it is ${r.not_verse ? "not a verse" : "unscannable"}`); continue; }
      (r.not_verse ? notVerse : unscannable).push({ n: line.n, reason: r.reason.trim() });
      continue;
    }
    const named = r.meter ?? sub.meter, meter = named ? meterKey(named) ?? named : named;
    if (!meter) { faults.push(`line ${line.n} names no meter (give "meter" on the line or on the submission)`); continue; }
    // The meter checker on this one line: the letters as in the book, and the line scanned in the meter named.
    const v = checkMeterSubmission({ id: task.id, lines: [{ n: line.n, sadr: line.sadr, ajuz: line.ajuz }] } as MeterTask, { task: task.id, meter, lines: [{ n: line.n, sadr: r.sadr!, ajuz: r.ajuz! }] } as any);
    if (v.verdict !== "ACCEPTED") { faults.push(v.reason!); continue; }
    const s = (v.output as any).lines[0];
    lines.push({ n: line.n, meter, form: s.form, sadrFeet: s.sadrFeet, ajuzFeet: s.ajuzFeet, musarra: s.musarra, rawiy: rawiy(r.ajuz!) });
  }
  if (faults.length) return reject(tellFaults(faults));
  return { verdict: "ACCEPTED" as const, checker: VERSE_CHECKER_VERSION, output: { lines, unscannable, not_verse: notVerse } };
}

/** Points: the task's price for its lines, one for an answer that is all "not a verse". */
export function versePoints(output: { lines: unknown[]; unscannable: unknown[] }, price: number) {
  return output.lines.length + output.unscannable.length ? price : 1;
}

/**
 * The verses of a book part, as runs of lines: a verse is a paragraph («# …», with its «~~» continuations) that
 * holds exactly one separator between two halves («%~%», or « ... » / « … »), each half of 2 to 14 words once page
 * and manuscript marks, brackets, footnote and verse numbers are taken out. Paragraphs that hold only a page mark or a
 * meter's name («(الطويل)») do not break a run; anything else does. Runs are cut at 12 lines. A paragraph inside
 * one of the `skip` ranges (a quotation already tied to a diwan poem) is left out.
 */
export const METER_NAMES = ["الطويل", "المديد", "البسيط", "الوافر", "الكامل", "الهزج", "الرجز", "الرمل", "السريع", "المنسرح", "الخفيف", "المضارع", "المقتضب", "المجتث", "المتقارب", "المتدارك", "الخبب"];
export function verseRuns(text: string, skip: { start: number; end: number }[] = []) {
  const runs: { lines: { sadr: string; ajuz: string; at: [number, number] }[]; meter_hint?: string }[] = [];
  let cur: (typeof runs)[number] | null = null, hint: string | undefined;
  const clean = (s: string) => s.replace(/PageV\d+P\d+|\bms\d+\b/g, " ").replace(/«\d+»/g, " ").replace(/[0-9٠-٩]+/g, " ").replace(/[()]/g, " ").replace(/~~/g, " ").replace(/\s+/g, " ").trim();
  const count = (s: string) => (s.match(/[ء-ي]+/g) ?? []).length;
  const close = () => { if (cur?.lines.length) runs.push(cur); cur = null; };
  // Paragraphs: from a line start «# » to the next «\n#» (a «~~» line continues the paragraph).
  const re = /(^|\n)(#+ ?)([^\n]*(?:\n~~[^\n]*)*)/g;
  for (let m; (m = re.exec(text)); ) {
    const body = m[3], start = m.index + m[1].length + m[2].length, end = start + body.length;
    const flat = clean(body);
    if (/^#{3}/.test(m[2]) || m[2].trim() !== "#") { close(); hint = undefined; continue; } // a heading
    if (!flat) continue; // only a page or manuscript mark
    const mh = /^\(?\s*(\S+)\s*\)?$/.exec(flat.replace(/[()]/g, "").trim());
    if (mh && METER_NAMES.includes(mh[1])) { hint = mh[1]; continue; }
    const seps = [...body.matchAll(/%~%| \.\.\. | … /g)];
    const ok = seps.length === 1 && !skip.some((q) => q.start < end && start < q.end);
    if (!ok) { close(); hint = undefined; continue; }
    const at = seps[0].index!, sadr = clean(body.slice(0, at)), ajuz = clean(body.slice(at + seps[0][0].length));
    if (count(sadr) < 2 || count(sadr) > 14 || count(ajuz) < 2 || count(ajuz) > 14) { close(); hint = undefined; continue; }
    if (cur && cur.lines.length >= 12) close();
    cur ??= { lines: [], ...(hint ? { meter_hint: hint } : {}) };
    cur.lines.push({ sadr, ajuz, at: [start, end] });
  }
  close();
  return runs;
}

/** The verse tasks of one citation part (its id, text and found quotations). */
export function verseTasksOf(part: { id: string; text: string; book?: unknown; source?: unknown; found?: { start: number; end: number; refs?: string[] }[] }) {
  const skip = (part.found ?? []).filter((c) => (c.refs ?? []).some((r) => r.startsWith("poem/")));
  const rest = part.id.replace(/^citation\//, "");
  return verseRuns(part.text, skip).map((r, i) => ({
    id: `verse/${rest}/r${String(i + 1).padStart(3, "0")}`, section: "verse" as const, price: Math.max(2, r.lines.length * 2),
    part: part.id, book: part.book, source: part.source, ...(r.meter_hint ? { meter_hint: r.meter_hint } : {}),
    lines: r.lines.map((l, j) => ({ n: j + 1, ...l })),
  }));
}
