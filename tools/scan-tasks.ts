// One transcription task per page of each scanned item in data/scans/items.json (pages are numbered from 0,
// as archive.org numbers them), as SQL for D1 in files of 100,000 pages, and the books themselves (scan_items):
//   node tools/scan-tasks.ts --out <dir> [--since <older items.json>]   → <dir>/scan-items.sql, <dir>/scans-NN.sql
// Pages already on the site are left as they are (INSERT OR IGNORE); with --since, only the books not in the older
// list get SQL (load it with tools/d1-import.ts, in chunks). It also writes apps/site/public/data/scans.json (each item's title), which the site's task links
// read, and apps/site/public/data/scan-sources.json (the library that scanned each book not scanned by the
// Bibliotheca Alexandrina), which the scan pages name.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAco, isBonn, scanTask } from "../packages/core/src/index.ts";

/** The libraries that scanned the prints, as the scan pages name them (tools/scan-harvest.ts libraryOf). */
export const LIBRARY_NAMES: Record<string, string> = {
  toronto: "مكتبة جامعة تورنتو", mcgill: "مكتبة جامعة ماكغيل", columbia: "مكتبة جامعة كولومبيا", princeton: "مكتبة جامعة برنستون",
  bulac: "مكتبة اللغات والحضارات (BULAC) في باريس", wellcome: "مكتبة ولكم في لندن", european: "مكتبة أوروبية", bethmardutho: "معهد بيت مردوثو",
  OhioStateUniversityLibrary: "مكتبة جامعة ولاية أوهايو", duke_libraries: "مكتبة جامعة ديوك", brigham_young_university: "مكتبة جامعة بريغهام يونغ",
  library_of_congress: "مكتبة الكونغرس", "university_of_illinois_urbana-champaign": "مكتبة جامعة إلينوي", uclalibrarypreservation: "مكتبة جامعة كاليفورنيا في لوس أنجلوس",
  getty: "معهد غيتي للأبحاث", cdl: "المكتبة الرقمية لجامعة كاليفورنيا", dli: "المكتبة الرقمية الهندية", sim: "مجموعة الدوريات المصوّرة على الميكروفيلم",
  // Arabic Collections Online (NYU): the library that scanned each volume.
  aco_aub: "مكتبة الجامعة الأمريكية في بيروت", aco_columbia: "مكتبة جامعة كولومبيا", aco_princeton: "مكتبة جامعة برنستون", aco_auc: "مكتبة الجامعة الأمريكية بالقاهرة",
  aco_nyu: "مكتبة جامعة نيويورك", aco_cornell: "مكتبة جامعة كورنيل", aco_uae: "الأرشيف الوطني الإماراتي", aco: "المجموعات العربية على الإنترنت",
  bonn: "مكتبة جامعة بون",
};

export function scanTasks(file = "data/scans/items.json") {
  const { items } = JSON.parse(readFileSync(file, "utf8"));
  return (items as any[]).flatMap((it) => Array.from({ length: it.pages }, (_, n) => scanTask(it, n)));
}

if (import.meta.main) {
  const i = process.argv.indexOf("--out"), out = i > 0 ? process.argv[i + 1] : "";
  if (!out) { console.error("usage: node tools/scan-tasks.ts --out <dir> [--since <older items.json>]"); process.exit(1); }
  mkdirSync(out, { recursive: true });
  const all = (JSON.parse(readFileSync("data/scans/items.json", "utf8")) as { items: any[] }).items;
  const si = process.argv.indexOf("--since");
  const old = new Set(si > 0 ? (JSON.parse(readFileSync(process.argv[si + 1], "utf8")).items as any[]).map((x) => x.id) : []);
  const items = all.filter((x) => !old.has(x.id));
  const q = (v: unknown) => (v == null || v === "" ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
  writeFileSync("apps/site/public/data/scans.json", JSON.stringify(Object.fromEntries(all.map((x) => [x.id, x.title]))) + "\n");
  writeFileSync("apps/site/public/data/scan-sources.json", JSON.stringify(Object.fromEntries(all.filter((x) => x.source && x.source !== "bibalex")
    .map((x) => [x.id, LIBRARY_NAMES[x.source] ?? "مكتبة أمريكية"]))) + "\n");
  writeFileSync(`${out}/scan-items.sql`, items.map((x) =>
    `INSERT OR REPLACE INTO scan_items (id, title, author, year, press, pages, died) VALUES (${q(x.id)}, ${q(x.title)}, ${q(x.poet ?? x.author)}, ${q(x.year)}, ${q(x.press)}, ${Number(x.pages)}, ${Number(x.died) || "NULL"});`).join("\n") + "\n");
  const PER = 100_000;
  let lines: string[] = [], file = 0, total = 0;
  const flush = () => { if (!lines.length) return; writeFileSync(`${out}/scans-${String(++file).padStart(2, "0")}.sql`, lines.join("\n") + "\n"); lines = []; };
  for (const it of items) for (let n = 0; n < it.pages; n++) {
    const { price, ...t } = scanTask(it, n);
    lines.push(`INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (${q(t.id)}, 'scan', ${q(JSON.stringify(t))}, ${price}, '${isAco(it.id) ? "ACO IIIF manifests" : isBonn(it.id) ? "Bonn METS records" : "archive.org page lists"}');`);
    total++;
    if (lines.length >= PER) flush();
  }
  flush();
  console.error(`${items.length} books, ${total} pages in ${file} files`);
}
