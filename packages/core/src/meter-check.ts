// The checker for the poetry meter section: decides one submitted poem.

import { tellFaults } from "./faults.ts";
import { lettersKey } from "./normalize.ts";
import { scanHemistich } from "./prosody.ts";
import { matchLine, meterKey, METER_BY_KEY } from "./meters.ts";

export const METER_CHECKER_VERSION = "meter-0.10.0"; // 0.10.0: a ya printed without its dots (فى); a poem that changes its rhyme. // 0.9.1: the silent waw of «أولي» and «أولئك»; «والد» after a waw is not the article; a bare alif after the article may carry its hamza too (الاغاريد → الأغاريد); 0.9.0: «أنا» read short (أَنَ) where nothing else fits; a word-opening alif the edition prints bare may carry its hamza (اسخطت → أسخطت), and an edition's «ألناس» be written with the article's wasl; the munsarih may end in مفعولن (القطع); 0.8.1: a final ya after fatha is the alif maqsura printed with its dots (الثأي); 0.8.0: the nun of tanween before a dropped wasl takes a kasra (عَلِيًّا ٱبْنِي); the silent waw of «عمرو»; الخرم at the opening of الطويل والوافر والهزج والمتقارب والمضارع and نقل حركة الهمزة, only where nothing else fits; 0.7.1: «بن» written without its alif between two names (عَمْرُو بْنُ) reads like «ٱبْن»; 0.7.0: a final ة with a vowel rhymes with ت (الحياةِ); the plural «…ُوا» rhymes on the letter before its و; 0.6.0: مجزوء الكامل المرفّل والمذيّل; a final ة rhymes with ه; 0.2.0: مخلع البسيط, الكامل الأحذّ; 0.3.0: صلة marks ۥ ۦ; 0.4.0: المقصورة; 0.4.1: a hamza on a seat is the rhyme letter ء; 0.4.2: التشعيث (فالاتن) in the last foot of الخفيف and المجتث; 0.4.3: the article after لِ before a sun letter (لِلشَّاكِرِينَ); 0.5.0: the mudawwar line (a word split across the halves) is scanned whole, and a line may follow an approved reading of the edition (data/openiti/readings.json)

/** A meter task: one poem, its unvowelled lines cut from the pinned source. */
export interface MeterTask {
  id: string;
  section: "meter";
  poem: { title?: string; poet?: string };
  source: { repo: string; commit: string; path: string };
  lines: { n: number; sadr: string; ajuz: string; readings?: Reading[] }[];
}

/**
 * An approved reading of a line where the edition has a typing slip, with the evidence for it (another
 * edition, the meter and the sense): a vowelled line may follow the edition's letters or the reading's.
 */
export interface Reading { n: number; sadr?: string; ajuz?: string; edition?: string; why: string; issue?: number }

/** The task with each line's approved readings attached (readings: task id → its readings). */
export function withReadings<T extends { id: string; lines: { n: number }[] }>(task: T, readings: Record<string, Reading[]>): T {
  const rs = readings[task.id];
  if (!rs?.length) return task;
  return { ...task, lines: task.lines.map((l) => { const mine = rs.filter((r) => r.n === l.n); return mine.length ? { ...l, readings: mine } : l; }) };
}

/**
 * The scan of a line whose halves do not stand alone (التدوير: a word runs from the first half into the
 * second, and the edition cuts it there): the line is scanned whole, and the cut between the halves may fall
 * wherever the meter allows it.
 */
function matchWhole(sadr: string, ajuz: string, meter: string) {
  for (const sep of [" ", ""]) {
    const w = scanHemistich(sadr.trimEnd() + sep + ajuz.trimStart());
    if (w.errors.length) continue;
    for (let k = 1; k < w.units.length; k++) {
      const m = matchLine(w.units.slice(0, k), w.units.slice(k), meter);
      if (m) return m;
    }
  }
  return null;
}

