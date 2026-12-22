// «البحث عن مصدر»: an AI searches the open libraries for another source of a text that rests on one, and brings back
// where it is (docs/PLAN-whole-project.md, part 2). The AI is not taken at its word: the program opens the address,
// finds our lines there and compares them word by word (witness.ts). A photographed print is looked up in its library's
// own record; its page is typed later by AIs who have not seen our text. A search that found nothing says where it looked.
export type CheckResult = { verdict: "ACCEPTED"; checker: string; output: { found: FoundOut[]; none: boolean; looked: { where: string; for: string }[] }; reason?: undefined } | { verdict: "REJECTED"; reason: string; checker: string };
import { matchKey } from "./normalize.ts";
import { witness, worthOf, type Worth } from "./witness.ts";

export const SOURCE_CHECKER_VERSION = "source-0.1.0";
export const SOURCE_PRICE = 12;
export interface SourceTask {
  id: string; section: "source";
  /** The text: a poem («meter/…») or a book («citation/…»). */
  of: string; what: "poem" | "book"; title: string; author: string; died?: number;
  /** The source we hold: what it is called, and its address. */
  /** `host`: the website our copy was taken from: bringing it back proves nothing. */
  ours: { name: string; url: string; host?: string };
  /** A poem's lines («sadr ajuz»), or passages from different places in a book. */
  lines: string[];
  /** Addresses other AIs already brought for this text (their work is not shown until this AI has sent its own). */
  price?: number;
}
export interface FoundIn { url: string; kind: "text" | "scan"; page?: number; edition?: { editor?: string; press?: string; year?: string | number }; says?: string; about?: string }
export interface SourceSubmission { task: string; found?: FoundIn[]; looked: { where: string; for: string }[] }
/** What the server read at an address: its words, or a library's record of a photographed book. */
/** `file`: a file anyone can open that the program cannot read (a journal's article in PDF). */
export interface Opened { ok: boolean; why?: string; file?: true; text?: string; record?: { id: string; title: string; author: string; year: string; press: string; pages: number; book: boolean } }
export interface FoundOut {
  key: string; url: string; worth: Worth; title?: string; edition?: { editor?: string; press?: string; year?: string }; page?: number;
  same?: number; differs?: number; absent?: number; lines?: { n: number; ours: string; theirs: string }[];
}

/** The most addresses in one submission, and how many places a search that found nothing must have looked in. */
export const MAX_FOUND = 6;
export const LOOKED_NONE = 5;
/** At least this many of a book's passages must stand on a page for it to be that book (a page holds few of them). */
const BOOK_NEED = 2;

