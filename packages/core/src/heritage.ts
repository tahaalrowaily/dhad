// Two sections on heritage books read from pinned OpenITI texts.
//
// Biographies (التراجم), from Ibn Hajar's Taqrib al-Tahdhib: an agent turns one narrator's entry into data:
// name, kunya, nisbas, grade, generation (طبقة), death year and the books that cite him. The program
// reads the generation and the death year itself, by the rules Ibn Hajar states in his introduction
// (generations 1–2 died before 100, 3–8 after 100, 9–12 after 200, unless he says otherwise), and the
// book codes from his list; the agent's data must agree, and every name it gives must be in the entry.
//
// Proverbs (الأمثال), from al-Maydani's Majma' al-Amthal: an agent splits one proverb's entry into typed
// pieces (the proverb, when it is used, its story, who first said it, verses, Quran, glosses). The pieces
// must rebuild the entry exactly; a Quran piece must match its verse; "who first said it" must follow
// «أول من قال».

import { tellFaults } from "./faults.ts";
import { matchKey, lettersKey, wordCount } from "./normalize.ts";

// 0.2.0: the generation also from «من كبار/صغار/رءوس الطبقة …», a Companion (صحابي، له صحبة) the first, a man of both
// eras (مخضرم) the second; the death year also where words stand between «مات» and «سنة» («مات في رجب سنة…»,
// «مات بحمص سنة…»), but not a year he died near («بعد سنة»، «قبل سنة»، «نحو سنة»، «وقيل سنة»).
export const BIO_CHECKER_VERSION = "bio-0.3.0";
export const PROVERB_CHECKER_VERSION = "proverb-0.2.0";
const reject = (checker: string) => (reason: string) => ({ verdict: "REJECTED" as const, reason, checker });

// ---------- Taqrib al-Tahdhib ----------

const TABAQAT: [string, number][] = [["الحادية عشرة", 11], ["الثانية عشرة", 12], ["الأولى", 1], ["الثانية", 2], ["الثالثة", 3], ["الرابعة", 4], ["الخامسة", 5], ["السادسة", 6], ["السابعة", 7], ["الثامنة", 8], ["التاسعة", 9], ["العاشرة", 10]];
const UNITS: Record<string, number> = { "احدي": 1, "احد": 1, "واحد": 1, "واحده": 1, "اثنتين": 2, "اثنين": 2, "اثنتي": 2, "اثني": 2, "ثلاث": 3, "ثلاثه": 3, "اربع": 4, "اربعه": 4, "خمس": 5, "خمسه": 5, "ست": 6, "سته": 6, "سبع": 7, "سبعه": 7, "ثمان": 8, "ثماني": 8, "ثمانيه": 8, "تسع": 9, "تسعه": 9, "عشر": 10, "عشره": 10 };
const TENS: Record<string, number> = { "عشرين": 20, "ثلاثين": 30, "اربعين": 40, "خمسين": 50, "ستين": 60, "سبعين": 70, "ثمانين": 80, "تسعين": 90 };
const HUNDREDS: Record<string, number> = { "مائه": 100, "مايه": 100, "مئه": 100, "مائتين": 200, "مايتين": 200, "مائتان": 200, "ثلاثمائه": 300, "ثلاثمايه": 300, "اربعمائه": 400 };
/** Book codes, as Ibn Hajar lists them in his introduction. */
export const TAQRIB_CODES = ["خ", "خت", "بخ", "عخ", "ر", "ي", "م", "د", "مد", "صد", "خد", "قد", "ف", "ل", "كد", "ت", "تم", "س", "عس", "كن", "ق", "فق", "ع", "4", "٤", "تمييز", "سي", "ص"];
/** Added to the list on 2026-12-20 (النسائي: «سي» عمل اليوم والليلة، «ص» خصائص علي): work accepted before reads the tail without them. */
const LATE_CODES = ["سي", "ص"];
const GRADE_START = /^(ثقه|صدوق|مقبول|مستور|مجهول|ضعيف|متروك|متهم|كذاب|صحابي|له صحبه|لين|ليس|ثبت|حافظ|امام|فقيه|عابد|زاهد)/;

/** A number written in words («ست وثلاثين», «إحدى عشرة ومائة») with whether it states its hundreds. */
export function numberWords(s: string): { n: number; hundreds: boolean } | null {
  const ws = matchKey(s).split(" ").map((w) => w.replace(/^و/, "")).filter(Boolean);
  let n = 0, hundreds = false, any = false;
  for (const w of ws) {
    if (UNITS[w] !== undefined) { n += UNITS[w]; any = true; }
    else if (TENS[w] !== undefined) { n += TENS[w]; any = true; }
    else if (HUNDREDS[w] !== undefined) { n += HUNDREDS[w]; hundreds = true; any = true; }
    else if (w === "سنه" || w === "او" || w === "بعدها" || w === "قبلها") break;
    else break;
  }
  return any ? { n, hundreds } : null;
}

