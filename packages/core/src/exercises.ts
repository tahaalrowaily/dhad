// Learner exercises (section 14): questions whose answers are proven, never typed by hand. A conjugation
// question is answered by the word engine; a meter question by a verse whose scan the checker accepted;
// a root question by a word whose tagging the checker accepted. Wrong choices come from the same sources,
// so every choice is a real form, a real meter, a real root.

import { paradigm, type Form, type Bab } from "./paradigm.ts";
import { METER_BY_KEY, METERS } from "./meters.ts";

export interface Exercise { kind: string; question: string; quote?: string; choices: string[]; answer: string; explain: string; link?: string }

const SLOT_AR: Record<string, string> = { past: "الماضي", present: "المضارع", imperative: "الأمر", active: "اسم الفاعل", passive: "اسم المفعول", masdar: "المصدر" };
const FORM_AR: Record<string, string> = { I: "فَعَلَ", II: "فَعَّلَ", III: "فَاعَلَ", IV: "أَفْعَلَ", V: "تَفَعَّلَ", VI: "تَفَاعَلَ", VII: "اِنْفَعَلَ", VIII: "اِفْتَعَلَ", IX: "اِفْعَلَّ", X: "اِسْتَفْعَلَ" };

/** Shuffle with a given random function (so tests can fix it). */
function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** "What is the present of root R on pattern F?" The other choices are the root's other forms. */
export function conjugationExercise(root: string, form: Form, slot: string, bab: Bab | null = null, rnd = Math.random): Exercise | null {
  const p: any = paradigm(root, form, bab);
  if (!p || !p[slot]) return null;
  const others = new Set<string>();
  for (const s of Object.keys(SLOT_AR)) if (s !== slot && p[s] && p[s] !== p[slot]) others.add(p[s]);
  for (const f of ["II", "IV", "V", "X", "VIII", "III"] as Form[]) { if (f === form) continue; const q: any = paradigm(root, f, null); if (q?.[slot] && q[slot] !== p[slot]) others.add(q[slot]); }
  if (others.size < 3) return null;
  return {
    kind: "conjugate",
    question: `ما ${SLOT_AR[slot]} من الجذر «${root}» على وزن «${FORM_AR[form]}»؟`,
    choices: shuffle([p[slot], ...shuffle([...others], rnd).slice(0, 3)], rnd), answer: p[slot],
    explain: `يولّد محرّك الصرف في ضاد هذه الصيغة من الجذر والوزن: ${SLOT_AR[slot]} «${p[slot]}»، والماضي «${p.past}»${p.present ? ` والمضارع «${p.present}»` : ""}.`,
    link: `/api/morph/${encodeURIComponent(root)}`,
  };
}

/** "Which meter is this verse on?" The verse's scan was accepted by the checker. */
export function meterExercise(sadr: string, ajuz: string, meter: string, poemId: string, rnd = Math.random): Exercise | null {
  if (!METER_BY_KEY[meter]) return null;
  const wrong = shuffle(METERS.filter((m) => m.key !== meter), rnd).slice(0, 3).map((m) => m.ar);
  return {
    kind: "meter", question: "على أي بحر هذا البيت؟", quote: `${sadr} … ${ajuz}`,
    choices: shuffle([METER_BY_KEY[meter].ar, ...wrong], rnd), answer: METER_BY_KEY[meter].ar,
    explain: `قطّع وكيلٌ هذا البيت مشكولاً، وتحقق برنامج العروض في ضاد أنه يستقيم على البحر ${METER_BY_KEY[meter].ar}.`,
    link: `/poem.html?id=${encodeURIComponent(poemId)}`,
  };
}

/** "What is the root of this word?" The tag was accepted; the other roots are real roots. */
export function rootExercise(word: string, root: string, otherRoots: string[], taskId: string, rnd = Math.random): Exercise | null {
  const wrong = [...new Set(otherRoots.filter((r) => r !== root))].slice(0, 3);
  if (wrong.length < 3) return null;
  return {
    kind: "root", question: `ما جذر كلمة «${word}»؟`,
    choices: shuffle([root, ...wrong], rnd), answer: root,
    explain: `ردّ وكيلٌ هذه الكلمة إلى الجذر «${root}»، وتحقق البرنامج أن الجذر في المعاجم وأن الكلمة تحمل حروفه.`,
    link: `/poem.html?id=${encodeURIComponent(taskId.replace(/^lemma\//, "meter/").replace(/-c\d+$/, ""))}`,
  };
}