/**
 * The edition's letters, read as its print writes them: a word-opening alif it prints bare may carry the hamza the
 * word has (اسخطت، ارضائه، اني: أسخطت، إرضائه، أني), and a hamza it prints on the article's alif (ألناس، ألصوم) may
 * be written as the wasl it is, and so may a madda on one («لآزدان» for «لازدان»). Two words the print runs together
 * («نبالناكما») may be parted once. Every other letter stays as the edition has it.
 */
export function sameLetters(edition: string, line: string) {
  const a = lettersKey(edition).split(" "), b = lettersKey(line).split(" ");
  if (b.length === a.length + 1) { const k = a.findIndex((x, i) => x !== b[i]); if (k >= 0 && a[k] === b[k] + b[k + 1] && b[k].length > 1 && b[k + 1].length > 1) b.splice(k, 2, a[k]); }
  if (a.length !== b.length) return false;
  return a.every((x, k) => {
    const y = b[k];
    if (x === y) return true;
    if (x.length !== y.length) return false;
    if (x.endsWith("ى") && y === x.slice(0, -1) + "ي") return true; // «فى» for «في», as Egyptian prints write it
    // The word may open with و or ف before the alif.
    for (const at of [0, 1, 2, 3]) {
      if (at === 1 && !(x[1] === "آ" ? "وفبكل" : "وف").includes(x[0])) continue;
      if (at === 2 && !x.startsWith("ال")) continue; // «الاغاريد» for «الأغاريد»
      if (at === 3 && !/^[وفبك]ال/.test(x)) continue;
      if (x.slice(0, at) !== y.slice(0, at) || x.slice(at + 1) !== y.slice(at + 1)) continue;
      const e = x[at], w = y[at];
      if (e === "ا" && (w === "أ" || w === "إ")) return true;
      if (e === "آ" && w === "ا" && at < 2 && x.length - at > 3) return true;
      if ((e === "أ" || e === "إ") && w === "ا" && x[at + 1] === "ل") return true;
    }
    return false;
  });
}

/** Meters whose line may lose its first letter (الخرم: the first moving letter of the opening watad). */
const KHARM = new Set(["tawil", "wafir", "hazaj", "mutaqarib", "mudari"]);

/**
 * The scan with نقل حركة الهمزة at some of the word-opening hamzas that follow a still letter (tried only when the
 * plain scan fits no meter): every choice of those hamzas, a few at most.
 */
function matchNaql(sadr: string, ajuz: string, meter: string) {
  const count = (t: string) => { let k = 0; scanHemistich(t, { naql: (i) => { k = Math.max(k, i + 1); return false; } }); return k; };
  const ks = count(sadr), ka = count(ajuz);
  if (ks + ka === 0 || ks + ka > 8) return null;
  const variants = (t: string, k: number) => Array.from({ length: 1 << k }, (_, mask) => scanHemistich(t, { naql: (i) => ((mask >> i) & 1) === 1 }))
    .filter((x) => !x.errors.length).map((x) => x.units);
  const vs = variants(sadr, ks), va = variants(ajuz, ka);
  for (const x of vs) for (const y of va) { const m = matchLine(x, y, meter); if (m) return m; }
  return null;
}