const ORDINAL: Record<string, number> = { "الاولي": 1, "الثانيه": 2, "الثالثه": 3, "الرابعه": 4, "الخامسه": 5, "السادسه": 6, "السابعه": 7, "الثامنه": 8, "التاسعه": 9, "العاشره": 10, "الحاديه عشره": 11, "الثانيه عشره": 12 };
/** The generation an entry states: «من الثالثة», «من كبار العاشرة», «من رءوس الطبقة الرابعة»; a Companion is of the first, a man of both eras of the second. */
function tabaqaOf(k: string): number | null {
  for (const [w, n] of TABAQAT) if (k.includes("من " + matchKey(w))) return n;
  const m = /(?:من|راس|اول|اواخر) (?:(?:الطبقه|كبار|صغار|اوساط|اواسط|رءوس|رووس|رؤوس) )*(الحاديه عشره|الثانيه عشره|الاولي|الثانيه|الثالثه|الرابعه|الخامسه|السادسه|السابعه|الثامنه|التاسعه|العاشره)/.exec(k);
  if (m) return ORDINAL[m[1]];
  if (/له صحبه|صحابي|صحابيه|لها صحبه/.test(k) && !/(مختلف|اختلف) في صحبته|لا تصح صحبته|ليست له صحبه/.test(k)) return 1;
  // A mother of the believers is a Companion, though the entry does not say the word («جويرية بنت الحارث … أم المؤمنين»).
  if (/^(?:(?!مولي|مولاه|اخت|بنت اخ|عن )\S+ ){2,16}ام المومنين( |$)/.test(k.replace(/ؤ/g, "و"))) return 1;
  if (/مخضرم/.test(k)) return 2;
  return null;
}

/** What the program reads in a Taqrib entry: the generation, the death year in full, the book codes. */
export function readTaqrib(text: string) {
  const k = matchKey(text);
  const tabaqa = tabaqaOf(k);
  let death: number | null = null;
  // «مات سنة …», «ماتت سنة …» (the book of women), «مات في رجب سنة …», «مات بحمص سنة …»: the first that states a year
  // he died in, not one he died near.
  for (const m of k.matchAll(/ماتت?((?: (?!سنه )\S+){0,3}) سنه ((?:\S+ ?){1,5})/g)) {
    if (/ (بعد|قبل|نحو|قريبا|حدود|بضع|وقيل|قيل|او|سوي)( |$)/.test(m[1] + " ")) continue;
    const nw = numberWords(m[2]);
    if (nw) { death = nw.hundreds || tabaqa === null ? nw.n : nw.n + (tabaqa <= 2 ? 0 : tabaqa <= 8 ? 100 : 200); break; }
  }
  const tail = text.trim().split(/\s+/).reverse(), books: string[] = [];
  for (const w of tail) { if (TAQRIB_CODES.includes(w)) books.unshift(w); else break; }
  return { tabaqa, death, books };
}

export interface BioTask { id: string; section: "bio"; n: number; text: string }
export interface BioSubmission { task: string; name: string; kunya?: string; nisbas?: string[]; grade?: string; tabaqa?: number | null; death?: number | null; books?: string[] }

export function checkBioSubmission(task: BioTask, sub: BioSubmission) {
  const no = reject(BIO_CHECKER_VERSION);
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}, not ${task.id}`);
  const k = " " + matchKey(task.text) + " ", inText = (s?: string) => !!s && k.includes(" " + matchKey(s) + " ");
  if (!sub.name || wordCount(matchKey(sub.name)) < 1 || !inText(sub.name)) return no(`"name" must be the narrator's name as the entry writes it`);
  if (!k.slice(0, 40 + matchKey(sub.name).length).includes(matchKey(sub.name))) return no("the name opens the entry: give it from the start");
  if (sub.kunya && (!inText(sub.kunya) || !/^(ابو|ابي|ابا|ام)/.test(matchKey(sub.kunya)))) return no(`"kunya" is the entry's أبو… / أم… as written`);
  for (const n of sub.nisbas ?? []) if (!inText(n)) return no(`the nisba «${n}» is not in the entry`);
  if (sub.grade && (!inText(sub.grade) || !GRADE_START.test(matchKey(sub.grade)))) return no(`"grade" is Ibn Hajar's judgement as written (ثقة، صدوق، مقبول…)`);
  const r = readTaqrib(task.text);
  if ((sub.tabaqa ?? null) !== r.tabaqa) return no(`the entry says generation ${r.tabaqa ?? "none"}, not ${sub.tabaqa ?? "none"}`);
  if ((sub.death ?? null) !== r.death) return no(`by Ibn Hajar's rule the death year is ${r.death ?? "not given"}, not ${sub.death ?? "none"} (generations 1–2 before 100, 3–8 after 100, 9–12 after 200)`);
  const late = Math.max(...LATE_CODES.map((c) => r.books.lastIndexOf(c)));
  if (JSON.stringify(sub.books ?? []) !== JSON.stringify(r.books) && !(late >= 0 && JSON.stringify(sub.books ?? []) === JSON.stringify(r.books.slice(late + 1)))) return no(`the book codes at the end of the entry are ${r.books.join(" ") || "none"}`);
  return { verdict: "ACCEPTED" as const, checker: BIO_CHECKER_VERSION, output: { name: matchKey(sub.name), kunya: sub.kunya ? matchKey(sub.kunya) : null, nisbas: (sub.nisbas ?? []).map(matchKey), grade: sub.grade ? matchKey(sub.grade) : null, tabaqa: r.tabaqa, death: r.death, books: r.books } };
}

