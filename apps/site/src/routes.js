// Which page answers which address.
import { home } from "./pages/home.js";
import { about, sources, trust } from "./pages/about.js";
import * as L from "./pages/library.js";
import { diwan, poem } from "./pages/poem.js";
import { aya, sura } from "./pages/quran.js";

const R = { "/": home, "/about": about, "/trust": trust, "/sources": sources, "/library": L.library, "/search": L.search, "/suggest": L.suggest, "/quran": L.quranKind, "/hadith": L.hadithKind, "/poetry": L.poetryKind, "/dictionaries": L.dictKind, "/books": L.bookKind, "/scans": L.scanKind };
const n = (s) => (/^[1-9]\d{0,6}$/.test(s ?? "") ? Number(s) : 0);
export async function route(c, p) {
  if (Object.hasOwn(R, p)) return R[p](c);
  const [, a, b, d, e] = p.split("/"), w = (kind) => c.C.byHref.get(kind + "/" + b);
  if (a === "poetry" && w("diwan") && !e) return d === undefined ? diwan(c, w("diwan")) : n(d) ? poem(c, w("diwan"), n(d)) : null;
  if (a === "quran" && n(b) && n(b) <= 114 && !e) return d === undefined ? sura(c, n(b)) : n(d) ? aya(c, n(b), n(d)) : null;
  return null;
}
