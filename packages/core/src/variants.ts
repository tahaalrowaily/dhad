// Which word is right where two copies of a book differ (section «variant», docs/PLAN-whole-project.md, part 2). The
// comparison of the typed books with their other prints (tools/book-versions.ts) found the places where one letter or one
// word of two copies is not the same: «قضاة» in one and «قصاة» in the other. A program can find them; which one the author
// wrote only a reader can say. The task gives a passage with those words taken out and numbered, and for each gap what
// the copies have there, in an order that says nothing of which copy the site shows: nobody can lean towards ours.
//
//   kept     { …, _cut, places: [[start, end], …], v: [[[words, [print, …]], …], …], prints: [name, …] }     a line of a file
//   task     { id, book, text: "… ⟦1⟧ …", places: [{ n, a, b, c? }] }                                        as the agent gets it
//   answer   { task, picks: [{ n, pick: "a" | "b" | "c" | "both" | "neither", own?, why }] }
//
// The text of a book is never changed by an answer: the page shows, beside the word, what the other copy has and which
// one the volunteers' AIs held to be right.

import { matchKey } from "./normalize.ts";
import { cutText, dropMarks, headWords } from "./cut.ts";

export const VARIANT_CHECKER_VERSION = "variants-0.1.0";
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: VARIANT_CHECKER_VERSION });
const LETTER = "abcd";
const MARKS = /[ً-ٰٟـ]/g;
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** What a print has at a place, and which of the task's prints have it (their numbers in `prints`). */
export type Other = [words: string, prints: number[]];
export interface VariantCut { id: string; section: "variant"; book: { title: string; author?: string | null; part?: number; page?: string }; head?: string; _cut: { ref: string; from: number; to: number }; places: [number, number][]; v: Other[][]; prints: string[] }
/** `at` and `readings` are the program's: the agent is sent the letters alone (variantView). */
export interface VariantPlace { n: number; at: [number, number]; readings: string[]; from: number[][] }
export interface VariantTask { id: string; section: "variant"; book: VariantCut["book"]; head?: string; text: string; places: VariantPlace[]; prints: string[] }

const plain = (s: string) => s.replace(MARKS, "").replace(/^[^ء-ي]+|[^ء-ي]+$/g, "").replace(/\s+/g, " ").trim();

/** The task whole, from the part's text as its pack holds it. The first reading of a place is the text's own word. */
export function variantTask(slim: VariantCut, raw: string): VariantTask {
  const { _cut, places: kept, v, head, prints, ...rest } = slim, { text, places } = dropMarks(cutText(raw, _cut.from, _cut.to), kept), h = headWords(head);
  return { ...rest, ...(h ? { head: h } : {}), text, places: places.map(([s, e], i) => ({ n: i + 1, at: [s, e], readings: [plain(text.slice(s, e)), ...v[i].map((x) => x[0])], from: v[i].map((x) => x[1]) })), prints };
}
/** The order the readings of a place are lettered in: another at every place, always the same for the same place. */
export function lettered(id: string, p: { n: number; readings: string[] }): number[] {
  const k = p.readings.length, by = hash(`${id}#${p.n}`), L = p.readings.map((_, i) => (i + by) % k);
  return (by >>> 8) & 1 ? L.reverse() : L;
}
/** The task as an agent gets it: the words that differ taken out of the text, and the readings by letter. */
export function variantView(t: VariantTask) {
  let text = "", at = 0;
  for (const p of t.places) { text += t.text.slice(at, p.at[0]) + `⟦${p.n}⟧`; at = p.at[1]; }
  return {
    id: t.id, section: t.section, book: t.book, ...(t.head ? { head: t.head } : {}), text: text + t.text.slice(at),
    places: t.places.map((p) => ({ n: p.n, ...Object.fromEntries(lettered(t.id, p).map((i, k) => [LETTER[k], p.readings[i]])) })),
  };
}
/** One for the passage, and about one for every two places: a place is a line to read and a word to weigh. */
export const variantPrice = (places: number) => Math.min(12, 2 + Math.ceil(places * 0.75));

export interface Pick { at: [number, number]; here: string; others: [string, string[]][]; pick: number | "both" | "neither"; own?: string; why: string; near: [string, string] }
const around = (text: string, [s, e]: [number, number]): [string, string] => [text.slice(Math.max(0, s - 40), s).replace(/^\S*\s/, "").replace(/\s+/g, " "), text.slice(e, e + 40).replace(/\s\S*$/, "").replace(/\s+/g, " ")];

