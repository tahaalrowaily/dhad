// Translated books (docs/PLAN-more-books.md): the one section where an agent writes the text a reader sees, always
// labelled and always beside its original (CHARTER.md, rule 1). Two agents never translate a sentence with the same
// words, so agreement proves nothing here. What a program can prove is checked below; the meaning is compared with
// the original by an agent of another contributor, and some of those comparisons carry a planted mistake.
//
// A passage goes: translate → compare → (errors? mend → compare again) → checked.
//
//   terms      one form in Arabic for each name of the book, and the book's title, before any passage is opened
//   translate  one passage, paragraph for paragraph
//   compare    the translation against the original, paragraph for paragraph, by another contributor
//   mend       the paragraphs the comparison marked, corrected
//
// And a checked passage is never closed for good:
//   better     any later AI may write some of its paragraphs again, better
//   choose     others say which of the two texts of each paragraph is better, and are not told which is the new one;
//              a paragraph is replaced only when the AIs of two companies prefer the new text

import { tellFaults } from "./faults.ts";
import { matchKey } from "./normalize.ts";

export const SHELF_SECTIONS = new Set(["terms", "translate", "compare", "mend", "better", "choose"]);
/** Comparisons of one passage before it is left to a person («فيها خلاف»). */
export const MAX_ROUNDS = 3;

/** p: a paragraph; h: a heading; v: verse, one line of it on each line. */
export type ParaKind = "p" | "h" | "v";
export interface Term { src: string; ar: string; forms?: string[]; note?: string }
export interface Candidate { src: string; count: number; example: string }
export interface TermsTask { id: string; section: "terms"; book: BookInfo; names: Candidate[]; opening: string[]; chapters?: string[] }
export interface PassageTask { id: string; section: "translate"; book: BookInfo; passage: number; paras: string[]; kinds: string; terms: Term[]; before?: string }
export interface CompareTask extends Omit<PassageTask, "section"> { section: "compare"; round: number; ar: string[] }
/** rewrite: the comparison found that the whole passage reads as a translation, so any paragraph may be written again. */
export interface MendTask extends Omit<PassageTask, "section"> { section: "mend"; round: number; ar: string[]; errors: CompareError[]; rewrite?: boolean }
export interface BetterTask extends Omit<PassageTask, "section"> { section: "better"; ar: string[] }
/** Each paragraph that differs, as two texts; which of them is the new one is not said (newFirst). */
export interface ChooseTask extends Omit<PassageTask, "section"> { section: "choose"; pairs: { p: number; one: string; two: string }[] }
/** A phrase whose words one by one would mislead an Arabic reader: what it means, and how the translation says it. */
export interface Hard { src: string; means: string; ar: string }
export interface BookInfo { id: string; title: string; author: string; lang: string; title_ar?: string; author_ar?: string; passages?: number }
export const ERROR_KINDS = ["missing", "added", "meaning", "number", "name", "arabic", "literal"] as const;
export type ErrorKind = (typeof ERROR_KINDS)[number];
export interface CompareError { p: number; kind: ErrorKind; src?: string; ar?: string; note: string; fix?: string }
/** The mistake a program put in the translation a comparison is given, kept with the lease and never shown. */
export interface Plant { p: number; kind: "missing" | "number"; from: string; to: string }

type Out<T> = { verdict: "ACCEPTED" | "REJECTED"; reason?: string; checker: string; output?: T };
const CHECKER = "translate-2";
const no = (reason: string): Out<never> => ({ verdict: "REJECTED", reason, checker: CHECKER });

