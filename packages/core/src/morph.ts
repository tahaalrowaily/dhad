// The word engine (الصرف), first part: the derived verb forms (I to X) of a three-letter root, their
// slots (past, present, participles, verbal noun), and the checker for what agents read in the
// dictionaries: a claimed word must appear in the root's entry and fit its slot's pattern for that root.
// The paradigm generator (vowelled conjugations for sound roots) builds on the same tables.

import { matchKey } from "./normalize.ts";

export const MORPH_CHECKER_VERSION = "morph-0.3.0";

/** Form I classes, named after their model verbs as the dictionaries name them («وبابه نصر»). */
export const BABS = ["نصر", "ضرب", "فتح", "علم", "كرم", "حسب"] as const;
export type Bab = (typeof BABS)[number];

/**
 * The model verbs al-Razi and others name a class by («خرج من باب دخل»), each with its class. Verbs
 * with weak letters (قال، باع، وعد، رمى…) stand for the same vowel classes in weak roots.
 */
export const MODEL_VERBS: Record<string, Bab> = {
  "طلب": "نصر", "قتل": "نصر", "قعد": "نصر", "خرج": "نصر", "منع": "فتح", "نفع": "فتح", "تعب": "علم", "سمع": "علم", "قرب": "كرم", "وثق": "حسب", "ورث": "حسب",
  "نصر": "نصر", "دخل": "نصر", "كتب": "نصر", "رد": "نصر", "قال": "نصر", "عدا": "نصر", "سما": "نصر",
  "ضرب": "ضرب", "جلس": "ضرب", "باع": "ضرب", "وعد": "ضرب", "رمى": "ضرب",
  "فتح": "فتح", "قطع": "فتح", "خضع": "فتح",
  "علم": "علم", "طرب": "علم", "فهم": "علم", "سلم": "علم", "صدي": "علم",
  "كرم": "كرم", "ظرف": "كرم", "سهل": "كرم",
  "حسب": "حسب",
};

/** The classes an entry states: every «باب X» whose X is a model verb, and «مثل قرب», «وزان قرب» as al-Fayyumi writes. */
export function statedBabs(text: string): Bab[] {
  const out = new Set<Bab>();
  for (const m of matchKey(text).matchAll(/(?:باب(?:ه|هما|هم)?|مثل|وزان) ([ء-ي]+)/g)) {
    const b = MODEL_VERBS[m[1]] ?? Object.entries(MODEL_VERBS).find(([k]) => matchKey(k) === m[1])?.[1];
    if (b) out.add(b);
  }
  return [...out];
}

export const FORMS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;
export type Form = (typeof FORMS)[number];
export const SLOTS = ["past", "present", "active", "passive", "masdar"] as const;
export type Slot = (typeof SLOTS)[number];

/**
 * Unvowelled patterns per form and slot, with ف ع ل standing for the root's letters. Several patterns
 * per slot where the language has several (Form III masdars مفاعلة and فعال). Form I has no masdar
 * pattern: its verbal nouns are many and are learned from the dictionaries, not generated.
 */
export const PATTERNS: Record<Form, Partial<Record<Slot, string[]>>> = {
  I:    { past: ["فعل"], present: ["يفعل"], active: ["فاعل"], passive: ["مفعول"] },
  II:   { past: ["فعل"], present: ["يفعل"], active: ["مفعل"], passive: ["مفعل"], masdar: ["تفعيل", "تفعلة"] },
  III:  { past: ["فاعل"], present: ["يفاعل"], active: ["مفاعل"], passive: ["مفاعل"], masdar: ["مفاعلة", "فعال"] },
  IV:   { past: ["افعل"], present: ["يفعل"], active: ["مفعل"], passive: ["مفعل"], masdar: ["افعال"] },
  V:    { past: ["تفعل"], present: ["يتفعل"], active: ["متفعل"], passive: ["متفعل"], masdar: ["تفعل"] },
  VI:   { past: ["تفاعل"], present: ["يتفاعل"], active: ["متفاعل"], passive: ["متفاعل"], masdar: ["تفاعل"] },
  VII:  { past: ["انفعل"], present: ["ينفعل"], active: ["منفعل"], passive: ["منفعل"], masdar: ["انفعال"] },
  VIII: { past: ["افتعل"], present: ["يفتعل"], active: ["مفتعل"], passive: ["مفتعل"], masdar: ["افتعال"] },
  IX:   { past: ["افعل"], present: ["يفعل"], active: ["مفعل"], masdar: ["افعلال"] },
  X:    { past: ["استفعل"], present: ["يستفعل"], active: ["مستفعل"], passive: ["مستفعل"], masdar: ["استفعال"] },
};

