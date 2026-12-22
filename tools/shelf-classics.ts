// Greek and Latin works for the translated books section: the Perseus Digital Library (canonical-greekLit,
// canonical-latinLit) and Open Greek and Latin (First1KGreek), CC BY-SA 4.0. Their TEI files become the plain text that
// tools/shelf-many.ts cuts and packs like Project Gutenberg's.
//
//   node tools/shelf-classics.ts --work <dir> --out <books.json>     → <dir>/txt-classics/<id>.txt and the list for «shelf-many build»
//
// <dir>/src holds the three repositories as unpacked from codeload.github.com. The titles are written by hand:
// data/translated/classics.tsv (author's number, work's number, subject, Arabic title, own title where the collection has
// none) and classics-authors.tsv (author's number, name, Arabic name). Of a work in several editions the longest one
// printed by 1930 is taken. Left out by hand: works already on the shelf, and those of other religions' rites and creeds.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Book } from "./shelf-many.ts";

const entity = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&[a-z]+;/gi, (m) => (m === "&amp;" ? "&" : " "));
type Lang = "grc" | "la";
/** The parts of a work that open a chapter of the book, in its own language. */
const PART: Record<Lang, Record<string, string>> = {
  grc: { book: "Βιβλίον", epistle: "Ἐπιστολή", letter: "Ἐπιστολή", speech: "Λόγος", poem: "Ποίημα", chapter: "Κεφάλαιον" },
  la: { book: "Liber", epistle: "Epistula", letter: "Epistula", speech: "Oratio", poem: "Carmen", act: "Actus", scene: "Scaena", chapter: "Caput" },
};
/** What the editors wrote, not the author. */
const NOT_TEXT = new Set(["note", "bibl", "figure", "fw", "rdg", "listPerson", "teiHeader"]);
const count = (s: string) => (s.match(/[\p{L}]+/gu) ?? []).length;

