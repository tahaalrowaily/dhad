// Which scanned prints (data/scans/items.json) are a print of a work the site holds as text: a diwan when the scan's
// title is that poet's diwan, a book or dictionary when the scan's title opens with the book's title. The panels of
// those works then point to the print's pages («كتابة صفحات المطبوع», «نقل تشكيل المطبوع»).
// Writes the map into data/scans/works.json.
//   node tools/scan-works.ts
import { readFileSync, writeFileSync } from "node:fs";
import { matchKey } from "../packages/core/src/index.ts";

const P = "apps/site/public/data/";
const fold = (s: string) => matchKey(s).replace(/(^| )ال/g, "$1").replace(/(^| )(ابي|ابو|ابا)( |$)/g, "$1ابو$3").trim();

export function scanWorks() {
  const items = JSON.parse(readFileSync("data/scans/items.json", "utf8")).items as any[];
  const diwans = JSON.parse(readFileSync(P + "diwans.json", "utf8")) as Record<string, string>;
  const books = { ...JSON.parse(readFileSync(P + "books.json", "utf8")), ...JSON.parse(readFileSync(P + "dictionaries.json", "utf8")) } as Record<string, string>;
  const map: Record<string, string[]> = {};
  const add = (k: string, id: string) => { (map[k] ??= []).includes(id) || map[k].push(id); };
  for (const it of items) {
    const t = fold(it.title);
    if (/^ديوان /.test(t)) {
      for (const [k, poet] of Object.entries(diwans)) {
        const p = fold(poet);
        // The poet is named right after «ديوان» (or «ديوان شعر»), not later in the title: «ديوان الحماسة، اختيار أبي تمام» is not his diwan.
        const head = " " + t.split(" ").slice(1, 2 + p.split(" ").length + 1).join(" ") + " ";
        if (/حماسه/.test(t)) continue;
        if ((p.split(" ").length >= 2 || p.length >= 5) && (head.includes(" " + p + " ") || (it.poet && fold(it.poet) === p))) add(k, it.id);
      }
      continue;
    }
    for (const [k, title] of Object.entries(books)) {
      const b = fold(title.replace(/ (لل|ل)[^ ]+( [^ ]+)?$/, ""));
      if (b.split(" ").length >= 2 && t.startsWith(b)) add(k, it.id);
    }
  }
  return map;
}

if (import.meta.main) {
  const map = scanWorks();
  writeFileSync("data/scans/works.json", JSON.stringify({ about: "Scanned prints of works the site holds as text (tools/scan-works.ts).", works: map }, null, 1) + "\n");
  console.log(Object.keys(map).length, "works with a scanned print:", Object.entries(map).map(([k, v]) => k.split(".").pop() + "=" + v.length).join(" "));
}
