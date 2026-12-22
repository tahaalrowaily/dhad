// A work's page on the site, and the tasks that belong to it: «work on this book» needs no section and no id.
// Task ids are <section>/<work>/<unit>, so one start of an id, without its section, names every task of a work.

import { RECORD_KINDS } from "./records.ts";
import { FORM_KINDS } from "./forms.ts";

/** The sections a work's tasks may be in, in the order they are given: what others build on comes first. */
export const WORK_ORDER = ["scan", "titlepage", "meter", "dictionary", "proverb", "bio", "structure", "citation", "isnad", "said", "irab", "gloss", "purpose", "rhetoric", "names", "gist", "rijal", "scanhead", "lemma", "verse", "saj", "evidence", "morph", "sense", "first", "occasion", "sharh", "wit", "lost", "takhrij", "nihaya", "across", "pacross", "books", "quotedby", "difev", "place", "harakat", "wd", "record", "variant", ...Object.keys(RECORD_KINDS), ...Object.keys(FORM_KINDS)];
/** The sections whose task is the work itself: their id ends with the work's. */
export const WHOLE_WORK = new Set(["titlepage", "record"]);
/** How a section's ids begin. The vowels of a scanned page hang on the page's own id. */
export const idStart = (section: string, work: string) => (section === "dictionary" ? "dict/" : section === "harakat" ? "harakat/scan/" : section + "/") + (WHOLE_WORK.has(section) ? work.replace(/\/$/, "") : work);

export interface WorkAt { /** What the ids have after their section: «0255Jahiz.Bukhala.Shamela0010501/». */ work: string; /** A translated book: its id. */ shelf?: string; title: string }
/** The catalogue as the site keeps it: apps/site/public/data/site/works.json. */
export interface Catalogue { K: string[]; rows: any[][] }

const HADITH = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmad"];
const KIND: Record<string, string> = { poetry: "diwan", books: "book", dictionaries: "dictionary" };

/** The work behind an address of the site (a page inside it counts as the work; a sura is a work). Null: not a work. */
export function workAt(address: string, catalogue: () => Catalogue | null): WorkAt | null {
  let path: string;
  try { path = decodeURIComponent(new URL(address.trim().replace(/[.،,;)»]+$/, ""), "https://dhadproject.org").pathname); } catch { return null; }
  const [, kind, name, sub] = path.split("/");
  if (kind === "translations" && /^[a-z]+-[A-Za-z0-9.-]{1,60}$/.test(name ?? "")) return { work: "", shelf: name, title: "" };
  if (kind === "quran") { const s = Number(name); return name ? (Number.isInteger(s) && s > 0 && s < 115 ? { work: `quran/s${String(s).padStart(3, "0")}`, title: `سورة ${s}` } : null) : { work: "quran/", title: "القرآن الكريم" }; }
  if (kind === "hadith") return HADITH.includes(name) ? { work: `hadith/${name}/`, title: name } : null;
  if (kind === "narrators") return { work: "taqrib/", title: "تقريب التهذيب" };
  if (kind === "proverbs") return name === "maydani" || name === "askari" ? { work: name + "/", title: name } : null;
  if (!name || !(kind === "scans" || KIND[kind])) return null;
  const c = catalogue(), want = KIND[kind] ?? "scan", row = c?.rows.find((r) => c.K[r[5]] === want && (r[1] || r[0]) === name);
  // A scanned volume has its own page, though the catalogue lists only its set.
  if (kind === "scans" && !row) return /^[\w.~ ()&,'+=-]{2,120}$/.test(name) ? { work: name + "/", title: "" } : null;
  return row ? { work: String(row[0]).replace(/^citation\//, "") + "/", title: String(row[2]) } : null;
}
/** Is this a start of ids a request may name? */
export const isWork = (w: string) => w.length <= 160 && /^(?!.*\.\.|hadith\/$)[^\s/%]{3,140}(?: [^\s/%]+)*\/$|^quran\/(s\d{3})?$|^hadith\/[a-z]+\/$/.test(w);
