// Which page answers which address.
import { colOf } from "./works.js";
import { home } from "./pages/home.js";
import { about, mistakes, sources, trust } from "./pages/about.js";
import * as L from "./pages/library.js";
import * as G from "./pages/doors.js";
import { diwan, poem } from "./pages/poem.js";
import { aya, sura } from "./pages/quran.js";
import * as H from "./pages/hadith.js";
import { book, bookPart } from "./pages/book.js";
import * as D from "./pages/dict.js";
import * as P from "./pages/proverb.js";
import { scan, scanPage } from "./pages/scan.js";
import * as T from "./pages/shelf.js";
import { agents, give } from "./pages/give.js";
import { use, vowels } from "./pages/use.js";
import { certificate, peoplePage, person } from "./pages/people.js";
import { report } from "./pages/report.js";
import { log } from "./pages/log.js";
import { topic } from "./pages/topic.js";
import { author, moved } from "./pages/author.js";

const R = { "/": home, "/about": about, "/trust": trust, "/trust/mistakes": mistakes, "/log": log, "/sources": sources, "/library": L.library, "/search": L.search, "/suggest": L.suggest, "/quran": G.quran, "/hadith": G.hadith, "/poetry": G.poetry, "/books": G.books, "/language": G.language, "/authors": G.people, "/meters": G.meters, "/dictionaries": G.dictionaries, "/scans": G.scans, "/narrators": H.narrators, "/proverbs": P.proverbs, "/word": D.wordAsk, "/translations": T.translations, "/give": give, "/agents": agents, "/use": use, "/use/vowels": vowels, "/people": peoplePage, "/certificate": certificate, "/report": report };
const n = (s) => (/^[1-9]\d{0,6}$/.test(s ?? "") ? Number(s) : 0);
export async function route(c, p) {
  if (p === "/library" && c.q.a && Object.keys(c.q).every((k) => ["a", "s", "page"].includes(k))) { const r = await moved(c); if (r) return r; }
  if (Object.hasOwn(R, p)) return R[p](c);
  const [, a, b, d, e] = p.split("/"), w = (kind) => c.C.byHref.get(kind + "/" + b);
  if (a === "poetry" && w("diwan") && !e) return d === undefined ? diwan(c, w("diwan")) : n(d) ? poem(c, w("diwan"), n(d)) : null;
  if (a === "quran" && n(b) && n(b) <= 114 && !e) return d === undefined ? sura(c, n(b)) : n(d) ? aya(c, n(b), n(d)) : null;
  if (a === "narrators" && n(b) && d === undefined) return H.narrator(c, n(b));
  if (a === "hadith" && !e) { const h = c.C.W.find((x) => x.kind === "hadith" && colOf(x) === b), k = /^([bc])(\d{1,5})$/.exec(d ?? ""); if (!h) return null; return d === undefined ? H.collection(c, h) : k ? (k[1] === "b" ? H.group(c, h, +k[2]) : H.chapter(c, h, +k[2])) : /^\d{1,12}(-\d{1,3})?$/.test(d) ? H.hadith(c, h, d) : null; }
  if (a === "books" && w("book") && !e) return d === undefined ? book(c, w("book")) : n(d) ? bookPart(c, w("book"), n(d)) : null;
  if (a === "dictionaries" && w("dictionary")) return d === undefined ? D.dictionary(c, w("dictionary")) : d === "letter" && e ? D.letter(c, w("dictionary"), e) : !e && /^e\d{1,6}(-p\d{1,3})?$/.test(d) ? D.entry(c, w("dictionary"), d) : null;
  if (a === "word" && b && d === undefined) return D.word(c, b);
  if (a === "proverbs" && w("proverbs") && !e) return d === undefined ? P.proverbBook(c, w("proverbs")) : n(d) ? P.proverb(c, w("proverbs"), n(d)) : null;
  if (a === "people" && b && d === undefined) return person(c, b);
  if (a === "topics" && b && d === undefined) return topic(c, b);
  if (a === "authors" && b && d === undefined) return author(c, b);
  if (a === "scans" && b && !e && /^[\w.~ ()&,'+=-]{2,120}$/.test(b)) return d === undefined ? scan(c, b) : /^\d{1,5}$/.test(d) ? scanPage(c, b, +d) : null;
  if (a === "translations" && !e && /^[a-z]+-[A-Za-z0-9.-]{1,60}$/.test(b)) return d === undefined ? T.shelfBook(c, b) : n(d) ? T.chapter(c, b, n(d)) : null;
  return null;
}
