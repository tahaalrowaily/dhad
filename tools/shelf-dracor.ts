// Plays in thirteen languages for the translated books section, from the Drama Corpora Project (DraCor, dracor.org). Their
// TEI files become the plain text that tools/shelf-many.ts cuts and packs like Project Gutenberg's.
//
//   node tools/shelf-dracor.ts --work <dir> --out <books.json>     → <dir>/txt-dracor/<id>.txt and the list for «shelf-many build»
//
// <dir>/<corpus>/tei holds each repository's files (github.com/dracor-org/<corpus>dracor). data/translated/dracor.tsv
// names the plays: corpus, file, Arabic title, Arabic author, the author's name and years as Wikidata has them, and the
// year of the first print or stage. A play comes in only with a line there. Left out: every file whose licence forbids
// commercial use or is not stated (the English, French, Shakespeare and Ibsen corpora, most of the Italian and the
// Spanish), plays already on the shelf in their own language, an author who died after 1955, plays after 1930; and by
// hand those that put a prophet on the stage, serve another religion's rites, or run down a people.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Book } from "./shelf-many.ts";

export const CORPUS: Record<string, [lang: string, name: string]> = { als: ["gsw", "Alsatian"], am: ["en", "American"], ar: ["es", "Argentinian"], cal: ["es", "Calderón"], dutch: ["nl", "Dutch"], est: ["et", "Estonian"], ger: ["de", "German"], hun: ["hu", "Hungarian"], ita: ["it", "Italian"], pol: ["pl", "Polish"], ro: ["ro", "Romanian"], rus: ["ru", "Russian"], swe: ["sv", "Swedish"], u: ["uk", "Ukrainian"] };
const entity = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
/** \u0001 stands where a line or a page of the print ended: a word cut there is joined. */
const tidy = (s: string) => entity(s).normalize("NFC").replace(/[\u00ad\u200b\ufeff]/g, "").replace(/(\p{L})[-¬=‐]\s*\u0001[\s\u0001]*(?=\p{Ll})/gu, "$1").replace(/[\s\u0001]+/g, " ").replace(/ ([,.;:!?»”)\]])(?=[\s,.;:!?»”)\]]|$)/g, "$1").trim();
const NOT_TEXT = new Set(["note", "bibl", "figure", "fw", "rdg", "docTitle", "docImprint", "titlePart", "byline"]), word = /[\p{L}\p{N}]/u;
const bracket = (t: string) => (/^[([]/.test(t) ? t : `(${t})`);

/** A play as plain text: the speaker before the words, stage directions in brackets, the acts as chapters. */
export function play(xml: string): string {
  const x = xml.replace(/<!--[\s\S]*?-->/g, "").replace(/<\?[\s\S]*?\?>/g, ""), text = [/<castList\b[\s\S]*?<\/castList>/.exec(/<front[\s\S]*?<\/front>/.exec(x)?.[0] ?? "")?.[0] ?? "", /<set\b[\s\S]*?<\/set>/.exec(/<front[\s\S]*?<\/front>/.exec(x)?.[0] ?? "")?.[0] ?? "", /<body[\s\S]*<\/body>/.exec(x)?.[0] ?? ""].join("");
  const out: string[] = [], stack: { name: string; skip: boolean; buf: string }[] = []; let who = "", lines: string[] = [], divs = 0, cast: string[] = [];
  const put = (t: string) => { if (word.test(t)) out.push(t); };
  // A long speech in verse is broken at the end of a sentence, so that it can be cut into passages.
  const verse = () => { let cur: string[] = []; if (who && lines.length) { cur = [who + ":"]; who = ""; } for (const l of lines) { cur.push(l); if (cur.length >= 20 && /[.·;!?][”"'’»)\]]*$/.test(l) || cur.length >= 36) { out.push(cur.map((c) => "\u2063" + c).join("\n")); cur = []; } } if (cur.length) out.push(cur.map((c) => "\u2063" + c).join("\n")); lines = []; };
  const say = (t: string) => { verse(); if (!word.test(t)) return; put(who ? `${who}: ${t}` : t); who = ""; };
  const inside = (...n: string[]) => stack.some((s) => n.includes(s.name));
  for (const [tok] of text.matchAll(/<[^>]+>|[^<]+/g)) {
    if (tok[0] !== "<") { const top = stack.at(-1); if (top && !top.skip) top.buf += tok; continue; }
    const m = /^<(\/?)([\w:.-]+)([^>]*?)(\/?)>$/.exec(tok); if (!m) continue; const [, close, name, , empty] = m;
    if (empty) { const top = stack.at(-1); if (top && !top.skip) top.buf += /^(?:lb|pb|cb)$/.test(name) ? "\u0001" : name === "gap" ? " … " : " "; continue; }
    if (!close) {
      const up = stack.at(-1); stack.push({ name, skip: !!up?.skip || NOT_TEXT.has(name) || /^(?:sic|orig|abbr)$/.test(name) && up?.name === "choice", buf: "" });
      if (name === "div" && !stack.at(-1)!.skip) { say(""); who = ""; divs++; } if (name === "sp") { verse(); who = ""; } continue;
    }
    const at = stack.findLastIndex((s) => s.name === name); if (at < 0) continue; const me = stack[at]; for (const s of stack.slice(at + 1)) if (!s.skip) me.buf += s.buf; stack.length = at; const up = stack.at(-1); if (me.skip) continue;
    const t = tidy(me.buf);
    if (name === "castItem") { if (word.test(t) && !inside("castItem")) cast.push(t); }
    else if (name === "castList") { if (!inside("castList") && cast.length) { for (let i = 0; i < cast.length; i += 30) put(cast.slice(i, i + 30).join("; ") + "."); cast = []; } }
    else if (name === "head") { if (inside("castList")) { if (!cast.length && word.test(t)) put(t); continue; } say(""); if (word.test(t)) out.push(t.length > 160 ? t : (divs <= 1 ? "\n\n" : "") + "\u2064" + t); }
    else if (name === "speaker") { verse(); who = t.replace(/[.:,]$/, ""); }
    // A direction stands inside a speech as the author put it, or on its own between two.
    else if (name === "stage") { if (!word.test(t)) continue; if (inside("p", "l", "ab", "head")) up!.buf += ` ${bracket(t)} `; else if (inside("sp") && who && !lines.length) who += " " + bracket(t); else if (lines.length && inside("sp")) lines.push(bracket(t)); else { verse(); put(bracket(t)); } }
    else if (name === "l") { if (word.test(t)) lines.push(t); }
    else if (/^(?:p|ab)$/.test(name)) { if (inside("castList")) up!.buf += " " + me.buf; else say(t); }
    else if (name === "trailer" || name === "sp" || name === "div" || name === "set") { if (name === "trailer" || name === "set") say(t); else { if (word.test(t)) say(t); verse(); if (/[([]/.test(who)) put(who); who = ""; if (name === "div") divs--; } }
    else if (up && !up.skip) up.buf += me.buf;
  }
  verse(); return out.join("\n\n");
}
export interface Head { id: string; title: string; licence: string }
/** The corpus's own number, the title, and the licence of the file: "" where it may not be used. */
export function header(xml: string): Head {
  const h = xml.slice(0, xml.indexOf("</teiHeader>")), all = [...h.matchAll(/<availability[\s\S]*?<\/availability>/g)].map((m) => m[0]), own = all[0] ?? "", plain = (s = "") => tidy(s.replace(/<[^>]+>/g, " "));
  const T = [...(/<titleStmt>[\s\S]*?<\/titleStmt>/.exec(h)?.[0] ?? "").matchAll(/<title\b([^>]*)>([\s\S]*?)<\/title>/g)], main = T.find((m) => /type="main"/.test(m[1]) && !/xml:lang="eng?"/.test(m[1])) ?? T.find((m) => /type="main"/.test(m[1])) ?? T[0];
  const by = /licenses\/(by(?:-sa)?)\/([\d.]+)/.exec(own);
  return { id: /<TEI\b[^>]*xml:id="([a-z]+\d+)"/.exec(xml)?.[1] ?? /<idno\b[^>]*type="dracor"[^>]*>([a-z]+\d+)</.exec(h)?.[1] ?? "", title: plain(main?.[2]), licence: /by-nc|NonCommercial/i.test(all.join(" ")) ? "" : /publicdomain|public-domain|CC0/i.test(own) ? "CC0" : by ? `CC ${by[1].toUpperCase()} ${by[2]}` : /public domain/i.test(own) ? "public domain" : "" };
}

if (import.meta.main) {
  const args = process.argv.slice(2), arg = (k: string) => args[args.indexOf(k) + 1], work = arg("--work"), dir = join(work, "txt-dracor"), out: Book[] = []; mkdirSync(dir, { recursive: true });
  for (const l of readFileSync("data/translated/dracor.tsv", "utf8").split(/\r?\n/).filter(Boolean)) {
    const [c, f, ar, by, author, year] = l.split("\t"), xml = readFileSync(join(work, c, "tei", f), "utf8"), h = header(xml), [lang, name] = CORPUS[c];
    if (!h.id || !h.licence) { console.error("no number or no free licence:", c, f, h); continue; }
    const text = play(xml), words = (text.match(/\p{L}+/gu) ?? []).length, file = `txt-dracor/${h.id}.txt`; if (words < 1000) { console.error("too little text:", c, f, words); continue; }
    writeFileSync(join(work, file), `*** START OF THE PROJECT GUTENBERG EBOOK ***\n\n${text}\n\n*** END OF THE PROJECT GUTENBERG EBOOK ***\n`);
    out.push({ n: +/\d+/.exec(h.id)![0], title: h.title.slice(0, 300), author, lang, subject: "drama", ar: [ar, by], pop: 0, ...(+year ? { year: +year } : {}), file, src: { prefix: "drc-" + c, name: `DraCor, ${name} Drama Corpus, ${h.licence}`, url: `https://dracor.org/${c}/${f.replace(/\.xml$/, "")}` } } as unknown as Book);
  }
  writeFileSync(arg("--out"), JSON.stringify({ books: out })); console.log(out.length, "plays");
}
