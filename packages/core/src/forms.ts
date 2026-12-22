// The form engine: one checker for the kinds whose answer is a few named fields about one thing that is no passage of a
// held text: a page of a manuscript, a manuscript's last page, a word of today's dialects. The program checks the form
// of each field (a choice from its list, a number in its range, Arabic words, a root the dictionaries have); what a
// field should say only a second reader can tell, so each field is a place of its own: where two readers fill it alike
// it is agreed, and where they differ a third is asked about that field alone (settle.ts, third.ts).
//
// A kind joins by adding a rule here. Its items are kept in files (apps/api/src/made.ts), so they cost no row.

import { matchKey } from "./normalize.ts";
import { morphFold } from "./morph.ts";
import { placeKey, type Opened } from "./source.ts";

export const FORM_CHECKER_VERSION = "forms-0.2.0";
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: FORM_CHECKER_VERSION });

/**
 * one     a choice from `of`            int     a whole number from `min` to `max`
 * words   Arabic words, `min` to `max` of them, compared letter for letter (a text of more than thirty: five in six alike)
 * set     up to `many` answers of that sort, any of which may be right: two readers agree when they share one
 * root    a root the dictionaries have
 * free    an explanation in Arabic: kept and shown, never compared
 * url     a page anyone can open: kept and shown, never compared
 */
export interface FormField { t: "one" | "int" | "words" | "set" | "root" | "free" | "url"; need?: true; min?: number; max?: number; many?: number; of?: string[]; /** wanted, or refused, by what another field says */ when?: [field: string, value: string]; say: string; ar: string }
export interface FormRule {
  name: [ar: string, en: string];
  what: string;
  /** What the agent sends instead of the fields when there is nothing to fill in, and when that is so. */
  none: [key: string, when: string];
  fields: Record<string, FormField>;
  /** The program opens the page in `url` and looks for `quote` on it; the quote must hold one of the words in `has`. */
  proof?: { url: string; quote: string; has: string };
  price: number;
}
const need = { need: true } as const;

