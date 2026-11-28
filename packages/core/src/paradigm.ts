// The word engine, second part: vowelled forms for a sound three-letter root (no و ي or hamza among
// its letters, and its last two letters different). For each form: the past, the present and the
// imperative (third person masculine singular, and the command to one man), the active and passive
// participles, and the verbal noun where the form has a regular one. Weak, hamzated and doubled roots
// change shape by rules this first version does not write yet; for them it says so instead of guessing.

import { morphFold, type Bab, type Form } from "./morph.ts";

export type Paradigm = { past: string; present: string; imperative: string; active: string; passive: string | null; masdar: string | null };

// ف ع ل stand for the root's letters; marks follow the letter they belong to.
const FORM_I: Record<Bab, [string, string, string]> = {
  "نصر": ["فَعَلَ", "يَفْعُلُ", "اُفْعُلْ"], "ضرب": ["فَعَلَ", "يَفْعِلُ", "اِفْعِلْ"], "فتح": ["فَعَلَ", "يَفْعَلُ", "اِفْعَلْ"],
  "علم": ["فَعِلَ", "يَفْعَلُ", "اِفْعَلْ"], "كرم": ["فَعُلَ", "يَفْعُلُ", "اُفْعُلْ"], "حسب": ["فَعِلَ", "يَفْعِلُ", "اِفْعِلْ"],
};
const DERIVED: Record<Exclude<Form, "I">, [string, string, string, string, string | null, string | null]> = {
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

/** Is the root sound: three letters, none of them و ي or hamza, and the last two different? */
export function isSound(root: string): boolean {
  const r = [...morphFold(root)];
  return r.length === 3 && !r.some((c) => "ويء".includes(c)) && r[1] !== r[2];
}

/** Puts the root's letters into a pattern; Form VIII's ت becomes ط after ص ض ط ظ and د after د ذ ز. */
function fill(pattern: string, root: string[], form: Form): string {
  let out = "";
  const chars = [...pattern];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (c === "ف") out += root[0];
    else if (c === "ع") out += root[1];
    else if (c === "ل") out += root[2];
    else if (form === "VIII" && c === "ت" && out.replace(/[ً-ْ]/g, "").endsWith(root[0])) {
      out += "صضطظ".includes(root[0]) ? "ط" : "دذز".includes(root[0]) ? "د" : "ت";
    } else out += c;
  }
  return out;
}

/** The vowelled forms of a sound root in one form (Form I needs its class). Null when the root is not sound. */
export function paradigm(root: string, form: Form, bab?: Bab | null): Paradigm | null {
  if (!isSound(root)) return null;
  const r = [...morphFold(root)];
  if (form === "I") {
    if (!bab) return null;
    const [past, present, imperative] = FORM_I[bab];
    return { past: fill(past, r, form), present: fill(present, r, form), imperative: fill(imperative, r, form), active: fill("فَاعِلٌ", r, form), passive: fill("مَفْعُولٌ", r, form), masdar: null };
  }
  const [past, present, imperative, active, passive, masdar] = DERIVED[form];
  return {
    past: fill(past, r, form), present: fill(present, r, form), imperative: fill(imperative, r, form),
    active: fill(active, r, form), passive: passive && fill(passive, r, form), masdar: masdar && fill(masdar, r, form),
  };
}
