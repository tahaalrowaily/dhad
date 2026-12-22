// The library's catalog: every work on the site (diwans, books, dictionaries, proverb books, the narrators'
// book, printed scans) with its author, death year and size, read from the task files in the repository.
// The library page searches and filters it in the browser, so it stays fast however many works there are.
//   node tools/catalog.ts            → apps/site/public/data/catalog.json
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { genreOf } from "./scan-genre.ts";
import { halls } from "./halls.ts";

export interface Work { id: string; kind: string; title: string; author: string; died: number | null; wikidata?: string; src?: number; printed?: number; size: number; unit: string; lines?: number; words?: number; href: string; genre?: string; volumes?: number; copy?: string }

const read = (f: string) => JSON.parse(readFileSync(f, "utf8"));
/** OpenITI names start with the author's death year (AH): «0354Mutanabbi…». */
const diedOf = (base: string) => { const m = /^(\d{4})[A-Z]/.exec(base); return m ? Number(m[1]) || null : null; };
const baseOf = (path: string) => path.split("/").pop()!.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "");

export function catalog(root = "."): Work[] {
  const out: Work[] = [];
  const HADITH = new Set(existsSync(join(root, "data/citation/books.json")) ? (read(join(root, "data/citation/books.json")) as any[]).filter((b) => b.hadith).map((b) => baseOf(b.path)) : []);
  // Fixes to a file's own header (a wrong author's year, a collection's year): data/openiti/corrections.json.
  const fixes: Record<string, { died?: number }> = existsSync(join(root, "data/openiti/corrections.json")) ? read(join(root, "data/openiti/corrections.json")) : {};
  const dir = (d: string) => (existsSync(join(root, d)) ? readdirSync(join(root, d)).sort() : []);
  for (const f of dir("data/openiti").filter((f) => f.endsWith(".meter-tasks.json"))) {
    const base = f.replace(".meter-tasks.json", ""), tasks = read(join(root, "data/openiti", f)).tasks as any[];
    if (!tasks.length) continue;
    const poems = new Set(tasks.map((t) => t.id.replace(/-c\d+$/, ""))).size;
    out.push({ id: base, kind: "diwan", title: String(tasks[0].poem.title).split("، القصيدة")[0], author: tasks[0].poem.poet, died: fixes[base]?.died ?? diedOf(base),
      size: poems, unit: "poem", lines: tasks.reduce((n, t) => n + t.lines.length, 0), href: `/browse.html?c=${encodeURIComponent(base)}` });
  }
  // The hadith collections (flagged in data/citation/books.json) live in the hadith section only, one narration a
  // page (data/hadith/<collection>.json, tools/hadith-split.ts): they are listed by their narrations, not as books.
  const COLS = new Map<string, { col: string; size: number }>();
  for (const f of dir("data/hadith").filter((f) => /^[a-z]+\.json$/.test(f) && f !== "links.json" && !f.startsWith("hadeethenc"))) {
    const h = read(join(root, "data/hadith", f));
    if (h.collection && h.source?.path) COLS.set(baseOf(h.source.path), { col: h.collection, size: h.hadiths.length });
  }
  // A book's shelf: the one tools/openiti-select.ts gave it from its source library's shelves.
  const sel = existsSync(join(root, "data/citation/openiti-select.json")) ? read(join(root, "data/citation/openiti-select.json")) : { taken: [], left: [] };
  // The books of Arabic Wikisource (tools/wikisource-ar.ts) carry theirs in their own list.
  const wiki = existsSync(join(root, "data/citation/wikisource-ar.json")) ? read(join(root, "data/citation/wikisource-ar.json")) : [];
  // So do the books of the Hindawi Foundation (tools/hindawi.ts).
  const hind = existsSync(join(root, "data/citation/hindawi.json")) ? read(join(root, "data/citation/hindawi.json")) : [];
  const SHELF = new Map<string, string>([...sel.left, ...sel.taken, ...wiki, ...hind].filter((x: any) => x.genre).map((x: any) => [x.book, x.genre]));
  // Its Arabic title and author as the selection gives them (by hand in data/citation/titles-ar.json where OpenITI has
  // them only in Latin letters): the task files keep the names they were made with.
  const NAMES = new Map<string, { title: string; author: string }>(sel.taken.filter((x: any) => x.title).map((x: any) => [x.book, { title: x.title, author: x.author }]));
  for (const f of dir("data/citation").filter((f) => f.endsWith(".citation-tasks.json"))) {
    const tasks = read(join(root, "data/citation", f)).tasks as any[];
    if (!tasks.length) continue;
    const id = tasks[0].id.replace(/\/part\d+$/, ""), base = id.split("/")[1] ?? "", b = { ...tasks[0].book, ...NAMES.get(base.split(".").slice(0, 2).join(".")) };
    const c = HADITH.has(base) ? COLS.get(base) : undefined;
    if (c) out.push({ id, kind: "hadith", title: b.title, author: b.author, died: diedOf(base), size: c.size, unit: "narration", href: `/hadith.html?c=${c.col}` });
    else if (!HADITH.has(base)) out.push({ id, kind: "book", title: b.title, author: b.author, died: diedOf(base), size: tasks.length, unit: "part",
      words: tasks.reduce((n, t) => n + (t.book?.words ?? 0), 0), href: `/books.html?b=${encodeURIComponent(id)}`, ...(SHELF.get(base.split(".").slice(0, 2).join(".")) ? { genre: SHELF.get(base.split(".").slice(0, 2).join(".")) } : {}) });
  }
  for (const d of dir("data/dictionaries").filter((d) => existsSync(join(root, "data/dictionaries", d, "tasks-01.json")))) {
    const tasks = dir(join("data/dictionaries", d)).filter((f) => /^tasks-\d+\.json$/.test(f)).flatMap((f) => read(join(root, "data/dictionaries", d, f)).tasks as any[]);
    const base = tasks[0].id.split("/")[1];
    out.push({ id: base, kind: "dictionary", title: tasks[0].dictionary.title, author: tasks[0].dictionary.author, died: diedOf(base),
      size: new Set(tasks.map((t) => t.id.replace(/-p\d+$/, ""))).size, unit: "entry", href: `/dictionaries.html?d=${encodeURIComponent(base)}` });
  }
  for (const [f, kind, unit, href] of [["proverb-tasks.json", "proverbs", "proverb", "/text.html?s=proverb"], ["askari-tasks.json", "proverbs", "proverb", "/text.html?s=proverb"], ["bio-tasks.json", "narrators", "narrator", "/text.html?s=bio"]] as const) {
    if (!existsSync(join(root, "data/heritage", f))) continue;
    const tasks = read(join(root, "data/heritage", f)).tasks as any[];
    const t = tasks[0], base = baseOf(t.source?.path ?? "");
    out.push({ id: t.id.split("/").slice(0, 2).join("/"), kind, title: t.book?.title ?? "", author: t.book?.author ?? "", died: diedOf(base), size: tasks.length, unit, href });
  }
  // Volumes of one printing (same title, author, year and press) are one work, sized by all their pages; it
  // opens on the scanned books' list filtered to it, where each volume is a link.
  const printings = new Map<string, any>();
  if (existsSync(join(root, "data/scans/items.json"))) for (const it of read(join(root, "data/scans/items.json")).items as any[]) {
    // A newspaper (tools/scan-papers.ts, tools/scan-press.ts: each issue an item) is one work, whatever its years; its size is its pages.
    const paper = it.source === "sim" || !!(it.issue ?? it.date);
    const key = paper ? "paper|" + it.title : [it.title, it.poet ?? it.author ?? "", it.year, it.press].join("|"), w = printings.get(key);
    if (w) { w.size += it.pages; if (!paper) w.volumes++; w.href = `/scan.html?q=${encodeURIComponent(it.title)}`; continue; }
    const work = { id: it.id, kind: "scan", title: it.title, author: it.poet ?? it.author ?? "", died: Number(it.died) || null, printed: Number(String(it.year).slice(0, 4)) || undefined, size: it.pages, unit: "page", volumes: 1, href: `/scan.html?item=${encodeURIComponent(it.id)}`, ...(it.genre ? { genre: it.genre } : {}) };
    printings.set(key, work);
    out.push(work);
  }
  // A printed diwan takes its poet's death year from the poet's diwan on the site, when there is one.
  const fold = (s: string) => s.replace(/[ًٌٍَُِّْ]/g, "").replace(/[أإآ]/g, "ا").trim();
  for (const w of out) if (w.kind === "scan" && w.died === null) {
    const same = out.find((x) => x.kind === "diwan" && fold(x.author) === fold(w.author));
    if (same) w.died = same.died;
  }
  // Works the site holds as text that have a scanned print in the library (data/scans/works.json, tools/scan-works.ts):
  // the shelf's card says so. A diwan is keyed by its poet, a book or dictionary by its author and title.
  const worksFile = join(root, "data/scans/works.json");
  if (existsSync(worksFile)) {
    const prints = read(worksFile).works as Record<string, string[]>;
    for (const w of out) {
      if (w.kind === "scan" || w.kind === "quran") continue;
      const parts = String(w.id).replace(/^citation\//, "").split(".");
      const ids = prints[parts.slice(0, 2).join(".")] ?? (w.kind === "diwan" ? prints[parts[0]] : undefined);
      if (ids?.length) w.prints = ids.length;
    }
  }
  // The Quran (data/references/quran-simple.txt, Tanzil): one entry, first in the list.
  if (existsSync(join(root, "apps/site/public/data/suras.json"))) out.push({ id: "quran", kind: "quran", title: "القرآن الكريم", author: "", died: null, size: 114, unit: "sura", href: "/quran.html" });
  // Wikidata as a second source (data/wikidata/authors.json, tools/wikidata-authors.ts): each work's author gets
  // their Wikidata item when the death years agree, so the same person links across diwans, books and chains.
  const wdFile = join(root, "data/wikidata/authors.json");
  if (existsSync(wdFile)) {
    const byWork = new Map<string, string>();
    for (const a of read(wdFile).authors as any[]) if (a.agrees && a.qid) for (const id of a.works) byWork.set(id, a.qid);
    for (const w of out) { const q = byWork.get(w.id); if (q) w.wikidata = q; }
  }
  // How many sources were found for each work (data/sources/inventory.json, tools/sources-inventory.mjs): the copy
  // shown, other OpenITI versions, printed scans in the library and dated prints found on archive.org, before checking.
  const invFile = join(root, "data/sources/inventory.json");
  if (existsSync(invFile)) {
    const n = new Map<string, number>();
    for (const w of read(invFile) as any[]) n.set(w.id, 1 + (w.openiti?.length ?? 0) + (w.scans?.length ?? 0) + (w.archive?.printedByDate?.length ?? 0));
    for (const w of out) { const k = n.get(w.id); if (k) w.src = k; }
  }
  // A book its source library left without a shelf is placed by its own title, when that says enough.
  for (const w of out) if ((w.kind === "book" || w.kind === "scan") && (!w.genre || w.genre === "other")) w.genre = genreOf({ id: "", title: w.title });
  for (const w of out) w.genre ??= ({ quran: "quran", hadith: "hadith", narrators: "hadith", diwan: "poetry", dictionary: "dictionary", proverbs: "adab" } as Record<string, string>)[w.kind] ?? "other";
  return inOrder(corrected(out, root));
}
/** A title without what its library wrote into it: the print a text was typed from («- ط الفاروق»), what it was printed with, the author's
 *  death, code for a quotation mark. What says something of the copy is returned beside it. */
export function tidyTitle(title: string): { title: string; copy?: string } {
  let t = title.replace(/&quot;([^&]*)&quot;/g, "«$1»").replace(/\(\((.*?)\)\)/g, "«$1»").replace(/^" (.*?) "(?=$| \()/, "$1").replace(/\s+/g, " ").trim(), copy = "";
  const take = (re: RegExp, say: (m: RegExpExecArray) => string) => { const m = re.exec(t); if (!m || !t.slice(0, m.index).trim()) return; copy ||= say(m).replace(/^وهو /, "").replace(/!/g, "").replace(/\s+/g, " ").trim(); t = t.slice(0, m.index).trim(); };
  take(/\s*(?:-\s*|\()(مخطوط)(?: \(ن\)|\))?$/, (m) => m[1]);
  take(/\s+-\s+((?:سلسلة )?لقاء العشر.*)$/, (m) => "ضمن " + m[1]); take(/\s*\[(ضمن .*)\]$/, (m) => m[1]); take(/\s*\((سلسلة .*)\)$/, (m) => "ضمن " + m[1]);
  take(/\s*[(«]((?:وهو )?(?:مطبوع|طبع|ضمن مجموع).*)[)»]$/, (m) => m[1].replace(/^(?:مطبوع|طبعت?):? /, "مطبوع ").replace(/ مطبوع باسم/, " باسم")); take(/\s+-\s+(مطبوع ضمن .*)$/, (m) => m[1]);
  // «ت» is the editor and «ط» the publisher, letters that stand alone nowhere else
  take(/\s(?:-\s*)?(?=[تط] \S)([تط] .*)$/, (m) => m[1].replace(/\s*[-=]\s*/g, " ").replace(/ مقابل$/, "").replace(/(^|\s)ت /, "$1تحقيق ").replace(/\s?(^|\s)ط (\d+)$/, "، الطبعة $2").replace(/(^|\s)ط /, (_, a) => (a ? "، " : "") + "طبعة ")); take(/\s+-\s+(الريان|إحياء العلوم|إحياء التراث|الصاوي)$/, (m) => "طبعة " + m[1]);
  t = t.replace(/ - محققا$/, "").replace(/ المؤلف: .*$/, "").replace(/\s*\((?:المتوفى|ت):? ?(?:سنة )?\d+ ?هـ?\s*\)?(?=[»\s]|$)/, "").replace(/\s+المتوفى:? (?:سنة )?\S?\d+ ?هـ?(?=\s|$)/, "");
  t = /^\[[^\]]*\]$/.test(t) ? t.slice(1, -1) : t.replace(/\s*\[[^\]]*\]/g, ""); t = t.replace(/\s+\/\s+/g, " ").replace(/[\s.،]+$/, "").trim();
  return copy ? { title: t, copy } : { title: t };
}
let spell: { phrases: [string, string][]; words: Record<string, string> } | null = null;
/** A title in today's spelling (data/openiti/title-words.json); a verse quoted in it is left as it stands. */
export function spellTitle(title: string, root = "."): string {
  spell ??= existsSync(join(root, "data/openiti/title-words.json")) ? read(join(root, "data/openiti/title-words.json")) : { phrases: [], words: {} };
  return title.split(/(\{[^}]*\}|﴿[^﴾]*﴾)/).map((x, i) => (i % 2 ? x : spell!.phrases.reduce((s, [a, b]) => s.replaceAll(a, b), x.replace(/[\u200b-\u200f]/g, "").replace(/ک/g, "ك").replace(/ی/g, "ي").replace(/ و (?=[ء-ي]{2}|\d)/g, " و").replace(/إلأ/g, "الأ")).replace(/[ء-يً-ْـ]+/g, (w) => { const k = w.replace(/[ً-ْـ]/g, ""); return k === w && Object.hasOwn(spell!.words, w) ? spell!.words[w] : w; }))).join("");
}
/** The number of a volume, which each library writes in its own way («مجلد- 1», « / 2», «لسان العرب 10»), as a reader says it. */
export function volumeTitle(title: string): string {
  return title.replace(/[\s،/-]+م?جلد\s*-?\s*\(?\s*(\d+)(?:\s*و\s*(\d+))?\s*\)?$/, (_, a, b) => (b ? `، المجلدان ${a} و${b}` : `، المجلد ${a}`)).replace(/\s*\/\s*(\d{1,2})$/, "، الجزء $1").replace(/\s+-\s+الجزء\s*(\d+)$/, "، الجزء $1")
    .replace(/([ء-ي]) (\d{1,2})$/, (m, a, n, at, all) => (/(?:رقم|إلى|سنة|عام|عدد|الأعداد|نمرة|يوم|الجزء|المجلد|المجلدان)$/.test(all.slice(0, at + 1)) ? m : `${a}، الجزء ${n}`));
}
/** The digits of a title as the site writes them. */
const arabicDigits = (s: string) => (/[A-Za-z]/.test(s) ? s : s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]));
/** The names, attributions and subjects put right by hand (data/openiti/corrections-catalogue.json) over what the source
 *  libraries say: one name for each author, a commentary under its own author, a book on the shelf of its subject. */
