// The word engine, second part: vowelled forms of a three-letter root in each form (I to X): the past,
// the present and the imperative (third person masculine singular, and the command to one man), the
// active and passive participles, and the verbal noun where the form has a regular one.
//
// Roots come in kinds, and each kind has its own patterns: sound (كتب), doubled (مدّ), hollow (قال،
// باع), defective (دعا، رمى)، with و first (وعد), and hamzated (سأل، قرأ، أمن), where the hamza's seat
// is chosen by the vowels around it. A root with two of these features at once (وقى، روى، جاء) and the
// irregular imperatives (خذ، كل، مر) are not written yet: for them the engine returns nothing rather
// than a guess.

import { morphFold, type Bab, type Form } from "./morph.ts";

export type Paradigm = { past: string; present: string; imperative: string | null; active: string; passive: string | null; masdar: string | null };
type Row = [string, string, string | null, string, string | null, string | null];
export type RootKind = "sound" | "doubled" | "hollow" | "defective" | "assimilated" | "hamzated" | "other";

const W = "وي";

/** The kind of a three-letter root (hamza alone counts as hamzated; two features at once as other). */
export function rootKind(root: string): RootKind {
  const r = [...morphFold(root)];
  if (r.length !== 3) return "other";
  const feats: RootKind[] = [];
  if (W.includes(r[0])) feats.push("assimilated");
  if (W.includes(r[1])) feats.push("hollow");
  if (W.includes(r[2])) feats.push("defective");
  if (r[1] === r[2] && !W.includes(r[1])) feats.push("doubled");
  const hamza = r.includes("ء");
  if (!feats.length) return hamza ? "hamzated" : "sound";
  return feats.length === 1 && !hamza ? feats[0] : "other";
}

/** Is the root sound: three letters, none of them و ي or hamza, and the last two different? */
export const isSound = (root: string) => rootKind(root) === "sound";

// ف ع ل stand for the root's letters; marks follow the letter they belong to.
const SOUND_I: Record<Bab, [string, string, string]> = {
  "نصر": ["فَعَلَ", "يَفْعُلُ", "اُفْعُلْ"], "ضرب": ["فَعَلَ", "يَفْعِلُ", "اِفْعِلْ"], "فتح": ["فَعَلَ", "يَفْعَلُ", "اِفْعَلْ"],
  "علم": ["فَعِلَ", "يَفْعَلُ", "اِفْعَلْ"], "كرم": ["فَعُلَ", "يَفْعُلُ", "اُفْعُلْ"], "حسب": ["فَعِلَ", "يَفْعِلُ", "اِفْعِلْ"],
};
const SOUND: Record<Exclude<Form, "I">, Row> = {
  II:   ["فَعَّلَ", "يُفَعِّلُ", "فَعِّلْ", "مُفَعِّلٌ", "مُفَعَّلٌ", "تَفْعِيلٌ"],
  III:  ["فَاعَلَ", "يُفَاعِلُ", "فَاعِلْ", "مُفَاعِلٌ", "مُفَاعَلٌ", "مُفَاعَلَةٌ"],
  IV:   ["أَفْعَلَ", "يُفْعِلُ", "أَفْعِلْ", "مُفْعِلٌ", "مُفْعَلٌ", "إِفْعَالٌ"],
  V:    ["تَفَعَّلَ", "يَتَفَعَّلُ", "تَفَعَّلْ", "مُتَفَعِّلٌ", "مُتَفَعَّلٌ", "تَفَعُّلٌ"],
  VI:   ["تَفَاعَلَ", "يَتَفَاعَلُ", "تَفَاعَلْ", "مُتَفَاعِلٌ", "مُتَفَاعَلٌ", "تَفَاعُلٌ"],
  VII:  ["اِنْفَعَلَ", "يَنْفَعِلُ", "اِنْفَعِلْ", "مُنْفَعِلٌ", null, "اِنْفِعَالٌ"],
  VIII: ["اِفْتَعَلَ", "يَفْتَعِلُ", "اِفْتَعِلْ", "مُفْتَعِلٌ", "مُفْتَعَلٌ", "اِفْتِعَالٌ"],
  IX:   ["اِفْعَلَّ", "يَفْعَلُّ", "اِفْعَلَّ", "مُفْعَلٌّ", null, "اِفْعِلَالٌ"],
  X:    ["اِسْتَفْعَلَ", "يَسْتَفْعِلُ", "اِسْتَفْعِلْ", "مُسْتَفْعِلٌ", "مُسْتَفْعَلٌ", "اِسْتِفْعَالٌ"],
};