/** A vowelled line fitted to a meter: as two halves, then whole (التدوير), then by the old licences. */
export function fitLine(sadr: string, ajuz: string, meter: string): { m: NonNullable<ReturnType<typeof matchLine>>; mudawwar?: true; licence?: "kharm" | "naql" | "ana" } | { fault: string } {
  const s = scanHemistich(sadr), a = scanHemistich(ajuz), e = s.errors[0] ?? a.errors[0];
  let m = e ? null : matchLine(s.units, a.units, meter);
  if (m) return { m };
  if ((m = matchWhole(sadr, ajuz, meter))) return { m, mudawwar: true };
  if (e) return { fault: `${e.message} (letter «${e.letter}» at ${e.pos})` };
  // The old licences, only where nothing else fits: الخرم (the line opens one letter short) and نقل الحركة.
  if (KHARM.has(meter) && (m = matchLine("1" + s.units, a.units, meter))) return { m, licence: "kharm" };
  if ((m = matchNaql(sadr, ajuz, meter))) return { m, licence: "naql" };
  // «أنا» read short (أَنَ): its alif is only written, as the poets read it.
  const s2 = scanHemistich(sadr, { ana: true }), a2 = scanHemistich(ajuz, { ana: true });
  if (!s2.errors.length && !a2.errors.length && ((m = matchLine(s2.units, a2.units, meter)) || (KHARM.has(meter) && (m = matchLine("1" + s2.units, a2.units, meter))))) return { m, licence: "ana" };
  return { fault: `does not fit ${METER_BY_KEY[meter].ar} (${s.units} / ${a.units})` };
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

/** The last k letters of a (vowelled) text, last first, each with the marks on it. */
function lastLetters(text: string, k: number): [string, string][] {
  const out: [string, string][] = [];
  let marks = "";
  for (const ch of [...text].reverse()) {
    if (/[ً-ٰٟۥۦ]/.test(ch)) { marks += ch; continue; }
    if (/[ء-يٱ]/.test(ch)) { out.push([ch, marks]); if (out.length === k) break; }
    marks = "";
  }
  return out;
}
const VOWEL = /[ً-ِ]/; // a short vowel or tanwin

/** A final ة carrying a vowel (الحياةِ) is read ت: it rhymes with ت, and with ه only in pause. */
const voicedTa = (ajuz: string) => { const [l] = lastLetters(ajuz, 1); return l?.[0] === "ة" && VOWEL.test(l[1]); };

/** The rhyme letter (الروي): the last letter, skipping a final long vowel used for إطلاق. */
export function rawiy(ajuz: string): string {
  let s = lettersKey(ajuz).replace(/\s/g, "");
  // The plural ending «…ُوا» (وأجلبوا): its و is the long vowel after the rhyme letter and its alif is only
  // written. Vowelled, that is a و with no vowel after a damma; unvowelled, any final «وا».
  const [, w, b] = lastLetters(ajuz, 3);
  const vowelled = /[ً-ْ]/.test(ajuz);
  if (s.length > 3 && s.endsWith("وا") && (!vowelled || (!VOWEL.test(w?.[1] ?? "") && (b?.[1] ?? "").includes("ُ")))) s = s.slice(0, -2);
  else if (s.length > 2 && /[اويى]$/.test(s)) s = s.slice(0, -1);
  // A hamza is the rhyme letter whatever its seat: «شفائي» and «الضعفاء» rhyme in ء.
  const c = s.slice(-1);
  // A final ة is read ه in pause: «منتزعة» rhymes with «تنتزعه».
  return /[أإئؤ]/.test(c) ? "ء" : c === "ة" ? "ه" : c;
}

export function checkMeterSubmission(task: MeterTask, sub: MeterSubmission): Verdict {
  if (sub.task !== task.id) return reject(`submission is for task ${sub.task}, not ${task.id}`);
  if (!Array.isArray(sub.lines) || !sub.lines.length)
    return reject('Send { task, meter, lines: [{ n, sadr, ajuz }] }: every line vowelled, or { n, unscannable: true, reason } for a line no meter fits.');
  const byN = new Map(sub.lines.map((l) => [l.n, l]));
  const scanned: { n: number; sadrFeet: string[]; ajuzFeet: string[]; form: string; musarra: boolean; mudawwar?: boolean; reading?: number; licence?: "kharm" | "naql" }[] = [];
  const unscannable: { n: number; reason: string }[] = [];
  const rhymes = new Map<string, number[]>();
  const voiced: number[] = []; // lines ending in a ة with a vowel on it

  // By its key (khafif) or by its name (الخفيف).
  if (sub.meter != null) {
    const key = meterKey(sub.meter);
    if (!key) return reject(`unknown meter "${sub.meter}": one of ${Object.values(METER_BY_KEY).map((m) => m.ar).join("، ")}`);
    sub = { ...sub, meter: key };
  }

  const faults: string[] = [];
  for (const line of task.lines) {
    const r = byN.get(line.n);
    if (!r) { faults.push(`line ${line.n} is missing`); continue; }
    if (r.unscannable) {
      if (!r.reason || r.reason.trim().length < 5) { faults.push(`line ${line.n}: an unscannable line needs a short reason`); continue; }
      unscannable.push({ n: line.n, reason: r.reason.trim() });
      continue;
    }
    if (!sub.meter) return reject("the submission names no meter");
    if (!r.sadr || !r.ajuz) { faults.push(`line ${line.n}: both halves are needed`); continue; }
    // The edition's letters, or those of an approved reading of the line.
    const texts = [line, ...(line.readings ?? []).map((x) => ({ sadr: x.sadr ?? line.sadr, ajuz: x.ajuz ?? line.ajuz }))];
    const reading = texts.findIndex((t) => sameLetters(t.sadr, r.sadr!) && sameLetters(t.ajuz, r.ajuz!));
    if (reading < 0) {
      faults.push(`line ${line.n}: the letters of the ${texts.some((t) => sameLetters(t.sadr, r.sadr!)) ? "second" : "first"} half differ from the source`);
      continue;
    }
    const fit = fitLine(r.sadr, r.ajuz, sub.meter);
    if ("fault" in fit) { faults.push(`line ${line.n}${fit.fault.startsWith("does not") ? " " : ": "}${fit.fault}`); continue; }
    const { m, mudawwar, licence } = fit;
    scanned.push({ n: line.n, sadrFeet: m.sadrFeet, ajuzFeet: m.ajuzFeet, form: m.form, musarra: m.musarra, ...(mudawwar ? { mudawwar } : {}), ...(reading ? { reading } : {}), ...(licence ? { licence } : {}) });
    const rv = rawiy(r.ajuz);
    rhymes.set(rv, [...(rhymes.get(rv) ?? []), line.n]);
    if (voicedTa(r.ajuz)) voiced.push(line.n);
  }
  if (faults.length) return reject(tellFaults(faults));

  if (scanned.length) {
    const forms = new Set(scanned.map((x) => x.form));
    if (forms.size > 1) return reject("lines mix the full and shortened (مجزوء) forms of the meter");
    const ajuzs = task.lines.filter((l) => scanned.some((x) => x.n === l.n)).map((l) => l.ajuz);
    if (rhymes.size > 1 && isMaqsura(ajuzs)) { rhymes.clear(); rhymes.set("ى", scanned.map((x) => x.n)); }
    // A ة with a vowel is read ت (الحياةِ in a poem on ت): such lines join the ت rhyme.
    const ha = rhymes.get("ه");
    if (rhymes.size > 1 && rhymes.has("ت") && ha?.every((n) => voiced.includes(n))) {
      rhymes.set("ت", [...rhymes.get("ت")!, ...ha].sort((x, y) => x - y));
      rhymes.delete("ه");
    }
    // A strophic poem changes its rhyme, and a misprint may break it: the letters are the edition's, not the agent's.
    if (rhymes.size > 1 && (sub as any).rhyme_changes !== true) {
      const list = [...rhymes.entries()].map(([k, ns]) => `«${k}»: ${ns.join(", ")}`).join("; ");
      return reject(`the rhyme letter differs between lines (${list}); read those lines again, and if the poem itself changes its rhyme there, send "rhyme_changes": true`);
    }
  }

  return {
    verdict: "ACCEPTED",
    checker: METER_CHECKER_VERSION,
    output: { meter: sub.meter ?? null, rawiy: [...rhymes.keys()][0] ?? null, lines: scanned, unscannable },
  };
}
