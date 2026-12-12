// «سجل الطبعة» for a scanned print: the agent opens the first page images, finds the title page and copies what it
// says (title, author, editor, publisher, place, year) as printed. Nothing to check against but the page itself, so
// the program checks the form (Arabic words, a year that can be a print year) and two owners must give the same
// words, field for field, to agree. The output has the link engine's shape, so /api/links serves it.

import { matchKey } from "./normalize.ts";
import { pageImage, pageViewer } from "./transcribe.ts";

export const TITLEPAGE_CHECKER_VERSION = "titlepage-0.1.0";
export const TITLE_FIELDS = ["title", "author", "editor", "publisher", "place", "year"] as const;
export const TITLE_PAGES = 8; // the title page is among the first eight images
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: TITLEPAGE_CHECKER_VERSION });

export function titlePageTask(item: { id: string; ia?: string; sub?: string; leaves?: (number | [number, number])[]; title: string; poet?: string; author?: string; pages: number }) {
  const n = Math.min(TITLE_PAGES, item.pages);
  return {
    id: `titlepage/${item.id}`, section: "titlepage" as const, price: 3, item: item.id,
    book: { title: item.title },
    images: Array.from({ length: n }, (_, p) => pageImage(item, p)),
    viewer: pageViewer(item, 0),
  };
}

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const westernDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));

export function checkTitlePage(task: ReturnType<typeof titlePageTask>, sub: any) {
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  const page = Number(sub.page);
  if (!Number.isInteger(page) || page < 0 || page >= task.images.length) return reject(`"page" is the number of the image with the title page, 0 to ${task.images.length - 1}`);
  const links: any[] = [];
  for (const f of TITLE_FIELDS) {
    const v = sub[f];
    if (v == null || v === "") { if (f === "title") return reject('"title" is required: the book\'s title as the page prints it'); continue; }
    if (typeof v !== "string") return reject(`"${f}" is text copied from the page`);
    const words = matchKey(v).split(" ").filter(Boolean);
    if (f === "year") {
      const ns = (westernDigits(v).match(/\d{3,4}/g) ?? []).map(Number);
      if (!ns.length) return reject('"year" must hold the printed year\'s number');
      if (!ns.some((y) => (y >= 1100 && y <= 1345) || (y >= 1700 && y <= 1926))) return reject(`"year" ${v} cannot be this print's year (a Hijri year up to 1345, or 1700 to 1926)`);
    } else {
      if (!words.length) return reject(`"${f}" must be copied in Arabic letters, as printed`);
      if (words.length > (f === "title" ? 40 : 25)) return reject(`"${f}" is too long: copy only that field`);
    }
    links.push({ id: "p" + page + "/" + f, yes: true, field: f, quote: { start: 0, end: v.length, text: v.trim() }, source: { title: "صورة صفحة العنوان", ref: `scan/${task.item}/n${String(page).padStart(4, "0")}` } });
  }
  return { verdict: "ACCEPTED" as const, checker: TITLEPAGE_CHECKER_VERSION, output: { unit: "scan/" + task.item, page, links } };
}

/** The title as one accepted output copied it, spaces and tatweel tidied, or null. */
export function copiedTitle(output: any): string | null {
  const t = (output?.links ?? []).find((l: any) => l.field === "title")?.quote?.text;
  return typeof t === "string" && t.trim() ? t.replace(/ـ/g, "").replace(/\s+/g, " ").trim() : null;
}

/** A title folded the way agreement counts it (consensus.ts «titlepage»): vowels, hamza forms, ى/ي and ة/ه aside. */
export const foldTitle = (s: string) => s.replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();

/**
 * The book's title as the title page prints it, once two different owners copied the same words (the one most owners
 * gave, the earliest wording of it), or null. The site shows it in place of a catalogue title in Latin letters.
 */
export function agreedTitle(work: { owner: string; output: any }[]): string | null {
  const by = new Map<string, { text: string; owners: Set<string> }>();
  for (const w of work) {
    const t = copiedTitle(w.output);
    if (!t) continue;
    const k = foldTitle(t), x = by.get(k) ?? { text: t, owners: new Set<string>() };
    x.owners.add(w.owner);
    by.set(k, x);
  }
  const best = [...by.values()].filter((x) => x.owners.size >= 2).sort((a, b) => b.owners.size - a.owners.size)[0];
  return best?.text ?? null;
}

/** A catalogue title with no Arabic letter (a romanized one, «Dwn Amad al-Kwn»): the title page's words replace it. */
export const romanizedTitle = (s: string) => !/[ء-ي]/.test(s);
