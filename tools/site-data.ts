// The lists the site's pages are drawn from, made small from the data files: node tools/site-data.ts
//   apps/site/public/data/site/works.json   every work of the catalogue, one short row each, with its address
//   apps/site/public/data/site/extra.json   counts, names and short lists the pages show
//   apps/site/public/data/site/former.json  an author's former name → the name now used (data/openiti/former-names.json)
//   data/site-slugs.json                    the address of every work. Only added to: an address once given stays.
// Run it after tools/catalog.ts. tools/test/site-data.test.ts says when the two no longer match.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), pub = path.join(root, "apps/site/public/data");
const read = (f: string) => JSON.parse(fs.readFileSync(path.join(pub, f), "utf8"));
const works = read("catalog.json").works as any[], halls = read("halls.json").halls as any[];
const bare = (s: string) => String(s).replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)).replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();

/** «0354Mutanabbi.Diwan.JK007610» → «mutanabbi-diwan»: OpenITI writes ع as c, which an address does without. */
export const slugOf = (id: string) => {
  const m = /^(?:citation\/)?(?:\d{4}|Ws)([^.]+)\.([^.]+)\./.exec(id); // «Ws»: a magazine of Wikisource, which has no author's year
  if (!m) return id.replace(/^(proverb|bio)\//, "");
  const k = (s: string) => s.replace(/C([a-z])/g, (_, x) => x.toUpperCase()).replace(/c/g, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  return k(m[1]) + "-" + k(m[2]);
};

/** The printed editions of each typed work, with those of data/scans/works.json added: a diwan is keyed there by its poet, a book by its author and title. */
export const withPrints = (works: any[], prints: Record<string, [string, number][]>, map: Record<string, string[]> = JSON.parse(fs.readFileSync(path.join(root, "data/scans/works.json"), "utf8")).works) => {
  const at = new Map(works.map((w) => [w.id, w])), seen = new Set<string>(), out = { ...prints };
  for (const w of works) {
    const p = w.id.replace(/^citation\//, "").split("."), k = w.kind === "diwan" ? (/^ديوان/.test(w.title) ? p[0] : "") : w.kind === "scan" ? "" : p.slice(0, 2).join("."); if (!map[k] || seen.has(k)) continue; seen.add(k);
    const have = out[w.id] ?? [], more = map[k].filter((x) => at.has(x) && !have.some((y) => y[0] === x)).map((x): [string, number] => [x, at.get(x).printed ?? 0]);
    if (more.length) out[w.id] = [...have, ...more].sort((a, b) => (a[1] || 9999) - (b[1] || 9999));
  }
  return out;
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const slugFile = path.join(root, "data/site-slugs.json"), slugs: Record<string, string> = fs.existsSync(slugFile) ? JSON.parse(fs.readFileSync(slugFile, "utf8")) : {};
  const taken = new Set(works.filter((w) => slugs[w.id]).map((w) => w.kind + "/" + slugs[w.id])); // an address begins with the kind, so two kinds may share a name
  for (const w of works) if (!slugs[w.id]) {
    let s = slugOf(w.id);
    if (w.kind !== "scan" && taken.has(w.kind + "/" + s)) s += "-" + w.id.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "");
    if (taken.has(w.kind + "/" + s)) throw new Error("the address " + s + " is taken: " + w.id);
    taken.add(w.kind + "/" + s); slugs[w.id] = s;
  }
  fs.writeFileSync(slugFile, JSON.stringify(slugs, null, 0).replace(/","/g, '",\n"') + "\n");

  const K = ["scan", "book", "diwan", "dictionary", "hadith", "quran", "proverbs", "narrators"];
  // Newspapers and magazines, thousands of issues, stand by themselves and not among the books on society.
  halls.push({ id: "press", name: "الصحف والمجلات", translated: [], shelves: [] });
  const G = halls.map((h) => h.id), hallOf: Record<string, number> = {};
  halls.forEach((h, i) => h.shelves.forEach((s: any) => (hallOf[s.id] = i)));
  hallOf.periodical = halls.length - 1;
  // What a visitor is likely to look for comes first: famous names and short titles.
  const FAMOUS = /^(المتنبي|الجاحظ|سيبويه|البخاري|الشافعي|الطبري|ابن قتيبة|أبو تمام|البحتري|المعري|أبو العلاء المعري|ابن سينا|ابن حزم|الغزالي|أبو حامد الغزالي|ابن بطوطة|ابن خلدون|ابن منظور|امرؤ القيس|عنترة|زهير|جرير|الفرزدق|ابن جني|الثعالبي|ياقوت|القزويني|أحمد شوقي|ابن كثير|النووي|ابن قيم الجوزية|ابن تيمية|أبو نواس|مسلم بن الحجاج)/;
  const KNOWN = /^(ديوان المتنبي|البخلاء|البيان والتبيين|الحيوان|لسان العرب|صحيح البخاري|صحيح مسلم|القرآن الكريم|المقدمة|عيون الأخبار|العقد الفريد|كتاب الأغاني|الأغاني|الكتاب|دلائل الإعجاز|طوق الحمامة|رحلة ابن بطوطة|رياض الصالحين|الكامل في اللغة والأدب|مجمع الأمثال)$/;
  const weight = works.map((w) => (KNOWN.test(w.title) && w.kind !== "scan" ? 8 : 0) + (FAMOUS.test(w.author) ? 3 : 0) + (w.kind !== "scan" ? 1 : 0) + (w.title.length < 26 ? 0.5 : 0) + (w.author ? 0.2 : 0));
  // Copies of one book: the best of them leads, the others come after the rest.
  const lead = works.map((_, i) => i), same = new Map<string, number[]>();
  works.forEach((w, i) => { const k = bare(w.title) + "|" + (w.died ? Math.ceil(w.died / 100) : 0); same.set(k, [...(same.get(k) ?? []), i]); });
  for (const l of same.values()) if (l.length > 1) { l.sort((a, b) => weight[b] - weight[a]); l.forEach((i, n) => { lead[i] = l[0]; if (n) weight[i] -= 30 + n; }); }
  const rows = works.map((w, i) => [w.id, slugs[w.id] === w.id ? "" : slugs[w.id], w.title, w.author ?? "", w.died ?? 0, K.indexOf(w.kind), hallOf[w.genre] ?? -1, w.size ?? 0, w.printed ?? 0, Math.round(weight[i] * 10) / 10, lead[i] === i ? 0 : lead[i] + 1]);
  if (rows.some((r) => (r[5] as number) < 0)) throw new Error("a kind of work the site does not know");

  const ix = read("indexes.json"), src = read("scan-sources.json"), cites = read("cites.json"), libs: Record<string, number> = {};
  const scans = works.filter((w) => w.kind === "scan");
  for (const w of scans) { const l = src[w.id] ?? "مكتبة الإسكندرية"; libs[l] = (libs[l] ?? 0) + 1; }
  const byId = new Map(works.map((w) => [w.id, w]));
  const scanCovers = JSON.parse(fs.readFileSync(path.join(pub, "../../../../data/scans/covers.json"), "utf8")) as Record<string, [number, number, string]>;
  const extra = {
    halls: halls.map((h) => ({ id: h.id, name: h.name, translated: h.translated })),
    suras: read("suras.json").map((s: any) => [s.name, s.verses]),
    tabaqat: ix.tabaqat,
    verses: works.filter((w) => w.kind === "diwan").reduce((a, w) => a + (w.lines ?? 0), 0),
    letters: Object.fromEntries(ix.dictionaries.map((d: any) => { const n: Record<string, number> = {}; for (const c in d.cells) n[c[0]] = (n[c[0]] ?? 0) + d.cells[c][0]; return [d.id, n]; })),
    roots: Object.fromEntries(ix.dictionaries.map((d: any) => [d.id, d.roots])),
    libs: Object.entries(libs).sort((a, b) => b[1] - a[1]),
    // The scanned editions of a typed work that the site holds: [id, year]; those of data/scans/works.json too (tools/scan-works.ts).
    prints: withPrints(works, Object.fromEntries(Object.entries(read("sources.json") as Record<string, any>).filter(([k, v]) => v.s?.length && byId.has(k)).map(([k, v]) => [k, v.s.map((x: any) => [x[0], Number(String(x[2]).slice(0, 4)) || 0]).sort((a: any, b: any) => a[1] - b[1])]))),
    // What the library says of the copy it typed: «مخطوط», «مطبوع ضمن مجموع…».
    copy: Object.fromEntries(works.filter((w) => w.copy).map((w) => [w.id, w.copy])),
    // The scanned books whose title page is kept as a picture: its width and height. A typed book whose scanned print
    // has one (data/scans/print-covers.json, looked over by eye) shows that print's: its width, height and the print.
    covers: Object.fromEntries([
      ...Object.entries(scanCovers).filter(([k]) => byId.has(k)).map(([k, v]) => [k, [v[0], v[1]]]),
      ...Object.entries(JSON.parse(fs.readFileSync(path.join(pub, "../../../../data/scans/print-covers.json"), "utf8")) as Record<string, string>)
        .filter(([k, s]) => byId.has(k) && byId.has(s) && scanCovers[s]).map(([k, s]) => [k, [scanCovers[s][0], scanCovers[s][1], s]]),
    ]),
    cites: Object.entries(cites as Record<string, number[]>).filter(([k]) => byId.has(k)).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]).slice(0, 12).map(([k, v]) => [k, v[0], v[1]]),
  };
  const out = path.join(pub, "site"); fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "works.json"), JSON.stringify({ K, G, rows }).replace(/\],\[/g, "],\n["));
  fs.writeFileSync(path.join(out, "extra.json"), JSON.stringify(extra, null, 1));
  // Read only when a link names an author the catalogue no longer writes that way; a name now used by nobody is left out.
  const used = new Set(works.map((w) => w.author)), former = JSON.parse(fs.readFileSync(path.join(root, "data/openiti/former-names.json"), "utf8")).names as Record<string, string>;
  fs.writeFileSync(path.join(out, "former.json"), JSON.stringify(Object.fromEntries(Object.entries(former).filter(([o, n]) => used.has(n) && !used.has(o)))).replace(/","/g, '",\n"'));
  // A printing in several volumes and a paper in many issues are one work (tools/catalog.ts groups them the same way): the
  // scans of each, by the id of the first. { id: [paper (1), bundles of a paper's issues (2) or volumes (0), [[id, pages, year or day, number], …]] }
  const sets = new Map<string, any[]>(), parts: Record<string, any> = {};
  for (const it of JSON.parse(fs.readFileSync("data/scans/items.json", "utf8")).items) {
    const paper = it.source === "sim" || !!(it.issue ?? it.date), key = paper ? "paper|" + it.title : [it.title, it.poet ?? it.author ?? "", it.year, it.press].join("|");
    (sets.get(key) ?? sets.set(key, []).get(key)!).push(it);
  }
  for (const [key, l] of sets) if (l.length > 1) {
    const paper = key.startsWith("paper|"), ns = l.map((x) => Number(x.volume)), counted = !paper && ns.every((n) => n > 0) && new Set(ns).size === l.length;
    const row = l.map((x) => [x.id, x.pages, String(x.date ?? x.year), paper ? x.issue ?? 0 : counted ? Number(x.volume) : 0]);
    if (paper) row.sort((a, b) => a[2].slice(0, 4).localeCompare(b[2].slice(0, 4)) || (a[3] && b[3] ? a[3] - b[3] : a[2].localeCompare(b[2])));
    if (counted) row.sort((a, b) => a[3] - b[3]);
    parts[l[0].id] = [paper ? 1 : l[0].paper ? 2 : 0, row];
  }
  fs.writeFileSync(path.join(out, "parts.json"), JSON.stringify(parts).replace(/\]\]\],/g, "]]],\n"));
  console.log(rows.length, "works,", (fs.statSync(path.join(out, "works.json")).size / 1e6).toFixed(2), "MB;", "addresses:", rows.filter((r) => r[5] !== 0).slice(0, 4).concat(rows.filter((r) => /Mutanabbi|Bukhala|Taqrib/.test(String(r[0])))).map((r) => r[1] || r[0]).join(" "), "| libs", extra.libs.length, "| verses", extra.verses);
}
