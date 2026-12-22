// What can be heard on the site (apps/site/public/data/audio.json, data/audio-words/<letter>.json): recordings anyone may use, played from
// where they are kept. Nothing is recorded or copied here.
//
//   books   LibriVox volunteers' readings of whole books, in the public domain, kept at the Internet Archive.
//   words   single words said by volunteers of Lingua Libre, kept at Wikimedia Commons, each with its speaker and licence.
//
//   node tools/audio.ts books <folder>     writes audio.json from BOOKS below; the folder: <item>.json (the Archive's metadata), <item>.html (LibriVox's page)
//   node tools/audio.ts words <list of Commons files>                      writes the word files; the list: [{ t: title, u: address, l: licence, a: artist }]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { stripMarks } from "../packages/core/src/normalize.ts";

/** Each recording, the work of ours it is a reading of, and its page. */
export const BOOKS: { item: string; work: string; page: string }[] = [
  { item: "kalilawadimna_2608_librivox", work: "citation/0139IbnMuqaffac.KalilaWaDimna.LAL2022011101", page: "https://librivox.org/kalila-wa-dimna-by-abdullah-ibn-al-muqaffa/" },
  { item: "kitab_adab_dunya_1107_librivox", work: "citation/0450AbuHasanMawardi.AdabDunyaWaDin.JK011658", page: "https://librivox.org/kitab-adab-al-dunya-wal-din-the-ethics-of-religion-and-of-this-world-by-abu-al-hasan-ali-ibn-muhammad-ibn-habib-al-mawardi/" },
  { item: "tabai_al-istibdad_wa-masari_al-istibad_1903_librivox", work: "citation/1320IbnAhmadSayyidFuratiKawakibi.TabaicIstibdad.Shamela0036085", page: "https://librivox.org/tabai-al-istibdad-wa-masari-al-istibad-by-abd-al-rahman-al-kawakibi/" },
  { item: "almawakib_2612_librivox", work: "aub_aco001619", page: "https://librivox.org/al-mawakib-by-kahlil-gibran/" },
];
const secs = (s: string) => (/^\d+(\.\d+)?$/.test(s) ? Math.round(Number(s)) : s.split(":").reduce((n, x) => n * 60 + Number(x), 0));
/** A chapter's name as its reader wrote it: the hamzas and the spaces are set right, the words are kept (al-shu'har in Kalila is an old name of the jackal). */
export const chapter = (t: string) => t.replace(/&amp;/g, "&").replace(/^(\d+)\s+(.+)$/, "$2 $1").replace(/\s*([،:.])\s*/g, "$1 ").replace(/(^|\s)و\s+(?=[ء-ي])/g, "$1و").replace(/ماهو/g, "ما هو").replace(/\s*\+\s*/g, "، ثم ").replace(/\s+-\s+/g, "، ").replace(/^\((تتمة)\)\s*(.+)$/, "$2، تتمتها")
  .replace(/(^|\s)(و?)(الاول|الاسد|الاخلاق|الاكار|امر|الى)(?=[\s،:]|$)/g, (_, a, w, x) => a + w + ({ الاول: "الأول", الاسد: "الأسد", الاخلاق: "الأخلاق", الاكار: "الأكار", امر: "أمر", الى: "إلى" } as Record<string, string>)[x]).replace(/الترقى/g, "الترقي").replace(/ (\d+)(?=،|$)/g, (_, d) => ` (${d.replace(/\d/g, (x: string) => "٠١٢٣٤٥٦٧٨٩"[Number(x)])})`).replace(/\s+/g, " ").trim();
/** The rows of LibriVox's page: each chapter's name and who read it. */
export const rows = (html: string) => [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())).filter((c) => c.length >= 3).map((c) => ({ t: chapter(c[1]), by: c[2].replace(/\s*\(.*\)$/, "") }));
export function book(meta: any, html: string, b: (typeof BOOKS)[number]) {
  const F = (meta.files as any[]).filter((f) => f.format === "64Kbps MP3").sort((x, y) => (x.name < y.name ? -1 : 1)), R = rows(html);
  if (R.length !== F.length) throw new Error(`${b.item}: ${F.length} files, ${R.length} chapters`);
  return { item: b.item, page: b.page, parts: F.map((f, i) => ({ f: f.name, t: R[i].t, by: R[i].by, s: secs(String(f.length)) })) };
}