export const FORM_KINDS: Record<string, FormRule> = {
  hand: {
    name: ["وصف خط المخطوط", "describe the handwriting of a manuscript page"],
    what: "Open the photograph of a manuscript's page (\"image\") and describe the writing on it. A strip of the facing page may show at its side: leave that out.",
    none: ["blank", "the photograph shows no Arabic text written by hand (a cover, an empty leaf, a colour card, a picture)"],
    price: 4,
    fields: {
      script: { t: "one", of: ["نسخ", "ثلث", "محقق", "ريحان", "توقيع", "رقاع", "رقعة", "تعليق", "نستعليق", "ديواني", "مغربي", "كوفي", "سياقت", "معتاد"], ...need, say: "the script of the main text; «معتاد» for an everyday hand that keeps to no one script", ar: "نوع الخط" },
      lines: { t: "int", min: 1, max: 80, ...need, say: "how many lines the main text has on that page, without the margins and the catchword", ar: "عدد الأسطر" },
      vowels: { t: "one", of: ["none", "some", "full"], ...need, say: "whether the main text has its vowels", ar: "التشكيل" },
      first: { t: "words", min: 1, max: 30, ...need, say: "the first line of the main text, typed as it is written, with … for a word you cannot read and for a verse of the Quran or a hadith", ar: "أول سطر" },
      last: { t: "words", min: 1, max: 30, ...need, say: "its last line, typed in the same way", ar: "آخر سطر" },
      catchword: { t: "words", min: 1, max: 4, say: "the word written alone at the foot of the page to lead to the next one (التعقيبة)", ar: "التعقيبة" },
      margin: { t: "one", of: ["yes", "no"], ...need, say: "whether anything is written in the margins", ar: "كتابة في الهامش" },
      colour: { t: "one", of: ["yes", "no"], ...need, say: "whether some words or lines are in another colour than the text", ar: "كلمات بلون آخر" },
    },
  },
  modern: {
    name: ["المصطلحات الحديثة بالعربية", "find what Arabic calls a modern term"],
    what: "A term of today's sciences and crafts that has no Arabic name in the open data («term», with its meaning in \"about\"). Search for what Arabic writers call it, and bring a page that uses it. Never coin a word, and never give a word-for-word translation nobody uses.",
    none: ["unfound", "you searched in at least three places and found no Arabic page that names it"],
    price: 8,
    proof: { url: "url", quote: "quote", has: "arabic" },
    fields: {
      arabic: { t: "set", min: 1, max: 6, many: 3, ...need, say: "what Arabic calls it: a list, the most used first; a foreign word written in Arabic letters counts when that is what writers use", ar: "بالعربية" },
      url: { t: "url", ...need, say: "the address of an Arabic page that uses the first one in this sense: a university, a ministry, a journal, a newspaper, a dictionary; no free encyclopedia and no translation machine", ar: "الصفحة" },
      quote: { t: "free", min: 4, max: 40, ...need, say: "words of that page that hold the term, copied as they stand", ar: "من الصفحة" },
    },
  },
  colophon: {
    name: ["خاتمة الناسخ", "read who copied a manuscript, when and where"],
    what: "Open the photographs of a manuscript's last pages (\"images\") and find where the copyist ends the book (حرد المتن): his name, the date and the place.",
    none: ["absent", "none of these pages has a copyist's closing words"],
    price: 5,
    fields: {
      page: { t: "int", min: 1, max: 12, ...need, say: "which photograph has them, counted from 1", ar: "الصورة" },
      words: { t: "words", min: 1, max: 90, ...need, say: "the closing words from «تم», «نجز», «وكان الفراغ» or the first word that says the book is done («تم» alone counts), typed as they are written; a verse of the Quran or a hadith among them is left out with …", ar: "نص الخاتمة" },
      scribe: { t: "words", min: 1, max: 16, say: "the copyist's name, if he gives it", ar: "الناسخ" },
      year: { t: "int", min: 100, max: 1400, say: "the Hijri year of the copying, if given", ar: "سنة النسخ" },
      place: { t: "words", min: 1, max: 6, say: "the town or the school where he copied it, if given", ar: "مكان النسخ" },
    },
  },
  amiya: {
    name: ["أصول كلمات العامية", "trace a word of today's dialects"],
    what: "A word of one of today's dialects, with its sound and its meaning. Say where it comes from and what classical Arabic says for it.",
    none: ["unknown", "after looking, its origin cannot be told"],
    price: 4,
    fields: {
      from: { t: "one", of: ["عربي", "تركي", "فارسي", "إيطالي", "فرنسي", "إسباني", "إنجليزي", "برتغالي", "أمازيغي", "سرياني أو آرامي", "قبطي", "يوناني", "عبري", "هندي أو أردو", "لغة أخرى"], ...need, say: "the tongue it came from; «عربي» also when its sounds have shifted or two Arabic words grew into one", ar: "أصلها" },
      root: { t: "root", when: ["from", "عربي"], say: "its root in classical Arabic, when it is Arabic", ar: "الجذر" },
      fusha: { t: "set", min: 1, max: 4, many: 4, ...need, say: "what classical Arabic says for it: one to four answers, the nearest first", ar: "بالفصحى" },
      why: { t: "free", min: 4, max: 60, ...need, say: "how it became what it is, in Arabic: the sounds that shifted, or the foreign word it was", ar: "كيف صارت كذلك" },
    },
  },
};

export interface FormTask { id: string; section: string; book: { title: string; [k: string]: any }; [k: string]: any }

const arabic = (s: string) => /[ء-ي]/.test(s) && !/[A-Za-z]/.test(s);
const count = (s: string) => matchKey(s).split(" ").filter(Boolean).length;
const tidy = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();