// Doubled (مدّ): the last two letters meet as one with shadda where the vowels allow.
const DOUBLED_I: Partial<Record<Bab, Row>> = {
  "نصر": ["فَعَّ", "يَفُعُّ", "فُعَّ", "فَاعٌّ", "مَفْعُوعٌ", null],
  "ضرب": ["فَعَّ", "يَفِعُّ", "فِعَّ", "فَاعٌّ", "مَفْعُوعٌ", null],
  "فتح": ["فَعَّ", "يَفَعُّ", "فَعَّ", "فَاعٌّ", "مَفْعُوعٌ", null],
  "علم": ["فَعَّ", "يَفَعُّ", "فَعَّ", "فَاعٌّ", "مَفْعُوعٌ", null],
};
const DOUBLED: Partial<Record<Exclude<Form, "I">, Row>> = {
  II: SOUND.II, V: SOUND.V,
  IV:   ["أَفَعَّ", "يُفِعُّ", "أَفِعَّ", "مُفِعٌّ", "مُفَعٌّ", "إِفْعَاعٌ"],
  VII:  ["اِنْفَعَّ", "يَنْفَعُّ", "اِنْفَعَّ", "مُنْفَعٌّ", null, "اِنْفِعَاعٌ"],
  VIII: ["اِفْتَعَّ", "يَفْتَعُّ", "اِفْتَعَّ", "مُفْتَعٌّ", "مُفْتَعٌّ", "اِفْتِعَاعٌ"],
  X:    ["اِسْتَفَعَّ", "يَسْتَفِعُّ", "اِسْتَفِعَّ", "مُسْتَفِعٌّ", "مُسْتَفَعٌّ", "اِسْتِفْعَاعٌ"],
};

// Hollow (قال، باع، خاف): the middle letter becomes a long vowel; I by class and by و or ي.
const HOLLOW_I: Partial<Record<string, Row>> = {
  "نصر:و": ["فَالَ", "يَفُولُ", "فُلْ", "فَائِلٌ", "مَفُولٌ", null],
  "ضرب:ي": ["فَالَ", "يَفِيلُ", "فِلْ", "فَائِلٌ", "مَفِيلٌ", null],
  "علم:و": ["فَالَ", "يَفَالُ", "فَلْ", "فَائِلٌ", "مَفُولٌ", null],
  "علم:ي": ["فَالَ", "يَفَالُ", "فَلْ", "فَائِلٌ", "مَفِيلٌ", null],
};
const HOLLOW: Partial<Record<Exclude<Form, "I">, Row>> = {
  II: SOUND.II, III: SOUND.III, V: SOUND.V, VI: SOUND.VI,
  IV:   ["أَفَالَ", "يُفِيلُ", "أَفِلْ", "مُفِيلٌ", "مُفَالٌ", "إِفَالَةٌ"],
  VII:  ["اِنْفَالَ", "يَنْفَالُ", "اِنْفَلْ", "مُنْفَالٌ", null, "اِنْفِيَالٌ"],
  VIII: ["اِفْتَالَ", "يَفْتَالُ", "اِفْتَلْ", "مُفْتَالٌ", "مُفْتَالٌ", "اِفْتِيَالٌ"],
  X:    ["اِسْتَفَالَ", "يَسْتَفِيلُ", "اِسْتَفِلْ", "مُسْتَفِيلٌ", "مُسْتَفَالٌ", "اِسْتِفَالَةٌ"],
};

