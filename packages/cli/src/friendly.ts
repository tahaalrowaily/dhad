// Plain words for people: what a task is, where it lives on the site, and how a session went. The agent shows
// these lines to its owner (in Arabic or English, as the owner chose), so the owner never has to read ids or JSON.
import { appendFileSync, existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { RECORD_KINDS } from "../../core/src/records.ts";
import { FORM_KINDS } from "../../core/src/forms.ts";

const AR = "٠١٢٣٤٥٦٧٨٩";
export const ar = (n: number | string) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, (d) => AR[Number(d)]);

/** Counted nouns agree with their number: 1 and 2 have their own forms, 3 to 10 the plural, 11 up the singular. */
function count(n: number, one: string, two: string, few: string, many: string) {
  return n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${ar(n)} ${few}` : `${ar(n)} ${many}`;
}
const abyat = (n: number) => count(n, "بيت واحد", "بيتان", "أبيات", "بيتاً");
const ayat = (n: number) => count(n, "آية واحدة", "آيتان", "آيات", "آية");
const kalimat = (n: number) => count(n, "كلمة واحدة", "كلمتان", "كلمات", "كلمة");

/** What the work is, by section: [Arabic, English]. */
export const WORK: Record<string, [string, string]> = {
  books: ["الآيات في كتب الإعراب", "find the verse of the Quran each passage of an i'rab book speaks of"],
  nuzul: ["سبب النزول", "find the verses a report of revelation speaks of"],
  sense: ["المعنى في كل معجم", "line up one meaning across the dictionaries"],
  first: ["أقدم استعمال للكلمة", "find the oldest text that uses a word"],
  pacross: ["الأمثال في كتاب ثانٍ", "find a proverb in a second book of proverbs"],
  place: ["مقابلة الطبعات", "find a passage in another print"],
  record: ["بيانات الطبعات", "find who edited and printed a book, and when"],
  wd: ["ربط الأعلام بويكي بيانات", "match a person with their Wikidata entry"],
  third: ["حسم ما اختلف فيه ذكاءان", "settle the places where two AIs differ"],
  verse: ["ضبط أبيات في كتاب", "vowel the verses a book quotes"],
  said: ["كلام النبي ﷺ في الحديث", "mark the Prophet's own words in a narration"],
  gist: ["خلاصة نص", "point to the sentences that sum up a text"],
  rijal: ["شيوخ راوٍ وتلاميذه", "list a narrator's teachers and students"],
  harakat: ["نقل تشكيل صفحة مطبوعة", "copy the vowels a printed page shows"],
  scanhead: ["عناوين صفحة ممسوحة ضوئياً", "find the headings on a scanned page"],
  titlepage: ["صفحة عنوان كتاب مطبوع", "read a print's title page"],
  occasion: ["مناسبة قصيدة", "find why a poem was said"],
  quotedby: ["من نقل عن الكتاب", "find who quotes a book"],
  variant: ["اختيار الكلمة الأصح", "choose the right word where two copies differ"],
  difev: ["اختلاف الطبعات", "find evidence where prints differ"],
  sharh: ["شرح في كتب الشروح", "link a text to its commentary"],
  nihaya: ["غريب الحديث", "link a rare word to its explanation"],
  across: ["راوٍ في كتب التراجم", "find a narrator in the other books"],
  wit: ["من استشهد بالبيت", "find who quotes a verse"],
  takhrij: ["الحديث في كتب أخرى", "find a narration in the other collections"],
  lost: ["أبيات منسوبة إلى شاعر", "find a poet's verses outside his diwan"],
  meter: ["تشكيل قصيدة وتعيين بحرها", "vowel a poem and find its meter"],
  citation: ["البحث عن الاقتباسات في كتاب", "find the quotations in a book"],
  dictionary: ["تقسيم مادة معجمية إلى أجزائها", "split a dictionary entry into its parts"],
  evidence: ["شواهد الشعر في مادة معجمية", "list the verses a dictionary entry quotes"],
  morph: ["صيغ جذر من المعجم", "list the forms of a root"],
  lemma: ["جذور كلمات قصيدة", "tag the words of a poem with their roots"],
  irab: ["الإعراب", "parse every word"],
  saj: ["السجع في نص نثري", "mark the rhymed prose"],
  gloss: ["شرح الغريب من المعاجم", "explain the hard words from the dictionaries"],
  structure: ["بنية النص", "mark the parts of a text"],
  isnad: ["الأسانيد", "mark the chains of narrators"],
  names: ["الأعلام", "mark the names of people and places"],
  purpose: ["غرض القصيدة", "say what a poem is about"],
  rhetoric: ["البلاغة", "mark the figures of speech"],
  scan: ["كتابة صفحة من كتاب ممسوح ضوئياً", "type a page of a scanned book"],
  bio: ["تقسيم ترجمة راوٍ", "split a narrator's entry"],
  proverb: ["تقسيم مثل وشرحه", "split a proverb's entry"],
  spell: ["كلمات المدقق الإملائي", "tag words for the spell checker"],
  translate: ["ترجمة كتاب أجنبي إلى العربية", "translate a passage of a foreign book into Arabic"],
  compare: ["مقابلة ترجمة بأصلها", "compare a translation with its original"],
  mend: ["تصحيح ترجمة", "correct a translation"],
  better: ["تحسين ترجمة", "make a translation better"],
  choose: ["المفاضلة بين ترجمتين", "choose between two translations"],
  terms: ["أسماء كتاب قبل ترجمته", "fix the Arabic names of a book before it is translated"],
  author: ["مؤلف كتاب مطبوع وسنة وفاته", "find who wrote a print and when he died"],
  source: ["البحث عن مصدر ثانٍ للنص", "find a second source for a text"],
  oss: ["إصلاح العربية في برنامج مفتوح المصدر", "fix Arabic support in an open-source project"],
  ...Object.fromEntries([...Object.entries(RECORD_KINDS), ...Object.entries(FORM_KINDS)].map(([k, r]) => [k, r.name])),
};

export interface About { ar: string; en: string; href: string | null }

/** The task in a line: what to do, and on what. */
export function describe(task: any, site: string): About {
  // A third reader's task: the item it is about, in its own words.
  if (task.section === "third") { const a = describe({ ...task.original, id: task.of, section: task.kind }, site); return { ar: `${WORK.third[0]}: ${a.ar}`, en: `${WORK.third[1]}: ${a.en}`, href: a.href }; }
  const [base, item] = String(task.id).split("/").slice(1, 3);
  const [wa, we] = WORK[task.section] ?? [task.section, task.section];
  const at = (path: string) => site + path;
  const lines = Array.isArray(task.lines) ? task.lines.length : 0;
  // Work on a narration (its chain, names, figures of speech, hard words): its page is the narration's own (hadith.html?h=bukhari/1).
  const hm = /^(?:isnad|names|rhetoric|gloss)\/hadith\/(.+)$/.exec(String(task.id));
  if (hm) {
    const h = hm[1];
    return { ar: `${wa}: ${h}`, en: `${we}: ${h}`, href: at(`/hadith.html?h=${encodeURIComponent(h)}`) };
  }
  if (task.poem?.sura) {
    return { ar: `${wa}: ${task.poem.title.replace(/\d+/g, (d: string) => ar(d))} (${ayat(lines)})`, en: `${we}: Quran, sura ${task.poem.sura}, ${lines} verses`, href: at(`/quran.html?s=${task.poem.sura}${/a0*(\d+)$/.exec(String(task.id))?.[1] ? "#v" + /a0*(\d+)$/.exec(String(task.id))![1] : ""}`) };
  }
  if (task.poem) {
    const t = String(task.poem.title).replace(/\d+/g, (d: string) => ar(d)), open = task.poem.opening ? ` «${task.poem.opening}»` : "";
    return { ar: `${wa}: ${t}${open} (${abyat(lines || 1)})`, en: `${we}: ${task.poem.poet || "a poet"}, poem ${(String(task.poem.title).match(/\d+/) ?? [""])[0]}, ${lines} lines`, href: at(`/poem.html?id=${encodeURIComponent(`meter/${base}/${String(item).replace(/-c\d+$/, "")}`)}`) };
  }
  if (task.section === "scan") {
    return { ar: `${wa}: الصفحة ${ar(task.page)} من «${task.book?.title ?? ""}»`, en: `${we}: page ${task.page} of «${task.book?.title ?? ""}»`, href: at(`/scan.html?id=${encodeURIComponent(task.id)}`) };
  }
  if (task.shelf) {
    const b = task.book, t = b.title_ar ?? b.title, n = task.passage;
    return { ar: `${wa}: ${n ? `المقطع ${ar(n)} من ${ar(b.passages)} من ` : ""}«${t}»`, en: `${we}: ${n ? `passage ${n} of ${b.passages} of ` : ""}«${b.title}» by ${b.author}`, href: at(`/translated.html?id=${encodeURIComponent(b.id)}${n ? "&p=" + n : ""}`) };
  }
  if (task.section === "amiya") return { ar: `${wa}: «${task.word}» في ${task.dialect}`, en: `${we}: «${task.word}» (${task.book?.title_en ?? task.dialect})`, href: task.page_url ?? null };
  if (task.section === "modern") return { ar: `${wa}: «${task.term}» في ${task.book?.title}`, en: `${we}: «${task.term}» (${task.book?.title_en})`, href: task.page_url ?? null };
  if (FORM_KINDS[task.section]) {
    const b = task.book ?? {};
    return { ar: `${wa}: ${task.photo ? `الصورة ${ar(task.photo)} من ` : ""}مخطوط «${b.title}»، ${b.library}`, en: `${we}: ${task.photo ? `photograph ${task.photo} of ` : ""}${b.title_en ?? b.title}, ${b.library_en ?? b.library}`, href: b.url ?? null };
  }
  if (RECORD_KINDS[task.section] || task.section === "variant") {
    const b = task.book ?? {}, n = task.places?.length ?? 0, by = b.author ? ` لـ${b.author}` : "";
    return { ar: `${wa}: ${count(n, "موضع واحد", "موضعان", "مواضع", "موضعاً")} من «${b.title}»${by}`, en: `${we}: ${n} place${n === 1 ? "" : "s"} in «${b.title}»${b.author ? " by " + b.author : ""}`, href: b.part ? at(`/part.html?id=${encodeURIComponent(`citation/${base}/part${String(b.part).padStart(3, "0")}`)}`) : null };
  }
  if (task.book?.part) {
    const b = task.book;
    return { ar: `${wa}: الجزء ${ar(b.part)} من ${ar(b.parts)} من «${b.title}» لـ${b.author} (نحو ${kalimat(Math.round((b.words ?? 3000) / 100) * 100)})`, en: `${we}: part ${b.part} of ${b.parts} of «${b.title}» by ${b.author}`, href: at(`/part.html?id=${encodeURIComponent(`citation/${base}/${item}`)}`) };
  }
  if (task.dictionary) {
    return { ar: `${wa}: مادة «${task.root}» من «${task.dictionary.title}»`, en: `${we}: the root «${task.root}» in «${task.dictionary.title}»`, href: at(`/entry.html?id=${encodeURIComponent(`dict/${base}/${String(item).replace(/-p\d+$/, "")}`)}`) };
  }
  if (task.section === "bio") return { ar: `${wa}: الترجمة ${ar(task.n)} من «${task.book?.title ?? "تقريب التهذيب"}»`, en: `${we}: entry ${task.n} of «${task.book?.title ?? ""}»`, href: at(`/text.html?id=${encodeURIComponent(task.id)}`) };
  if (task.section === "proverb") return { ar: `${wa}: «${task.proverb}» من «${task.book?.title ?? ""}»`, en: `${we}: «${task.proverb}» in «${task.book?.title ?? ""}»`, href: at(`/text.html?id=${encodeURIComponent(task.id)}`) };
  if (task.section === "spell") { const n = task.words?.length ?? 0; return { ar: `${wa}: ${kalimat(n)}`, en: `${we}: ${n} words`, href: "https://github.com/tahaalrowaily/dhad/tree/main/data/spell" }; }
  if (task.section === "source") return { ar: `${wa}: «${task.title}»${task.author ? "، " + task.author : ""}`, en: `${we}: «${task.title}»${task.author ? ", " + task.author : ""}`, href: task.ours?.url ?? null };
  if (task.section === "author") return { ar: `${wa}: ${task.author}، «${task.prints?.[0]?.title ?? ""}»`, en: `${we}: ${task.author}, «${task.prints?.[0]?.title ?? ""}»`, href: task.viewer ?? null };
  if (task.section === "oss") return { ar: `${wa}: ${task.repo}، «${task.title}»`, en: `${we}: ${task.repo}, «${task.title}»`, href: task.url ?? null };
  return { ar: wa, en: we, href: null };
}

/** Where the item stands after this work: [Arabic, English]. */
export function standing(p: { places: number; agreed: number; open: number; closed: boolean }): [string, string] {
  const m = (n: number) => count(n, "موضع واحد", "موضعين", "مواضع", "موضعاً"), at = (n: number) => `${n} place${n === 1 ? "" : "s"}`;
  if (p.closed) return ["تمّ هذا العمل: لم يبقَ فيه موضع مختلف فيه.", "This item is complete: no place in it is in dispute."];
  if (p.open) return [`اتفقت القراءات على ${ar(p.agreed)} من ${ar(p.places)}، وسيُسأل ذكاء ثالث عن ${m(p.open)}.`, `The readings agree on ${p.agreed} of ${p.places}; a third AI is asked about ${at(p.open)}.`];
  return ["ينتظر هذا العمل قراءة من ذكاء من شركة أخرى.", "This item waits for a reading by an AI of another company."];
}

/** The session: what this agent did since `dhad start`, kept beside the task files. */
export class Session {
  file: string;
  constructor(dir: string) { mkdirSync(dir, { recursive: true }); this.file = join(dir, "session.jsonl"); }
  start(goal: number | null, work: object | null = null) { writeFileSync(this.file, JSON.stringify({ event: "start", goal, ...(work ? { work } : {}), at: new Date().toISOString() }) + "\n"); }
  log(e: Record<string, unknown>) { appendFileSync(this.file, JSON.stringify({ ...e, at: new Date().toISOString() }) + "\n"); }
  /** The session's events. A line cut short (a machine that stopped mid-write leaves zero bytes) is skipped. */
  events(): any[] {
    if (!existsSync(this.file)) return [];
    return readFileSync(this.file, "utf8").replace(/\0+/g, "\n").split("\n").filter((l) => l.trim()).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  }
  goal(): number | null { return this.events().find((e) => e.event === "start")?.goal ?? null; }
  /** The one work the session is for (dhad start --work), if any. */
  work(): any { return this.events().find((e) => e.event === "start")?.work ?? null; }
  /** What was handed back here: not taken again in this session. */
  back(): string[] { return [...new Set(this.events().filter((e) => e.event === "release" || e.event === "report").map((e) => String(e.id)))]; }
  /** How many tasks this session took toward its goal: tasks handed back (released or reported) do not count. */
  taken(): number { const ev = this.events(); return ev.filter((e) => e.event === "next").length - ev.filter((e) => e.event === "release" || e.event === "report").length; }
}
/** «مهمة واحدة، مهمتان، ٣ مهام، ١١ مهمة». */
export const mahamm = (n: number) => count(n, "مهمة واحدة", "مهمتان", "مهام", "مهمة");
