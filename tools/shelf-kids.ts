// Children's stories under an open licence for the translated books section: the English ones of the Global Digital
// Library (content.digitallibrary.io) and of the African Storybook (github.com/global-asp/asp-source), CC BY or CC BY-SA.
// Here they become the plain text that tools/shelf-many.ts cuts and packs like Project Gutenberg's.
//
//   node tools/shelf-kids.ts --work <dir> --out <books.json>     → <dir>/txt-kids/<id>.txt and the list for «shelf-many build»
//
// <dir>/gdl/en.json is the library's /h5p-restapi-content/v1/lang/en (the texts), <dir>/gdl/meta-en.json its
// /content-api/v1/books/en (each book's licence), <dir>/asp-source-master the repository of the African stories.
// The licence is the book's own: a book of a closer licence is left out though its pictures say «CC BY» (some 370 do).
// Titles: data/translated/kids.tsv (id, Arabic title): a story comes in only with one. Left out by hand: stories that
// turn on another religion's gods and rites. The last lines of every text name its makers, its licence and its source
// (the lines «START» and «END» are the marks shelf-books.ts cuts by).
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Book } from "./shelf-many.ts";

export interface Story { id: string; title: string; words: string[]; pictures: string[]; press: string; licence: string; url: string; paras: string[] }
const entity = (s: unknown) => String(s ?? "").replace(/&#0?39;|&[rl]squo;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&(?:quot|[lr]dquo);/g, '"').replace(/&hellip;/g, "…").replace(/&[nm]dash;/g, "–").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&\w+;/g, " ");
const lines = (html: string) => entity(html.replace(/<br\s*\/?>/gi, " ").replace(/<\/(?:p|div|h\d|li)>/gi, "\n").replace(/<[^>]+>/g, "")).split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
const key = (s: string) => s.toLowerCase().replace(/[^\p{L}]/gu, "");
/** A page of credits: the publisher, the licence, who drew what. */
const CREDIT = /creative ?commons|©|(?:all|some) rights reserved|released under|non-?profit|social enterprise|publish(?:es|er of) children|attribution|ISBN|storyweaver|let['’´]?s read|asia foundation|pratham books|room to read|book ?dash|african ?storybook|www\.|https?:/i;
const NOTE = /licen[cs]e|copyright|published (?:by|on|in)|illustrat(?:ed|or|ion)s? by|written by|this (?:book|story) (?:was|is|has been)|donat|sponsor|original (?:story|title|work)|translat(?:ed|ion|or)/i;
const LABEL = /^\W*(?:author|illustrator|story|text|pictures?|artist|designer|editor|level|page|the end|translator)s?\b\W*(?:[:\-–]|by\b|\d|$)/i;

/** The story's own words, page by page: without the title again, its makers' names and the pages of credits. */
export function storyOf(title: string, makers: string[], pages: string[][]): string[] {
  const own = key(title), who = makers.map(key).filter((w) => w.length > 5), last = pages.findIndex((g, i) => i > pages.length * 0.5 && g.some((p) => CREDIT.test(p)));
  return (last > 0 ? pages.slice(0, last) : pages).filter((g) => !g.some((p) => CREDIT.test(p))).flat().filter((p) => {
    const k = key(p);
    return k && k !== own && !makers.some((m) => key(m) === k) && !(NOTE.test(p) && p.length < 160) && !LABEL.test(p) && !/\((?:english|en)\)\W*$|level \d|children who are/i.test(p) && !who.some((w) => k.includes(w) && k.length < w.length + 25);
  });
}
export const licenceOf = (names: string[]): string | null => { const L = names.map((n) => n.toUpperCase().replace(/[ -]+/g, " ").trim()); return L.length && L.every((l) => /^CC BY(?: SA)? [34]\.0$/.test(l)) ? L[0].replace("BY SA", "BY-SA") : null; };

export function stories(work: string): Story[] {
  const out: Story[] = [], meta = new Map<number, any>(JSON.parse(readFileSync(join(work, "gdl/meta-en.json"), "utf8")).books.map((b: any) => [Number(b.postId), b]));
  for (const b of JSON.parse(readFileSync(join(work, "gdl/en.json"), "utf8")).data as any[]) {
    const licence = licenceOf((meta.get(Number(b.bookId))?.license ?? []).map((l: any) => l.name)), marks = new Set([...JSON.stringify(b.chapters).matchAll(/"license":"([^"]*)"/g)].map((m) => m[1]));
    if (!licence || !marks.has("CC BY") || [...marks].some((m) => m !== "CC BY" && m !== "U")) continue;
    const by = (t: RegExp) => (b.contributors ?? []).filter((c: any) => t.test(c.type)).map((c: any) => entity(c.name).trim()).filter(Boolean), title = entity(b.title).replace(/\s+/g, " ").replace(/^["“'!]+|["”]+$/g, "").trim();
    out.push({ id: `gdl-${b.bookId}`, title, words: by(/author/i), pictures: by(/illustr/i), press: entity(b.publisher).replace(/^:|[,.]$/g, "").replace(/´/g, "'").trim(), licence, url: b.bookURL,
      paras: storyOf(title, by(/./), (b.chapters ?? []).map((ch: any[]) => (ch ?? []).filter((x) => x.type !== "image").flatMap((x) => lines(String(x.content ?? "").replace(/\n/g, " "))))) });
  }
  const dir = join(work, "asp-source-master/en");
  for (const f of readdirSync(dir)) {
    const t = /^\d+_.*\.md$/.test(f) ? readFileSync(join(dir, f), "utf8") : ""; if (!/License:\s*\[CC-BY\]\s*$/m.test(t)) continue;
    const names = (k: string) => (new RegExp(`\\* ${k}: (.+)`).exec(t)?.[1] ?? "").split(/,| and /).map((x) => x.trim()).filter(Boolean), title = t.split("\n")[0].replace(/^# /, "").replace(/^["“'!]+|["”]+$/g, "").trim();
    out.push({ id: `asb-${+f.slice(0, 4)}`, title, words: names("Text"), pictures: names("Illustration"), press: "African Storybook Initiative", licence: "CC BY", url: "https://github.com/global-asp/asp-source/blob/master/en/" + f,
      paras: t.split(/\n##\s*\n(?=\s*\* License)/)[0].split("\n").slice(1).join("\n").split(/\n##\s*\n|\n\s*\n/).map((p) => p.replace(/^##\s*$/gm, "").replace(/\s+/g, " ").trim()).filter(Boolean) });
  }
  return out;
}
export const credit = (s: Story) => `This is the children's story “${s.title}”${s.words.length ? `, by ${s.words.join(", ")}` : ""}${s.pictures.length ? `, with pictures by ${s.pictures.join(", ")}` : ""}${s.press ? ` (${s.press})` : ""}. It is free to read, copy and translate under the licence ${s.licence}. Its pictures and pages of credits are left out here. The whole book is at ${s.url}`;

if (import.meta.main) {
  const args = process.argv.slice(2), arg = (k: string) => args[args.indexOf(k) + 1], work = arg("--work"), out: Book[] = [], dir = join(work, "txt-kids"); mkdirSync(dir, { recursive: true });
  const by = new Map(stories(work).map((s) => [s.id, s]));
  for (const l of readFileSync("data/translated/kids.tsv", "utf8").split(/\r?\n/)) {
    const [id, ar] = l.split("\t"), s = by.get(id); if (!ar) continue; if (!s) { console.error("not found:", id); continue; }
    const file = `txt-kids/${id}.txt`; writeFileSync(join(work, file), `*** START OF THE PROJECT GUTENBERG EBOOK ***\n\n${[...s.paras, credit(s)].join("\n\n")}\n\n*** END OF THE PROJECT GUTENBERG EBOOK ***\n`);
    out.push({ n: Number(id.split("-")[1]), title: s.title.slice(0, 300), author: (s.words.join(", ") || s.press || "Anonymous").slice(0, 200), lang: "en", subject: "children", ar: [ar, null], pop: 0, file, short: true,
      src: { prefix: id.split("-")[0], name: `${s.press && !/African Storybook/.test(s.press) ? s.press + ", " : ""}${id.startsWith("gdl") ? "Global Digital Library" : "African Storybook"}, ${s.licence}`, url: s.url } } as unknown as Book);
  }
  writeFileSync(arg("--out"), JSON.stringify({ books: out })); console.log(out.length, "stories");
}
