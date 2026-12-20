// Arabic Wikisource: the poems, books and magazines the site lacks, as the tasks its other diwans and books have
// (data/openiti/wikisource-ar.json says which). The dump, unpacked by tools/shelf-wikisource.ts, is one page a line.
//   node tools/wikisource-ar.ts poems --dump <ar.jsonl>    → data/openiti/<id>.meter-tasks.json
//   node tools/wikisource-ar.ts books --dump <ar.jsonl>    → data/citation/<id>.citation-tasks.json
//   node tools/wikisource-ar.ts seed --out <dir>           → <dir>/ws-NNN.json, for tools/pack-texts.ts
//   node tools/wikisource-ar.ts names                      → their names in the site's lists (catalog, halls, books, cites, diwans)
// Every poem and book names the page it was taken from, at its revision.
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { join } from "node:path";
import { RefIndex, glossFrom, markupFrom, sajFrom, words } from "../packages/core/src/index.ts";
import { loadPoems, loadQuran, makeCitationTasks } from "./citation-tasks.ts";
import { cleanHalf, makeTasks } from "./openiti-meter-tasks.ts";
import { shortTitle } from "./openiti-seed.ts";
import { lemmaTask } from "./lemma-tasks.ts";
import { catalog, inOrder as byAge } from "./catalog.ts";
import { halls } from "./halls.ts";
import { clean, HEADING, VERSE, type Page } from "./shelf-wikisource.ts";

export const LIST = "data/openiti/wikisource-ar.json", LICENSE = "CC BY-SA 4.0", NAME = "ويكي مصدر", TAG = "WikisourceAr";
export const pageUrl = (rev: number) => `https://ar.wikisource.org/w/index.php?oldid=${rev}`;

/** Letters alone, the forms of one letter joined, to tell whether two half lines are the same. */
export const fold = (s: string) => s.replace(/[ً-ْٰـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^ء-ي]/g, "");
/** The author a page's header names. */
export function authorOf(x: string): string {
  const m = /\|[ \t]*مؤلف[ \t]*=[ \t]*([^\n]*)/.exec(x);
  return m ? m[1].replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/^مؤلف:/, "").replace(/[|}]+\s*$/, "").trim() : "";
}
/** The verses of a page's {{أبيات|…}}: a row a verse, its halves parted by «\\». */
export function verses(x: string): [string, string][] {
  const out: [string, string][] = [];
  for (const m of x.matchAll(/\{\{\s*أبيات\s*\|([\s\S]*?)\n?\}\}/g)) for (const r of m[1].replace(/^\s*1\s*=/, "").split("\n")) {
    const h = r.split("\\\\");
    if (h.length === 2 && fold(h[0]).length > 3 && fold(h[1]).length > 3) out.push([h[0].trim(), h[1].trim()]);
  }
  return out;
}
const START = "(?:^| )(?:[وفبلك]|ال|وال|بال|لل)?", OBSCENE = new RegExp(START + "(?:اير(?:ي|ه|ها|ك)?|ايور\\S*|كس(?:ها|ك|ي)|ناك(?:ها|ه|ني)?|[ينات]*نيك\\S*|منيوك\\S*|نكت(?:ه|ها|ك)|فقح\\S*|خري|خرا|يخرا|ضرط\\S*|ضراط|زب(?:ه|ي|ها)?|است(?:ه|ها|ك|ي)|استاه\\S*|فيش(?:ه|له)\\S*|بظر\\S*|لواط\\S*|لوطي|مخنث\\S*|سحاق\\S*)(?= |$)");
const spaced = (s: string) => s.replace(/[ً-ْٰـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^ء-ي]+/g, " ");
export const obscene = (lines: [string, string][]) => lines.some((l) => OBSCENE.test(spaced(l[0])) || OBSCENE.test(spaced(l[1])));
/** Verse written against the Companions or for the imams of another creed is left out. */
const CREED = /كربلا|عاشورا|الطف(?: |$)|يوم الغدير|الوصي(?: |$)|ابا حسن|المهدي المنتظر/;
export const ofCreed = (lines: [string, string][]) => lines.some((l) => CREED.test(spaced(l.join(" "))));