// Defective (دعا، رمى، رضي): the last letter is a vowel; I by class and by و or ي.
const DEFECTIVE_I: Partial<Record<string, Row>> = {
  "نصر:و": ["فَعَا", "يَفْعُو", "اُفْعُ", "فَاعٍ", "مَفْعُوٌّ", null],
  "ضرب:ي": ["فَعَى", "يَفْعِي", "اِفْعِ", "فَاعٍ", "مَفْعِيٌّ", null],
  "علم:ي": ["فَعِيَ", "يَفْعَى", "اِفْعَ", "فَاعٍ", "مَفْعِيٌّ", null],
  "علم:و": ["فَعِيَ", "يَفْعَى", "اِفْعَ", "فَاعٍ", "مَفْعُوٌّ", null],
};
const DEFECTIVE: Partial<Record<Exclude<Form, "I">, Row>> = {
  II:   ["فَعَّى", "يُفَعِّي", "فَعِّ", "مُفَعٍّ", "مُفَعًّى", "تَفْعِيَةٌ"],
  III:  ["فَاعَى", "يُفَاعِي", "فَاعِ", "مُفَاعٍ", "مُفَاعًى", "مُفَاعَاةٌ"],
  IV:   ["أَفْعَى", "يُفْعِي", "أَفْعِ", "مُفْعٍ", "مُفْعًى", "إِفْعَاءٌ"],
  V:    ["تَفَعَّى", "يَتَفَعَّى", "تَفَعَّ", "مُتَفَعٍّ", "مُتَفَعًّى", "تَفَعٍّ"],
  VI:   ["تَفَاعَى", "يَتَفَاعَى", "تَفَاعَ", "مُتَفَاعٍ", "مُتَفَاعًى", "تَفَاعٍ"],
  VII:  ["اِنْفَعَى", "يَنْفَعِي", "اِنْفَعِ", "مُنْفَعٍ", null, "اِنْفِعَاءٌ"],
  VIII: ["اِفْتَعَى", "يَفْتَعِي", "اِفْتَعِ", "مُفْتَعٍ", "مُفْتَعًى", "اِفْتِعَاءٌ"],
  X:    ["اِسْتَفْعَى", "يَسْتَفْعِي", "اِسْتَفْعِ", "مُسْتَفْعٍ", "مُسْتَفْعًى", "اِسْتِفْعَاءٌ"],
};

// With و first (وعد): in Form I of class ضرب and حسب the و drops from the present and imperative;
// Form VIII merges it into the ت (اتّعد). Elsewhere the و stays (the spelling pass turns إِوْ into إِي).
const ASSIMILATED_I: Partial<Record<Bab, Row>> = {
  "ضرب": ["فَعَلَ", "يَعِلُ", "عِلْ", "فَاعِلٌ", "مَفْعُولٌ", null],
  "حسب": ["فَعِلَ", "يَعِلُ", "عِلْ", "فَاعِلٌ", "مَفْعُولٌ", null],
};
const ASSIMILATED_VIII: Row = ["اِتَّعَلَ", "يَتَّعِلُ", "اِتَّعِلْ", "مُتَّعِلٌ", "مُتَّعَلٌ", "اِتِّعَالٌ"];

const MARKS = /[ً-ْ]/;
const FATHA = "َ", DAMMA = "ُ", KASRA = "ِ", SUKUN = "ْ", SHADDA = "ّ";

/** Puts the root's letters into a pattern; Form VIII's ت becomes ط after ص ض ط ظ and د after د ذ ز. */
function fill(pattern: string, root: string[], form: Form): string {
  let out = "";
  for (const c of pattern) {
    if (c === "ف") out += root[0];
    else if (c === "ع") out += root[1];
    else if (c === "ل") out += root[2];
    else if (form === "VIII" && c === "ت" && out.replace(/[ً-ْ]/g, "").endsWith(root[0]) && root[0] !== "ت") {
      out += "صضطظ".includes(root[0]) ? "ط" : "دذز".includes(root[0]) ? "د" : "ت";
    } else out += c;
  }
  return out;
}

/** Splits a vowelled word into letters, each with the marks that follow it. */
function letters(w: string): { ch: string; marks: string }[] {
  const out: { ch: string; marks: string }[] = [];
  for (const c of w) {
    if (MARKS.test(c) && out.length) out[out.length - 1].marks += c;
    else out.push({ ch: c, marks: "" });
  }
  return out;
}
const vowelOf = (m: string) => (m.includes(KASRA) || m.includes("ٍ") ? "i" : m.includes(DAMMA) || m.includes("ٌ") ? "u" : m.includes(FATHA) || m.includes("ً") ? "a" : m.includes(SUKUN) ? "0" : "");

/**
 * Spelling: a و with sukun after kasra is written ي (إِوْعَاد → إِيعَاد), a ي with sukun after damma is
 * written و (يُيْسِر → يُوسِر); a long vowel loses its sukun. Then each hamza takes its seat: at the start
 * أ or إ; inside, the strongest of its own vowel and the one before it (kasra ئ، damma ؤ، fatha أ;
 * after a long ا with fatha, on the line); at the end by the vowel before it. أَأْ is written آ.
 */
