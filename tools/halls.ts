// The library's halls: the twenty shelves of tools/scan-genre.ts (a work's `genre`) gathered into nine rooms a reader
// can take in at a glance: three rows of three, by subject only. Whether a copy is a text, a scan or a translation is
// a filter inside a hall, and so is its century. Each hall has its shelves, its works by century and a row of its books to draw. Translated
// books (data/translated/books.json) keep their own subjects; each hall names the ones that belong to it.
//   node tools/halls.ts   → apps/site/public/data/halls.json from the catalog as it stands
import { readFileSync, writeFileSync } from "node:fs";
import { genreOf, GENRES } from "./scan-genre.ts";

export const HALLS = [
  // the faith
  { id: "quran", name: "القرآن وعلومه", col: "lapis", shelves: ["quran"], translated: [] },
  { id: "hadith", name: "الحديث وعلومه", col: "verd", shelves: ["hadith"], translated: [] },
  { id: "fiqh", name: "الفقه والعقيدة", col: "ochre", shelves: ["fiqh", "creed"], translated: [] },
  // the word
  { id: "poetry", name: "الشعر", col: "rubric", shelves: ["poetry"], translated: ["poetry"] },
  { id: "adab", name: "الأدب والقصص", col: "ochre", shelves: ["adab"], translated: ["stories", "children", "drama", "myths", "essays"] },
  { id: "language", name: "اللغة والمعاجم", col: "lapis", shelves: ["language", "dictionary"], translated: ["language"] },
  // the world
  { id: "history", name: "التاريخ والتراجم", col: "verd", shelves: ["history", "biography", "travel"], translated: ["history", "biography", "travel", "arabs"] },
  { id: "thought", name: "الفكر والمجتمع", col: "ink-2", shelves: ["society", "philosophy", "law", "periodical", "encyclopedia"], translated: ["philosophy", "economics", "society", "law", "education", "arts", "home", "general"] },
  { id: "science", name: "العلوم والطب", col: "rubric", shelves: ["medicine", "math", "science"], translated: ["science", "technology", "medicine", "math"] },
] as const;

interface W { id: string; kind: string; title: string; died: number | null; size: number; words?: number; lines?: number; unit: string; src?: number; prints?: number; genre?: string }
const century = (w: W) => (w.died == null || w.kind === "quran" ? 0 : Math.min(14, Math.max(1, Math.ceil(w.died / 100))));
/** Roughly how many printed pages a work is, for the thickness of its spine. */
const pages = (w: W) => (w.unit === "page" ? w.size : w.words ? w.words / 250 : w.lines ? w.lines / 15 : w.size / 4);

export function halls(works: W[]) {
  const label = new Map<string, string>(GENRES.map((g) => [g.id, g.label]));
  const cents = (list: W[]) => { const c = new Array(14).fill(0); for (const w of list) { const n = century(w); if (n) c[n - 1]++; } return c; };
  return {
    total: works.length, cents: cents(works), unsorted: works.filter((w) => w.genre === "other").length,
    halls: HALLS.map((h) => {
      const list = works.filter((w) => (h.shelves as readonly string[]).includes(w.genre ?? ""));
      // A row of 34 of its books: the ones most copies were found of, in the order of their age.
      const row = list.filter((w) => w.title.length <= 40).sort((a, b) => Number(b.kind !== "book" && b.kind !== "scan") - Number(a.kind !== "book" && a.kind !== "scan") || (b.src ?? 0) + (b.prints ?? 0) - (a.src ?? 0) - (a.prints ?? 0)).filter((w, i, all) => all.findIndex((x) => x.title === w.title) === i)
        .slice(0, 34).sort((a, b) => (a.died ?? 9999) - (b.died ?? 9999));
      return { id: h.id, name: h.name, col: h.col, n: list.length, cents: cents(list), translated: h.translated,
        shelves: h.shelves.map((s) => ({ id: s, label: label.get(s), n: list.filter((w) => w.genre === s).length })),
        spines: row.map((w) => [w.title, Math.round(Math.min(5, Math.max(1, Math.log2(pages(w) / 40 + 1) + 0.6)) * 10) / 10, (h.shelves as readonly string[]).indexOf(w.genre!)]) };
    }),
  };
}

if (import.meta.main) {
  const file = "apps/site/public/data/catalog.json", works = JSON.parse(readFileSync(file, "utf8")).works as W[];
  const KIND: Record<string, string> = { quran: "quran", hadith: "hadith", narrators: "hadith", diwan: "poetry", dictionary: "dictionary", proverbs: "adab" };
  for (const w of works) if (!w.genre || w.genre === "other") w.genre = KIND[w.kind] ?? genreOf({ id: "", title: w.title });
  writeFileSync(file, JSON.stringify({ works }) + "\n");
  const out = halls(works);
  writeFileSync("apps/site/public/data/halls.json", JSON.stringify(out) + "\n");
  console.log(out.halls.map((h) => `${h.n} ${h.name} (${h.shelves.map((s) => s.label + " " + s.n).join("، ")})`).join("\n"), "\nunsorted", out.unsorted, JSON.stringify(out).length, "bytes");
}
