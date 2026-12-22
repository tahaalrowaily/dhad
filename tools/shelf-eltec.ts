// Novels of 1840–1920 for the translated books section, from the European Literary Text Collection (ELTeC,
// github.com/COST-ELTeC; the texts are in the public domain, the files CC BY 4.0), in the languages the other libraries
// give little of. Here they become the plain text that tools/shelf-many.ts cuts and packs like Project Gutenberg's.
//
//   node tools/shelf-eltec.ts --work <dir> --out <books.json>     → <dir>/txt-eltec/<id>.txt and the list for «shelf-many build»
//
// <dir>/<collection>/level1 holds each repository's text level. Titles: data/translated/eltec.tsv (collection, file, Arabic
// title, Arabic author, subject where it is not a novel): a book comes in only with one. Left out: an author who died
// after 1955, or whose death year is not known and the book printed after 1900; books already on the shelf; and by hand
// those that turn on another religion's creed or run down a people.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Book } from "./shelf-many.ts";

export const LANG: Record<string, string> = { lit: "lt", "lit-ext": "lt", lav: "lv", geo: "ka", hrv: "hr", gre: "el", swe: "sv", ukr: "uk", cze: "cs", "srp-ext": "sr", srp: "sr", nor: "no", "nor-ext": "no", "por-ext": "pt", rom: "ro", hun: "hu", slv: "sl", pol: "pl", ita: "it" };
const plain = (s: string) => s.replace(/<gap\b[^>]*\/?>/g, " … ").replace(/<[^>]+>/g, " ").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/<milestone\b[^>]*>/g, " ").replace(/[\u00ad\ufeff]/g, "").replace(/¬-?\s*/g, "").replace(/\|s\d+\s?/g, "").replace(/\s+/g, " ").replace(/ ([,.;:!?»”)])(?=[\s"'”»)]|$)/g, "$1").trim();
/** A paragraph the scan's reading spoiled: three signs or more that no printer sets, one or more to every thirty words. */
export const spoiled = (t: string) => { const n = (t.match(/[\^~§°¦£¢¥\\{}&\uFFFD]|\p{L}\d\p{L}|\p{Ll}\p{Lu}/gu) ?? []).length; return n >= 3 && n * 30 >= (t.match(/\p{L}+/gu) ?? []).length; };
/** A novel's own text, with the marks tools/shelf-books.ts reads: U+2064 before a heading, U+2063 before a line of verse. */
export function novel(xml: string): string {
  const body = (/<body[\s\S]*<\/body>/.exec(xml.replace(/<!--[\s\S]*?-->/g, ""))?.[0] ?? "").replace(/<note\b(?:[^>]*\/>|[\s\S]*?<\/note>)/g, ""), out: string[] = []; let verse: string[] = [], last = 0;
  const poem = () => { for (let i = 0; i < verse.length; i += 24) out.push(verse.slice(i, i + 24).map((l) => "\u2063" + l).join("\n")); verse = []; };
  for (const m of body.matchAll(/<(head|p|l|trailer|label)\b(?:[^>]*\/>|[^>]*>([\s\S]*?)<\/\1>)/g)) {
    let t = plain(m[2] ?? ""); const gap = body.slice(last, m.index); last = m.index! + m[0].length; if (!/[\p{L}\p{N}]/u.test(t)) continue; if (m[1] === "p" && spoiled(t)) t = "[…]";
    if (m[1] === "l" && t.length < 200) { if (/<\/?(?:lg|quote|div)\b/.test(gap)) poem(); verse.push(t); continue; } poem();
    if (m[1] === "head" && t.length <= 160) out.push("\n\n\u2064" + t);
    // A chapter with no name of its own still opens a chapter where its number stands as a paragraph.
    else out.push(/<div\b/.test(gap) && t.length < 12 && /^[IVXLC\d]+\.?$/.test(t) ? "\n\n\u2064" + t : t);
  }
  poem(); return out.join("\n\n");
}
export interface Head { title: string; author: string; died: number[]; first: number }
export function header(xml: string): Head {
  const h = xml.slice(0, xml.indexOf("</teiHeader>")), clean = (s: string) => plain(s.replace(/https?:\S+/g, "").replace(/-->|ref="[^"]*">/g, " "));
  const title = clean(/<title\b[^>]*>([\s\S]*?)<\/title>/.exec(h)?.[1] ?? "").replace(/\s*[:;,.\-–(]*\s*(?:[^:]*\beltec\b.*|(?:édition|edition|izdanje|издание)\s.*)$/i, "").trim();
  const who = [...(/<titleStmt>[\s\S]*?<\/titleStmt>/.exec(h)?.[0] ?? "").matchAll(/<author\b[^>]*>([\s\S]*?)<\/author>/g)].map((m) => clean(m[1])), Y = /([1l]\d{3}|\?+)\s*[-–—]\s*([1l]\d{3}|\?+)/;
  const names = who.map((w) => { const y = Y.exec(w), bare = w.replace(/\(.*$|[1l]\d{3}.*$/, "").replace(/\[[^\]]*\]?/g, "").replace(/\s+/g, " ").replace(/[\s,]+$/, "").trim(), n = /^([^,]+), (.+)$/.exec(bare), span = y ? [y[1], y[2]].map((v) => v.replace("l", "1").replace(/\?+/, "")) : ["", ""]; return (n ? `${n[2]} ${n[1]}` : bare || "Anonymous") + (span[1] ? ` (${span[0]}–${span[1]})` : ""); });
  return { title, author: names.join(", ") || "Anonymous", died: who.map((w) => +(Y.exec(w)?.[2].replace("l", "1").replace(/\?+/, "0") ?? 0)), first: +(/firstEdition[\s\S]*?<date[^>]*>\D*(\d{4})/.exec(h)?.[1] ?? /<date[^>]*>\D*(1[89]\d\d)/.exec(h)?.[1] ?? 0) };
}
/** «SRP1919b» → 201919: the letter is a second book of the year. */
export const number = (id: string) => { const m = /(\d+)([a-z]?)/i.exec(id)!; return +m[1] + (m[2] ? (m[2].toLowerCase().charCodeAt(0) - 96) * 100000 : 0); };
export const free = (h: Head) => h.died.every((d) => d <= 1955) && (h.died.length > 0 && h.died.every(Boolean) ? h.first <= 1930 : h.first > 0 && h.first <= 1900);

if (import.meta.main) {
  const args = process.argv.slice(2), arg = (k: string) => args[args.indexOf(k) + 1], work = arg("--work"), dir = join(work, "txt-eltec"), out: Book[] = []; mkdirSync(dir, { recursive: true });
  for (const l of readFileSync("data/translated/eltec.tsv", "utf8").split(/\r?\n/).filter(Boolean)) {
    const [set, f, ar, by, subject] = l.split("\t"), xml = readFileSync(join(work, set, "level1", f), "utf8"), h = header(xml), lang = LANG[set]; if (!free(h)) { console.error("not free by the rule:", set, f, h); continue; }
    const text = novel(xml), words = (text.match(/\p{L}+/gu) ?? []).length, n = number(f), file = `txt-eltec/${lang}-${n}.txt`; if (words < 1500) { console.error("too little text:", set, f, words); continue; }
    writeFileSync(join(work, file), `*** START OF THE PROJECT GUTENBERG EBOOK ***\n\n${text}\n\n*** END OF THE PROJECT GUTENBERG EBOOK ***\n`);
    out.push({ n, title: (h.title || f.replace(/\.xml$/, "").replace(/^[A-Z]+\d+\w?_/, "").replace(/_/g, " ")).slice(0, 300), author: h.author.slice(0, 200), lang, subject: subject || "stories", ar: [ar, by], pop: 0, year: h.first, file, src: { prefix: "elt-" + lang, name: "European Literary Text Collection (ELTeC), CC BY 4.0", url: `https://github.com/COST-ELTeC/ELTeC-${set}/blob/${set === "lit-ext" || set === "nor-ext" ? "main" : "master"}/level1/${encodeURIComponent(f)}` } } as unknown as Book);
  }
  writeFileSync(arg("--out"), JSON.stringify({ books: out })); console.log(out.length, "novels");
}