export function checkVariants(task: VariantTask, sub: any) {
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.picks)) return reject('Send { task, picks: [{ n, pick, why }] }, one for each place.');
  const by = new Map<number, any>(sub.picks.map((p: any) => [Number(p?.n), p]));
  if (by.size !== task.places.length || sub.picks.length !== by.size || task.places.some((p) => !by.has(p.n))) return reject(`answer every place once: ${task.places.length} places, numbered 1 to ${task.places.length}`);
  const picks: Pick[] = [];
  for (const p of task.places) {
    const g = by.get(p.n), at = `place ${p.n}`, order = lettered(task.id, p), letters = [...LETTER.slice(0, order.length)], why = String(g.why ?? "").replace(/\s+/g, " ").trim(), n = why.split(" ").filter(Boolean).length;
    if (n < 3 || n > 60 || (why.match(/[ء-ي]/g)?.length ?? 0) <= (why.match(/[A-Za-z]/g)?.length ?? 0)) return reject(`${at}: "why" says in Arabic, in 3 to 60 words, what decides it`);
    const k = letters.indexOf(String(g.pick ?? "")), pick = k >= 0 ? order[k] : g.pick;
    if (typeof pick !== "number" && pick !== "both" && pick !== "neither") return reject(`${at}: "pick" is one of ${letters.join(", ")}, both, neither`);
    let own: string | undefined;
    if (pick === "neither") {
      own = String(g.own ?? "").replace(/\s+/g, " ").trim();
      if (!/^[ء-يً-ٰٟ ]+$/.test(own) || own.split(" ").length > 6) return reject(`${at}: "neither" comes with "own", the word you hold to be right: one to six Arabic words. When you have none, choose the nearer of the two, or both`);
      if (p.readings.some((r) => matchKey(r) === matchKey(own!))) return reject(`${at}: "own" is one of the readings given; pick its letter`);
    } else if (g.own !== undefined && g.own !== null && g.own !== "") return reject(`${at}: "own" goes with "neither" only`);
    picks.push({ at: p.at, here: task.text.slice(...p.at), others: p.readings.slice(1).map((w, i) => [w, p.from[i].map((x) => task.prints[x]).filter(Boolean)]), pick, ...(own ? { own } : {}), why, near: around(task.text, p.at) });
  }
  return { verdict: "ACCEPTED" as const, checker: VARIANT_CHECKER_VERSION, output: { picks } };
}

/** What a reading of the task says for each place: which copy is right, both, or a word of the reader's own. */
export function variantPlaces(output: any): Map<string, string> {
  return new Map((output?.picks ?? []).map((p: Pick) => [`${p.at[0]}-${p.at[1]}`, p.pick === "neither" ? `own:${matchKey(p.own ?? "")}` : String(p.pick)]));
}
/** An answer in words, for the third reader and the record of the work. */
export const variantSays = (p: { readings: string[] } | undefined, a: string) => (a === "both" ? "both are sound here" : a.startsWith("own:") ? `neither, but «${a.slice(4)}»` : p?.readings[Number(a)] ? `«${p.readings[Number(a)]}»` : a);

export const variantBrief = () => 'Two typed copies of this book differ in a few words. "text" is a passage of it with those words taken out and numbered ⟦1⟧, ⟦2⟧…, and "places" gives for each what the copies have there ("a", "b", sometimes "c"). Say which one belongs there: { task, picks: [{ n, pick: "a" | "b" | "both" | "neither", own?, why }] }, one for every place. "why", in Arabic, names what decides it in a few words: the grammar, the sentence, the name of the man, the verse\'s meter. "both" is for two words that are equally sound there, when nothing in the passage decides. "neither" is for two misprints, with the right word in "own".';

/** What a page calls the parts of an answer (apps/api/src/said.ts gives them, apps/site/src/topics.js names them). */
export const VARIANT_FIELDS: Record<string, { ar: string }> = { right: { ar: "الأصح" }, other: { ar: "الأخرى" }, near: { ar: "موضعها" }, here: { ar: "في النص المعروض" }, copy: { ar: "كما في" }, why: { ar: "السبب" } };

// ---------- which differences are worth a reader ----------