/** The edition's own marks: numbers of lines and pages in the margin, words cut at a line's end. */
export const tidy = (s: string, lang: Lang) => entity(s).normalize("NFC").replace(/[\u00ad\u200b]/g, "").replace(/\|/g, " ").replace(/\s+/g, " ").replace(/(\p{L})[-‐] (?=\p{Ll})/gu, "$1")
  .replace(lang === "grc" ? /(?<=\p{L})\d{1,3}(?=\p{L})|(?<!\p{L})C(?:AP|ap)\. ?[IVXLC]+\.?(?!\p{L})/gu : /$^/g, "")
  .replace(lang === "grc" ? /(?<![\p{L}\p{N}])(?:R ?p?\.? ?)?\d{1,4}[a-e]?(?![\p{L}\p{N}])\.?/gu : /(?<![\p{L}\p{N}.])\d{1,4}(?![\p{L}\p{N}])/gu, " ").replace(/\s+/g, " ").replace(/ ([,.;:·!?»)\]])/g, "$1").replace(/([(«[]) /g, "$1").trim();

interface Block { k: "h" | "p" | "v"; t: string; top?: boolean; at?: string }
/** The text of a TEI file: headings, paragraphs and verse, without the apparatus. */
export function blocks(xml: string, lang: Lang): Block[] {
  const body = /<body[\s\S]*<\/body>/.exec(xml.replace(/<!--[\s\S]*?-->/g, "").replace(/<\?[\s\S]*?\?>/g, ""))?.[0] ?? "", subs = [...body.matchAll(/<div\b[^>]*?\bsubtype="([^"]+)"/g)].map((m) => m[1].trim().toLowerCase());
  // Chapters make the book's own chapters only where nothing larger does, and where they are long enough.
  const larger = subs.some((s) => s !== "chapter" && PART[lang][s]), chapters = subs.filter((s) => s === "chapter").length, opens = (s: string) => !!PART[lang][s] && (s !== "chapter" || !larger && chapters > 1 && count(body.replace(/<[^>]+>/g, " ")) / chapters > 200);
  const out: Block[] = [], stack: { name: string; skip: boolean; sub?: string }[] = [], divs: { sub: string; id: number }[] = [];
  let buf = "", mode: "p" | "l" | "h" | "who" = "p", lines: string[] = [], who = "", label = "", ids = 0;
  const place = () => { const c = divs.findLast((d) => !/^(?:section|subsection|page|folio)$/.test(d.sub)); return divs.at(-1) && /^(?:section|subsection|page|folio)$/.test(divs.at(-1)!.sub) ? String(c?.id ?? 0) : "one" + ids++; };
  const prose = () => { const t = tidy(buf, lang); buf = ""; if (!/\p{L}/u.test(t)) return; head(); out.push({ k: "p", t: who ? `${who}: ${t}` : t, at: who ? "sp" + ids++ : place() }); who = ""; };
  const verse = () => {
    if (!lines.length) return; head();
    // A long run of verse is broken at the end of a sentence, so that it can be cut into passages.
    let cur: string[] = who ? [who + ":"] : []; who = "";
    for (const l of lines) { cur.push(l); if (cur.length >= 20 && /[.·;!?][”"'’)\]]*$/.test(l) || cur.length >= 36) { out.push({ k: "v", t: cur.join("\n") }); cur = []; } }
    if (cur.length) out.push({ k: "v", t: cur.join("\n") }); lines = [];
  };
  const head = () => { if (label) { out.push({ k: "h", t: label, top: true }); label = ""; } };
  const flush = () => { if (mode === "l") { const t = tidy(buf, lang); buf = ""; if (/\p{L}/u.test(t)) lines.push(t); mode = "p"; } verse(); prose(); };
  for (const [tok] of body.matchAll(/<[^>]+>|[^<]+/g)) {
    if (tok[0] !== "<") { if (!stack.at(-1)?.skip) buf += tok; continue; }
    const m = /^<(\/?)([\w:.-]+)([^>]*?)(\/?)>$/.exec(tok); if (!m) continue;
    const [, close, name, attrs, empty] = m, skip = !!stack.at(-1)?.skip;
    if (empty) { if (!skip && name === "gap") buf += " … "; else if (!skip && /^(?:lb|pb|milestone|cb)$/.test(name)) buf += " "; continue; }
    if (!close) {
      // Of a correction and what stood before it, the correction is the text.
      const no = skip || NOT_TEXT.has(name) || /^(?:sic|orig|abbr)$/.test(name) && stack.at(-1)?.name === "choice"; stack.push({ name, skip: no }); if (no) continue;
      if (name === "div") { flush(); who = ""; const sub = (/\bsubtype="([^"]+)"/.exec(attrs)?.[1] ?? "").trim().toLowerCase(), n = /\bn="([^"]+)"/.exec(attrs)?.[1] ?? ""; divs.push({ sub, id: ids++ }); if (opens(sub) && /^\d+[a-z]?$/.test(n)) label = (label ? label + ", " : "") + `${PART[lang][sub]} ${n}`; }
      else if (name === "head" || name === "title" && !buf.trim()) { flush(); mode = "h"; }
      else if (/^(?:p|ab|item|lg|sp|quote|q)$/.test(name)) { if (!/^(?:quote|q)$/.test(name)) flush(); if (name === "sp") who = ""; }
      else if (name === "speaker") { flush(); mode = "who"; }
      else if (name === "l") { if (mode === "l") flush(); else if (!lines.length) prose(); mode = "l"; buf = ""; }
      continue;
    }
    const at = stack.findLastIndex((s) => s.name === name); if (at < 0) continue; stack.length = at; if (skip) continue;
    if (name === "l") { const t = tidy(buf, lang); buf = ""; if (/\p{L}/u.test(t)) lines.push(t); mode = "p"; }
    else if (name === "speaker") { who = tidy(buf, lang).replace(/[.:]$/, ""); buf = ""; mode = "p"; }
    else if (mode === "h" && (name === "head" || name === "title")) {
      const t = tidy(buf, lang).replace(/^[IVXLCΧ]+\.?(?: ?\([^)]*\)?)?\.?(?= |$)/, "").trim(); buf = ""; mode = "p"; if (count(t) < 1) continue;
      if (t.length > 160) { head(); out.push({ k: "p", t, at: "one" + ids++ }); } else if (label) { out.push({ k: "h", t: label + ": " + t, top: true }); label = ""; } else out.push({ k: "h", t });
    } else if (/^(?:p|ab|item|lg|sp|div)$/.test(name)) { flush(); if (name === "div") { divs.pop(); who = ""; } }
  }
  flush();
  // Some files carry the editor's notes as paragraphs of the text: in Greek, what is one part in ten Latin.
  const noted = (t: string) => { const all = t.match(/\p{L}+/gu) ?? []; return lang === "grc" && all.filter((w) => /^[A-Za-z]+$/.test(w)).length >= Math.max(1, all.length * 0.1); };
  // Sections of one sentence each are joined again into the paragraph they were numbered in.
  const done: Block[] = [];
  for (const b of out.filter((b) => !noted(b.t))) { const last = done.at(-1); if (b.k === "p" && last?.k === "p" && last.at === b.at && count(last.t) < 90) last.t += " " + b.t; else done.push(b); }
  return done;
}
/** The marks tools/shelf-books.ts reads: U+2064 before a heading, U+2063 before a line of verse. */
export const plain = (bs: Block[]) => bs.map((b) => (b.k === "h" ? (b.top ? "\n\n" : "") + "\u2064" + b.t : b.k === "v" ? b.t.split("\n").map((l) => "\u2063" + l).join("\n") : b.t)).join("\n\n");

/** How much of a Greek text is still in Latin letters: above one word in 250 the notes stand inside its sentences. */
export const foreign = (t: string) => { const all = t.match(/\p{L}+/gu) ?? []; return all.filter((w) => /^[A-Za-z]{2,}$/.test(w) && !/^[IVXLC]+$/.test(w)).length / Math.max(1, all.length); };

const REPO: Record<string, [string, string]> = { "First1KGreek-master": ["OpenGreekAndLatin/First1KGreek", "Open Greek and Latin, First1KGreek"], "canonical-greekLit-master": ["PerseusDL/canonical-greekLit", "Perseus Digital Library"], "canonical-latinLit-master": ["PerseusDL/canonical-latinLit", "Perseus Digital Library"] };
/** «010x01» → 10001, «abo011» → 11, «X01» → 90001. */
export const number = (work: string) => { const m = /^(?:(\d+)x)?(X)?\D*(\d+)$/.exec(work); return m ? (m[2] ? 90000 : 0) + (m[1] ? +m[1] * 1000 : 0) + +m[3] : NaN; };
const tsv = (f: string) => readFileSync(f, "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));

if (import.meta.main) {
  const args = process.argv.slice(2), arg = (k: string) => args[args.indexOf(k) + 1], work = arg("--work"), dir = join(work, "txt-classics"), out: Book[] = []; mkdirSync(dir, { recursive: true });
  const who = new Map(tsv("data/translated/classics-authors.tsv").map(([g, name, ar]) => [g, { name, ar }]));
  for (const [g, w, subject, ar, own] of tsv("data/translated/classics.tsv")) {
    const kind = /^[a-z]+/.exec(g)![0], finds: { xml: string; url: string; repo: string; words: number; year: number; title: string; lang: Lang }[] = [];
    for (const [repo, [name]] of Object.entries(REPO)) for (const folder of [kind + w, w]) {
      const at = join(work, "src", repo, "data", g, folder), c = join(at, "__cts__.xml"); if (!existsSync(c)) continue; const cts = readFileSync(c, "utf8");
      for (const f of readdirSync(at).filter((x) => /-(?:grc|lat)\d\w*\.xml$/.test(x))) {
        const xml = readFileSync(join(at, f), "utf8"), ed = cts.split("<ti:edition").slice(1).find((e) => e.includes(f.replace(/\.xml$/, ""))) ?? "", said = (/<ti:description[^>]*>([\s\S]*?)<\/ti:description>/.exec(ed)?.[1] || /<sourceDesc[\s\S]*?<\/sourceDesc>/.exec(xml)?.[0] || "").replace(/<[^>]+>/g, " "), years = [...said.matchAll(/\b(1[5-9]\d\d|20\d\d)\b/g)].map((m) => +m[1]);
        const year = years.length ? Math.max(...years) : 0; if (!year || year > 1930) continue;
        finds.push({ xml, year, repo, lang: /-grc\d/.test(f) ? "grc" : "la", words: count((/<body[\s\S]*<\/body>/.exec(xml)?.[0] ?? "").replace(/<note[\s\S]*?<\/note>/g, "").replace(/<[^>]+>/g, " ")), url: `https://github.com/${name}/blob/master/data/${g}/${folder}/${f}`, title: entity(/<ti:title[^>]*>([\s\S]*?)<\/ti:title>/.exec(cts)?.[1] ?? "").replace(/ \[(?:Sp|Dub)\.\??\]/, "").replace(/\s+/g, " ").trim() });
      }
    }
    // The author's own language first; a Greek work may live on only in a Latin version.
    const own1: Lang = kind === "tlg" ? "grc" : "la", best = finds.sort((a, b) => +(b.lang === own1) - +(a.lang === own1) || b.words - a.words)[0], a = who.get(g), lang = best?.lang; if (!best || !a) { console.error("not found:", g, w); continue; }
    const n = +g.replace(/\D/g, "") * 100000 + number(w), file = `txt-classics/${kind}-${n}.txt`;
    const text = plain(blocks(best.xml, lang)); if (lang === "grc" && foreign(text) > 0.004) { console.error("notes inside the text:", g, w, best.title, foreign(text).toFixed(4)); continue; }
    writeFileSync(join(work, file), `*** START OF THE PROJECT GUTENBERG EBOOK ***\n\n${text}\n\n*** END OF THE PROJECT GUTENBERG EBOOK ***\n`);
    out.push({ n, title: (own || best.title).slice(0, 300), author: a.name, lang, subject, ar: [ar, a.ar], pop: 0, year: best.year, file, src: { prefix: kind, name: REPO[best.repo][1] + ", CC BY-SA 4.0", url: best.url } } as unknown as Book);
  }
  writeFileSync(arg("--out"), JSON.stringify({ books: out })); console.log(out.length, "works");
}
