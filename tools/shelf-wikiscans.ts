// Scanned books of the Wikisource libraries (docs/PLAN-more-books.md, step 3). The larger libraries name the author on
// the page of the scan («Livre:X.djvu», «Índice:X.djvu»), not on each chapter, so here a book is one scan whose pages
// people typed and proofread, read in page order.
//
//   node tools/shelf-wikiscans.ts index <lang> --work <dir>              → <dir>/<lang>-scans.json: every scan, its fields, how far its pages are proofread
//   node tools/shelf-wikiscans.ts wikidata <lang> --work <dir>           → fills author, translator and year from Wikidata where the page leaves them to it
//   node tools/shelf-wikiscans.ts works <lang> --work <dir>              → adds the books that qualify to <dir>/<lang>-works.json (after tools/shelf-wikisource.ts works)
//   node tools/shelf-wikiscans.ts text <lang> --work <dir> --ids <file>  → <dir>/txt-<lang>/<page id>.txt
//
// A scan is taken when at least 95 of 100 of its pages are typed and proofread, every author it names died by 1955, and it
// names no translator. Titles, people and the list for tools/shelf-many.ts are those of tools/shelf-wikisource.ts.
import { appendFileSync, createReadStream, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { wc } from "./shelf-books.ts";
import { tidy } from "./wiki-said.ts";
import { AUTHOR, HEADING, TITLE, TRANSLATOR, YEAR, authorsOf, bare, clean, digits, field, parts, people, trim, type Person, type Work } from "./shelf-wikisource.ts";

/** One scan: its page in the library, and its typed pages as [number, level, characters]. */
export interface Scan { id: number; rev: number; t: string; title: string; author: string; translator: string; year: string; volume: string; language: string; wd?: string; pages: [number, number, number][]; who?: string[]; translated?: boolean }
const VOLUME = "volume|volumen|volum|tome|tomo|band|deel|del|bind|osa|сvezak|свезак|том", LANGUAGE = "langue|lengua|lingua|idioma|sprache|språk|sprog|taal|kieli|language|llengua|langue_originale", WIKIDATA = "wikidata|wikidata_item|élément_wikidata";

/** The lines of a dump, not parsed: most of a large library is pages this does not need. */
async function* lines(file: string): AsyncGenerator<string> {
  let rest = "";
  for await (const c of createReadStream(file, { highWaterMark: 1 << 22, encoding: "utf8" })) { const ls = (rest + c).split("\n"); rest = ls.pop()!; yield* ls; }
  if (rest) yield rest;
}
const HEAD = /^\{"ns":(\d+),"t":"((?:[^"\\]|\\.)*)"/;
/** «Page:X.djvu/21» → ["X.djvu", 21]; null when it is not a page of a scan. */
export function place(t: string): [string, number] | null {
  const k = digits(t.replace(/^[^:]+:/, "").replace(/_/g, " ")), i = k.lastIndexOf("/"), n = k.slice(i + 1);
  return i > 0 && /^\d{1,5}$/.test(n) ? [k.slice(0, i), Number(n)] : null;
}

async function index(lang: string, work: string) {
  const scans = new Map<string, Scan>(), typed = new Map<string, [number, number, number][]>();
  for await (const l of lines(join(work, lang + ".jsonl"))) {
    const h = HEAD.exec(l); if (!h || h[1] === "0") continue;
    if (l.includes("Proofreadpage_index_template") || l.includes("Proofreadpage index template")) {
      const p = JSON.parse(l) as { t: string; id: number; rev: number; x?: string }; if (!p.x) continue;
      const x = p.x, name = p.t.replace(/^[^:]+:/, "").replace(/_/g, " "), f = (n: string) => field(x, n);
      scans.set(name, { id: p.id, rev: p.rev, t: name, title: bare(f(TITLE)), author: f(AUTHOR), translator: bare(f(TRANSLATOR)), year: /(1[0-9]\d\d)/.exec(f(YEAR))?.[1] ?? "", volume: bare(f(VOLUME)), language: bare(f(LANGUAGE)).toLowerCase(), ...(/Q\d+/.test(f(WIKIDATA)) ? { wd: /Q\d+/.exec(f(WIKIDATA))![0] } : {}), pages: [] });
      continue;
    }
    const q = /pagequality level=\\"(\d)/.exec(l.slice(0, 600)); if (!q) continue;
    const at = place(JSON.parse(`"${h[2]}"`) as string); if (!at) continue;
    let g = typed.get(at[0]); if (!g) typed.set(at[0], (g = [])); g.push([at[1], Number(q[1]), l.length]);
  }
  for (const s of scans.values()) s.pages = (typed.get(s.t) ?? []).sort((a, b) => a[0] - b[0]);
  const out = [...scans.values()].filter((s) => s.pages.length > 3);
  writeFileSync(join(work, lang + "-scans.json"), JSON.stringify(out));
  console.log(lang, scans.size, "scans,", out.length, "with typed pages,", out.filter(proofread).length, "proofread to their end,", out.filter((s) => proofread(s) && !bare(s.author) && s.wd).length, "of them named only in Wikidata");
}

