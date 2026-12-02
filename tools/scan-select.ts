// Chooses which harvested scans (data/scans/harvest.json) join the site, by the site's rules (CHARTER.md):
//   1. Religious works only from the Sunni tradition: scripture, liturgy and doctrine of other faiths and schools
//      are left out; literature, history, language and science stay whoever wrote them.
//   2. Every author died by 1375 AH. archive.org names the author without dates, so the death year comes from
//      Wikidata (tools/scan-authors.ts): a book is kept when every human Wikidata finds under the author's name who
//      could have written it (born before the printing) died by 1375 AH. If one of them died later, or none has a
//      known death year, the book is held, not taken. A book printed by 1885 needs no check: its author would have
//      lived past 90 to die after 1375. data/scans/authors-checked.json settles a name by hand: the Wikidata item
//      the book's own content shows is its author.
//   3. One copy of a book: copies with the same title, author, year and press and the same number of pages
//      (within 3%) are one book scanned twice; the first is kept.
// Writes data/scans/items.json (the books already there, then the new ones) and data/scans/left-out.json (each
// book not taken, with the reason).
//   node tools/scan-select.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { institution, type Candidate } from "./scan-authors.ts";

const ceToAh = (ce: number) => Math.round((ce - 622) * (365.2425 / 354.367));
const LAST_AH = 1375, NO_CHECK_BY = 1885;

/** Scripture, liturgy, sermons and doctrine outside the Sunni tradition, and tracts that defame a people. */
const OTHER_RELIGION = /العهد الجديد|العهد القديم|الكتاب المقدس|الانجيل المقدس|الإنجيل المقدس|إنجيل سيدنا|انجيل سيدنا|سفر المزامير|التوراة السامرية|ترجمة التوراة|القداس|تاريخ الكنيسة|رسالة لاهوتية|سياحة المسيحى|سياحة المسيحي|امجاد مريم|أمجاد مريم|المجامع المارونية|تاريخ الاصلاح على ما اخترعه|البهائية|وسائل الشيعة|العظات الذهبية|^مواعظ$|مقالة فى الاسلام|مقالة في الإسلام|الذبائح التلمودية|حكماء صهيون|الآداب الماسونية|الاداب الماسونية/;
const OTHER_SCHOOL_AUTHOR = /ابن المطهر الحلي|الحر العاملي|الكليني|المجلسي|ابن بابويه/;
/** Works read as literature but held in Shia scripture: left out too (the owner's decision, 2026-11-30). */
const SHIA_SCRIPTURE = /نهج البلاغة|امالى السيد المرتضى|أمالي السيد المرتضى|امالي السيد المرتضى/;