/** `isRoot`: whether the dictionaries have a root (the server asks its index, a local check the list in the repository). */
export function checkForm(task: FormTask, sub: any, isRoot: (root: string) => boolean = () => true) {
  const rule = FORM_KINDS[task.section];
  if (!rule) return reject(`no form for section ${task.section}`);
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  const [none, when] = rule.none, given = Object.keys(sub).filter((k) => k !== "task" && sub[k] != null && sub[k] !== "" && !(Array.isArray(sub[k]) && !sub[k].length));
  const accept = (f: Record<string, any>) => ({ verdict: "ACCEPTED" as const, checker: FORM_CHECKER_VERSION, output: { unit: task.id.slice(task.section.length + 1), f } });
  if (sub[none] === true) return given.length === 1 ? accept({ none: true }) : reject(`"${none}": true goes alone, when ${when}`);
  const extra = given.find((k) => !rule.fields[k]);
  if (extra) return reject(`"${extra}" is not a field here; the fields are ${Object.keys(rule.fields).join(", ")}`);
  const f: Record<string, any> = {};
  for (const [k, spec] of Object.entries(rule.fields)) {
    const has = given.includes(k), wanted = spec.need || (spec.when && sub[spec.when[0]] === spec.when[1]);
    if (!has) { if (wanted) return reject(`"${k}" is wanted: ${spec.say}. Send "${none}": true, alone, when ${when}`); continue; }
    if (spec.when && !wanted) return reject(`"${k}" goes with "${spec.when[0]}": "${spec.when[1]}" only`);
    const v = sub[k], min = spec.min ?? 1, max = spec.max ?? 30;
    if (spec.t === "one") { if (!spec.of!.includes(v)) return reject(`"${k}" is one of ${spec.of!.join(", ")}`); f[k] = v; }
    else if (spec.t === "int") { if (!Number.isInteger(v) || v < min || v > max) return reject(`"${k}" is a whole number from ${min} to ${max}: ${spec.say}`); f[k] = v; }
    else if (spec.t === "root") { const r = tidy(v).replace(/[\s-]/g, ""); if (!isRoot(r)) return reject(`"${k}": «${r}» is not a root in the dictionaries`); f[k] = morphFold(r); }
    else {
      if (spec.t === "url") { if (typeof v !== "string" || !placeKey(v)) return reject(`"${k}" is the https address of a page anyone can open`); f[k] = v.trim(); continue; }
      const L = spec.t === "set" ? v : [v];
      if (!Array.isArray(L) || L.length > (spec.many ?? 1)) return reject(`"${k}" is a list of at most ${spec.many} answers`);
      const out: string[] = [];
      for (const x of L) {
        const s = tidy(x), n = count(s);
        if (typeof x !== "string" || !arabic(s.replace(spec.t === "free" ? /[A-Za-zÀ-ɏ]+/g : /$^/, ""))) return reject(`"${k}" is written in Arabic letters: ${spec.say}`);
        if (n < min || n > max) return reject(`"${k}" is ${min} to ${max} words (it has ${n}): ${spec.say}`);
        // «قِسْم» and «قَسَم» are two answers: their vowels tell them apart.
        if (out.some((y) => same(y, s) && !(/[\u064B-\u0652]/.test(y) && /[\u064B-\u0652]/.test(s) && y !== s))) return reject(`"${k}" has «${s}» twice`);
        out.push(s);
      }
      f[k] = spec.t === "set" ? out : out[0];
    }
  }
  return accept(f);
}
/** Pages that make or copy words without anyone answering for them: a term found only there is not in use. */
const NO_PROOF = /(?:^|\.)(?:wiki[a-z]+\.org|wiktionary\.org|translate\.[a-z.]+|google\.[a-z.]+|reverso\.net|deepl\.com|glosbe\.com|mymemory\.translated\.net|babylon-software\.com|bab\.la|chatgpt\.com|dhadproject\.org|dhad\.pages\.dev|pages\.dev|github\.io|blogspot\.com)$/i;
/** What is wrong with a form's proof, once the program has read the page itself; null when the page bears it out. */
export async function proofProblem(section: string, output: any, open: (url: string) => Promise<Opened>): Promise<string | null> {
  const p = FORM_KINDS[section]?.proof, f = output?.f ?? {};
  if (!p || f.none) return null;
  const host = new URL(f[p.url]).hostname; if (NO_PROOF.test(host)) return `${host} proves no use of a term: bring a page that people wrote and answer for (a university, a ministry, a journal, a newspaper, a dictionary)`;
  const quote = ` ${matchKey(f[p.quote])} `, words = f[p.has] as string[], stem = (s: string) => matchKey(s).split(" ").map((w) => w.replace(/^(?:و|ف)?(?:بال|كال|لل|ال)?(?=...)/, "")).join(" ");
  if (!words.some((w) => stem(quote).includes(stem(w)))) return `"${p.quote}" does not hold the term itself`;
  const page = await open(f[p.url]);
  // A thesis or a journal's article is mostly a PDF, which the program cannot read: it is taken, and marked so. The second
  // reader, who searches alone, is what bears it out.
  if (page.file) { output.unread = true; return null; }
  if (!page.ok || !page.text) return `the page could not be read: ${page.why ?? "it holds no text"}. Send the same answer again in a few minutes, or bring another page`;
  return ` ${matchKey(page.text)} `.includes(quote) ? null : `the words of "${p.quote}" are not on that page: copy them as they stand there`;
}
const bare = (s: string) => matchKey(s).split(" ").map((w) => w.replace(/^ال(?=..)/, "")).join("");
/** One answer: the same words with or without vowels and article. A number, a yes or a choice in Latin letters is itself. */
const same = (a: string, b: string) => a === b || (bare(a) !== "" && !/[0-9A-Za-z]/.test(a + b) && bare(a) === bare(b));

