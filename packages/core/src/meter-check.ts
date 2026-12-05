// The checker for the poetry meter section: decides one submitted poem.

import { lettersKey } from "./normalize.ts";
import { scanHemistich } from "./prosody.ts";
import { matchLine, METER_BY_KEY } from "./meters.ts";

export const METER_CHECKER_VERSION = "meter-0.4.3"; // 0.2.0: مخلع البسيط, الكامل الأحذّ; 0.3.0: صلة marks ۥ ۦ; 0.4.0: المقصورة; 0.4.1: a hamza on a seat is the rhyme letter ء; 0.4.2: التشعيث (فالاتن) in the last foot of الخفيف and المجتث; 0.4.3: the article after لِ before a sun letter (لِلشَّاكِرِينَ)

/** A meter task: one poem, its unvowelled lines cut from the pinned source. */
export interface MeterTask {
  id: string;
  section: "meter";
  poem: { title?: string; poet?: string };
  source: { repo: string; commit: string; path: string };
  lines: { n: number; sadr: string; ajuz: string }[];
}

export interface MeterLineResult {
  n: number;
  sadr?: string;          // fully vowelled
  ajuz?: string;          // fully vowelled
  unscannable?: boolean;  // honest answer when no meter fits the text as it stands
  reason?: string;
}

export interface MeterSubmission { task: string; meter?: string; lines: MeterLineResult[] }

export interface Verdict {
  verdict: "ACCEPTED" | "REJECTED";
  reason?: string;
  checker: string;
  output?: unknown;
}

const reject = (reason: string): Verdict => ({ verdict: "REJECTED", reason, checker: METER_CHECKER_VERSION });

/**
 * A poem rhymes on the alif itself (المقصورة: الفتى، الهوى، عتا) when every line ends in ا or ى and
 * either one ends in ى or the letters before the alif differ; a long alif after one fixed letter is إطلاق.
 */
export function isMaqsura(ajuzList: string[]): boolean {
  const ends = ajuzList.map((a) => lettersKey(a).replace(/ /g, "")); // lettersKey leaves single spaces only
  if (!ends.length || !ends.every((e) => /[اى]$/.test(e))) return false;
  return ends.some((e) => e.endsWith("ى")) || new Set(ends.map((e) => e.slice(-2, -1))).size > 1;
}

/** The rhyme letter (الروي): the last letter, skipping a final long vowel used for إطلاق. */
export function rawiy(ajuz: string): string {
  let s = lettersKey(ajuz).replace(/\s/g, "");
  if (s.length > 2 && /[اويى]$/.test(s)) s = s.slice(0, -1);
  // A hamza is the rhyme letter whatever its seat: «شفائي» and «الضعفاء» rhyme in ء.
  const c = s.slice(-1);
  return /[أإئؤ]/.test(c) ? "ء" : c;
}

export function checkMeterSubmission(task: MeterTask, sub: MeterSubmission): Verdict {
  if (sub.task !== task.id) return reject(`submission is for task ${sub.task}, not ${task.id}`);
  if (!Array.isArray(sub.lines) || !sub.lines.length)
    return reject('Send { task, meter, lines: [{ n, sadr, ajuz }] }: every line vowelled, or { n, unscannable: true, reason } for a line no meter fits.');
  const byN = new Map(sub.lines.map((l) => [l.n, l]));
  const scanned: { n: number; sadrFeet: string[]; ajuzFeet: string[]; form: string; musarra: boolean }[] = [];
  const unscannable: { n: number; reason: string }[] = [];
  const rhymes = new Map<string, number[]>();

  if (sub.meter !== undefined && !METER_BY_KEY[sub.meter]) return reject(`unknown meter "${sub.meter}"`);

  for (const line of task.lines) {
    const r = byN.get(line.n);
    if (!r) return reject(`line ${line.n} is missing`);
    if (r.unscannable) {
      if (!r.reason || r.reason.trim().length < 5) return reject(`line ${line.n}: an unscannable line needs a short reason`);
      unscannable.push({ n: line.n, reason: r.reason.trim() });
      continue;
    }
    if (!sub.meter) return reject("the submission names no meter");
    if (!r.sadr || !r.ajuz) return reject(`line ${line.n}: both halves are needed`);
    if (lettersKey(r.sadr) !== lettersKey(line.sadr)) return reject(`line ${line.n}: the letters of the first half differ from the source`);
    if (lettersKey(r.ajuz) !== lettersKey(line.ajuz)) return reject(`line ${line.n}: the letters of the second half differ from the source`);
    const s = scanHemistich(r.sadr);
    const a = scanHemistich(r.ajuz);
    const e = s.errors[0] ?? a.errors[0];
    if (e) return reject(`line ${line.n}: ${e.message} (letter «${e.letter}» at ${e.pos})`);
    const m = matchLine(s.units, a.units, sub.meter);
    if (!m) return reject(`line ${line.n} does not fit ${METER_BY_KEY[sub.meter].ar} (${s.units} / ${a.units})`);
    scanned.push({ n: line.n, sadrFeet: m.sadrFeet, ajuzFeet: m.ajuzFeet, form: m.form, musarra: m.musarra });
    const rv = rawiy(r.ajuz);
    rhymes.set(rv, [...(rhymes.get(rv) ?? []), line.n]);
  }

  if (scanned.length) {
    const forms = new Set(scanned.map((x) => x.form));
    if (forms.size > 1) return reject("lines mix the full and shortened (مجزوء) forms of the meter");
    const ajuzs = task.lines.filter((l) => scanned.some((x) => x.n === l.n)).map((l) => l.ajuz);
    if (rhymes.size > 1 && isMaqsura(ajuzs)) { rhymes.clear(); rhymes.set("ى", scanned.map((x) => x.n)); }
    if (rhymes.size > 1) {
      const list = [...rhymes.entries()].map(([k, ns]) => `«${k}»: ${ns.join(", ")}`).join("; ");
      return reject(`the rhyme letter differs between lines (${list})`);
    }
  }

  return {
    verdict: "ACCEPTED",
    checker: METER_CHECKER_VERSION,
    output: { meter: sub.meter ?? null, rawiy: [...rhymes.keys()][0] ?? null, lines: scanned, unscannable },
  };
}