export function corrected(out: Work[], root = "."): Work[] {
  const file = join(root, "data/openiti/corrections-catalogue.json");
  if (!existsSync(file)) return out;
  const fix = read(file) as { authors: Record<string, string>; works: Record<string, { author?: string; died?: number; title?: string; copy?: string }>; scans: Record<string, string | { author: string; died: number }>; genres: Record<string, string[]> };
  const shelf = new Map(Object.entries(fix.genres).flatMap(([g, l]) => l.map((b) => [b, g] as const)));
  for (const w of out) {
    if (w.kind === "quran") continue;
    if (w.kind === "scan") { // its library's own spelling («الجاحظ، عمرو بن بحر»): the name the author has here
      const as = fix.scans[`#${w.id}`] ?? fix.scans[`${w.author}|${w.died}`] ?? fix.scans[w.author];
      if (typeof as === "string") w.author = as; else if (as) Object.assign(w, as);
      w.title = arabicDigits(volumeTitle(spellTitle(w.title.replace(/ = [^ء-ي]*$/, "").replace(/ = /g, ": "), root)));
      continue;
    }
    const book = String(w.id).replace(/^[a-z]+\//, "").split(".").slice(0, 2).join("."), own = fix.works[book] ?? {};
    const name = own.author ?? (/ترجمة /.test(w.author) ? undefined : fix.authors[book.split(".")[0]]); // a translated book keeps its translator beside its author
    if (name) w.author = name;
    if (own.died) w.died = own.died;
    if (own.title) w.title = own.title;
    else if (w.title) { const t = tidyTitle(w.title); w.title = arabicDigits(volumeTitle(spellTitle(t.title, root))); if (t.copy) w.copy = t.copy; }
    if (own.copy) w.copy = own.copy;
    if (w.copy) w.copy = arabicDigits(spellTitle(w.copy, root));
    if (w.kind === "book" && shelf.has(book)) w.genre = shelf.get(book);
  }
  return out;
}
/** The Quran first, then the works by their authors' death years. */
export const inOrder = (out: Work[]) => out.sort((a, b) => Number(b.kind === "quran") - Number(a.kind === "quran") || (a.died ?? 9999) - (b.died ?? 9999) || a.title.localeCompare(b.title, "ar"));

/** The catalogue as it stands with its scanned prints made afresh from data/scans/items.json: for a checkout without the texts' task files. */
export function withScans(before: Work[], root = "."): Work[] {
  const fold = (s: string) => s.replace(/[ًٌٍَُِّْ]/g, "").replace(/[أإآ]/g, "ا").trim(), rest = before.filter((w) => w.kind !== "scan");
  corrected(rest, root); // before the poets' names are matched below
  const poets = new Map<string, Work>();
  for (const w of rest) if (w.kind === "diwan" && !poets.has(fold(w.author))) poets.set(fold(w.author), w);
  const scans = catalog(root).filter((w) => w.kind === "scan");
  for (const w of scans) if (w.died === null) w.died = poets.get(fold(w.author))?.died ?? null;
  return inOrder([...rest, ...scans]);
}

/** Old links to a part of a hadith collection read as a book (/part?id=) go to the hadith section:
 *  for each collection, its key and the first narration number of each part, by the edition's «# 115» numbers. */
export function hadithParts(root = "."): Record<string, { c: string; n: (number | null)[] }> {
  const out: Record<string, { c: string; n: (number | null)[] }> = {};
  const books = existsSync(join(root, "data/citation/books.json")) ? (read(join(root, "data/citation/books.json")) as any[]).filter((b) => b.hadith) : [];
  for (const f of readdirSync(join(root, "data/hadith")).filter((f) => /^[a-z]+\.json$/.test(f) && f !== "links.json")) {
    const h = read(join(root, "data/hadith", f)), base = h.source?.path ? baseOf(h.source.path) : "";
    const file = join(root, "data/citation", base + ".citation-tasks.json");
    if (!h.collection || !books.some((b) => baseOf(b.path) === base) || !existsSync(file)) continue;
    const firsts = (read(file).tasks as any[]).map((t) => { const m = /(?:^|\n)#+\s*(?:\|{3}\s*)?(\d+)(?=\s|$)/.exec(String(t.text ?? "")); return m ? Number(m[1]) : null; });
    out[base] = { c: h.collection, n: firsts };
  }
  return out;
}

if (import.meta.main) {
  // --scans: only the prints changed, and the texts' task files are not in this checkout.
  // A typed book taken off the site by the owner's decision (data/citation/titles-ar.json) leaves the list, whatever its task files say.
  const hand = read("data/citation/titles-ar.json").books, gone = (w: any) => /owner's decision/.test(hand[String(w.id).split("/").pop()!.split(".").slice(0, 2).join(".")]?.out ?? "");
  const works = (process.argv.includes("--scans") ? withScans(read("apps/site/public/data/catalog.json").works) : catalog()).filter((w: any) => !gone(w));
  writeFileSync("apps/site/public/data/catalog.json", JSON.stringify({ works }) + "\n");
  // The library's front and the names of its halls and shelves: small, so the page opens before the catalog (3 MB) is read.
  writeFileSync("apps/site/public/data/halls.json", JSON.stringify(halls(works)) + "\n");
  // The diwans alone, for the poem page: a poem must not wait for the whole catalog (3 MB).
  writeFileSync("apps/site/public/data/catalog-diwans.json", JSON.stringify({ works: works.filter((w) => w.kind === "diwan") }) + "\n");
  if (!process.argv.includes("--scans")) writeFileSync("apps/site/public/data/hadith-parts.json", JSON.stringify(hadithParts()) + "\n");
  // The sources of each work by name, for a page's evidence drawer: other OpenITI versions (o), printed copies among
  // our scans (s: [item, title, year]) and dated prints found on archive.org, not yet checked (a: [id, title, year]).
  if (existsSync("data/sources/inventory.json")) {
    const src: Record<string, { o?: string[]; s?: [string, string, string | number][]; a?: [string, string, number][] }> = {};
    for (const w of read("data/sources/inventory.json") as any[]) {
      const e: any = {};
      if (w.openiti?.length) e.o = w.openiti.map((v: any) => String(v.v).split(".")[2]?.replace(/-ara\d.*/, "") ?? v.v);
      if (w.scans?.length) e.s = w.scans.map((x: any) => [x.id, String(x.title).replace(/_/g, " ").trim(), x.year || ""]);
      if (w.archive?.printedByDate?.length) e.a = w.archive.printedByDate.map((x: any) => [x.id, String(x.title).replace(/^\d+_/, "").replace(/_/g, " ").trim(), x.year]);
      if (Object.keys(e).length) src[w.id] = e;
    }
    writeFileSync("apps/site/public/data/sources.json", JSON.stringify(src) + "\n");
  }
  // The works that stand on one source, for the server's need multiplier (packages/core/src/rewards.ts).
  writeFileSync("data/one-source.json", JSON.stringify(works.filter((w) => w.src === 1).map((w) => w.id)) + "\n");
  const by: Record<string, number> = {};
  for (const w of works) by[w.kind] = (by[w.kind] ?? 0) + 1;
  console.log(`${works.length} works`, by);
}