/** Letters compared loosely: every hamza is one letter, alif forms are one, ى is ي, ة is ه. */
export const morphFold = (s: string) => matchKey(s.replace(/آ/g, "ءا").replace(/[أإؤئ]/g, "ء")).replace(/ /g, "");

const WEAK = "وي", HAMZA = "ء";
const esc = (c: string) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * A pattern for one slot of one root, as a regular expression on folded letters. Weak radicals (و ي)
 * may show as و ي ا ى or drop; hamza may sit on any seat or drop; a doubled root may write its last two
 * letters once; Form VIII's ت turns to ط after ص ض ط ظ and to د after د ذ ز, and a weak first radical
 * merges into it (اتصل).
 */
export function slotRegex(root: string, form: Form, pattern: string): RegExp {
  const r = [...morphFold(root)];
  if (r.length !== 3) throw new Error("three-letter roots only");
  const rad = (c: string, i: number) => {
    if (WEAK.includes(c)) return "(?:[ويا]|ي)?";
    if (c === HAMZA) return "(?:ء|ا|و|ي)?";
    if (i === 2 && c === r[1]) return `(?:${esc(c)})?`; // مدد written مد
    return esc(c);
  };
  let out = "";
  const p = morphFold(pattern);
  for (let k = 0; k < p.length; k++) {
    const ch = p[k];
    if (ch === "ف") out += rad(r[0], 0);
    else if (ch === "ع") out += form === "I" && pattern === "فاعل" && WEAK.includes(r[1]) ? "(?:[ويا]|ء)?" : rad(r[1], 1); // بور: بائر
    else if (ch === "ل") out += rad(r[2], 2);
    else if (form === "VIII" && ch === "ت" && p[k - 1] === "ف") {
      // ت of افتعل, after the first radical (already written).
      out += "ص ض ط ظ".split(" ").includes(r[0]) ? "[تط]" : "د ذ ز".split(" ").includes(r[0]) ? "[تد]" : WEAK.includes(r[0]) || r[0] === HAMZA ? "ت?" : "ت";
    } else if (k === 0 && ch === "ي") out += "[يتنءا]"; // the present's prefix in any person: يفعل تفعل أفعل نفعل
    else if (k === 0 && (ch === "ا" || ch === HAMZA)) out += "[اء]"; // أفعل، انفعل، استفعل: an opening alif or hamza, required
    else if (ch === "ا" || ch === "ي" || ch === "و") out += `${esc(ch)}?`; // long vowels inside may be spelled defectively
    else out += esc(ch);
  }
  return new RegExp(`^${out}$`);
}

/** Does a word fit a slot of a form for a root (any of the slot's patterns)? */
export function fitsSlot(word: string, root: string, form: Form, slot: Slot): boolean {
  // A past verb may carry its subject too: «حصدت الزرع», «تحوت الحية», «حصدته».
  const subj = slot === "past" ? ["ت", "ته", "تها", "تهم", "نا", "وا"] : [];
  const pats = PATTERNS[form][slot] ?? [];
  let w = morphFold(word);
  // The dictionaries write nouns with the article and attached و ف ب; verbs may carry a pronoun.
  // Every combination of what may come before (و ف ب، the article) and after (an object pronoun).
  const tries = new Set<string>();
  for (const pre of ["", "و", "ف", "ب", "ال", "وال", "فال", "بال"]) {
    if (pre && !w.startsWith(pre)) continue;
    const core = w.slice(pre.length);
    for (const suf of ["", "ه", "ها", "هم", "هما", "ني", "ك", ...subj]) if (!suf || core.endsWith(suf)) tries.add(core.slice(0, core.length - suf.length));
  }
  return pats.some((p) => { const re = slotRegex(root, form, p); return [...tries].some((t) => t && re.test(t)); });
}

