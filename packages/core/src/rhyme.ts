// The rhyme (القافية) of a poem, read off its accepted, fully vowelled second halves. Nothing here is
// submitted by agents: once the vowelling is proven, the rhyme follows from it, so the program states it.
//
// Per line: the rhyme letter (الروي) and its vowel, the long vowel after it (الوصل) or a ha of wasl and
// its own long vowel (الخروج), a long vowel just before it (الردف), an alif two letters before it
// (التأسيس) with the letter between (الدخيل), and the rhyme's pattern by the moving letters between its
// two last still letters (المترادف … المتكاوس).
// Across lines: الإقواء and الإصراف (the rhyme letter's vowel changes), سناد الردف and سناد التأسيس
// (present in some lines only), سناد الإشباع (the دخيل's vowel changes), سناد الحذو (the vowel before
// the ردف changes between a long vowel and a diphthong), سناد التوجيه (in a still rhyme, the vowel
// before the rhyme letter changes), and the same rhyme word repeated within seven lines (perhaps إيطاء:
// only a reader can tell whether the meaning differs).
// These rules follow the standard handbooks and, like the meter table, wait for a prosody expert's review.

import { clusters, vowelOf, scanHemistich, type Cluster } from "./prosody.ts";
import { lettersKey } from "./normalize.ts";
import { isMaqsura } from "./meter-check.ts";

const SUKUN = "ْ", FATHA = "َ";
const LONG: Record<string, string> = { "ا": "a", "ى": "a", "و": "u", "ي": "i" };

export interface LineRhyme {
  rawi: string;                       // the rhyme letter
  vowel: "a" | "u" | "i" | null;      // its vowel; null = a still rhyme (مقيدة)
  wasl: string | null;                // the long vowel or ha after it
  khuruj: string | null;              // the long vowel after a ha of wasl
  ridf: string | null;                // ا و ي just before it
  hadhw: "a" | "u" | "i" | null;      // the vowel before the ردف
  tasis: boolean;                     // an alif two letters before it
  dakhil: string | null;              // the letter between تأسيس and روي
  ishba: "a" | "u" | "i" | null;      // the دخيل's vowel
  tawjih: "a" | "u" | "i" | null;     // in a still rhyme without ردف, the vowel before the rhyme letter
  pattern: string;                    // المترادف، المتواتر، المتدارك، المتراكب، المتكاوس
  word: string;                       // the last word, letters only
}

const PATTERNS = ["المترادف", "المتواتر", "المتدارك", "المتراكب", "المتكاوس"];

/** The rhyme pattern: how many moving letters stand between the half's last two still letters. */
export function rhymePattern(units: string): string {
  const last = units.lastIndexOf("0"), prev = units.lastIndexOf("0", last - 1);
  const moving = last - prev - 1;
  return PATTERNS[moving] ?? (moving > 4 ? "المتكاوس" : "");
}

const isLong = (c: Cluster | undefined, before: Cluster | undefined) =>
  !!c && !!before && c.marks.replace(SUKUN, "") === "" && LONG[c.ch] !== undefined &&
  (vowelOf(before) === LONG[c.ch] || ((c.ch === "و" || c.ch === "ي") && vowelOf(before) === "a")); // و ي after fatha: لين

export function lineRhyme(ajuz: string): LineRhyme {
  const cs = clusters(ajuz);
  let r = cs.length - 1, wasl: string | null = null, khuruj: string | null = null;
  // A final long vowel after a moving letter is the وصل (the إشباع written out).
  if (r > 0 && cs[r].marks === "" && LONG[cs[r].ch] && vowelOf(cs[r - 1]) === LONG[cs[r].ch]) { wasl = cs[r].ch; r--; }
  // A ha after a moving letter, itself moving, is a ha of وصل; the long vowel after it is the خروج.
  if (r > 1 && cs[r].ch === "ه" && vowelOf(cs[r]) && vowelOf(cs[r - 1]) && !isLong(cs[r - 1], cs[r - 2])) {
    khuruj = wasl ?? (vowelOf(cs[r]) === "a" ? "ا" : vowelOf(cs[r]) === "u" ? "و" : "ي");
    wasl = "ه"; r--;
  }
  const rawi = cs[r]?.ch ?? "", vowel = cs[r]?.marks.includes(SUKUN) ? null : vowelOf(cs[r]);
  if (vowel && !wasl) wasl = vowel === "a" ? "ا" : vowel === "u" ? "و" : "ي"; // sung long though not written
  const ridf = isLong(cs[r - 1], cs[r - 2]) ? cs[r - 1].ch : null;
  const tasis = !ridf && r >= 2 && cs[r - 2].ch === "ا" && isLong(cs[r - 2], cs[r - 3]);
  const words = lettersKey(ajuz).split(" ");
  return {
    rawi, vowel, wasl, khuruj,
    ridf, hadhw: ridf ? vowelOf(cs[r - 2]) : null,
    tasis, dakhil: tasis ? cs[r - 1].ch : null, ishba: tasis ? vowelOf(cs[r - 1]) : null,
    tawjih: !vowel && !ridf && !tasis ? vowelOf(cs[r - 1]) : null,
    pattern: rhymePattern(scanHemistich(ajuz).units),
    word: words[words.length - 1] ?? "",
  };
}

export interface RhymeFault { kind: string; ar: string; lines: number[] }
export interface PoemRhyme { maqsura?: boolean; rawi: string; name: string; vowel: LineRhyme["vowel"]; ridf: string | null; tasis: boolean; pattern: string; faults: RhymeFault[]; lines: (LineRhyme & { n: number })[] }

