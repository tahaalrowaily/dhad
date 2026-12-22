// Early printed books in English (1473–1830) for the translated books section, from the Text Creation Partnership
// (github.com/textcreationpartnership, CC0): medicine, the sciences, crafts, travels, trade, history, schoolbooks. Their TEI
// files become the plain text that tools/shelf-many.ts cuts and packs like Project Gutenberg's.
//
//   node tools/shelf-tcp.ts --work <dir> --out <books.json>     → <dir>/txt-tcp/<id>.txt and the list for «shelf-many build»
//
// <dir>/xml holds the files, one repository each. data/translated/tcp.tsv names the books: number, Arabic title, Arabic
// author, the author as the catalogue has them, year, subject. A book comes in only with a line there. Left out by the
// program (unfit): too short, too many places the typists could not read, not in English, taken up with church
// matters, or with hard words against the Prophet or Islam; the reasons go to <dir>/tcp-left-out.tsv.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Book } from "./shelf-many.ts";

const entity = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
/** \u0001: a word cut at the end of a line, to be joined. \u0002: the first letter drawn large, the next one printed as a capital. */
const tidy = (s: string) => entity(s).replace(/\s*\u0001\s*/g, "").replace(/\u0002(\p{L})\u0002\s*(\p{Lu})(?=\p{Ll})/gu, (_, a, b) => a + b.toLowerCase()).replace(/\u0002/g, "").replace(/ſ/g, "s").replace(/\b([yY])•/g, "$1e").replace(/•/g, "…").replace(/[▪∣]/g, "").replace(/[❧☞☜¶✚]/g, " ").replace(/\u00a0/g, " ").normalize("NFC").replace(/[\u00ad\u200b\ufeff]/g, "").replace(/\s+/g, " ").replace(/ ([,.;:!?)\]])(?=[\s,.;:!?)\]]|$)/g, "$1").trim();
const NOT_TEXT = new Set(["figDesc", "gap", "abbr", "am", "bibl", "fw"]), word = /[\p{L}\p{N}]/u;
const NOT_DIV = /^(?:title_page|half_title|errata|colophon|imprimatur|licen[cs]e|printers?_(?:device|mark)|illustration|frontispiece|advertisement|publishers?_advertisement|booksellers?_advertisement|table_of_contents|contents|index|list_of_subscribers|subscribers|prayer|creed|commandment|hymn|psalm|sermon|catechism)s?$/;