const LICENCE: Record<string, string> = { CC0: "0", "CC BY 4.0": "b", "CC BY-SA 4.0": "s", "CC BY-SA 3.0": "t" };
export interface Spoken { w: string; by: string; l: string; h: string; f: string }
/** A Commons file as a word: one Arabic word alone, in the order a page should offer them. */
export function spoken(x: { t: string; u: string; l?: string; a?: string }): Spoken | null {
  const m = /^File:(LL-Q13955 \(ara\)-(.+?)-([^-]+))\.wav$/.exec(x.t), l = LICENCE[x.l ?? ""], h = /\/commons\/([0-9a-f]\/[0-9a-f]{2})\//.exec(x.u ?? "")?.[1];
  if (!m || !l || !h) return null;
  const w = m[3].normalize("NFC").trim(); if (!/^[ء-يً-ْٰ]+$/.test(w) || stripMarks(w).length < 2) return null;
  return { w, by: m[2].replace(/\s*\(.*\)$/, "").trim(), l, h, f: m[1] };
}
/** By first letter, by the word without its marks: at most three recordings, each another vowelling or another voice. */
export function wordFiles(L: Spoken[]) {
  const by = new Map<string, Spoken[]>(); for (const x of L) { const k = stripMarks(x.w); (by.get(k) ?? by.set(k, []).get(k)!).push(x); }
  const out: Record<string, Record<string, [string, string, string, string, string][]>> = {};
  for (const [k, S] of [...by].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    // one with its vowels written says which word it is; after it, one that asks the least of whoever uses it
    const T = S.sort((a, b) => Number(b.w !== k) - Number(a.w !== k) || "0bst".indexOf(a.l) - "0bst".indexOf(b.l) || (a.by < b.by ? -1 : 1)), take: Spoken[] = [];
    for (const x of T) if (take.length < 3 && !take.some((y) => y.w === x.w)) take.push(x);
    for (const x of T) if (take.length < 2 && !take.some((y) => y.by === x.by)) take.push(x);
    (out[k[0]] ??= {})[k] = take.map((x) => [x.w, x.by, x.l, x.h, x.f]);
  }
  return out;
}

if (import.meta.main) {
  const [what, from] = process.argv.slice(2), dir = "apps/site/public/data";
  if (what === "books" && from) {
    const out: Record<string, unknown> = {}; for (const b of BOOKS) { const f = join(from, b.item); if (!existsSync(f + ".json") || !existsSync(f + ".html")) throw new Error("no " + f); out[b.work] = book(JSON.parse(readFileSync(f + ".json", "utf8")), readFileSync(f + ".html", "utf8"), b); }
    writeFileSync(join(dir, "audio.json"), JSON.stringify(out, null, 1) + "\n"); for (const [k, v] of Object.entries(out) as any) console.log(k, v.parts.length, "chapters,", Math.round(v.parts.reduce((n: number, p: any) => n + p.s, 0) / 60), "minutes");
  } else if (what === "words" && from) {
    const L = (JSON.parse(readFileSync(from, "utf8")) as any[]).map(spoken).filter((x): x is Spoken => !!x), W = wordFiles(L); mkdirSync(join(dir, "audio-words"), { recursive: true });
    let n = 0; for (const [k, v] of Object.entries(W)) { n += Object.keys(v).length; writeFileSync(join(dir, "audio-words", `${k.codePointAt(0)!.toString(16)}.json`), JSON.stringify(v)); }
    console.log(L.length, "recordings of single words;", n, "words in", Object.keys(W).length, "files");
  } else { console.error("usage: see the top of tools/audio.ts"); process.exit(1); }
}
