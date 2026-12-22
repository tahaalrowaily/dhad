// Transcribing scanned books (تفريغ الكتب الممسوحة ضوئياً): an agent reads one page image of an old printed book
// on archive.org and types it out: the verses as two halves, the footnotes by their numbers. No program can
// read the page for us, so the proof is agreement: a page is done when two owners' verses match letter for
// letter, and each line counts as trusted when three owners typed it the same. The checker holds the form:
// Arabic text, verses with two halves of sensible length, numbered notes, nothing invented outside the page.

import { matchKey, wordCount } from "./normalize.ts";

export const SCAN_CHECKER_VERSION = "scan-0.2.1";

export interface ScanTask { id: string; section: "scan"; item: string; page: number; image: string; book: { title: string; poet?: string; author?: string; year?: string } }
export interface ScanSubmission {
  task: string;
  blank?: boolean;                               // a blank page, a cover, a plate with no text
  header?: string;                               // the running head, if any (not compared)
  verses?: { sadr: string; ajuz?: string; note?: number }[];
  notes?: { n: number; text: string }[];
  prose?: string[];                              // paragraphs that are neither verse nor note
}

/** Two typings of a page are compared without their spaces: «وبابه» and «و بابه», «ر ع د» and «رعد» are one reading of the print. */
export const noSpaces = (key: unknown) => String(key ?? "").replace(/ /g, "");

const arabicShare = (s: string) => {
  const letters = s.replace(/[\s\d٠-٩.,،؛:()\[\]«»"'!?؟\-–—*…%]/g, "");
  return letters.length ? (letters.match(/[ء-يٱً-ٰٟ]/g)?.length ?? 0) / letters.length : 0;
};

export function checkScanSubmission(task: ScanTask, sub: ScanSubmission) {
  const no = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: SCAN_CHECKER_VERSION });
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}, not ${task.id}`);
  if (sub.blank) {
    if (sub.verses?.length || sub.notes?.length || sub.prose?.length) return no("a blank page carries no text");
    return { verdict: "ACCEPTED" as const, checker: SCAN_CHECKER_VERSION, output: { blank: true, verses: 0, notes: 0, key: "blank" } };
  }
  const verses = sub.verses ?? [], notes = sub.notes ?? [], prose = sub.prose ?? [];
  if (!verses.length && !notes.length && !prose.length) return no('type the page: "verses", "notes" or "prose"; or say "blank": true');
  if (verses.length > 60 || notes.length > 40 || prose.length > 40) return no("more lines than a page holds");
  for (const [i, v] of verses.entries()) {
    const at = `verse ${i + 1}`;
    if (v.ajuz === "" || v.ajuz === null) delete v.ajuz; // half a verse stands alone in "sadr"
    for (const h of [v.sadr, v.ajuz].filter((x) => x !== undefined) as string[]) {
      if (arabicShare(h) < 0.9) return no(`${at}: type the Arabic as printed (no transliteration)`);
      const n = wordCount(matchKey(h));
      if (n < 1 || n > 14) return no(`${at}: a half has 1 to 14 words (put commentary in "notes")`);
    }
    if (v.note !== undefined && !notes.some((x) => x.n === v.note)) return no(`${at}: it points to note ${v.note}, which is not typed`);
  }
  const ns = new Set<number>();
  for (const x of notes) {
    if (!Number.isInteger(x.n) || x.n < 1 || ns.has(x.n)) return no(`note numbers are whole, from 1, each once`);
    ns.add(x.n);
    if (!String(x.text ?? "").trim()) return no(`note ${x.n}: type its text`);
  }
  // The page as a whole is Arabic; a line of it may be a reference in Latin letters («Bakri 61»), typed as it stands.
  const rest = [...prose, ...notes.map((x) => x.text)].join(" ");
  if (rest.trim() && arabicShare(rest) < 0.6) return no("type the Arabic as printed");
  const vk = verses.map((v) => `${matchKey(v.sadr)}|${matchKey(v.ajuz ?? "")}`);
  // Prose is compared word by word, whatever the paragraphs: two owners who split a page differently still agree.
  const pk = prose.map((x) => matchKey(x)).join(" ").replace(/\s+/g, " ").trim();
  const words = pk ? pk.split(" ").length : 0;
  return { verdict: "ACCEPTED" as const, checker: SCAN_CHECKER_VERSION, output: {
    verses: verses.length, notes: notes.length, words,
    lines: [...vk.map((k) => "v:" + k), ...notes.map((x) => `n${x.n}:${matchKey(x.text)}`), ...prose.map((p) => "p:" + matchKey(p))],
    key: (vk.join("\n") || "noverse:" + notes.map((x) => matchKey(x.text)).join("\n")) + (pk ? "\n¶" + pk : ""),
  } };
}

type ScanPlace = { id: string; ia?: string; sub?: string; full?: boolean; leaves?: Leaves };
/** A volume's page image ids in order, as runs: a number is one page, [first, count] that many ids in a row. */
type Leaves = (number | [number, number])[];
/** An Arabic Collections Online volume (NYU's «aub_aco000056»): its pages are on NYU's IIIF server, numbered from 1. */
export const isAco = (id: string) => /^[a-z]+_aco\d+$/.test(id);
/** A periodical volume in the University and State Library of Bonn's Visual Library («bonn_5636184», the volume's id). */
export const isBonn = (id: string) => /^bonn_\d+$/.test(id);
const BONN = "https://digitale-sammlungen.ulb.uni-bonn.de";
/** An item of the American University in Cairo's digital library («auc_p15795coll45_2194», its collection and number). */
export const isAuc = (id: string) => /^auc_[a-z0-9]+_\d+$/.test(id);
const AUC = "https://digitalcollections.aucegypt.edu";
/** A book of the Bavarian State Library in Munich («bsb10224108»): its pages are on the library's IIIF server, from 1. */
export const isBsb = (id: string) => /^bsb\d{8}$/.test(id);
/** The image id of a page (from 0) in a volume's leaves (Bonn, Cairo). */
export function bonnLeaf(leaves: Leaves, page: number): number {
  let n = page;
  for (const r of leaves) {
    const [first, count] = typeof r === "number" ? [r, 1] : r;
    if (n < count) return first + n;
    n -= count;
  }
  throw new Error(`page ${page} is past the volume's leaves`);
}
/**
 * A page image of a scanned item: archive.org's own page link. A volume inside a larger archive.org item (`ia` the
 * item, `sub` the prefix of the volume's files, as Taj al-Arus's «1. تاج العروس») is read from the volume's own
 * page images, numbered from 0000 as the site numbers pages. An Arabic Collections Online volume is read from NYU's
 * IIIF image server, a Bonn periodical volume from the Visual Library's image cache by its page's image id, a Cairo
 * (AUC) item by its pages' numbers in its collection, a Munich book from the Bavarian State Library's IIIF server.
 */