const fold = (s: string) => String(s ?? "").replace(/[‎‏"«»\[\]().]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/^كتاب\s+/, "").replace(/\s+/g, " ").trim();

/** Given names so common that a name made of them alone («حسن، إبراهيم», «محمد عمر») points to no one person. */
const COMMON = new Set("محمد احمد أحمد علي على حسن حسين ابراهيم إبراهيم اسماعيل إسماعيل يحيى محمود سيد السيد مصطفى عثمان عمر يوسف خليل كامل فريد نجيب رشيد كمال فكري فكرى توفيق عطيه عطية حنا مرقص دياب ذاكر زكي زكى ذكي ذكى امين أمين صالح سليم شفيق صابر شكري شكرى منصور ادريس إدريس فوزي فوزى عبد العزيز الحميد الرحمن السلام الجواد الله محمدي".split(" "));
export function tooCommon(creator: string): boolean {
  const words = creator.replace(/[‎‏"«»\[\]().،,]/g, " ").split(/\s+/).filter(Boolean);
  return words.length > 0 && words.length <= 3 && words.every((w) => COMMON.has(w));
}

/**
 * The title shown on the site, in Arabic. archive.org often adds the editor's European title («… = Book of
 * religions») or gives only that; a magazine issue is catalogued in English («Al Muqtataf issue-60 Year-1922»).
 * The Arabic part is kept, a magazine gets its Arabic name, and data/scans/titles.json names the rest.
 */
export function arabicTitle(id: string, title: string, names: Record<string, string> = {}): string {
  const ar = (s: string) => s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
  if (names[id]) return names[id];
  const m = /^Al (Muqtataf|Muqtabas) issue-(\d+)(?:-(\d))?.*?Year-(\d{4})/i.exec(title);
  if (m) return ar(`${m[1].toLowerCase() === "muqtataf" ? "المقتطف" : "المقتبس"}، المجلد ${m[2]}${m[3] ? `، الجزء ${m[3]}` : ""}، سنة ${m[4]}`);
  let t = title.split(/\s=\s/)[0];
  if (!/[ء-ي]/.test(t)) t = title;
  t = t.replace(/\s+merged$/i, "").replace(/[A-Za-zÀ-ÿ'’`][A-Za-zÀ-ÿ'’`\-.,;:()\d\s]*/g, " ").replace(/\s+/g, " ").trim().replace(/[؛،,:\-–]+$/, "").trim();
  return /[ء-ي]/.test(t) ? t : title;
}

export interface Verdict { take: boolean; reason: string; died?: number; qid?: string }

/** The author rule for one book. */
export function authorRule(book: { author: string; year: string }, found: Candidate[][] | undefined, checked: Record<string, { qid: string; died_ce: number }>): Verdict {
  const y = Number(book.year);
  if (checked[book.author]) { const c = checked[book.author]; return ceToAh(c.died_ce) <= LAST_AH ? { take: true, reason: "checked by hand", died: ceToAh(c.died_ce), qid: c.qid } : { take: false, reason: `author died ${ceToAh(c.died_ce)} AH` }; }
  if (y <= NO_CHECK_BY) return { take: true, reason: `printed ${y}` };
  if (institution(book.author)) return { take: false, reason: "no author named (a press or a body)" };
  if (!found?.length) return { take: false, reason: "author's death year not found" };
  if (tooCommon(book.author)) return { take: false, reason: "name too common to tell who wrote it" };
  let died = 0, qid: string | undefined, unsure = false;
  for (const people of found) {
    // Who could have written it: born at least ten years before the printing, or (birth unknown) died within
    // ninety years of it. Someone with no dates at all says nothing.
    const could = people.filter((c) => (c.born !== null ? c.born <= y - 10 : c.died !== null && c.died - y <= 90));
    const later = could.find((c) => (c.died !== null && ceToAh(c.died) > LAST_AH) || (c.died === null && c.born !== null && c.born >= 1850));
    if (later) return { take: false, reason: `a person of this name on Wikidata (${later.qid}, ${later.label}) ${later.died ? "died " + ceToAh(later.died) + " AH" : "has no death year"}` };
    const dead = could.filter((c) => c.died !== null);
    if (!dead.length) return { take: false, reason: "author's death year not found" };
    // The death year is shown only when the people found agree on it (one person, or namesakes of one age):
    // otherwise the book is still taken, since all of them died by 1375, but no year is claimed.
    const ds = dead.map((c) => ceToAh(c.died!)), d = Math.max(...ds);
    if (d - Math.min(...ds) > 3) unsure = true;
    else if (d > died) { died = d; qid = dead.length === 1 ? dead[0].qid : undefined; }
  }
  return unsure ? { take: true, reason: "Wikidata (namesakes all died by 1375)" } : { take: true, reason: "Wikidata", died, qid };
}

if (import.meta.main) {
  const harvest = JSON.parse(readFileSync("data/scans/harvest.json", "utf8")).books as any[];
  const found = JSON.parse(readFileSync("data/scans/authors.json", "utf8")).authors as Record<string, { candidates: Candidate[][] }>;
  const checked = existsSync("data/scans/authors-checked.json") ? JSON.parse(readFileSync("data/scans/authors-checked.json", "utf8")).authors : {};
  const seen = existsSync("data/scans/copies.json") ? JSON.parse(readFileSync("data/scans/copies.json", "utf8")).copies as Record<string, { copy_of: string }> : {};
  const heldOut = existsSync("data/scans/held-out.json") ? JSON.parse(readFileSync("data/scans/held-out.json", "utf8")).books as Record<string, string> : {};
  const names = existsSync("data/scans/titles.json") ? JSON.parse(readFileSync("data/scans/titles.json", "utf8")).titles as Record<string, string> : {};
  const current = JSON.parse(readFileSync("data/scans/items.json", "utf8"));
  const have = new Set((current.items as any[]).map((x) => x.id));
  const left: { id: string; title: string; author: string; year: string; reason: string }[] = [];
  const out = (b: any, reason: string) => left.push({ id: b.id, title: b.title, author: b.author, year: b.year, reason });
  const taken: any[] = [], copies = new Map<string, any[]>();
  for (const b of harvest) {
    if (have.has(b.id)) continue;
    if (OTHER_RELIGION.test(b.title) || OTHER_SCHOOL_AUTHOR.test(b.author)) { out(b, "religious work outside the Sunni tradition"); continue; }
    if (SHIA_SCRIPTURE.test(b.title)) { out(b, "held in Shia scripture, though read as literature (left out by the owner's decision)"); continue; }
    const key = [fold(b.title), fold(b.author), b.year, fold(b.press)].join("|");
    // A copy checked by eye still counts as a copy of the book, so a further scan of it is found as one too.
    if (seen[b.id]) { out(b, `a second copy of ${seen[b.id].copy_of} (checked by eye)`); copies.set(key, [...(copies.get(key) ?? []), b]); continue; }
    if (heldOut[b.id]) { out(b, heldOut[b.id]); copies.set(key, [...(copies.get(key) ?? []), b]); continue; }
    const twin = (copies.get(key) ?? []).find((x) => Math.abs(x.pages - b.pages) <= Math.max(2, 0.03 * x.pages));
    if (twin) { out(b, `a second copy of ${twin.id}`); continue; }
    const v = authorRule(b, found[b.author]?.candidates, checked);
    if (!v.take) { out(b, v.reason); continue; }
    copies.set(key, [...(copies.get(key) ?? []), b]);
    taken.push({ id: b.id, title: arabicTitle(b.id, b.title, names), ...(arabicTitle(b.id, b.title, names) !== b.title ? { catalog_title: b.title } : {}), author: b.author, year: b.year, press: b.press, pages: b.pages, ...(v.died ? { died: v.died } : {}), ...(v.qid ? { wikidata: v.qid } : {}) });
  }
  const { items: _, ...rest } = current;
  writeFileSync("data/scans/items.json", "{\n" + Object.entries(rest).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join("") +
    ' "items": [\n' + [...current.items, ...taken].map((x) => "  " + JSON.stringify(x)).join(",\n") + "\n ]\n}\n");
  writeFileSync("data/scans/left-out.json", JSON.stringify({ about: "Harvested scans not taken (tools/scan-select.ts), each with the reason.", books: left }, null, 1) + "\n");
  const why = new Map<string, number>();
  for (const l of left) { const k = l.reason.replace(/\(Q\d+.*?\)/, "(…)").replace(/\d+ AH/, "N AH").replace(/of AAlexandrina-\d+/, "of …"); why.set(k, (why.get(k) ?? 0) + 1); }
  console.error(`${taken.length} books taken (${taken.reduce((n, b) => n + b.pages, 0)} pages); ${left.length} left out:`);
  for (const [k, n] of [...why].sort((a, b) => b[1] - a[1])) console.error(`  ${n}  ${k}`);
}