/** A book as plain text: headings marked, verse line by line, long notes after their paragraph. */
export function book(xml: string): { text: string; gaps: number } {
  const x = xml.replace(/<!--[\s\S]*?-->/g, "").replace(/<\?[\s\S]*?\?>/g, ""), text = x.slice(x.search(/<text\b/)), out: string[] = [], stack: { name: string; skip: boolean; buf: string }[] = [];
  let gaps = 0, lines: string[] = [], notes: string[] = [], cells: string[] = [], rows: string[] = [], who = "";
  // The depth whose divisions are the chapters: the first that has three with a heading.
  const deep: number[] = []; { let d = 0; for (const [, c, h] of text.matchAll(/<(\/?)div\b[^>]*>(\s*(?:<pb[^>]*>\s*)*<head)?/g)) { if (c) d--; else { d++; if (h) deep[d] = (deep[d] ?? 0) + 1; } } } const top = Math.max(1, deep.findIndex((n) => n >= 3)); let depth = 0;
  const put = (t: string) => { if (word.test(t)) out.push(t); }, after = () => { for (const n of notes) out.push(`[Note: ${n}]`); notes = []; };
  const verse = () => { let cur: string[] = who && lines.length ? [who + ":"] : []; if (lines.length) who = ""; for (const l of lines) { cur.push(l); if (cur.length >= 20 && /[.;!?]["'’)\]]*$/.test(l) || cur.length >= 36) { out.push(cur.map((c) => "\u2063" + c).join("\n")); cur = []; } } if (cur.length) out.push(cur.map((c) => "\u2063" + c).join("\n")); lines = []; };
  const say = (t: string) => { verse(); if (word.test(t)) { put(who ? `${who}: ${t}` : t); who = ""; } after(); };
  const inside = (...n: string[]) => stack.some((s) => n.includes(s.name));
  for (const [tok] of text.matchAll(/<[^>]+>|[^<]+/g)) {
    const up = stack.at(-1); if (tok[0] !== "<") { if (up && !up.skip) up.buf += tok; continue; }
    const m = /^<(\/?)([\w:.-]+)([^>]*?)(\/?)>$/.exec(tok); if (!m) continue; const [, close, name, attr, empty] = m;
    if (!close && name === "gap" && up && !up.skip) { const one = /extent="[^"]*letter/.test(attr); gaps += one ? 0.3 : 1; up.buf += one ? "…" : " […] "; }
    if (empty) { if (up && !up.skip) up.buf += name === "g" ? (/EOL(?:un)?hyphen/.test(attr) ? "\u0001" : "") : /^(?:lb|milestone)$/.test(name) ? " " : ""; continue; }
    if (!close) {
      // The words before a list, a table, verse or a paragraph that stands inside a paragraph go out first.
      if (up && !up.skip && /^(?:p|l|lg|list|table|q|floatingText|sp|div|head|item|label)$/.test(name) && /^(?:p|item|q|note|div|body|front|back|cell|argument|epigraph)$/.test(up.name) && word.test(up.buf) && !inside("note", "cell")) { say(tidy(up.buf)); up.buf = ""; }
      if (name === "div") { if (!up?.skip) { verse(); who = ""; } depth++; }
      stack.push({ name, skip: !!up?.skip || NOT_TEXT.has(name) || name === "div" && NOT_DIV.test(/type="([^"]*)"/.exec(attr)?.[1] ?? ""), buf: name === "seg" && /decorInit/.test(attr) ? "\u0002" : "" }); continue;
    }
    const at = stack.findLastIndex((s) => s.name === name); if (at < 0) continue; const me = stack[at]; for (const s of stack.slice(at + 1)) if (!s.skip) me.buf += s.buf; stack.length = at; if (name === "div") depth--; if (me.skip) continue; const over = stack.at(-1), t = tidy(me.buf);
    if (name === "seg" && me.buf[0] === "\u0002") { if (over) over.buf += me.buf.length === 2 ? me.buf + "\u0002" : me.buf.slice(1); }
    else if (name === "note") { if ((t.match(/\p{L}{2,}/gu) ?? []).length >= 12) notes.push(t.replace(/^\W*(?:\d+|[a-z]|\*+)[).\]]\s*/, "")); }
    else if (inside("note")) over!.buf += " " + me.buf;
    else if (name === "cell") cells.push(t); else if (name === "row") { if (cells.some((c) => word.test(c))) rows.push(cells.filter(Boolean).join(" | ")); cells = []; }
    else if (name === "table") { const all = rows.join(" "); if ((all.match(/\p{L}/gu) ?? []).length > 2 * (all.match(/\p{N}/gu) ?? []).length) for (let i = 0; i < rows.length; i += 24) out.push(rows.slice(i, i + 24).map((r) => "\u2063" + r).join("\n")); else if (rows.length) put("[…]"), out.push("[…]"); rows = []; }
    else if (inside("cell")) over!.buf += " " + me.buf;
    else if (name === "head") { if (!word.test(t)) continue; if (inside("list", "table", "figure", "lg") || t.length > 200) say(t); else { say(""); out.push((depth <= top ? "\n\n" : "") + "\u2064" + t); } }
    else if (name === "speaker") { verse(); who = t.replace(/[.:,]$/, ""); }
    else if (name === "l") { if (word.test(t)) lines.push(t); }
    else if (name === "label" && inside("list")) over!.buf += ` ${t} `;
    else if (/^(?:p|item|q|trailer|signed|salute|dateline|byline|closer|opener|stage|argument|epigraph|figure|list|lg|sp|div|body|front|back)$/.test(name)) {
      if (name === "q" && inside("p", "item") || /^(?:signed|salute|dateline)$/.test(name) && inside("closer", "opener")) over!.buf += ` ${me.buf} `; else if (name === "list") { if (word.test(t)) say(t); } else if (name === "stage") { if (word.test(t)) { if (inside("p", "l")) over!.buf += ` (${t}) `; else { verse(); put(`(${t})`); } } } else if (word.test(t) || name !== "lg") say(t); else verse(); if (name === "sp" || name === "div") who = "";
    } else if (over && !over.skip) over.buf += me.buf;
  }
  say(""); return { text: out.join("\n\n"), gaps };
}
const HARD = /\b(?:false|fals|impost|deceiv|deceiu|seduc|blasph|damn|filth|wicked|abomin|superstit|fable|lyes?\b|lies\b|absurd|ridicul|pretend|infidel|heathen|dogs?\b|devil|diuel|deuil|curs|accurs|beastly|fain|feign|heres|sect\b|epilep|falling sick|cheat|counterf|magic|sorcer|antichrist|barbarous|lewd|lust)/i;
/** Why a book may not come in, or "" when it may. */
export function unfit(text: string, gaps: number): string {
  const w = text.toLowerCase().match(/[\p{L}\u0304…]+/gu) ?? [], n = w.length, many = (re: RegExp) => w.filter((x) => re.test(x)).length / n * 1000;
  if (n < 2500) return "short"; if (gaps > n / 100) return "unreadable places"; if (many(/^(?:the|and|of|to|in|that|is|it|a|vnto|ye|for|with)$/) < 150) return "not in English";
  if (many(/^(?:christs?|iesus?|jesus|saviour|sauiour|gospel|gospell|scriptures?|apostles?|sins|sinnes?|salvation|saluation|holy|godl[iy]e?|prayers?|repentance|church(?:es)?|papists?|popish|popery)$/) > 4.5) return "church matters";
  // A bare mention stays; hard words within a sentence of it, or a book that keeps coming back to it, do not.
  const said = [...text.matchAll(/\b(?:mahom|mahum|mahound|macho?met|muham|moham|alcoran|alchoran|alkoran|alcaron|koran)\w*/gi)]; if (said.filter((m) => /^(?:al|ko)/i.test(m[0])).length > 3 || said.some((m) => HARD.test(text.slice(Math.max(0, m.index - 160), m.index + 160)))) return "speaks of Islam";
  return "";
}
/** «Boyle, Robert, 1627-1691.» → «Robert Boyle (1627–1691)»; «Halifax, George Savile, Marquis of, 1633-1695» → «George Savile (1633–1695)»; «Pratt, Mr. (Samuel Jackson), 1749-1814» → «Samuel Jackson Pratt (1749–1814)» */
export function author(a: string): string {
  let s = a.split(";")[0].replace(/,? *attributed name\.?,?/, ",").replace(/\.? aut$/, "").replace(/\s*\([^)]*,[^)]*\)/, "").replace(/[.,\s]+$/, ""); const full = /\(([^)]+)\)/.exec(s)?.[1] ?? "", short = s.replace(/\s*\([^)]*\)/g, "");
  s = !full ? s : /^(?:[A-Z]\. ?)+$/.test(short.split(/,\s*/)[0].trim()) ? full + short.slice(short.split(/,\s*/)[0].length) : short.replace(/(,\s*)(?:Mrs?\.|Miss|M\.|Monsieur|(?:[A-Z][.-]+ ?)+)(?=,|$| de| d')/, (_, c) => c + full);
  const p = s.split(/,\s*/).filter((x) => x && !/^(?:Sir|M\.D|Gent|Esq|supposed author|engraver|printer|(?:student|practitioner) in .*|(?:Italian|Captain|Mr|Mrs|abbé|junior|sieur .*|weaver .*|[Tt]yrant .*|Earl .*|Duke .*|duc .*|Lord|Baron|Viscount|Marquis .*|Lady|Duchess .*))\.?$/.test(x)), i = p.findIndex((x) => /\d/.test(x));
  const years = i < 0 ? "" : p[i].replace(/\?/g, "").replace(/(\d(?: B\.C)?)\. .*$/, "$1").replace(/^Sieur /, "").replace("-ca.", "–ca.").replace(/(\d)-(?=\d)/, "$1–").replace(/-$/, ""), n = i < 0 ? p : p.slice(0, i), peer = /, (?:Earl|Duke|Marquis|Baron|Viscount|Countess|Duchess|Lord)\b/.test(s), name = (peer && n.length > 1 ? n[1] : n.length < 2 ? n[0] ?? "" : /^(?:of|the|de|Anglicus|Africanus|Periegetes)\b/.test(n[1]) ? `${n[0]} ${n[1]}` : `${n[1]} ${n[0]}`).replace(/\s+/g, " ").trim();
  return !name ? "Anonymous" : years ? `${name} (${years})` : name;
}

if (import.meta.main) {
  const args = process.argv.slice(2), arg = (k: string) => args[args.indexOf(k) + 1], work = arg("--work"), dir = join(work, "txt-tcp"), out: Book[] = [], left: string[] = []; mkdirSync(dir, { recursive: true });
  for (const l of readFileSync("data/translated/tcp.tsv", "utf8").split(/\r?\n/).filter(Boolean)) {
    const [id, ar, by, name, year, subject] = l.split("\t"), f = join(work, "xml", id + ".xml"); if (!existsSync(f)) { left.push(`${id}\tno file\t${ar}`); continue; }
    const xml = readFileSync(f, "utf8"), head = xml.slice(0, xml.indexOf("</teiHeader>")); if (!/publicdomain\/zero/.test(head)) { left.push(`${id}\tlicence\t${ar}`); continue; }
    const { text, gaps } = book(xml), no = unfit(text, gaps); if (no) { left.push(`${id}\t${no}\t${ar}`); continue; }
    const title = tidy((/<title\b[^>]*>([\s\S]*?)<\/title>/.exec(head)?.[1] ?? "").replace(/<[^>]+>/g, "")), file = `txt-tcp/${id}.txt`;
    writeFileSync(join(work, file), `*** START OF THE PROJECT GUTENBERG EBOOK ***\n\n${text}\n\n*** END OF THE PROJECT GUTENBERG EBOOK ***\n`);
    out.push({ n: +/\d+/.exec(id)![0], title: title.slice(0, 300), author: name, lang: "en", subject, ar: [ar, by], pop: 0, year: +year, file, src: { prefix: "tcp-" + id[0].toLowerCase(), name: "Text Creation Partnership, CC0", url: "https://github.com/textcreationpartnership/" + id } } as unknown as Book);
  }
  writeFileSync(arg("--out"), JSON.stringify({ books: out })); writeFileSync(join(work, "tcp-left-out.tsv"), left.join("\n") + "\n"); const why: Record<string, number> = {}; for (const x of left) { const k = x.split("\t")[1]; why[k] = (why[k] ?? 0) + 1; } console.log(out.length, "books; left out", left.length, why);
}