/** Typed and proofread to its end: levels 3 and 4 are proofread, 0 is a page without text; 1 and 2 are raw. */
export function proofread(s: Scan): boolean {
  const n = s.pages.length; if (n < 8) return false;
  const good = s.pages.filter((p) => p[1] === 0 || p[1] >= 3).length, text = s.pages.filter((p) => p[1] >= 3), first = text[0]?.[0] ?? 0, last = text.at(-1)?.[0] ?? 0;
  // Pages between the first and the last that nobody made.
  return text.length >= 6 && good >= n * 0.95 && s.pages.filter((p) => p[0] >= first && p[0] <= last).length >= (last - first + 1) * 0.97;
}

async function wikidata(lang: string, work: string) {
  const file = join(work, lang + "-scans.json"), all = JSON.parse(readFileSync(file, "utf8")) as Scan[], by = authorsOf(work, lang);
  const ask = all.filter((s) => s.wd && !bare(s.author) && !s.who), ids = [...new Set(ask.map((s) => s.wd!))], got = new Map<string, { who: Set<string>; tr: boolean; y: string; title: string }>();
  for (let i = 0; i < ids.length; i += 250) {
    // The item is often an edition: its own author, or that of the work it is an edition of.
    const q = `SELECT ?i ?a ?d ?b ?tr ?y ?ar ?en ?ti WHERE { VALUES ?i { ${ids.slice(i, i + 250).map((x) => "wd:" + x).join(" ")} } OPTIONAL { { ?i wdt:P50 ?a } UNION { ?i wdt:P629/wdt:P50 ?a } OPTIONAL { ?a wdt:P570 ?d } OPTIONAL { ?a wdt:P569 ?b } OPTIONAL { ?a rdfs:label ?ar FILTER(LANG(?ar)="ar") } OPTIONAL { ?a rdfs:label ?en FILTER(LANG(?en)="en") } } OPTIONAL { ?i wdt:P655 ?tr } OPTIONAL { ?i wdt:P577 ?y } OPTIONAL { ?i wdt:P1476 ?ti } }`;
    for (let k = 0; k < 5; k++) {
      try {
        const r = await fetch("https://query.wikidata.org/sparql", { method: "POST", headers: { "user-agent": "dhad-library-import/1.0", accept: "application/sparql-results+json", "content-type": "application/x-www-form-urlencoded" }, body: "query=" + encodeURIComponent(q), signal: AbortSignal.timeout(60000) });
        if (!r.ok) throw new Error(String(r.status));
        for (const b of ((await r.json()) as { results: { bindings: Record<string, { value: string }>[] } }).results.bindings) {
          const id = b.i.value.split("/").pop()!, g = got.get(id) ?? { who: new Set<string>(), tr: false, y: "", title: "" }; got.set(id, g);
          const yr = (v?: string) => { const m = /^(-?)(\d+)/.exec(v ?? ""); return m ? (m[1] ? -1 : 1) * Number(m[2]) : null; };
          if (b.a) { const a = b.a.value.split("/").pop()!; g.who.add(a); if (!by.has("wd:" + a.toLowerCase())) by.set("wd:" + a.toLowerCase(), { q: a, d: yr(b.d?.value) as number, b: yr(b.b?.value), ar: b.ar?.value, en: b.en?.value }); }
          if (b.tr) g.tr = true; if (b.y) g.y = String(yr(b.y.value)); if (b.ti) g.title ||= b.ti.value;
        }
        break;
      } catch (e) { console.error(lang, i, String(e).slice(0, 80)); await new Promise((r) => setTimeout(r, 8000)); }
    }
  }
  for (const s of ask) { const g = got.get(s.wd!); if (!g) continue; s.who = [...g.who]; if (g.tr) s.translated = true; s.year ||= g.y; s.title ||= g.title; }
  // People met only here join the library's list of authors, under their Wikidata number.
  const names = JSON.parse(readFileSync(join(work, lang + "-authors.json"), "utf8")) as Record<string, Person>;
  for (const [k, p] of by) if (k.startsWith("wd:")) names[k] = p;
  writeFileSync(join(work, lang + "-authors.json"), JSON.stringify(names)); writeFileSync(file, JSON.stringify(all));
  console.log(lang, ask.length, "asked,", ask.filter((s) => s.who?.length).length, "with an author");
}