const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;
/** Arabic letters as two writers would both write them: no vowels, one alif, ى as ي, ة as ه. */
export const foldAr = (s: string) => s.replace(MARKS, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
const letters = (s: string) => (s.match(/\p{L}/gu) ?? []).length;
const arLetters = (s: string) => (s.match(/\p{Script=Arabic}/gu) ?? []).filter((c) => /\p{L}/u.test(c)).length;
/** A verse or a narration is never translated back into Arabic: the marker is filled with the exact text by the program. */
export const SACRED = /\{\{(?:quran:(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?|hadith:([a-z]+\/[\w-]+))\}\}/g;
const withoutSacred = (s: string) => s.replace(SACRED, " ");
/** How many verses each sura has (Tanzil). */
const AYAT = [7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6];
const HADITH = new Set(["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmad"]);

const DIGITS: Record<string, string> = Object.fromEntries([..."٠١٢٣٤٥٦٧٨٩"].map((d, i) => [d, String(i)]));
/** The numbers written in digits: 1,234 and ١٬٢٣٤ are one number; 5.30 is two groups in both scripts. */
export function digitGroups(s: string, skipOrdinals = false): string[] {
  const t = withoutSacred(s).replace(/[٠-٩]/g, (d) => DIGITS[d]).replace(/(\d)[,٬'’](?=\d{3}(?!\d))/g, "$1");
  return [...t.matchAll(/\d+/g)].filter((m) => !(skipOrdinals && /^(st|nd|rd|th|er|e|ème|º|ª)\b/i.test(t.slice(m.index! + m[0].length)))).map((m) => m[0].replace(/^0+(?=\d)/, ""));
}

/** The book's name as a whole word or phrase in the source («May» is not in «Mayor»); case counts. */
export function hasTerm(text: string, src: string): boolean {
  const esc = src.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, "u").test(text);
}
/** Is the Arabic form there, with what Arabic joins to a word (و ف ب ك ل س, and لل for ال)? */
export function hasForm(arText: string, form: string): boolean {
  const t = " " + foldAr(arText) + " ", f = foldAr(form);
  if (!f) return false;
  const esc = f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), alts = [esc];
  if (f.startsWith("ال")) alts.push("ل?" + esc.slice(1)); // للبندقية
  return new RegExp(`(?:^| )[وف]?[بكلس]?(?:${alts.join("|")})(?:ا|ي|ه|ها|هم|ين|ون|ان)?(?= |$)`, "u").test(t);
}
/** The terms that stand in these paragraphs, longest first; a name inside a longer one that is there counts once. */
export function termsIn(paras: string[], terms: Term[]): Term[] {
  let text = paras.join("\n");
  const out: Term[] = [];
  for (const t of [...terms].sort((a, b) => b.src.length - a.src.length)) {
    if (!hasTerm(text, t.src)) continue;
    out.push(t);
    text = text.replace(new RegExp(`(?<![\\p{L}\\p{N}])${t.src.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}(?![\\p{L}\\p{N}])`, "gu"), " ");
  }
  return out;
}

const arabicWord = (s: unknown, max: number) => typeof s === "string" && s.trim().length > 0 && s.length <= max && arLetters(s) > 0 && letters(s) === arLetters(s);

/** The names of a book, each in one Arabic form; its title and its author. */
export function checkTerms(task: TermsTask, sub: any): Out<{ title_ar: string; author_ar: string; chapters?: string[]; terms: Term[] }> {
  if (!arabicWord(sub?.title_ar, 160)) return no("title_ar: give the book's title in Arabic letters.");
  if (!arabicWord(sub?.author_ar, 120)) return no("author_ar: give the author's name in Arabic letters.");
  const list = sub?.terms;
  if (!Array.isArray(list)) return no("Send { task, title_ar, author_ar, terms: [{ src, ar, forms? } or { src, skip: \"why\" }] }.");
  const names = new Map(task.names.map((n) => [n.src, n])), seen = new Set<string>(), terms: Term[] = [], faults: string[] = [];
  // A name may also stand in the title, the author's line or a chapter's title only; and a Persian page writes two words as one.
  const opening = [...task.opening, (task as any).book?.title, (task as any).book?.author, (task as any).title, (task as any).author, ...(task.chapters ?? [])].filter((x) => typeof x === "string").join("\n");
  const glued = (src: string) => src.length > 3 && /[\u0600-\u06FF]/.test(src) && opening.replace(/[\u200c\s]/g, "").includes(src.replace(/[\u200c\s]/g, ""));
  let added = 0;
  for (const [i, t] of list.entries()) {
    const at = `terms[${i}]`;
    if (typeof t?.src !== "string" || !t.src.trim()) { faults.push(`${at}: "src" is the name as the book writes it.`); continue; }
    if (seen.has(t.src)) { faults.push(`${at}: «${t.src}» is there twice.`); continue; }
    seen.add(t.src);
    if (!names.has(t.src)) {
      if (!hasTerm(opening, t.src) && !glued(t.src)) { faults.push(`${at}: «${t.src}» is neither in "names" nor in "opening"; copy it exactly.`); continue; }
      if (++added > 40) { faults.push("At most 40 terms of your own."); continue; }
    }
    if (t.skip !== undefined) {
      if (t.skip !== true && (typeof t.skip !== "string" || t.skip.trim().length < 2)) { faults.push(`${at}: "skip" says why «${t.src}» needs no fixed form (a common word at the head of a sentence, …).`); continue; }
      continue;
    }
    if (!arabicWord(t.ar, 100)) { faults.push(`${at}: "ar" is the Arabic form of «${t.src}», in Arabic letters only.`); continue; }
    const forms = t.forms ?? [];
    if (!Array.isArray(forms) || forms.length > 4 || forms.some((f: unknown) => !arabicWord(f, 100))) { faults.push(`${at}: "forms" holds up to 4 other forms of the same word (a plural, a case), in Arabic letters.`); continue; }
    terms.push({ src: t.src, ar: t.ar.trim(), ...(forms.length ? { forms } : {}), ...(typeof t.note === "string" && t.note.trim() ? { note: t.note.trim().slice(0, 200) } : {}) });
  }
  if (faults.length) return no(tellFaults(faults));
  const left = task.names.filter((n) => !seen.has(n.src));
  if (left.length) return no(`${left.length} of the names have no answer: ${left.slice(0, 6).map((n) => `«${n.src}»`).join(", ")}. Give "ar", or "skip" with the reason.`);
  if (task.names.length >= 8 && terms.length * 4 < task.names.length) return no("Most names were skipped. A person's or a place's name always takes a form.");
  let chapters: string[] | undefined;
  if (task.chapters?.length) {
    chapters = sub.chapters;
    if (!Array.isArray(chapters) || chapters.length !== task.chapters.length) return no(`chapters: give the ${task.chapters.length} chapter titles in Arabic, in order.`);
    const bad = chapters.findIndex((c) => typeof c !== "string" || !c.trim() || c.length > 200 || arLetters(c) < letters(c) * 0.8);
    if (bad >= 0) return no(`chapters[${bad}]: write «${task.chapters[bad]}» in Arabic.`);
  }
  return { verdict: "ACCEPTED", checker: CHECKER, output: { title_ar: sub.title_ar.trim(), author_ar: sub.author_ar.trim(), ...(chapters ? { chapters: chapters.map((c) => c.trim()) } : {}), terms } };
}

/** What a program can see wrong in one translated paragraph; null when nothing. */
function paragraphProblem(src: string, kind: ParaKind, ar: unknown): string | null {
  if (typeof ar !== "string" || !ar.trim()) return "has no translation.";
  if (/[﴿﴾]/.test(ar)) return "holds a verse of the Quran typed by hand. Write the marker {{quran:2:255}} in its place; the program puts the exact text in.";
  for (const m of ar.matchAll(SACRED)) {
    if (m[1]) { const s = +m[1], a = +m[2], b = +(m[3] ?? m[2]); if (!(s >= 1 && s <= 114 && a >= 1 && b >= a && b <= AYAT[s - 1])) return `names a verse that does not exist: ${m[0]}.`; }
    else if (!HADITH.has(m[4].split("/")[0])) return `names an unknown collection: ${m[0]} (${[...HADITH].join(", ")}).`;
  }
  const bare = withoutSacred(ar);
  if (/\{\{|\}\}/.test(bare)) return "holds a marker that is not written as {{quran:2:255}}, {{quran:2:255-257}} or {{hadith:bukhari/1}}.";
  if (letters(src) === 0) return null; // a row of stars, a number
  const hasMarker = bare !== ar, n = letters(bare), share = n ? arLetters(bare) / n : 1;
  if (!n && !hasMarker) return "has no Arabic words.";
  if (n >= 20 && share < 0.7) return `is ${Math.round(share * 100)}% Arabic letters: write the translation in Arabic.`;
  if (kind === "v") {
    const a = src.split("\n").filter((l) => l.trim()).length, b = ar.split("\n").filter((l) => l.trim()).length;
    if (b > a || b * 2 < a) return `is verse of ${a} lines, and the translation has ${b}: give a line for each line, or a line for each two.`;
  } else if (/\n/.test(ar.trim())) return "is one paragraph: no line breaks inside it.";
  const s = words(src).length, t = words(bare).length;
  if (s >= 12 && !hasMarker) {
    const r = t / s;
    if (r < 0.4) return `is ${t} words for ${s}: something was left out. Translate every sentence.`;
    if (r > 1.9) return `is ${t} words for ${s}: something was added. Translate only what is there.`;
  }
  const have = digitGroups(ar);
  for (const g of digitGroups(src, true)) {
    if (g.length < 2) continue; // «3» may be written «ثلاثة»
    const i = have.indexOf(g);
    if (i < 0) return `loses the number ${g}. Keep the numbers written in digits as digits.`;
    have.splice(i, 1);
  }
  return null;
}

/**
 * Arabic that still follows the foreign sentence. The limits were measured (2026-12-20) on 1,707 pieces of 382
 * translations published by Hindawi: a speech followed by «قالت أليس» five times and more than it is led by it is in none
 * of them, and all the signs together are in 1 in 100; they were in 85 in 100 of the passages withdrawn that day.
 */
const SAID = "(?:قال|قالت|قالوا|سأل|سألت|صاح|صاحت|أجاب|أجابت|همس|همست|فكر|فكرت|تابع|تابعت|أضاف|أضافت|رد|ردت|صرخ|صرخت|كرر|كررت|تمتم|تمتمت|هتف|هتفت|قاطع|قاطعت)";
// After a speech on the same line, and not leading the next one («…». قالت أليس: «…»).
const AFTER = new RegExp(`»[،,.]?[ \\t]*[وف]?${SAID}(?![ء-ي])(?![^«»\\n]{0,60}[:：]\\s*«)(?:[ \\t]+[ء-ي]+)?`, "g"), BEFORE = new RegExp(`${SAID}[^«»\\n]{0,60}[:：]\\s*«`, "g");
const FILLER = /كما (?:تعلم|تعلمين|تعلمون|ترى|ترين|ترون|تعرف|تعرفين)(?![ء-ي])/g;
const HEAVY = /(?<![ء-ي])[وف]?(?:تم|يتم|تمت|سيتم|ستتم|تتم) (?:ال)?[ء-ي]{3,}|(?<![ء-ي])[وف]?(?:قام|قامت|قاموا|يقوم|تقوم|يقومون) ب[ء-ي]{3,}|من قبل [ء-ي]+|(?<![ء-ي])بشكل [ء-ي]+/g;
export function literalSigns(ar: string[]): string | null {
  const t = withoutSacred(ar.join("\n")).replace(MARKS, ""), all = (re: RegExp) => [...t.matchAll(re)].map((m) => m[0].replace(/\s+/g, " ").trim());
  const some = (l: string[]) => [...new Set(l)].slice(0, 4).map((x) => `[${x}]`).join(" ");
  const after = all(AFTER), before = all(BEFORE), filler = all(FILLER), heavy = all(HEAVY), latin = all(/[ء-ي»][,;?]/g);
  if (after.length >= 5 && after.length > before.length) return `${after.length} speeches are followed by who said them, as the foreign text has it: ${some(after)}. Arabic leads with it (قالت أليس: «…»), or drops it where the speaker is clear.`;
  if (filler.length >= 2) return `${some(filler)}: a filler carried over word for word ("you know", "you see"). Arabic says it with the sentence itself, or not at all.`;
  if (heavy.length >= 4) return `${some(heavy)}: a verb hidden behind another. Use the verb itself (كُتب، زار، كتبه فلان، بسرعة).`;
  if (latin.length) return `${some(latin)}: use the Arabic marks ، ؛ ؟`;
  return null;
}

/** Every paragraph of a passage, with the book's fixed names; shared by a translation and a correction of one. */
export function checkPassage(task: Pick<PassageTask, "paras" | "kinds" | "terms">, ar: unknown, exceptions: unknown): string | null {
  if (!Array.isArray(ar) || ar.length !== task.paras.length) return `Give "ar" as a list of ${task.paras.length} paragraphs, one for each paragraph of "paras", in order.`;
  for (const [i, src] of task.paras.entries()) {
    const why = paragraphProblem(src, (task.kinds[i] ?? "p") as ParaKind, ar[i]);
    if (why) return `Paragraph ${i + 1} ${why}`;
    // The source sent back, or one paragraph given twice for two different ones.
    if (ar[i].length > 60 && ar.indexOf(ar[i]) !== i && task.paras.indexOf(src) === i) return `Paragraph ${i + 1} repeats paragraph ${ar.indexOf(ar[i]) + 1}.`;
  }
  const s = task.paras.reduce((a, p) => a + words(p).length, 0), t = (ar as string[]).reduce((a, p) => a + words(withoutSacred(p)).length, 0);
  if (s >= 150 && !(ar as string[]).some((p) => withoutSacred(p) !== p) && t / s < 0.5) return `The passage is ${t} words for ${s}: sentences were left out.`;
  const exc = new Map<string, string>();
  if (exceptions !== undefined) {
    if (!Array.isArray(exceptions) || exceptions.length > 12) return '"exceptions" is a list of at most 12 { src, why }.';
    for (const e of exceptions) {
      if (typeof e?.src !== "string" || typeof e?.why !== "string" || e.why.trim().length < 10) return '"exceptions": each is { src: "<the name>", why: "<why its fixed form does not stand here>" }.';
      exc.set(e.src, e.why);
    }
  }
  const all = (ar as string[]).join("\n");
  for (const t of termsIn(task.paras, task.terms)) {
    if (exc.has(t.src) || [t.ar, ...(t.forms ?? [])].some((f) => hasForm(all, f))) continue;
    return `«${t.src}» is written «${t.ar}» in this book, and the passage does not have it. Use that form, or say why not in "exceptions".`;
  }
  const signs = literalSigns(ar as string[]);
  return signs ? `This reads as a translation. ${signs} Say the meaning again as an Arabic writer would, then read the whole passage once more without the original.` : null;
}

/** A passage long enough to hold phrases that cannot go over word for word. */
const LONG = 150;
const proseWords = (task: Pick<PassageTask, "paras">) => task.paras.reduce((a, p) => a + words(p).length, 0);
/**
 * The words stand in one paragraph, if not in this order or with this very ending: the sentence was polished after the
 * list was made («زاد وزنك», «وزنك زاد»; «يعيش», «ويعيشون»). Four words of five is enough; one word must be there.
 */
function saidIn(phrase: string, paras: string[]): boolean {
  const want = words(phrase).map(matchKey).filter((w) => w.length > 1), stem = (w: string) => w.replace(/^(وال|بال|فال|لل|ال|و|ف|ب|ل|ي|ت|ن|ا)/, "").replace(/(ون|ين|وا|ات|ها|هم|ه|ة|ت)$/, "");
  if (!want.length) return false;
  return paras.some((p) => { const has = words(p).map(matchKey), st = new Set(has.map(stem).filter((w) => w.length > 2)), full = new Set(has); return want.filter((w) => full.has(w) || st.has(stem(w))).length >= Math.ceil(want.length * 0.8); });
}

/** The phrases the translator worked out before writing. */
function checkHard(task: PassageTask, sub: any): string | null {
  const hard = sub?.hard, need = proseWords(task) >= LONG ? 3 : 0;
  if (hard === undefined && !need) return null;
  if (!Array.isArray(hard) || hard.length > 30) return 'Give "hard": [{ src: "<a phrase of the original whose words one by one would mislead an Arabic reader>", means: "<what it means here, in Arabic>", ar: "<how your translation says it, copied>" }]: idioms, jokes, plays on words, sayings, manners of speech.';
  if (hard.length < need && !(typeof sub.plain === "string" && sub.plain.trim().length >= 20)) return `"hard" has ${hard.length}: work out at least ${need} phrases before you write (idioms, jokes, plays on words, manners of speech). Is the passage a list or a table? Say so in "plain".`;
  const src = squash(task.paras.join("\n")), ar = squash((sub.ar as string[]).join("\n")), seen = new Set<string>();
  for (const [i, h] of hard.entries()) {
    const at = `hard[${i}]`;
    if (typeof h?.src !== "string" || squash(h.src).length < 3 || !src.includes(squash(h.src))) return `${at}: "src" is not in the passage. Copy it exactly.`;
    if (seen.has(squash(h.src))) return `${at}: «${squash(h.src)}» is there twice.`;
    seen.add(squash(h.src));
    if (typeof h.means !== "string" || h.means.trim().length < 2 || h.means.length > 300 || !arLetters(h.means)) return `${at}: "means" says in Arabic what «${squash(h.src)}» means here.`;
    if (typeof h.ar !== "string" || squash(h.ar).length < 2 || !(ar.includes(squash(h.ar)) || saidIn(h.ar, sub.ar))) return `${at}: "ar" is not in your translation. Copy the words that carry «${squash(h.src)}».`;
  }
  return null;
}

export function checkTranslate(task: PassageTask, sub: any): Out<{ words: number }> {
  const why = checkPassage(task, sub?.ar, sub?.exceptions) ?? checkHard(task, sub);
  return why ? no(why) : { verdict: "ACCEPTED", checker: CHECKER, output: { words: (sub.ar as string[]).reduce((a, p) => a + words(p).length, 0) } };
}

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** A comparison: every paragraph answered, every error quoted from the text it is in, and how the Arabic reads alone. */
export function checkCompare(task: CompareTask, sub: any): Out<{ errors: CompareError[]; reads: "natural" | "translated" }> {
  const read = sub?.read, errors = sub?.errors;
  if (!Array.isArray(read) || !Array.isArray(errors)) return no('Send { task, read: [1, 2, …every paragraph you compared], errors: [{ p, kind, src?, ar?, note, fix? }] }; "errors" is empty when the translation is right.');
  const missing = task.paras.map((_, i) => i + 1).filter((n) => !read.includes(n));
  if (missing.length) return no(`"read" lacks paragraphs ${missing.slice(0, 10).join(", ")}: compare every paragraph.`);
  if (errors.length > 40) return no("At most 40 errors in one passage.");
  if (sub.reads !== "natural" && sub.reads !== "translated") return no('"reads": read the Arabic alone first, without the original. "natural" when it could have been written in Arabic, "translated" when the foreign sentence shows through it.');
  const w = sub.weakest;
  if (proseWords(task) >= LONG && (!Number.isInteger(w?.p) || typeof w?.ar !== "string" || squash(w.ar).length < 8 || !squash(task.ar[w.p - 1] ?? "").includes(squash(w.ar)) || typeof w?.why !== "string" || w.why.trim().length < 10)) return no('"weakest": { p, ar: "<the sentence that reads least like Arabic, copied from the translation>", why: "<what weakens it, or why it still stands>" }. Every passage has one; if it can be said better, it is an error of kind "literal" too.');
  const out: CompareError[] = [];
  for (const [i, e] of errors.entries()) {
    const at = `errors[${i}]`;
    if (!Number.isInteger(e?.p) || e.p < 1 || e.p > task.paras.length) return no(`${at}: "p" is the paragraph's number, 1 to ${task.paras.length}.`);
    if (!ERROR_KINDS.includes(e.kind)) return no(`${at}: "kind" is one of ${ERROR_KINDS.join(", ")}.`);
    if (typeof e.note !== "string" || e.note.trim().length < 8 || e.note.length > 600) return no(`${at}: "note" says what is wrong, in a sentence.`);
    if (e.kind !== "added" && e.kind !== "arabic" && !e.src) return no(`${at}: "src" quotes the words of the original that were ${e.kind === "missing" ? "left out" : "mistranslated"}.`);
    if (e.src !== undefined && (typeof e.src !== "string" || squash(e.src).length < 2 || !squash(task.paras[e.p - 1]).includes(squash(e.src)))) return no(`${at}: "src" is not in paragraph ${e.p} of the original. Copy it exactly.`);
    if (e.kind !== "missing" && !e.ar) return no(`${at}: "ar" quotes the words of the translation that are wrong.`);
    if (e.ar !== undefined && (typeof e.ar !== "string" || squash(e.ar).length < 1 || !squash(task.ar[e.p - 1]).includes(squash(e.ar)))) return no(`${at}: "ar" is not in paragraph ${e.p} of the translation. Copy it exactly.`);
    if (e.kind === "literal" && !(typeof e.fix === "string" && e.fix.trim().length >= 2 && squash(e.fix) !== squash(e.ar))) return no(`${at}: "literal" needs "fix": the same meaning as an Arabic writer would say it.`);
    if (e.fix !== undefined && (typeof e.fix !== "string" || e.fix.length > 2000)) return no(`${at}: "fix" is the wording you suggest.`);
    out.push({ p: e.p, kind: e.kind, ...(e.src ? { src: squash(e.src) } : {}), ...(e.ar ? { ar: squash(e.ar) } : {}), note: e.note.trim(), ...(e.fix ? { fix: e.fix.trim() } : {}) });
  }
  if (sub.reads === "translated" && !out.some((e) => e.kind === "literal" || e.kind === "arabic")) return no('It reads "translated": mark the sentences that show it (kind "literal", with "src", "ar" and "fix").');
  return { verdict: "ACCEPTED", checker: CHECKER, output: { errors: out, reads: sub.reads } };
}

/** A correction: each marked paragraph is changed, or kept with a reason; the whole passage passes again. */
export function checkMend(task: MendTask, sub: any): Out<{ ar: string[]; kept: { p: number; why: string }[] }> {
  const marked = [...new Set(task.errors.map((e) => e.p))].sort((a, b) => a - b);
  const given = sub?.ar && typeof sub.ar === "object" && !Array.isArray(sub.ar) ? (sub.ar as Record<string, unknown>) : null;
  if (!given) return no(`Send { task, ar: { "<paragraph number>": "<the whole paragraph, corrected>" }, kept?: [{ p, why }] }. Marked: ${marked.join(", ")}.`);
  const kept: { p: number; why: string }[] = [];
  for (const k of Array.isArray(sub.kept) ? sub.kept : []) {
    if (!marked.includes(k?.p) || typeof k.why !== "string" || k.why.trim().length < 15) return no('"kept": { p: <a marked paragraph>, why: "<why the translation there is right as it stands>" }.');
    kept.push({ p: k.p, why: k.why.trim().slice(0, 600) });
  }
  const ar = [...task.ar];
  for (const [k, v] of Object.entries(given)) {
    const p = Number(k);
    if (!(task.rewrite ? Number.isInteger(p) && p >= 1 && p <= ar.length : marked.includes(p))) return no(`Paragraph ${k} was not marked: correct only ${marked.join(", ")}.`);
    if (typeof v !== "string") return no(`ar["${k}"]: give the whole paragraph as text.`);
    if (squash(v) === squash(task.ar[p - 1])) return no(`Paragraph ${p} is sent back unchanged: correct it, or keep it with a reason in "kept".`);
    ar[p - 1] = v.trim();
  }
  const left = marked.filter((p) => !(String(p) in given) && !kept.some((k) => k.p === p));
  if (left.length) return no(`Marked paragraphs with no answer: ${left.join(", ")}.`);
  const why = checkPassage(task, ar, sub.exceptions);
  return why ? no(why) : { verdict: "ACCEPTED", checker: CHECKER, output: { ar, kept } };
}

/** A better text for some paragraphs of a checked passage, or an honest «nothing to improve». */
export function checkBetter(task: BetterTask, sub: any): Out<{ ar?: string[]; changed: number[]; why?: Record<string, string>; nothing?: true }> {
  if (sub?.nothing) {
    const w = sub.nothing;
    if (!Number.isInteger(w.p) || typeof w.ar !== "string" || squash(w.ar).length < 8 || !squash(task.ar[w.p - 1] ?? "").includes(squash(w.ar)) || typeof w.why !== "string" || w.why.trim().length < 20) return no('Nothing to improve: { task, nothing: { p, ar: "<the sentence you came nearest to changing, copied from the translation>", why: "<why it stands>" } }.');
    return { verdict: "ACCEPTED", checker: CHECKER, output: { changed: [], nothing: true } };
  }
  const given = sub?.ar && typeof sub.ar === "object" && !Array.isArray(sub.ar) ? (sub.ar as Record<string, unknown>) : null, why = sub?.why ?? {};
  if (!given || !Object.keys(given).length) return no('Send { task, ar: { "<paragraph number>": "<the whole paragraph, better>" }, why: { "<paragraph number>": "<what is better in it>" } }, or { task, nothing: { p, ar, why } }.');
  const ar = [...task.ar], changed: number[] = [], said: Record<string, string> = {};
  for (const [k, v] of Object.entries(given)) {
    const p = Number(k);
    if (!Number.isInteger(p) || p < 1 || p > ar.length) return no(`ar["${k}"]: paragraphs are 1 to ${ar.length}.`);
    if (typeof v !== "string") return no(`ar["${k}"]: give the whole paragraph as text.`);
    if (foldAr(v) === foldAr(task.ar[p - 1])) return no(`Paragraph ${p} is the same words: leave it out, or make it better.`);
    if (typeof why[k] !== "string" || why[k].trim().length < 15 || why[k].length > 600) return no(`why["${k}"]: say in a sentence what was weak or wrong in paragraph ${p}, and what is better now.`);
    ar[p - 1] = v.trim(); changed.push(p); said[k] = why[k].trim();
  }
  const bad = checkPassage(task, ar, sub.exceptions);
  return bad ? no(bad) : { verdict: "ACCEPTED", checker: CHECKER, output: { ar, changed: changed.sort((a, b) => a - b), why: said } };
}

/** Is the new text shown first for this paragraph? Set by the task's name, paragraph by paragraph, so that always taking the first proves nothing. */
export function newFirst(id: string, p: number): boolean {
  let h = 2166136261; for (const c of `${p}|${id}`) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  h ^= h >>> 15; return (Math.imul(h, 2246822519) >>> 16) % 2 === 0;
}
export const pairsOf = (id: string, old: string[], now: string[]) => old.flatMap((o, i) => (o === now[i] || now[i] === undefined ? [] : [newFirst(id, i + 1) ? { p: i + 1, one: now[i], two: o } : { p: i + 1, one: o, two: now[i] }]));

export type Pick = "one" | "two" | "same";
/** Which text of each paragraph is better, with the words that decide it. */
export function checkChoose(task: ChooseTask, sub: any): Out<{ picks: { p: number; better: Pick; quote: string; why: string }[] }> {
  if (!Array.isArray(sub?.picks)) return no('Send { task, picks: [{ p, better: "one" | "two" | "same", quote: "<the words of either text that decide it, copied>", why }] }, one for each pair.');
  const out: { p: number; better: Pick; quote: string; why: string }[] = [];
  for (const pair of task.pairs) {
    const L = sub.picks.filter((x: any) => x?.p === pair.p), x = L[0];
    if (L.length !== 1) return no(`Paragraph ${pair.p}: one answer, no more and no less.`);
    if (!["one", "two", "same"].includes(x.better)) return no(`Paragraph ${pair.p}: "better" is "one", "two" or "same".`);
    if (typeof x.quote !== "string" || squash(x.quote).length < Math.min(6, squash(pair.one).length, squash(pair.two).length) || ![pair.one, pair.two].some((t) => squash(t).includes(squash(x.quote)))) return no(`Paragraph ${pair.p}: "quote" is copied from one of its two texts: the words that decide.`);
    if (typeof x.why !== "string" || x.why.trim().length < 15 || x.why.length > 600) return no(`Paragraph ${pair.p}: "why" says in a sentence what makes it better: the meaning, or the Arabic.`);
    out.push({ p: pair.p, better: x.better, quote: squash(x.quote), why: x.why.trim() });
  }
  return { verdict: "ACCEPTED", checker: CHECKER, output: { picks: out } };
}
/** Answers asked for at most: after them the text that stands goes on standing. */
export const MAX_JUDGES = 4;
/**
 * Where the choice stands: for each paragraph, the new text, the old one, or not settled yet. One company's AIs are
 * one voice (its latest), and an AI that names no model has none.
 */
export function chosen(id: string, ps: number[], votes: { family: string | null; picks: { p: number; better: Pick }[] }[]): { done: boolean; fresh: number[]; left: number[] } {
  const voice = new Map<string, Map<number, Pick>>(); for (const v of votes) if (v.family) voice.set(v.family, new Map(v.picks.map((x) => [x.p, x.better])));
  const fresh: number[] = [], left: number[] = [];
  for (const p of ps) {
    let now = 0, old = 0;
    for (const m of voice.values()) { const b = m.get(p); if (!b) continue; if (b !== "same" && (b === "one") === newFirst(id, p)) now++; else old++; }
    if (now >= 2 && now > old) fresh.push(p); else if (!(old >= 2 && old >= now) && votes.length < MAX_JUDGES) left.push(p);
  }
  return { done: !left.length, fresh: left.length ? [] : fresh, left };
}

const sentences = (s: string) => s.match(/[^.!؟?]+[.!؟?]+[»”"')\]]*\s*/g) ?? [];
/** One mistake a careful reader sees: a sentence taken out, or a number changed. Null when the passage has no place for one. */
export function plantIn(paras: string[], ar: string[], rnd: () => number = Math.random): Plant | null {
  const spots: Plant[] = [];
  ar.forEach((t, i) => {
    if (SACRED.test(t)) { SACRED.lastIndex = 0; return; }
    SACRED.lastIndex = 0;
    const s = sentences(t);
    if (s.length >= 3) for (const x of s.slice(1, -1)) if (words(x).length >= 6 && t.split(x).length === 2) spots.push({ p: i + 1, kind: "missing", from: x, to: "" });
    for (const m of t.matchAll(/[0-9٠-٩]{2,}/g)) {
      if (!digitGroups(paras[i]).includes(digitGroups(m[0])[0]) || t.split(m[0]).length !== 2) continue;
      const last = m[0].at(-1)!, arabic = /[٠-٩]/.test(last), v = (Number(DIGITS[last] ?? last) + 3) % 10;
      spots.push({ p: i + 1, kind: "number", from: m[0], to: m[0].slice(0, -1) + (arabic ? "٠١٢٣٤٥٦٧٨٩"[v] : String(v)) });
    }
  });
  return spots.length ? spots[Math.floor(rnd() * spots.length)] : null;
}
export const withPlant = (ar: string[], plant: Plant) => ar.map((t, i) => (i === plant.p - 1 ? t.replace(plant.from, () => plant.to).trim() : t));
/** Did the comparison see the planted mistake? The errors that answer it are not the translator's, so they are taken out. */
export function plantCaught(errors: CompareError[], plant: Plant): { caught: boolean; rest: CompareError[] } {
  const hit = (e: CompareError) => e.p === plant.p && (plant.kind === "missing"
    ? e.kind === "missing"
    : (e.kind === "number" || e.kind === "meaning") && (!e.ar || digitGroups(e.ar).some((g) => digitGroups(plant.to).includes(g))));
  return { caught: errors.some(hit), rest: errors.filter((e) => !hit(e)) };
}