const DOTLESS: Record<string, string> = { ب: "ٮ", ت: "ٮ", ث: "ٮ", ن: "ٮ", ي: "ٮ", ئ: "ٮ", ى: "ٮ", ج: "ح", خ: "ح", ذ: "د", ز: "ر", ش: "س", ض: "ص", ظ: "ط", غ: "ع", ق: "ف", ة: "ه", ؤ: "و", أ: "ا", إ: "ا", آ: "ا", ء: "" };
/** A word without its dots, as the oldest hands wrote it: two readings that share it were most likely confused. */
export const dotless = (s: string) => [...s.replace(MARKS, "").replace(/\s/g, "")].map((c) => DOTLESS[c] ?? c).join("");
/** Spelling alone: hamzas and their seats, long vowels the old hands left out, a word written on to the next, «الصلوة» for «الصلاة», «بغداذ» for «بغداد». A word may be reduced in more ways than one; two words that share one of them are spellings of each other. */
function skeletons(s: string): Set<string> {
  const w = s.replace(MARKS, "").replace(/(صل|زك|حي|مشك|نج|من)وة(?=\s|$)/g, "$1اة").replace(/ربوا(?=\s|$)/g, "ربا").replace(/بغدا[دذ]|بغدان/g, "بغداد"), out = new Set<string>();
  for (const seat of [(x: string) => x.replace(/[ئؤ]/g, "ء"), (x: string) => x.replace(/ئ/g, "ي").replace(/ؤ/g, "و").replace(/ء(?=\s|$)/g, "ي")]) for (const end of [(x: string) => x, (x: string) => x.replace(/[اى](?=\s|$)/g, "ؿ")]) {
    const k = matchKey(end(seat(w))).replace(/\s/g, "").replace(/[ءأإآٱا]/g, "").replace(/ي+/g, "ي").replace(/و+/g, "و").replace(/[هت]$/, "ه").replace(/^(و?ف?لعص|و?ف?ليمن|و?ف?لمهتد|و?ف?لقض)ي$/, "$1");
    out.add(k);
  }
  return out;
}
/** «إلى» and «إلا» end alike and are two words. */
const ILA = /^[وف]?(?:إلى|إلا|الى|الا|ألا|علا|على)$/;
const oneWord = (a: string, b: string) => { const A = a.replace(MARKS, ""), B = b.replace(MARKS, ""); if (ILA.test(A) && ILA.test(B)) return matchKey(A) === matchKey(B); const y = skeletons(b); return [...skeletons(a)].some((x) => y.has(x)); };
/** The readings of a place, those that are one word spelled in two ways («ننتهى», «ننتهي») given once, with the copies of both. */
export function asOne(L: Other[]): Other[] {
  const out: Other[] = [];
  for (const [w, from] of L) { const at = out.findIndex(([x]) => oneWord(x, w)); if (at < 0) out.push([w, from]); else out[at] = [out[at][0], [...new Set([...out[at][1], ...from])].sort((a, b) => a - b)]; }
  return out;
}
/** Two ways to say one thing, which no passage decides. */
const SAME = new Set(["ذاك ذلك", "الزاء الزاي", "هاهنا هنا"]);
const TRANSMIT = /^(?:و|ف)?(?:قال|قالا|قالوا|حدثنا|حدثني|حدثناه|ثنا|ثني|ثناه|نا|انا|انبا|انبانا|انباني|انبا|اخبرنا|اخبرني|اخبرناه|ابنا|قثنا|سمعت|عن|انه|ان|ح)$/;
const HONOUR = /^(?:ص|صلي|الله|عليه|عليهم|عليها|وسلم|وعلي|اله|واله|رضي|رضوان|عنه|عنها|عنهما|عنهم|تعالي|سبحانه|عز|وجل|جل|وعز|رحمه|رحمهم|السلام|سلام|النبي|رسول|نبي|تبارك|كرم|وجهه)$/;
const CLITIC = /^(?:و|ف)/;

/** Edit distance, stopped once it passes `most`. */
export function distance(a: string, b: string, most = 99): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) { next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); low = Math.min(low, next[j]); }
    if (low > most) return low; row = next;
  }
  return row[b.length];
}
/**
 * Is a difference one a reader can decide? Two words of Arabic letters that look alike, so that one was likely miscopied
 * from the other; not another spelling, a shortened «حدثنا», a prayer after a name, or a و more or less. Two words with
 * nothing in common are another wording, which the passage alone cannot decide.
 */
export function worthAsking(ours: string, theirs: string): boolean {
  const A = matchKey(ours).split(" ").filter(Boolean), B = matchKey(theirs).split(" ").filter(Boolean);
  if (!A.length || !B.length || A.length > 3 || B.length > 3) return false;
  const words = [...ours.split(" "), ...theirs.split(" ")];
  if (words.some((w) => /[^ء-يً-ٰٟـ]/.test(w)) || [...A, ...B].some((w) => w.length < 2)) return false;
  if (A.every((w) => TRANSMIT.test(w)) || B.every((w) => TRANSMIT.test(w)) || A.every((w) => HONOUR.test(w)) || B.every((w) => HONOUR.test(w))) return false;
  const a = A.join(""), b = B.join("");
  if (oneWord(ours, theirs) || SAME.has([a, b].sort().join(" ")) || a.replace(CLITIC, "") === b.replace(CLITIC, "") || a.replace(CLITIC, "") === b || a === b.replace(CLITIC, "")) return false;
  const x = dotless(a), y = dotless(b), long = Math.max(x.length, y.length);
  if (long < 3) return false;
  return x === y || distance(x, y, 3) <= (long < 5 ? 1 : long < 9 ? 2 : 3);
}