function spell(w: string): string {
  let L = letters(w);
  for (let i = 1; i < L.length; i++) {
    const pv = vowelOf(L[i - 1].marks), own = vowelOf(L[i].marks);
    if (L[i].ch === "و" && pv === "i" && (own === "0" || own === "")) L[i] = { ch: "ي", marks: "" };
    else if (L[i].ch === "ي" && pv === "u" && (own === "0" || own === "")) L[i] = { ch: "و", marks: "" };
    else if ((L[i].ch === "و" && pv === "u" || L[i].ch === "ي" && pv === "i") && own === "0") L[i] = { ch: L[i].ch, marks: "" };
  }
  const rank: Record<string, number> = { i: 3, u: 2, a: 1, "0": 0, "": 0 };
  for (let i = 0; i < L.length; i++) {
    if (L[i].ch !== "ء") continue;
    const own = vowelOf(L[i].marks), prev = i > 0 ? L[i - 1] : null, pv = prev ? vowelOf(prev.marks) : "";
    const last = i === L.length - 1;
    let seat = "ء";
    if (i === 0) seat = own === "i" ? "إ" : "أ";
    else if (last) seat = pv === "i" ? "ئ" : pv === "u" ? "ؤ" : pv === "a" ? "أ" : "ء";
    else if (prev && prev.ch === "ا" && own === "a") seat = "ء";
    else { const v = rank[own] >= rank[pv] ? own : pv; seat = v === "i" ? "ئ" : v === "u" ? "ؤ" : v === "a" ? "أ" : "ء"; }
    L[i] = { ch: seat, marks: L[i].marks };
  }
  let out = L.map((x) => x.ch + x.marks).join("");
  // Two hamzas meeting at the start: أَأْ and أَا are آ (آمَنَ، آخِذٌ); إِئْ is إِي (إِيمَانٌ); أُؤْ is أُو.
  out = out.replace(/أَأْ/g, "آ").replace(/أَا/g, "آ").replace(/إِئْ/g, "إِي").replace(/أُؤْ/g, "أُو");
  return out;
}

const pack = (row: Row, root: string[], form: Form): Paradigm => {
  const f = (p: string | null) => (p ? spell(fill(p, root, form)) : null);
  return { past: f(row[0])!, present: f(row[1])!, imperative: f(row[2]), active: f(row[3])!, passive: f(row[4]), masdar: f(row[5]) };
};

/** The vowelled forms of a root in one form (Form I needs its class). Null when the engine cannot say. */
export function paradigm(root: string, form: Form, bab?: Bab | null): Paradigm | null {
  const kind = rootKind(root);
  if (kind === "other") return null;
  const r = [...morphFold(root)];
  if (form === "I") {
    if (!bab) return null;
    let row: Row | undefined;
    if (kind === "sound" || kind === "hamzated") { const [a, b, c] = SOUND_I[bab]; row = [a, b, c, "فَاعِلٌ", "مَفْعُولٌ", null]; }
    else if (kind === "doubled") row = DOUBLED_I[bab];
    else if (kind === "hollow") row = HOLLOW_I[`${bab}:${r[1]}`];
    else if (kind === "defective") row = DEFECTIVE_I[`${bab}:${r[2]}`];
    else if (kind === "assimilated") { const s = SOUND_I[bab]; row = ASSIMILATED_I[bab] ?? (r[0] === "و" ? [s[0], s[1], null, "فَاعِلٌ", "مَفْعُولٌ", null] : undefined); }
    if (!row) return null;
    // An initial-hamza verb's imperative is irregular in the common verbs (خذ، كل، مر): not guessed.
    if (kind === "hamzated" && r[0] === "ء") row = [row[0], row[1], null, row[3], row[4], row[5]];
    return pack(row, r, form);
  }
  let row: Row | undefined;
  if (kind === "sound" || kind === "hamzated") row = SOUND[form];
  else if (kind === "doubled") row = DOUBLED[form];
  else if (kind === "hollow") row = HOLLOW[form];
  else if (kind === "defective") row = DEFECTIVE[form];
  else if (kind === "assimilated") row = form === "VIII" ? ASSIMILATED_VIII : form === "IX" ? undefined : SOUND[form];
  if (!row) return null;
  return pack(row, r, form);
}