/** A page's text as paragraphs («# …»), headings («### | …») and verses («# … %~% …»). */
export function paragraphs(x: string): string[] {
  const y = x.replace(/\{\{\s*أبيات\s*\|([\s\S]*?)\n?\}\}/g, (_, b: string) => "\n\n" + b.replace(/^\s*1\s*=/, "").split("\n").filter((r) => fold(r)).map((r) => VERSE + r.replace("\\\\", " %~% ")).join("\n") + "\n\n")
    .replace(/\{\{\s*(?:رأسية|ترويسة|تصفحية|هامش|نثر|بسملة)[^{}|]*\}\}/g, "").replace(/\{\{\s*عنوان\s*\|([^{}]*)\}\}/g, "\n\n== $1 ==\n\n").replace(/^\s*'''[^'\n]{3,200}\/[^'\n]{1,200}'''\s*$/m, "");
  const out: string[] = [];
  for (const row of clean(y).split("\n")) {
    const heading = row.includes(HEADING), t = row.replaceAll(HEADING, "").replaceAll(VERSE, "").replace(/\s+/g, " ").trim();
    if (!/[ء-ي]/.test(t)) continue;
    if (heading) { out.push(`### | ${t}`); continue; }
    const halves = t.includes("%~%") ? t.split("%~%") : t.split(/\s*(?:\.{3,}|…|\*{3,})\s*/), n = halves.map((h) => words(cleanHalf(h)).length);
    out.push(halves.length === 2 && n[0] > 1 && n[1] > 1 && n[0] < 10 && n[1] < 10 && Math.abs(n[0] - n[1]) < 5 ? `# ${halves[0].trim()} %~% ${halves[1].trim()}` : `# ${t}`);
  }
  return out;
}
/** The pages a page links under itself, in its own order: «[[/العدد_1|…]]», «[[الكتاب/الباب الأول|…]]». */
export function contents(t: string, x: string): string[] {
  const out: string[] = [];
  for (const m of x.matchAll(/\[\[([^\]|]+)/g)) {
    const l = m[1].replace(/_/g, " ").replace(/\{\{\s*(?:FULLPAGENAME|اسم_?الصفحة|PAGENAME)\s*\}\}/g, t).replace(/\/+$/, "").trim(), full = l.startsWith("/") ? t + l : l.replace(/^\.\.\//, t.replace(/\/[^/]*$/, "") + "/");
    if (full.startsWith(t + "/") && !out.includes(full)) out.push(full);
  }
  return out;
}
const cmp = new Intl.Collator("ar", { numeric: true }).compare;
/** Every page of a work, the order its contents give first and the rest after their own parents. */
export function inOrder(root: string, pages: Map<string, Page>): Page[] {
  const under = new Map<string, string[]>(), done = new Set<string>(), out: Page[] = [];
  for (const t of [...pages.keys()].filter((t) => t !== root).sort(cmp)) { let p = t; do p = p.slice(0, p.lastIndexOf("/")); while (p !== root && !pages.has(p) && p.includes("/")); (under.get(p) ?? under.set(p, []).get(p)!).push(t); }
  const walk = (t: string) => {
    if (done.has(t)) return; done.add(t);
    const p = pages.get(t);
    if (p) out.push(p);
    for (const c of contents(t, p?.x ?? "")) if (pages.has(c)) walk(c);
    for (const c of under.get(t) ?? []) walk(c);
  };
  walk(root);
  return out;
}
/** A page that only lists other pages. */
const listing = (p: Page) => contents(p.t, p.x ?? "").length > 1 && paragraphs((p.x ?? "").replace(/^[ \t]*[*#].*$/gm, "")).join(" ").length < 1500;
const BY = /^(?:بقلم\s+|بقلم:\s*)?(?:(?:ل)?(?:لأستاذ|لاستاذ|لدكتور|لشيخ|لأمير|لكاتب|لأديب|لسيد|لعلامة|لآنسة|لمستشرق|الأستاذ|الدكتور|الشيخ|الأمير|حضرة|صاحب العزة|صاحب السعادة|معالي)\s+)+/;
/** Is the article signed with this name: in its header, or on a line of its own at its start or end? An article that names another writer there is his. */
export function signed(x: string, name: string): boolean {
  const is = (s: string) => fold(s.replace(/\(.*?\)/g, "").replace(BY, "").replace(/\s*(?:الكبير|الجليل|باشا|بك)\s*$/g, "")) === fold(name), head = authorOf(x);
  if (head && /[ء-ي]{2}/.test(head) && !/باب\s*=/.test(head)) return is(head);
  const body = paragraphs(x).map((l) => l.replace(/^#+ (?:\| )?/, "")), first = body.slice(0, 5).filter((l) => l.length < 90), by = first.filter((l) => BY.test(l) || /^(?:بقلم|ترجمة|تأليف)/.test(l));
  return by.length ? by.every(is) : is(body.at(-1) ?? "") || first.some(is);
}

interface List { poets: [string, string, string, string, string?][]; books: [string, string, string, string, string][]; magazines: [string, string, string, string][]; articles: [string, string, string, string][] }
async function* dump(file: string, want: (t: string) => boolean): AsyncGenerator<Page> {
  for await (const l of createInterface({ input: createReadStream(file, "utf8") })) {
    const t = JSON.parse(`"${/"t":"((?:[^"\\]|\\.)*)"/.exec(l)![1]}"`) as string;
    if (!want(t)) continue;
    const p = JSON.parse(l) as Page;
    if (!p.ns && !p.r) yield p;
  }
}
const about = (rev: number) => ({ name: NAME, url: pageUrl(rev), license: LICENSE });

async function poems(list: List, file: string) {
  const known = new Set<string>();
  for (const f of readdirSync("data/openiti")) if (f.endsWith(".meter-tasks.json") && !f.includes(TAG)) for (const t of JSON.parse(readFileSync(join("data/openiti", f), "utf8")).tasks) for (const l of t.lines) for (const h of [l.sadr, l.ajuz]) if (fold(h).length > 9) known.add(fold(h));
  const by = new Map(list.poets.map((p) => [p[0], [] as { t: string; rev: number; lines: [string, string][] }[]])), seen = new Set<string>(), left: Record<string, number> = {};
  for await (const p of dump(file, () => true)) {
    const mine = by.get(authorOf(p.x ?? ""));
    if (!mine) continue;
    const lines = verses(p.x ?? ""), why = lines.length < 2 ? "short" : obscene(lines) ? "obscene" : lines.length < 1000 && ofCreed(lines) ? "creed" : seen.has(fold(lines[0].join(""))) ? "twice" : lines.filter((l) => known.has(fold(l[0])) || known.has(fold(l[1]))).length >= lines.length / 5 ? "known" : "";
    if (why) { left[why] = (left[why] ?? 0) + 1; continue; }
    seen.add(fold(lines[0].join(""))); mine.push({ t: p.t, rev: p.rev, lines });
  }
  let n = 0, rows = 0;
  for (const [name, id, poet, title, more] of list.poets) {
    const mine = by.get(name)!.sort((a, b) => cmp(a.t, b.t)), base = `${id}.${more ? "Ziyada" : "Diwan"}.${TAG}`;
    const kept: typeof mine = [], text = mine.map((p) => { const t = p.lines.map((l) => `# ${l[0]} %~% ${l[1]}`).join("\n"); const one = makeTasks(t, { repo: "", commit: "", path: "x", poet, title, license: LICENSE, chunk: 10 }); if (new Set(one.tasks.map((k: any) => /\/p\d+/.exec(k.id)![0])).size !== 1) return ""; kept.push(p); return `### | ${kept.length}\n${t}`; }).filter(Boolean).join("\n");
    const d = makeTasks(text, { repo: NAME, commit: "", path: base, poet, title, license: LICENSE, chunk: 10 }) as { tasks: any[]; quotes: any[] };
    for (const t of d.tasks) t.source = about(kept[Number(/\/p(\d+)/.exec(t.id)![1]) - 1].rev);
    for (const q of d.quotes) q.source = `${title}، ${poet} (${NAME}، ${LICENSE})`;
    writeFileSync(join("data/openiti", `${base}.meter-tasks.json`), JSON.stringify({ data_version: `arwikisource@${base}`, tasks: d.tasks, quotes: d.quotes }, null, 1));
    n += kept.length; rows += d.quotes.length;
    console.error(`${title}: ${kept.length} poems, ${d.quotes.length} lines, ${d.tasks.length} parts`);
  }
  console.error(`${n} poems, ${rows} lines; left out: ${JSON.stringify(left)}`);
}

async function books(list: List, file: string) {
  const roots = new Map<string, Map<string, Page>>([...list.books, ...list.magazines, ...list.articles].map((b) => [b[0], new Map()]));
  for await (const p of dump(file, (t) => roots.has(t.split("/")[0]))) roots.get(p.t.split("/")[0])!.set(p.t, p);
  const index = new RefIndex([...loadQuran("data/references/quran-simple-clean.txt"), ...loadPoems("data/openiti")]), chosen: any[] = [];
  const cut = (id: string, title: string, author: string, pages: Page[], genre: string, head = true) => {
    const rows = pages.filter((p) => !listing(p)).flatMap((p) => { const b = paragraphs(p.x ?? ""); return b.length ? [...(head && p.t.includes("/") && !b[0].startsWith("### ") ? [`### | ${p.t.slice(p.t.lastIndexOf("/") + 1)}`] : []), ...b] : []; });
    const text = rows.join("\n") + "\n", n = words(text).length;
    if (n < 800) { console.error(`too short: ${title} (${n} words)`); return; }
    const base = `${id}.${TAG}`, d = makeCitationTasks(text, index, { repo: NAME, commit: "", path: base, title, author, license: LICENSE, words: 3000 }), src = about(pages[0].rev);
    for (const t of d.tasks) t.source = { ...src, range: t.source.range } as any;
    writeFileSync(join("data/citation", `${base}.citation-tasks.json`), JSON.stringify({ data_version: `arwikisource@${pages[0].rev}`, tasks: d.tasks }));
    chosen.push({ book: id, title, author, words: n, parts: d.tasks.length, genre, url: src.url });
  };
  for (const [root, id, title, author, genre] of list.books) cut(id, title, author, inOrder(root, roots.get(root)!), genre);
  for (const [root, id, title, editor] of list.magazines) {
    const all = roots.get(root)!, issues = [...new Set([...all.keys()].map((t) => /^[^/]+\/العدد (\d+)/.exec(t)?.[1]).filter(Boolean) as string[])].map(Number).sort((a, b) => a - b);
    for (const i of issues) {
      const at = `${root}/العدد ${i}`, mine = new Map([...all].filter(([t]) => t === at || t.startsWith(at + "/")));
      if (!mine.has(at)) { const first = [...mine.values()][0]; mine.set(at, { ...first, t: at, x: "" }); }
      cut(`${id}.Adad${String(i).padStart(3, "0")}`, `${title}، العدد ${String(i).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)])}`, editor, inOrder(at, mine), "periodical");
    }
  }
  for (const [root, name, id, title] of list.articles) cut(id, title, name, [...roots.get(root)!.values()].filter((p) => p.t.includes("/") && !/\/من برجنا العاجي$/.test(p.t) && signed(p.x ?? "", name)).sort((a, b) => cmp(a.t, b.t)), "adab");
  writeFileSync("data/citation/wikisource-ar.json", "[\n" + chosen.map((c) => " " + JSON.stringify(c)).join(",\n") + "\n]\n");
  for (const c of chosen) if (!/^Ws/.test(c.book)) console.error(`${c.title} / ${c.author}: ${c.words} words, ${c.parts} parts`);
  console.error(`${chosen.length} books, ${chosen.reduce((n, c) => n + c.parts, 0)} parts, ${chosen.reduce((n, c) => n + c.words, 0)} words`);
}

/** The site's lists with these works in them; every other work stays as it is, so no other task file is needed here. */
export function names(tag: string, books: any[], poets: [string, string][]) {
  const at = "apps/site/public/data/", json = (f: string) => JSON.parse(readFileSync(at + f, "utf8")), ours = (id: string) => id.includes(`.${tag}`);
  const works = byAge([...(json("catalog.json").works as any[]).filter((w) => !ours(w.id)), ...catalog().filter((w) => ours(w.id))]);
  writeFileSync(at + "catalog.json", JSON.stringify({ works }) + "\n");
  writeFileSync(at + "halls.json", JSON.stringify(halls(works)) + "\n");
  writeFileSync(at + "catalog-diwans.json", JSON.stringify({ works: works.filter((w) => w.kind === "diwan") }) + "\n");
  const named = json("books.json"), cites = json("cites.json"), diwans = json("diwans.json");
  for (const b of books) {
    named[b.book] = /^Ws|Maqalat(?:Risala|Manar)$/.test(b.book) ? b.title : shortTitle(b.title, b.author);
    const found = JSON.parse(readFileSync(join("data/citation", `${b.book}.${tag}.citation-tasks.json`), "utf8")).tasks.flatMap((t: any) => t.found) as any[], q = found.filter((f) => f.kind === "quran").length;
    cites[`citation/${b.book}.${tag}`] = [q, found.length - q];
  }
  // A poet with a diwan here already keeps its name; a volume of his other poems does not take it.
  for (const [id, name] of poets) diwans[id] ??= name;
  writeFileSync(at + "books.json", JSON.stringify(named, null, 1) + "\n");
  writeFileSync(at + "cites.json", JSON.stringify(cites) + "\n");
  writeFileSync(at + "diwans.json", JSON.stringify(diwans, null, 1) + "\n");
  console.error(`${works.length} works in the catalogue, ${works.filter((w) => ours(w.id)).length} of them from here`);
}

/** The six kinds of task a poem's part has, and the four a book's part has. */
export const poemTasks = (t: any) => [t, lemmaTask(t), glossFrom(t), ...["names", "purpose", "rhetoric"].map((k) => markupFrom(k, t))];
export const bookTasks = (t: any) => [t, sajFrom(t), markupFrom("structure", t), markupFrom("isnad", t)];

if (import.meta.main) {
  const a = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; }, list = JSON.parse(readFileSync(LIST, "utf8")) as List, what = process.argv[2];
  if (what === "poems") await poems(list, a("--dump")!);
  else if (what === "books") await books(list, a("--dump")!);
  else if (what === "seed") {
    const out = a("--out")!, of = (d: string) => existsSync(d) ? readdirSync(d).filter((f) => f.includes(`.${TAG}.`)).sort().map((f) => JSON.parse(readFileSync(join(d, f), "utf8"))) : [];
    mkdirSync(out, { recursive: true });
    let n = 0, file = 0, tasks: any[] = [], quotes: any[] = [];
    const flush = () => { if (tasks.length) writeFileSync(join(out, `ws-${String(file++).padStart(3, "0")}.json`), JSON.stringify({ data_version: "arwikisource-20261201", tasks, quotes })); n += tasks.length; tasks = []; quotes = []; };
    for (const d of of("data/openiti")) { tasks.push(...d.tasks.flatMap(poemTasks)); quotes.push(...d.quotes); if (tasks.length > 8000) flush(); }
    flush();
    for (const d of of("data/citation")) { tasks.push(...d.tasks.flatMap(bookTasks)); if (tasks.length > 3000) flush(); }
    flush();
    console.error(`${n} tasks in ${file} files`);
  } else if (what === "names") names(TAG, JSON.parse(readFileSync("data/citation/wikisource-ar.json", "utf8")), list.poets.map(([, id, poet, title, more]) => [id, more ? poet : title.replace(/^ديوان /, "")]));
  else { console.error("usage: see the top of tools/wikisource-ar.ts"); process.exit(1); }
}