// ---------- Majma' al-Amthal ----------

export const PROVERB_TYPES = ["proverb", "meaning", "story", "said_by", "verse", "quran", "hadith", "authority", "gloss", "text"];
export interface ProverbTask { id: string; section: "proverb"; proverb: string; text: string }
export interface ProverbSubmission { task: string; segments: { type: string; text: string; ref?: string }[] }

/** refs: quran/… and poem/… ids → their text, for the Quran and verse pieces that name one. */
export function checkProverbSubmission(task: ProverbTask, sub: ProverbSubmission, refs: Map<string, string>) {
  const no = reject(PROVERB_CHECKER_VERSION);
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}, not ${task.id}`);
  const segs = sub.segments ?? [];
  if (!Array.isArray(segs) || !segs.length) return no("Send { task, segments: [{ type, text, ref? }] }.");
  if (segs.length > 120) return no("At most 120 pieces.");
  const bad = segs.find((x) => !PROVERB_TYPES.includes(x?.type));
  if (bad) return no(`unknown type «${bad?.type}»: one of ${PROVERB_TYPES.join(", ")}`);
  if (lettersKey(segs.map((x) => x.text).join(" ")) !== lettersKey(task.text)) return no("the pieces do not rebuild the entry exactly: keep every word, in order, and add none");
  if (segs[0].type !== "proverb" || lettersKey(segs[0].text) !== lettersKey(task.proverb)) return no("the first piece is the proverb itself");
  // «يضرب» in the proverb's own words says nothing of when it is used.
  if (/(^| )يضرب( |$)/.test(matchKey(segs.slice(1).map((x) => x.text).join(" "))) && !segs.some((x) => x.type === "meaning" && / ?يضرب /.test(" " + matchKey(x.text) + " "))) return no("the entry says when the proverb is used («يضرب…»): mark that as a meaning piece");
  const out: string[] = [], faults: string[] = [];
  let before = "";
  for (const [i, x] of segs.entries()) {
    const at = `piece ${i + 1}`;
    if (x.type === "quran") {
      if (!x.ref || !refs.has(x.ref)) { faults.push(`${at}: a Quran piece names its verse (ref "quran/<sura>:<aya>")`); continue; }
      if (!(" " + matchKey(refs.get(x.ref)!) + " ").includes(" " + matchKey(x.text).replace(/^[(﴿ ]+|[)﴾ ]+$/g, "") + " ")) { faults.push(`${at}: the words do not match ${x.ref}`); continue; }
    }
    if (x.type === "verse" && x.ref) {
      if (!refs.has(x.ref)) { faults.push(`${at}: unknown line ${x.ref}`); continue; }
      if (!matchKey(refs.get(x.ref)!).includes(matchKey(x.text).split(" ").slice(0, 3).join(" "))) { faults.push(`${at}: the words do not match ${x.ref}`); continue; }
    }
    if (x.type === "said_by") {
      if (wordCount(matchKey(x.text)) > 8) { faults.push(`${at}: who first said it is a name, at most 8 words`); continue; }
      // «أول من قال ذلك فلان», «المثل لفلان», «هذا من قول أكثم بن صيفي», «قاله فلان».
      const said = matchKey(before);
      if (!/اول من (قال|نطق|تكلم)/.test(said.slice(-60)) && !/(المثل|المثل ل|من (قول|كلام|امثال|حكم)|(قائل|قال|تمثل)(ه|ها|به)?)\s*$/.test(said) && !(/(^| )و?هو$/.test(said) && /^ل/.test(matchKey(x.text)))) { faults.push(`${at}: «who first said it» stands after words that say so («أول من قال ذلك», «المثل لـ», «هذا من قول», «قاله»); end the piece before it there`); continue; }
    }
    out.push(`${i}:${x.type}:${wordCount(matchKey(x.text))}${x.ref ? ":" + x.ref : ""}`);
    before = x.text;
  }
  if (faults.length) return no(tellFaults(faults));
  return { verdict: "ACCEPTED" as const, checker: PROVERB_CHECKER_VERSION, output: { shape: out.join(","), said_by: segs.filter((x) => x.type === "said_by").map((x) => matchKey(x.text)), pieces: segs.length } };
}