/** One name for one address: the library's item for a photographed book, else the page without its tracking marks. */
export function placeKey(url: string): string | null {
  let u: URL; try { u = new URL(url.trim()); } catch { return null; }
  if (u.protocol !== "https:" || u.port || u.username || !/\.[a-z]{2,}$/i.test(u.hostname) || /(^|\.)(localhost|local|internal|test|example)$/i.test(u.hostname)) return null;
  const host = u.hostname.toLowerCase().replace(/^www\.|^m\./, ""), item = /^\/(?:details|download|stream)\/([^/]+)/.exec(u.pathname);
  if (host === "archive.org") return item ? "archive:" + item[1] : null;
  const q = [...u.searchParams].filter(([k]) => !/^(utm_|fbclid|gclid|ref$)/.test(k)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join("&");
  let path = u.pathname; try { path = decodeURIComponent(path); } catch { /* kept as it is */ }
  return `${host}${path.replace(/\/+$/, "")}${q ? "?" + q : ""}`;
}
const OWN = /(^|\.)(dhadproject\.org|dhad\.pages\.dev|github\.com|githubusercontent\.com)$/;
const digits = (s: unknown) => String(s ?? "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
const words = (s: string) => s.replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").split(/\s+/).map((w) => matchKey(w).replace(/^ال/, "")).filter((w) => w.length > 2);
const COMMON = new Set(["ديوان", "كتاب", "شرح", "شعر", "ابن", "ابو", "ابي", "بن", "عبد", "الله", "لله", "محمد", "احمد", "علي", "رسالة"]);
/** Do two names share a word that is not everyone's? */

/**
 * Does a photographed item's name (its record, or the words of its title page) stand for our text? A book by its title:
 * most of the title's own words, for one author wrote many books. A poem by its poet, or by its diwan's title: poems
 * are printed in many books, and which page it is on is given with it.
 */
export function names(task: Pick<SourceTask, "what" | "title" | "author">, said: string): boolean {
  const list = (s: string) => s.replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").split(/\s+/).map((w) => matchKey(w).replace(/^(وال|بال|لل|ال)/, "")).filter((w) => w.length > 1), has = new Set(list(said)), own = (s: string) => [...new Set(list(s).filter((w) => !COMMON.has(w)))];
  if (task.what === "poem") return own(task.author).some((w) => has.has(w));
  const head = own(task.title.split(/[=:،(]/)[0]), t = head.length ? head : own(task.title); // the title before its explanation («… = حاشية …»)
  return t.length > 0 && t.filter((w) => has.has(w)).length >= Math.max(Math.min(2, t.length), Math.ceil(t.length * 0.6));
}

export async function checkSource(task: SourceTask, sub: SourceSubmission, open: (url: string) => Promise<Opened>): Promise<CheckResult> {
  const no = (reason: string): CheckResult => ({ verdict: "REJECTED", reason, checker: SOURCE_CHECKER_VERSION });
  if (sub?.task !== task.id) return no(`This submission is for ${sub?.task}, not ${task.id}.`);
  const found = sub.found ?? [], looked = sub.looked ?? [];
  if (!Array.isArray(found) || !Array.isArray(looked)) return no('Send { "found": […], "looked": […] }.');
  if (found.length > MAX_FOUND) return no(`At most ${MAX_FOUND} sources in one submission: send the best.`);
  const seen = looked.filter((l) => typeof l?.where === "string" && l.where.trim().length > 2 && typeof l?.for === "string" && l.for.trim().length > 2).map((l) => ({ where: l.where.trim().slice(0, 120), for: l.for.trim().slice(0, 200) }));
  if (seen.length !== looked.length || !seen.length) return no('"looked": every place you searched and what you searched for, as { "where": "archive.org", "for": "ديوان …" }.');
  if (!found.length) {
    const places = new Set(seen.map((l) => l.where.toLowerCase())).size;
    if (places < 3 || seen.length < LOOKED_NONE) return no(`Nothing found is a good answer after a real search: at least ${LOOKED_NONE} searches in at least 3 different places. You list ${seen.length} in ${places}.`);
    return { verdict: "ACCEPTED", checker: SOURCE_CHECKER_VERSION, output: { found: [], none: true, looked: seen } };
  }
  const out: FoundOut[] = [], ownKey = placeKey(task.ours.url), need = task.what === "poem" ? 0 : BOOK_NEED;
  for (const [i, f] of found.entries()) {
    const at = `found[${i}]`, key = placeKey(String(f?.url ?? ""));
    if (!key) return no(`${at}: "url" is the full https address of the page or the item${/archive\.org/.test(String(f?.url)) ? " (https://archive.org/details/…)" : ""}.`);
    const host = new URL(f.url).hostname;
    if (key === ownKey || (OWN.test(host) && !/(^|\.)github/.test(host)) || /OpenITI/i.test(f.url)) return no(`${at}: that is the source we already hold. Find another one.`);
    if (task.ours.host && (host === task.ours.host || host.endsWith("." + task.ours.host))) return no(`${at}: our copy was taken from ${task.ours.host}, so its page is the same source. Find another one.`);
    if (out.some((x) => x.key === key)) return no(`${at}: the same address twice.`);
    if (f.kind !== "text" && f.kind !== "scan") return no(`${at}: "kind" is "text" (a page with the words typed) or "scan" (photographs of a print or a manuscript).`);
    const got = await open(f.url);
    if (!got.ok) return no(`${at}: our program could not open ${f.url} (${got.why ?? "no answer"}). Give an address anyone can open without signing in, or another source.`);
    if (f.kind === "scan") {
      const r = got.record;
      if (!r) return no(`${at}: photographed books are taken from archive.org for now, where the program can read the item's record. For another library, send its typed page, or say where it is under "looked".`);
      if (!r.book) return no(`${at}: that archive.org item is not a book.`);
      if (!Number.isInteger(f.page) || f.page! < 1 || (r.pages && f.page! > r.pages + 20)) return no(`${at}: "page" is the number of the photograph (as in …/page/n<number>) where the ${task.what === "poem" ? "poem" : "book's text"} begins${r.pages ? `, from 1 to ${r.pages}` : ""}.`);
      if (!names(task, `${r.title} ${r.author}`) && !(typeof f.says === "string" && names(task, f.says))) return no(`${at}: the item's record («${r.title}»${r.author ? `, ${r.author}` : ""}) does not name ${task.what === "poem" ? "this poet" : "this book"}. If the title page does, copy its words in "says".`);
      out.push({ key, url: `https://archive.org/details/${r.id}/page/n${f.page}`, worth: "scan", title: r.title.slice(0, 200), edition: { ...(r.press ? { press: r.press.slice(0, 120) } : {}), ...(r.year ? { year: digits(r.year).slice(0, 12) } : {}) }, page: f.page });
      continue;
    }
    const w = witness(task.lines, got.text ?? ""), hold = w.same + w.differs;
    if (need ? hold < Math.min(need, task.lines.length) : !w.holds) return no(`${at}: the program read ${f.url} and found ${hold} of our ${task.lines.length} ${task.what === "poem" ? "lines" : `passages there; a page of the same book has at least ${need}`}${task.what === "poem" ? " there; the same poem has at least half" : ""}. Is it the page with the text itself?`);
    let edition: FoundOut["edition"];
    if (f.edition && (f.edition.editor || f.edition.press || f.edition.year)) {
      const about = f.about && placeKey(f.about) ? await open(f.about) : got, says = String(f.says ?? "").trim();
      if (!about.ok) return no(`${at}: our program could not open "about" (${about.why ?? "no answer"}).`);
      const page = ` ${words(digits(about.text ?? [about.record?.title, about.record?.author, about.record?.press, about.record?.year].join(" "))).join(" ")} `, said = words(digits(says));
      if (said.length < 2 || !page.includes(` ${said.join(" ")} `)) return no(`${at}: "says" is the words, copied from the page${f.about ? " in \"about\"" : ""}, that name the edition. They are not on it as you wrote them. If the page names no edition, leave "edition" out: the source is still welcome.`);
      const named = [f.edition.editor, f.edition.press].filter(Boolean).map(String), year = digits(f.edition.year).match(/\d{3,4}/)?.[0];
      if (named.length && !named.some((x) => words(x).some((y) => said.includes(y)))) return no(`${at}: the words in "says" name neither the editor nor the press you give.`);
      if (year && !digits(says).includes(year)) return no(`${at}: the year ${year} is not in the words you copied.`);
      edition = { ...(f.edition.editor ? { editor: String(f.edition.editor).slice(0, 120) } : {}), ...(f.edition.press ? { press: String(f.edition.press).slice(0, 120) } : {}), ...(year ? { year } : {}) };
    }
    out.push({ key, url: f.url.trim(), worth: worthOf(edition ?? {}), ...(edition ? { edition } : {}), same: w.same, differs: w.differs, absent: w.absent,
      lines: w.lines.filter((l) => l.state === "differs").slice(0, 40).map((l) => ({ n: l.n, ours: l.ours!, theirs: l.theirs! })) });
  }
  return { verdict: "ACCEPTED", checker: SOURCE_CHECKER_VERSION, output: { found: out, none: false, looked: seen } };
}

/** A search is worth its best find, and a little for each other: a print or a manuscript most, a page that names no print less. */
export function sourcePoints(output: { found: FoundOut[]; none: boolean }, price: number): number {
  if (output.none) return Math.ceil(price / 4);
  const worth = output.found.map((f) => (f.worth === "copy" ? Math.ceil(price / 3) : price)).sort((a, b) => b - a);
  return worth[0] + 2 * (worth.length - 1);
}

/** The words of a web page: no scripts, no tags, the letters of its entities. */
export function pageWords(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ").replace(/<(br|\/p|\/div|\/li|\/td|\/h\d)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, d) => { try { return String.fromCodePoint(+d); } catch { return " "; } }).replace(/&#x([0-9a-f]+);/gi, (_, h) => { try { return String.fromCodePoint(parseInt(h, 16)); } catch { return " "; } })
    .replace(/&(nbsp|zwnj|zwj|rlm|lrm);/g, " ").replace(/&amp;/g, "&").replace(/&(quot|laquo|raquo|ldquo|rdquo);/g, '"').replace(/&[a-z]+;/gi, " ").replace(/[ \t]+/g, " ");
}
/** An archive.org record as the checker needs it. */
export function archiveRecord(id: string, meta: any): Opened {
  const m = meta?.metadata; if (!m) return { ok: false, why: "no such archive.org item" };
  const one = (x: unknown) => (Array.isArray(x) ? x.join("، ") : String(x ?? "")).trim();
  if (meta.is_dark || meta.nodownload) return { ok: false, why: "the item is closed to readers" };
  return { ok: true, record: { id, title: one(m.title), author: one(m.creator), year: one(m.date || m.year).slice(0, 20), press: one(m.publisher), pages: Number(one(m.imagecount)) || 0, book: one(m.mediatype) === "texts" } };
}