const RAWI_NAME: Record<string, string> = {
  "ء": "همزية", "أ": "همزية", "إ": "همزية", "ؤ": "همزية", "ئ": "همزية", "ب": "بائية", "ت": "تائية", "ة": "تائية", "ث": "ثائية", "ج": "جيمية", "ح": "حائية",
  "خ": "خائية", "د": "دالية", "ذ": "ذالية", "ر": "رائية", "ز": "زائية", "س": "سينية", "ش": "شينية", "ص": "صادية", "ض": "ضادية", "ط": "طائية",
  "ظ": "ظائية", "ع": "عينية", "غ": "غينية", "ف": "فائية", "ق": "قافية", "ك": "كافية", "ل": "لامية", "م": "ميمية", "ن": "نونية", "ه": "هائية",
  "و": "واوية", "ي": "يائية", "ى": "ألفية", "ا": "ألفية",
};
const VOWEL_NAME = { a: "مفتوحة", u: "مضمومة", i: "مكسورة" };
const RIDF_NAME: Record<string, string> = { "ا": "بالألف", "و": "بالواو", "ي": "بالياء" };

const most = <T,>(xs: T[]) => { const m = new Map<T, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]; };

/** The poem's rhyme and its faults, from its lines' vowelled second halves (unscannable lines left out). */
export function poemRhyme(lines: { n: number; ajuz: string }[]): PoemRhyme | null {
  const ls = lines.filter((l) => l.ajuz).map((l) => ({ n: l.n, ...lineRhyme(l.ajuz) }));
  if (!ls.length) return null;
  // المقصورة: the alif is the rhyme letter, still; nothing before it is ردف or تأسيس.
  if (isMaqsura(lines.filter((l) => l.ajuz).map((l) => l.ajuz))) {
    const rep: number[] = [];
    ls.forEach((l, i) => { if (ls.slice(Math.max(0, i - 6), i).some((o) => o.word === l.word)) rep.push(l.n); });
    return { maqsura: true, rawi: "ى", name: "مقصورة، رويّها الألف", vowel: null, ridf: null, tasis: false, pattern: most(ls.map((l) => l.pattern)) ?? "",
      faults: rep.length ? [{ kind: "repeat", ar: "تكررت كلمة القافية في أقل من سبعة أبيات (قد يكون إيطاءً إن اتحد المعنى)", lines: rep }] : [], lines: ls };
  }
  const faults: RhymeFault[] = [];
  const odd = (kind: string, ar: string, pick: (l: LineRhyme) => unknown) => {
    const main = most(ls.map(pick)), off = ls.filter((l) => pick(l) !== main).map((l) => l.n);
    if (off.length && off.length < ls.length) faults.push({ kind, ar, lines: off });
  };
  const vowels = new Set(ls.map((l) => l.vowel));
  if (vowels.has("u") && vowels.has("i")) odd("iqwa", "إقواء: اختلفت حركة الروي بين الضم والكسر", (l) => l.vowel === "a" ? "u" : l.vowel);
  if (vowels.has("a") && (vowels.has("u") || vowels.has("i"))) odd("israf", "إصراف: اختلفت حركة الروي بين الفتح وغيره", (l) => l.vowel === "a");
  odd("sinad-ridf", "سناد الردف: رُدف بعض الأبيات دون بعض", (l) => !!l.ridf);
  odd("sinad-tasis", "سناد التأسيس: أُسّس بعض الأبيات دون بعض", (l) => l.tasis);
  if (ls.some((l) => l.tasis)) odd("sinad-ishba", "سناد الإشباع: اختلفت حركة الدخيل", (l) => (l.tasis ? (l.ishba === "a" ? "a" : "ui") : undefined));
  if (ls.some((l) => l.ridf)) odd("sinad-hadhw", "سناد الحذو: اختلفت الحركة قبل الردف", (l) => (l.ridf && l.ridf !== "ا" ? (l.hadhw === "a" ? "lin" : "madd") : undefined));
  if (ls.every((l) => !l.vowel && !l.ridf && !l.tasis)) odd("sinad-tawjih", "سناد التوجيه: اختلفت الحركة قبل الروي المقيد", (l) => l.tawjih);
  // The same rhyme word again within seven lines.
  const rep: number[] = [];
  ls.forEach((l, i) => { if (ls.slice(Math.max(0, i - 6), i).some((o) => o.word === l.word)) rep.push(l.n); });
  if (rep.length) faults.push({ kind: "repeat", ar: "تكررت كلمة القافية في أقل من سبعة أبيات (قد يكون إيطاءً إن اتحد المعنى)", lines: rep });

  const rawi = most(ls.map((l) => l.rawi))!, vowel = most(ls.map((l) => l.vowel)) ?? null, ridf = most(ls.map((l) => l.ridf)) ?? null;
  const tasis = ls.filter((l) => l.tasis).length * 2 > ls.length, pattern = most(ls.map((l) => l.pattern)) ?? "";
  const name = [RAWI_NAME[rawi] ?? `رويّها ${rawi}`, vowel ? VOWEL_NAME[vowel] : "ساكنة الروي", ridf ? "مردوفة " + RIDF_NAME[ridf] : "", tasis ? "مؤسَّسة" : ""].filter(Boolean).join(" ");
  return { rawi, name, vowel, ridf, tasis, pattern, faults, lines: ls };
}