const SAME: Record<string, RegExp> = { fr: /^(?:fr|fran)/, es: /^(?:es|cast)/, it: /^ita?/, pt: /^(?:pt|port)/, de: /^(?:de|ger)/, en: /^(?:en|ang)/, nl: /^(?:nl|ned|dut)/, sv: /^(?:sv|swe)/, da: /^da/, no: /^(?:n[ob]|nor|da)/, ca: /^ca/, la: /^la/, fi: /^(?:fi|suo)/ };
function works(lang: string, work: string) {
  const by = authorsOf(work, lang), why: Record<string, number> = {}, no = (k: string) => { why[k] = (why[k] ?? 0) + 1; }, out: (Work & { scan: string })[] = [];
  const file = join(work, lang + "-works.json"), before = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as (Work & { scan?: string })[]).filter((w) => !w.scan) : [];
  for (const s of JSON.parse(readFileSync(join(work, lang + "-scans.json"), "utf8")) as Scan[]) {
    if (!proofread(s)) { no("not proofread to its end"); continue; }
    const chars = s.pages.reduce((n, p) => n + (p[1] >= 3 ? Math.max(0, p[2] - 250) : 0), 0);
    if (chars < 10000) { no("short"); continue; }
    if (s.language && SAME[lang] && !SAME[lang].test(s.language)) { no("in another language"); continue; }
    if (/\p{L}/u.test(s.translator) || s.translated) { no("a translation"); continue; }
    const named = bare(s.author) || /\[\[/.test(s.author) ? people(s.author, by) : s.who?.length ? people(s.who.map((q) => `[[wd:${q}]]`).join(", "), by) : undefined;
    if (named === undefined) { no("no author named"); continue; }
    if (!named) { no("an author with no death year by 1955"); continue; }
    out.push({ id: s.id, rev: s.rev, lang, t: s.t, title: (s.title || s.t.replace(/\.\w{3,4}$/, "")) + (s.volume && !s.title.includes(s.volume) ? ` [${s.volume}]` : ""), author: named.names.map((n, i) => (/^Q\d+$/.test(n) ? named.found[i].en ?? n : n)), people: named.found, chars, pages: s.pages.length, ...(s.year ? { year: Number(s.year) } : {}), cats: [], scan: s.t });
  }
  // A work that shows the pages of a scan taken whole is in it already.
  const taken = new Set(out.map((w) => w.scan)), alone = before.filter((w) => !w.from || !taken.has(w.from)), all = [...alone, ...out].sort((a, b) => b.chars - a.chars);
  writeFileSync(file, JSON.stringify(all));
  console.log(lang, out.length, "scanned books beside", alone.length, "works,", Math.round(out.reduce((n, w) => n + w.chars, 0) / 1e6), "M characters;", JSON.stringify(why));
}

/** A line alone that opens a chapter, in the languages of these libraries. */
const CHAPTER = /^(?:(?:(?:premi[eè]re?|seconde?|deuxième|troisième|quatrième|cinquième|erstes|zweites|drittes|viertes|prima|primera?|segunda|terza|tercera|first|second|third)\s+)?(?:chapitre|chapter|cap[ií]tulo|capitolo|cap\.|kapitel|kapittel|hoofdstuk|luku|capitulum|caput|capítol|partie|part|parte|teil|theil|deel|del|livre|book|libro|livro|buch|liber|boek|bok|acte|act|acto|atto|aufzug|akt|scène|scene|escena|scena|auftritt|cena|canto|chant|gesang|letter|lettre|carta|lettera|brief|préface|preface|prefacio|prefácio|prefazione|vorwort|förord|forord|voorrede|introduction|introducción|introdução|introduzione|einleitung|inledning|indledning|inleiding|prologue|prólogo|prologo|epilogue|épilogue|epílogo|epilogo|conclusion|conclusión|conclusão|conclusione|appendi(?:x|ce)|apéndice)(?:[\s.,:—-].{0,80})?|[IVXLC]{1,7}\.?(?:\s*[—–-]\s*.{1,70})?|§\s*\d+\.?)$/iu;
/** The pages of a scan as one text: what stands only on the paper page dropped, a word cut by the page's end joined. */
export function joined(pages: string[]): string {
  let out = "";
  for (const raw of pages) {
    const x = raw.replace(/<noinclude>[\s\S]*?<\/noinclude>/gi, "")
      // A word cut in two, written by its templates: nothing at the first half, the whole word at the second.
      .replace(/\{\{\s*(?:tiret|hws|hyphenated word start|peh|lhf)\s*\|[^{}]*\}\}/gi, "").replace(/\{\{\s*(?:tiret2)\s*\|([^{}|]*)\|([^{}|]*)(?:\|[^{}]*)?\}\}/gi, "$1$2").replace(/\{\{\s*(?:hwe|hyphenated word end|pt)\s*\|[^{}|]*\|([^{}|]*)(?:\|[^{}]*)?\}\}/gi, "$1")
      .replace(/\s+$/, "");
    if (!x.trim()) continue;
    if (/\p{L}[-‐¬]$/u.test(out) && /^\p{Ll}/u.test(x)) out = out.slice(0, -1) + x; else out += (out ? "\n" : "") + x;
  }
  return out;
}
export function headings(c: string): string {
  return c.split(/\n\s*\n/).map((p) => { const t = p.trim().replace(/^\u2063/, ""); return !p.startsWith(HEADING) && !t.includes("\n") && t.length < 100 && CHAPTER.test(t) ? "\n\n" + HEADING + t + "\n" : p; }).join("\n\n");
}

async function text(lang: string, work: string, ids: Set<number>) {
  const list = (JSON.parse(readFileSync(join(work, lang + "-works.json"), "utf8")) as (Work & { scan?: string })[]).filter((w) => w.scan && ids.has(w.id)), by = new Map(list.map((w) => [w.scan!, w]));
  // The pages of a book lie far apart in the dump: first into files of about 200 million characters, then book by book.
  const K = Math.max(1, Math.ceil(list.reduce((n, w) => n + w.chars, 0) / 2e8)), at = (k: number) => join(work, `${lang}-part${k}.tmp`), held: string[][] = Array.from({ length: K }, () => []), which = new Map(list.map((w, i) => [w.scan!, i % K]));
  for (let k = 0; k < K; k++) writeFileSync(at(k), "");
  const put = (k: number) => { if (held[k].length) appendFileSync(at(k), held[k].join("\n") + "\n"); held[k] = []; };
  for await (const l of lines(join(work, lang + ".jsonl"))) {
    const h = HEAD.exec(l); if (!h || h[1] === "0") continue;
    const p = place(JSON.parse(`"${h[2]}"`) as string), k = p ? which.get(p[0]) : undefined; if (k === undefined) continue;
    held[k].push(l); if (held[k].length >= 2000) put(k);
  }
  mkdirSync(join(work, "txt-" + lang), { recursive: true });
  let n = 0; const short: string[] = [];
  for (let k = 0; k < K; k++) {
    put(k); const book = new Map<string, [number, string][]>();
    for await (const l of lines(at(k))) { const p = JSON.parse(l) as { t: string; x?: string }, a = place(p.t)!; if (!p.x || /pagequality level="[012]"/.test(p.x.slice(0, 300))) continue; let g = book.get(a[0]); if (!g) book.set(a[0], (g = [])); g.push([a[1], p.x]); }
    for (const [scan, ps] of book) {
      const w = by.get(scan)!, out = headings(parts(trim(clean(joined(ps.sort((a, b) => a[0] - b[0]).map((p) => p[1])), lang)))), words = wc(out);
      if (words < 1500) { short.push(`${w.id}\t${words}`); continue; }
      writeFileSync(join(work, "txt-" + lang, `${w.id}.txt`), `*** START OF THE PROJECT GUTENBERG EBOOK ***\n\n${tidy(out)}\n\n*** END OF THE PROJECT GUTENBERG EBOOK ***\n`); n++;
    }
    rmSync(at(k));
  }
  writeFileSync(join(work, lang + "-scans-short.tsv"), short.join("\n"));
  console.log(lang, n, "texts;", short.length, "too short");
}


if (import.meta.main) {
  const [cmd, lang, ...args] = process.argv.slice(2), arg = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; }, work = arg("--work")!;
  if (cmd === "index") await index(lang, work);
  else if (cmd === "wikidata") await wikidata(lang, work);
  else if (cmd === "works") works(lang, work);
  else if (cmd === "text") await text(lang, work, new Set(readFileSync(arg("--ids")!, "utf8").split(/\s+/).map(Number)));
  else console.error("index | wikidata | works | text: see the top of tools/shelf-wikiscans.ts");
}
