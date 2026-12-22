// Japanese works for the translated books section, from Aozora Bunko (www.aozora.gr.jp): children's stories and famous
// short and long fiction whose every maker died by 1955 and whose page says that no copyright is left. Here they become
// the plain text that tools/shelf-many.ts cuts and packs like Project Gutenberg's.
//
//   node tools/shelf-aozora.ts --work <dir> --out <books.json>     → <dir>/txt-aozora/<id>.txt and the list for «shelf-many build»
//
// <dir>/cand.json is the library's own list (list_person_all_extended_utf8.zip) with the works under copyright, the
// translations and the makers who died after 1955 taken out; <dir>/zip/<id>.zip each work's text file, one GET at a time.
// Titles: data/translated/aozora.tsv (id, Arabic title), authors: aozora-authors.tsv (Japanese name, Arabic name).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { join } from "node:path";
import type { Book } from "./shelf-many.ts";

/** The first text file inside a ZIP, read by its directory at the end. */
export function unzipText(z: Buffer): Buffer {
  let e = z.length - 22; while (e >= 0 && z.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error("not a ZIP");
  for (let i = 0, p = z.readUInt32LE(e + 16); i < z.readUInt16LE(e + 10); i++) {
    const how = z.readUInt16LE(p + 10), size = z.readUInt32LE(p + 20), n = z.readUInt16LE(p + 28), at = z.readUInt32LE(p + 42), name = z.toString("latin1", p + 46, p + 46 + n);
    if (/\.txt$/i.test(name)) { const from = at + 30 + z.readUInt16LE(at + 26) + z.readUInt16LE(at + 28), b = z.subarray(from, from + size); return how ? inflateRawSync(b) : b; }
    p += 46 + n + z.readUInt16LE(p + 30) + z.readUInt16LE(p + 32);
  }
  throw new Error("no text file");
}

const NUMBER = /^(?:第?[一二三四五六七八九十百〇０-９0-9]+(?:章|回|節|幕|場|編|篇|話)?|[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+|その[一二三四五六七八九十]+|序|序章|終章|[（(][一二三四五六七八九十０-９0-9]+[)）])[。．.]?$/;
/** The work's own words: without the volunteers' signs (readings, notes on the type) and the lines about the edition. */
export function aozora(raw: string, verse = false): string {
  let s = raw.replace(/\r\n?/g, "\n"); const rule = [...s.matchAll(/^-{20,}$/gm)];
  s = rule.length >= 2 ? s.slice(rule[1].index! + rule[1][0].length) : s.split(/\n\s*\n/).slice(1).join("\n\n");
  s = s.replace(/\n(?:底本|定本)[：:][\s\S]*$/, "\n").replace(/\n[［\[]?入力者注[\s\S]*$/, "\n").replace(/［＊[^］]*］/g, "");
  // A note may stand inside another: the inner one is read first.
  s = s.replace(/※［＃[^［］]*?U\+([0-9A-F]{4,5})[^［］]*］/g, (_, x) => String.fromCodePoint(parseInt(x, 16))).replace(/※［＃[^［］]*］/g, "〓"); while (/［＃[^［］]*［＃[^［］]*］/.test(s)) s = s.replace(/(［＃[^［］]*)［＃[^［］]*］/g, "$1");
  const lines: string[] = []; let run: string[] = [];
  const poem = () => { if (run.length) lines.push(run.map((l) => "\u2063" + l).join("\n")); run = []; };
  for (const l of s.split("\n")) {
    const head = /［＃[^］]*(大|中|小)見出し[^］]*］/.exec(l)?.[1], end = /改ページ|改丁/.test(l);
    // A letter the old code did not hold stands as the Japanese printers' empty type; one with its number is written.
    const t = l.replace(/［＃[^］]*］/g, "").replace(/《[^》]*》/g, "").replace(/｜/g, "").replace(/／″＼/g, "〴〵").replace(/／＼/g, "〳〵").replace(/[\s\u3000]+$/g, "").replace(/^[\s\u3000]+/, "").trim();
    if (!/[\p{L}\p{N}]/u.test(t)) { if (!t || end) poem(); continue; }
    if (head || NUMBER.test(t)) { poem(); lines.push((head === "小" ? "" : "\n\n") + "\u2064" + t); }
    else if (verse) run.push(t); else lines.push(t);
  }
  poem();
  return lines.join("\n\n");
}
/** The shelf by the library's own subject number; its K marks children's books. */
export const shelfOf = (ndc: string) => (/K/.test(ndc) ? "children" : /91[1]/.test(ndc) ? "poetry" : /912/.test(ndc) ? "drama" : /913/.test(ndc) ? "stories" : /91[4-9]|910/.test(ndc) ? "essays" : /2[1-9]\d/.test(ndc) ? "history" : "stories");

if (import.meta.main) {
  const args = process.argv.slice(2), arg = (k: string) => args[args.indexOf(k) + 1], work = arg("--work"), dir = join(work, "txt-aozora"), out: Book[] = []; mkdirSync(dir, { recursive: true });
  const tsv = (f: string) => readFileSync(f, "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t")), who = new Map(tsv("data/translated/aozora-authors.tsv").map(([ja, ar]) => [ja, ar]));
  const by = new Map((JSON.parse(readFileSync(join(work, "cand.json"), "utf8")) as any[]).map((w) => [+w.id, w])), no: Record<string, number> = {}; let empty = 0;
  for (const [id, ar] of tsv("data/translated/aozora.tsv")) {
    const w = by.get(+id), at = join(work, "zip", id + ".zip"); if (!w || !who.get(w.a.ja)) { console.error("no work or no author's name:", id, w?.a.ja); continue; }
    if (!existsSync(at)) { no["no file"] = (no["no file"] ?? 0) + 1; continue; }
    const raw = new TextDecoder("shift_jis").decode(unzipText(readFileSync(at))), poem = /911/.test(w.ndc), text = aozora(raw, poem), chars = (text.match(/[\p{L}]/gu) ?? []).length;
    if (chars < 200) { no["too short"] = (no["too short"] ?? 0) + 1; continue; } if (/\uFFFD/.test(text)) { no["letters lost"] = (no["letters lost"] ?? 0) + 1; continue; }
    if ((text.match(/〓/g) ?? []).length > chars / 200) { no["too many letters missing"] = (no["too many letters missing"] ?? 0) + 1; continue; } empty += (text.match(/〓/g) ?? []).length;
    const file = `txt-aozora/${+id}.txt`, year = Math.min(...[...String(w.first).matchAll(/(1[89]\d\d)/g)].map((m) => +m[1]), 9999);
    writeFileSync(join(work, file), `*** START OF THE PROJECT GUTENBERG EBOOK ***\n\n${text}\n\n*** END OF THE PROJECT GUTENBERG EBOOK ***\n`);
    out.push({ n: +id, title: (w.t + (w.sub ? " " + w.sub : "")).slice(0, 300), author: `${w.a.la}${w.a.died ? ` (${String(w.a.born ?? "").slice(0, 4)}–${String(w.a.died).slice(0, 4)})` : ""}`, lang: "ja", subject: shelfOf(w.ndc), ar: [ar, who.get(w.a.ja)!], pop: 0, ...(year < 1956 ? { year } : {}), file, short: true, src: { prefix: "aoz", name: "Aozora Bunko", url: w.card } } as unknown as Book);
  }
  writeFileSync(arg("--out"), JSON.stringify({ books: out })); console.log(out.length, "works; letters not written:", empty, JSON.stringify(no));
}