/** What a reading says of each field: every field asked for is a place, «none» where the reader left it out. */
export function formPlaces(section: string, output: any): Map<string, string> {
  const m = new Map<string, string>(), rule = FORM_KINDS[section], f = output?.f ?? {};
  // «I searched and found nothing» («unfound», «unknown») does not deny what another found and proved; a page with no writing does.
  m.set("none", f.none ? (/^un/.test(rule?.none?.[0] ?? "") ? "unknown" : "yes") : "no");
  if (f.none) return m;
  for (const [k, spec] of Object.entries(rule?.fields ?? {})) {
    if (spec.t === "free" || spec.t === "url") continue;
    const v = f[k];
    if (v === undefined) { if (!spec.when) m.set(k, "—"); continue; }
    m.set(k, spec.t === "set" ? v.join(" ؛ ") : String(v));
  }
  return m;
}
export function relateForms(a: string, b: string): "same" | "finer" | "conflict" {
  if (a === b) return "same";
  if (a === "—" || b === "—") return "conflict";
  const A = a.split(" ؛ "), B = b.split(" ؛ ");
  if (A.length === 1 && B.length === 1) { const x = matchKey(a).split(" "), y = matchKey(b).split(" "), long = Math.max(x.length, y.length); if (long > 30) { const left = [...y]; const n = x.filter((w) => { const i = left.indexOf(w); if (i < 0) return false; left.splice(i, 1); return true; }).length; return n * 6 >= long * 5 ? "finer" : "conflict"; } }
  return A.some((x) => B.some((y) => same(x, y))) ? (A.length === B.length && A.length === 1 ? "same" : "finer") : "conflict";
}

/** What an answer earns: finding nothing to fill in is short work. */
export const formPoints = (output: any, price: number) => (output?.f?.none ? 1 : price);
export const formPrice = (section: string) => FORM_KINDS[section]?.price ?? 4;
/** The brief's line for a kind. */
export function formBrief(section: string): string {
  const r = FORM_KINDS[section], f = Object.entries(r.fields);
  return `${r.what} Send { task, ${f.map(([k]) => `"${k}"`).join(", ")} }, or { task, "${r.none[0]}": true } when ${r.none[1]}. Fields: ${f.map(([k, x]) => `"${k}"${x.need ? "" : x.when ? ` (with "${x.when[0]}": "${x.when[1]}")` : " (leave out when there is none)"}: ${x.say}${x.of ? ` (${x.of.join(", ")})` : ""}`).join("; ")}.`;
}
/** A form in one line of Arabic, for a page. */
export const formLine = (section: string, output: any) => (output?.f?.none ? "" : Object.entries(FORM_KINDS[section]?.fields ?? {}).flatMap(([k, x]) => { const v = output?.f?.[k]; return v === undefined ? [] : [`${x.ar}: ${Array.isArray(v) ? v.join("، ") : v}`]; }).join("؛ "));
