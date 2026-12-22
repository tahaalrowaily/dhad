// «مؤلف الطبعة» (author): who wrote a scanned print whose author the catalogue names without dates, and when he died.
// A print of 1901 to 1930 may only be read here once its author is known to have died by 1955, so the agent looks the
// man up and gives his death year with a page that says it. The checker holds the answer to its own quotation: the
// year and a word of the name must stand in the quoted words. Two owners who agree open the print (tools/print-authors.ts).

import { matchKey } from "./normalize.ts";

export const AUTHOR_CHECKER_VERSION = "author-0.2.0";
/** The last death year whose works are free in most countries, as the site's rule has it (CHARTER.md). */
export const FREE_DEATH = 1955;
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: AUTHOR_CHECKER_VERSION });

export interface AuthorTask {
  id: string; section: "author"; price: number;
  author: string;                                                   // as the catalogue gives him
  prints: { id: string; title: string; year: string; press?: string; pages?: number }[]; // his books here that wait
  images: string[]; viewer: string;                                 // the first pages of one of them
}

const western = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
/** The CE year a Hijri year begins in. */
export const ahToCe = (ah: number) => Math.floor(ah * 0.970224 + 621.5774);
/** Words that name no one by themselves. */
const COMMON = new Set(["ابن", "ابو", "ابي", "عبد", "بن", "الشيخ", "السيد", "محمد", "احمد", "الله", "افندي", "بك", "باشا", "الدكتور", "مولف", "حضره"]);
const nameWords = (s: string) => matchKey(s).split(" ").filter((w) => w.length > 2 && !COMMON.has(w));

export function checkPrintAuthor(task: AuthorTask, sub: any) {
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (sub.unknown === true) {
    const looked = (Array.isArray(sub.looked) ? sub.looked : []).filter((u: unknown) => /^https?:\/\/\S+\.\S+/.test(String(u)));
    if (new Set(looked.map((u: string) => new URL(u).hostname)).size < 2) return reject('"unknown" needs "looked": the pages you searched, on two sites at least');
    return { verdict: "ACCEPTED" as const, checker: AUTHOR_CHECKER_VERSION, output: { unit: task.id, author: task.author, unknown: true, looked: looked.slice(0, 10) } };
  }
  if (typeof sub.name !== "string" || !/[ء-ي]{3}/.test(sub.name) || sub.name.length > 150) return reject('"name" is the author\'s full name in Arabic letters, or send { task, unknown: true, looked: [pages] }');
  const ce = sub.died_ce == null ? null : Number(sub.died_ce), ah = sub.died_ah == null ? null : Number(sub.died_ah), now = new Date().getUTCFullYear();
  if (ce === null && ah === null) return reject('give the death year: "died_ce" (Gregorian) or "died_ah" (Hijri), as the source has it');
  if (ce !== null && !(Number.isInteger(ce) && ce >= -900 && ce !== 0 && ce <= now)) return reject(`"died_ce" ${sub.died_ce} is not a Gregorian year (a year before Christ is a number below zero: -322)`);
  if (ah !== null && !(Number.isInteger(ah) && ah >= 1 && ahToCe(ah) <= now)) return reject(`"died_ah" ${sub.died_ah} is not a Hijri year`);
  if (ce !== null && ah !== null && Math.abs(ahToCe(ah) - ce) > 1) return reject(`${ah} AH is about ${ahToCe(ah)} CE, not ${ce}: the two years do not fit`);
  const died = ce ?? ahToCe(ah!);
  const src = sub.source ?? {}, quote = String(src.quote ?? "").replace(/\s+/g, " ").trim();
  let host = ""; try { const u = new URL(String(src.url)); if (/^https?:$/.test(u.protocol)) host = u.hostname.replace(/^www\./, ""); } catch { /* no address */ }
  if (!host) return reject('"source.url" is the address of the page that gives the year');
  if (/(^|\.)(google|bing|duckduckgo|yandex)\./.test(host) || /dhadproject\.org$|^dhad\.pages\.dev$/.test(host)) return reject(`${host} is not a source: give the page itself`);
  if (quote.length < 8 || quote.length > 600) return reject('"source.quote" is the sentence of that page that gives his name and death year, copied as it stands (8 to 600 characters)');
  const years = (western(quote).match(/\d{2,4}/g) ?? []).map(Number);
  if (!years.some((y) => y === (ce === null ? null : Math.abs(ce)) || y === ah)) return reject(`the quoted words do not hold the year ${ce ?? ah}`);
  const given = nameWords(task.author), said = new Set(nameWords(sub.name));
  // «أرسطو» is «أرسطوطاليس».
  const like = (a: string, b: string) => a === b || (Math.min(a.length, b.length) > 3 && (a.startsWith(b) || b.startsWith(a)));
  if (given.length && !given.some((w) => [...said].some((x) => like(w, x)))) return reject(`«${sub.name}» shares no name with «${task.author}»: he must be the man the print names`);
  if (/[ء-ي]/.test(quote) && said.size && !nameWords(quote).some((w) => said.has(w))) return reject("the quoted words do not name him: quote the sentence with his name and the year");
  return { verdict: "ACCEPTED" as const, checker: AUTHOR_CHECKER_VERSION, output: { unit: task.id, author: task.author, name: sub.name.trim(), died_ce: died, ...(ah !== null ? { died_ah: ah } : {}), free: died <= FREE_DEATH, source: { url: String(src.url), quote } } };
}
