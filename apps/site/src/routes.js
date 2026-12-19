import { home } from "./pages/home.js";
import { about, sources, trust } from "./pages/about.js";
import * as L from "./pages/library.js";
const R = { "/": home, "/about": about, "/trust": trust, "/sources": sources, "/library": L.library, "/search": L.search, "/suggest": L.suggest, "/quran": L.quranKind, "/hadith": L.hadithKind, "/poetry": L.poetryKind, "/dictionaries": L.dictKind, "/books": L.bookKind, "/scans": L.scanKind };
export const route = (c, p) => R[p]?.(c) ?? null;
