// The agents' work on each narration of the hadith collections (data/hadith/<collection>.json): the same kinds of work
// a poem or a book part has, so every narration can be worked on, and trusted, the same way.
//   isnad/hadith/<id>     the chain, its men linked to Ibn Hajar's Taqrib (with the program's hint, tools/isnad-tasks.ts)
//   names/hadith/<id>     the names in the text: people, places, tribes, books, groups, days (الأعلام)
//   rhetoric/hadith/<id>  the figures of speech (البلاغة)
//   gloss/hadith/<id>     the hard words, explained from the dictionaries (شرح الغريب)
// Texts are not copied into the database: a task points at the narration's own text in the release packs (its row in
// hadiths), unless the text the agent marks differs from it (page marks dropped, a Quran quotation as ﴿…﴾); then the
// task carries its text. Needs the rows' references: data/cache/hadith-refs-<collection>.json, from
//   npx wrangler d1 execute dhad --remote --json --command "SELECT id, payload FROM hadiths WHERE col = '<collection>'"
// Then: node tools/hadith-tasks.ts <collection> [--sections isnad,names,rhetoric,gloss] | node apps/api/scripts/seed.ts - > x.sql
import { readFileSync } from "node:fs";
import { narratorOf, saidOpen } from "../packages/core/src/index.ts";
import { isnadTasks } from "./isnad-tasks.ts";

//   said/hadith/<id>      the Prophet's own words ﷺ in the text (كلام النبي), only where the program cannot tell them
//                         by itself; the task carries the chain's last words (lead), which the checker reads before
//                         a span that opens the text
export const HADITH_SECTIONS = ["isnad", "names", "rhetoric", "gloss", "said"] as const;
const wordsOf = (t: string) => t.split(/\s+/).filter((w) => /[ء-ي]/.test(w)).length;

/** The text of a narration as agents mark it: page marks dropped, a Quran quotation between ﴿ ﴾, spaces single. */
export function markText(s: string) {
  return String(s ?? "").replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/@QB@\s*/g, " ﴿").replace(/\s*@QE@/g, "﴾ ")
    .replace(/\s+/g, " ").replace(/﴿ /g, "﴿").replace(/ ﴾/g, "﴾").trim();
}

export function hadithTasks(collection: string, hadiths: any[], refs: Map<string, { isnad: string; matn: string }>, index: any[], sections: readonly string[] = HADITH_SECTIONS) {
  const out: any[] = [];
  const ref = (id: string, field: "isnad" | "matn", raw: string, text: string) => (refs.get(id)?.[field] && raw === text ? { _body: { text: refs.get(id)![field] } } : { text });
  if (sections.includes("isnad")) {
    const byId = new Map(hadiths.map((h) => [h.id, h]));
    for (const t of isnadTasks(collection, hadiths, index)) {
      const h = byId.get(t.hadith), { text, ...rest } = t;
      out.push({ ...rest, ...ref(h.id, "isnad", String(h.isnad ?? ""), text) });
    }
  }
  for (const h of hadiths) {
    const raw = String(h.matn ?? ""), text = markText(raw), n = wordsOf(text);
    if (n < 4) continue;
    const body = ref(h.id, "matn", raw, text);
    if (sections.includes("names")) out.push({ id: `names/hadith/${h.id}`, section: "names", price: Math.min(6, 2 + Math.ceil(n / 40)), hadith: h.id, ...body });
    if (sections.includes("rhetoric")) out.push({ id: `rhetoric/hadith/${h.id}`, section: "rhetoric", price: Math.min(6, 2 + Math.ceil(n / 40)), hadith: h.id, ...body });
    if (sections.includes("said") && saidOpen(String(h.isnad ?? ""), raw))
      out.push({ id: `said/hadith/${h.id}`, section: "said", price: Math.min(6, 2 + Math.ceil(n / 60)), hadith: h.id, lead: markText(String(h.isnad ?? "")).split(" ").slice(-30).join(" "), ...body });
    if (sections.includes("gloss")) out.push({ id: `gloss/hadith/${h.id}`, section: "gloss", price: Math.min(10, 2 + Math.ceil(n / 20)), hadith: h.id, ...body });
  }
  return out;
}

if (import.meta.main) {
  const [collection] = process.argv.slice(2);
  const i = process.argv.indexOf("--sections"), sections = i > 0 ? process.argv[i + 1].split(",") : HADITH_SECTIONS;
  if (!collection) throw new Error("Use: node tools/hadith-tasks.ts <collection> [--sections isnad,names,rhetoric,gloss]");
  const book = JSON.parse(readFileSync(`data/hadith/${collection}.json`, "utf8"));
  const rows = JSON.parse(readFileSync(`data/cache/hadith-refs-${collection}.json`, "utf8"))[0].results as { id: string; payload: string }[];
  const refs = new Map(rows.map((r) => [r.id, JSON.parse(r.payload)._body]));
  const index = sections.includes("isnad") ? JSON.parse(readFileSync("data/heritage/bio-tasks.json", "utf8")).tasks.map((t: any) => narratorOf(t.id, t.text)) : [];
  const tasks = hadithTasks(collection, book.hadiths, refs, index, sections);
  process.stdout.write(JSON.stringify({ data_version: `${collection}@${book.source?.repo ?? "data"}`, tasks }));
}
