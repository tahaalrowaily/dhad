// Prints chosen by hand from a library's own list, for the transcription section: data/scans/lists/*.json into
// data/scans/items.json. auc.json: magazines and prints of the American University in Cairo's digital library;
// munich.json: prints of the Bavarian State Library; manuscripts.json: the trial of six of its manuscripts; beside.json: European editions that set the Arabic text beside a
// translation or a commentary, which scan-select.ts leaves out as «not wholly Arabic» (a page with no Arabic is
// answered as blank). Safe to run again: an item of a list takes its new record, an item no list names stays.
//   node tools/scan-lists.ts
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { genreOf, genresByHand } from "./scan-genre.ts";
import { PD_YEAR } from "./scan-harvest.ts";

export interface Listed { id: string; source: string; title: string; author: string; year: string; pages: number; died?: number; [k: string]: unknown }

/** The lists' items as the site takes them: none held out by hand (data/scans/held-out.json), none twice, none printed after the public-domain year, each on a shelf. */
export function listed(lists: Listed[][], byHand: Record<string, any> = {}, heldOut: Record<string, string> = {}): Listed[] {
  const seen = new Set<string>(), out: Listed[] = [];
  for (const x of lists.flat()) {
    if (seen.has(x.id)) throw new Error(`${x.id} is in the lists twice`);
    seen.add(x.id);
    if (heldOut[x.id]) continue; // taken off the site by hand
    if (!(Number(x.year) >= 1500 && Number(x.year) <= PD_YEAR)) throw new Error(`${x.id}: its year ${x.year} is not a public-domain year`);
    if (!(x.pages > 0) || !x.title) throw new Error(`${x.id}: no pages or no title`);
    out.push({ ...x, genre: x.genre ?? genreOf(x as any, byHand) });
  }
  return out;
}

if (import.meta.main) {
  const dir = "data/scans/lists", file = "data/scans/items.json";
  const items = listed(readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")).items), genresByHand(), JSON.parse(readFileSync("data/scans/held-out.json", "utf8")).books);
  const { items: old, ...rest } = JSON.parse(readFileSync(file, "utf8")) as { items: any[] }, mine = new Set(items.map((x) => x.id));
  const all = [...old.filter((x) => !mine.has(x.id)), ...items];
  writeFileSync(file, "{\n" + Object.entries(rest).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join("") +
    ' "items": [\n' + all.map((x) => "  " + JSON.stringify(x)).join(",\n") + "\n ]\n}\n");
  console.error(`${items.length} items, ${items.reduce((a, x) => a + x.pages, 0)} pages of the lists in ${file}; ${all.length} in all`);
}
