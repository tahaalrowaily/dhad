// Which scanned prints (data/scans/items.json) are a print of a work the site holds as text: a diwan when the scan's
// title is that poet's diwan, a book or dictionary when the scan's title opens with the book's title and its author is
// the same. The panels of
// those works then point to the print's pages («كتابة صفحات المطبوع», «نقل تشكيل المطبوع»).
// Writes the map into data/scans/works.json.
//   node tools/scan-works.ts
import { readFileSync, writeFileSync } from "node:fs";
import { matchKey } from "../packages/core/src/index.ts";

const P = "apps/site/public/data/";
const fold = (s: string) => matchKey(s).replace(/(^| )ال/g, "$1").replace(/(^| )(ابي|ابو|ابا)( |$)/g, "$1ابو$3").trim();

/** «citation/0256Bukhari.Sahih.JK0001» → «0256Bukhari.Sahih», as data/scans/works.json names a book. */
const keyOf = (id: string) => id.replace(/^citation\//, "").split(".").slice(0, 2).join(".");
/** Words many names share: two authors are one when they share another word, or when the whole name is the same. */
const COMMON = new Set("ابو ابن بن ذو ذي عبد الله الدين الرحمن الملك محمد محمود احمد علي حسن حسين عمر عثمان يوسف ابراهيم اسماعيل سليمان موسي عيسي يحيي جعفر جلال شمس نور تاج ناصر جمال كمال سعيد خليل ترجمه مولف مجهول".split(" ").map(fold));
export const sameName = (a: string, b: string) => {
  const x = fold(a), y = fold(b), of = (s: string) => s.split(" ").filter((w) => w.length > 2 && !COMMON.has(w));
  return !!x && (x === y || of(x).some((w) => of(y).includes(w)));
};

/** The same title and family name, another book: read one by one */
const OTHER = new Set(["1189CaliCadawi.HashiyatCadawi bsb11312469"]);

export function scanWorks() {
  const items = JSON.parse(readFileSync("data/scans/items.json", "utf8")).items as any[];
  const diwans = JSON.parse(readFileSync(P + "diwans.json", "utf8")) as Record<string, string>;
  const books = { ...JSON.parse(readFileSync(P + "books.json", "utf8")), ...JSON.parse(readFileSync(P + "dictionaries.json", "utf8")) } as Record<string, string>;
  const map: Record<string, string[]> = {};
  // Each name is folded once: thousands of scans are held against thousands of books.
  const poets = Object.entries(diwans).map(([k, poet]) => [k, fold(poet)]);
  const cat = new Map<string, any>(JSON.parse(readFileSync(P + "catalog.json", "utf8")).works.map((w: any) => [w.id, w])), whose = new Map([...cat.values()].filter((w) => w.kind !== "scan").map((w) => [keyOf(w.id), w.author]));
  const heads = Object.entries(books).map(([k, title]) => [k, fold(title.replace(/ (لل|ل)[^ ]+( [^ ]+)?$/, "")), whose.get(k) ?? ""]).filter(([, b, a]) => a && b.split(" ").length >= 2);
  const add = (k: string, id: string) => { (map[k] ??= []).includes(id) || map[k].push(id); };
  for (const it of items) {
    const t = fold(it.title); // a print named after its author («كتاب سيبويه») may stand under its commentator's name
    if (/^ديوان /.test(t)) {
      for (const [k, p] of poets) {
        // The poet is named right after «ديوان» (or «ديوان شعر»), not later in the title: «ديوان الحماسة، اختيار أبي تمام» is not his diwan.
        const head = " " + t.split(" ").slice(1, 2 + p.split(" ").length + 1).join(" ") + " ";
        if (/حماسه/.test(t)) continue;
        if ((p.split(" ").length >= 2 || p.length >= 5) && (head.includes(" " + p + " ") || (it.poet && fold(it.poet) === p))) add(k, it.id);
      }
      continue;
    }
    const by = cat.get(it.id)?.author ?? it.poet ?? it.author; if (!by) continue; // a later volume is not a row of the catalogue
    for (const [k, b, a] of heads) if ((t + " ").startsWith(b + " ") && (sameName(by, a) || sameName(b, a)) && !OTHER.has(k + " " + it.id)) add(k, it.id);
  }
  for (const [k, id] of diwanPrints(JSON.parse(readFileSync(P + "catalog.json", "utf8")).works, diwans)) add(k, id);
  return map;
}

/** Printed diwans whose title names their poet otherwise, looked at one by one: «ديوان أشعر الهاشميين» is al-Sharif al-Radi's. */
const NAMED = new Set(["hdhkitbdwnashr00alib", "princeton_aco000200", "AAlexandrina-160770", "auc_aco001138", "AAlexandrina-052400", "AAlexandrina-028153", "bsb10210789", "bsb11542948", "AAlexandrina-046857", "AAlexandrina-153200", "AAlexandrina-094256", "columbia_aco003528", "AAlexandrina-149309", "AAlexandrina-161474"]);
/** Titles that are not the poet's whole diwan: what he chose from others, one poem, a selection, several poets in one volume. */
const NOT_WHOLE = /حماس|قصيد|قصائد|دواوين|مختار|نخب|نبذ|نتف|العمدة|وديوان|ديوان .*ديوان|بديعي/;
const small = new Set("ابو ابي ابن بن ذو ذي عبد الله الدين محمد احمد علي".split(" ").map(matchKey));
/** Each printed diwan and the typed diwan of the same poet. The catalogue has one name for a poet however his print's library wrote it. */
export function diwanPrints(works: { id: string; kind: string; title: string; author: string }[], diwans: Record<string, string>): [string, string][] {
  const typed = new Map<string, string>(), out: [string, string][] = [];
  for (const w of works) if (w.kind === "diwan" && /^ديوان/.test(w.title)) { const k = w.id.split(".")[0]; if (k in diwans && !typed.has(w.author)) typed.set(w.author, k); }
  for (const w of works) {
    const k = w.kind === "scan" ? typed.get(w.author) : undefined; if (!k || NOT_WHOLE.test(w.title)) continue;
    const t = ` ${fold(w.title)} `, names = fold(w.author).split(" ").filter((x) => x.length > 2 && !small.has(x));
    if (NAMED.has(w.id) || (/^\W*ديوان\W*$/.test(w.title.replace(/[ء-ي]+/g, (x) => (x === "ديوان" ? x : "x"))) && w.author !== "أبو تمام") || (/ (ديوان|شعر) /.test(t) && names.some((n) => t.includes(n)))) out.push([k, w.id]);
  }
  return out;
}

if (import.meta.main) {
  const map = scanWorks();
  writeFileSync("data/scans/works.json", JSON.stringify({ about: "Scanned prints of works the site holds as text (tools/scan-works.ts).", works: map }, null, 1) + "\n");
  console.log(Object.keys(map).length, "works with a scanned print:", Object.entries(map).map(([k, v]) => k.split(".").pop() + "=" + v.length).join(" "));
}