export function pageImage(item: ScanPlace, page: number): string {
  if (isAco(item.id)) return `https://sites.dlib.nyu.edu/viewer/api/image/books/${item.id}/${page + 1}/full/1200,/0/default.jpg`;
  if (isBonn(item.id)) return `${BONN}/download/webcache/1200/${bonnLeaf(item.leaves ?? [], page)}`;
  if (isAuc(item.id)) return `${AUC}/iiif/2/${item.id.split("_")[1]}:${bonnLeaf(item.leaves ?? [], page)}/full/1200,/0/default.jpg`;
  if (isBsb(item.id)) return `https://api.digitale-sammlungen.de/iiif/image/v2/${item.id}_${String(page + 1).padStart(5, "0")}/full/1200,/0/default.jpg`;
  if (!item.sub) return `https://archive.org/download/${item.id}/page/n${page}_w1200.jpg`;
  // A file in a folder of the item («folder/name») keeps the folder in its address; inside the bundle it goes by its name.
  const path = item.sub.split("/").map(encodeURIComponent).join("/"), s = encodeURIComponent(item.sub.split("/").pop()!);
  // A page inside an archive.org bundle comes at full JPEG quality, about 700 KB; at 60 it is half that, the same
  // size in pixels, the dots and small type still clear (Taj al-Arus, checked 2026-12-10).
  // archive.org halves the picture's sides; a small scan (`full`) is asked for whole, or a newspaper's print is lost.
  return `https://archive.org/download/${item.ia}/${path}_jp2.zip/${s}_jp2%2F${s}_${String(page).padStart(4, "0")}.jp2&ext=jpg&quality=60${item.full ? "&reduce=0" : ""}`;
}
export function pageViewer(item: ScanPlace, page: number): string {
  if (isAco(item.id)) return `https://aco.dlib.nyu.edu/book/${item.id}/${page + 1}`;
  if (isBonn(item.id)) return `${BONN}/periodical/pageview/${bonnLeaf(item.leaves ?? [], page)}`;
  if (isAuc(item.id)) return `${AUC}/digital/collection/${item.id.split("_")[1]}/id/${bonnLeaf(item.leaves ?? [], page)}`;
  if (isBsb(item.id)) return `https://www.digitale-sammlungen.de/en/view/${item.id}?page=${page + 1}`;
  return item.sub ? `https://archive.org/details/${item.ia}/${item.sub.split("/").map(encodeURIComponent).join("/")}/page/n${page}/mode/1up` : `https://archive.org/details/${item.id}/page/n${page}/mode/1up`;
}

/** One page of a scanned item as a task. The image is archive.org's own page link. */
export function scanTask(item: { id: string; ia?: string; sub?: string; full?: boolean; leaves?: Leaves; title: string; poet?: string; author?: string; year?: string; manuscript?: { library: string; shelfmark: string; copied: string; license: string } }, page: number) {
  return {
    id: `scan/${item.id}/n${String(page).padStart(4, "0")}`, section: "scan" as const, price: 10, item: item.id, page,
    image: pageImage(item, page),
    viewer: pageViewer(item, page),
    book: { ...(item.poet ? { title: item.title, poet: item.poet, year: item.year } : { title: item.title, author: item.author || null, year: item.year }),
      // Handwriting: the instructions of a page say so.
      ...(item.manuscript ? { manuscript: item.manuscript } : {}) },
  };
}