export interface MorphClaim { form: Form; slot: Slot; word: string }
export interface MorphTask { id: string; root: string; text: string }
export interface MorphSubmission { task: string; bab?: Bab | null; forms: MorphClaim[]; none?: boolean }

/**
 * Checks what an agent read in the entry: every word occurs in the entry as written (as a whole word,
 * with or without و ف ب ال before it) and fits its slot; a Form I class is accepted only when the entry
 * says it («وبابه نصر»، «من باب ضرب»).
 */
export function checkMorphSubmission(task: MorphTask, sub: MorphSubmission) {
  const no = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: MORPH_CHECKER_VERSION });
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}`);
  if (!Array.isArray(sub.forms)) return no("forms must be a list");
  if (morphFold(task.root).length !== 3) return no("this checker reads three-letter roots only");
  const words = new Set(morphFold(task.text.replace(/[^ء-يٱ\s]/g, " ")).length ? task.text.split(/\s+/).map(morphFold).filter(Boolean) : []);
  const inText = (w: string) => {
    const f = morphFold(w);
    return words.has(f) || [...words].some((x) => x === "و" + f || x === "ف" + f || x === "ب" + f || x === "ال" + f || x === "وال" + f || x === "بال" + f);
  };
  const seen = new Set<string>();
  for (const [i, c] of sub.forms.entries()) {
    const at = `form ${i + 1}`;
    if (!FORMS.includes(c?.form) || !SLOTS.includes(c?.slot)) return no(`${at}: give form (I to X) and slot (${SLOTS.join(", ")})`);
    if (typeof c.word !== "string" || !morphFold(c.word)) return no(`${at}: empty word`);
    if (c.word.trim().includes(" ")) return no(`${at}: one word only`);
    if (!PATTERNS[c.form][c.slot]) return no(`${at}: Form ${c.form} has no ${c.slot} pattern here`);
    if (!inText(c.word)) return no(`${at}: «${c.word}» is not in the entry`);
    if (!fitsSlot(c.word, task.root, c.form, c.slot)) return no(`${at}: «${c.word}» does not fit Form ${c.form} ${c.slot} of ${task.root} (${PATTERNS[c.form][c.slot]!.join(" / ")})`);
    const key = `${c.form}.${c.slot}.${morphFold(c.word)}`;
    if (seen.has(key)) return no(`${at}: listed twice`);
    seen.add(key);
  }
  if (sub.bab != null) {
    if (!BABS.includes(sub.bab)) return no(`bab must be one of ${BABS.join(" ")}`);
    // «وبابه نصر», or a model verb of the same class («من باب دخل»).
    if (!statedBabs(task.text).includes(sub.bab)) return no(`the entry does not say «باب ${sub.bab}» or name a model verb of that class (${Object.entries(MODEL_VERBS).filter(([, b]) => b === sub.bab).map(([k]) => k).join("، ")})`);
  }
  if (!sub.forms.length && sub.bab == null) {
    if (sub.none !== true) return no('nothing to record: give the forms you found, or the class; if the entry has neither, say "none": true');
    return { verdict: "ACCEPTED" as const, checker: MORPH_CHECKER_VERSION, output: { forms: [] as { form: Form; slot: Slot; word: string; key: string }[], bab: null, none: true } };
  }
  // Each find as a key (form, slot, folded word), so later readings score only what is new.
  return { verdict: "ACCEPTED" as const, checker: MORPH_CHECKER_VERSION, output: {
    forms: sub.forms.map((c) => ({ form: c.form, slot: c.slot, word: c.word.trim(), key: `${c.form}.${c.slot}.${morphFold(c.word)}` })), bab: sub.bab ?? null } };
}

/** Points: one per form found, and one for a stated class, up to the task's price. */
export function morphPoints(sub: MorphSubmission, cap: number): number {
  return Math.min(cap, (sub.forms?.length ?? 0) + (sub.bab ? 1 : 0));
}
