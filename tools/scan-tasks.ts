// The scanned books of data/scans/items.json for the database: one row a book (scan_items), with the record its page
// tasks are worked out from. A page gets a row of its own only when an agent takes it (apps/api/src/pages.ts).
//   node tools/scan-tasks.ts --out <dir> [--since <older items.json>]   → <dir>/scan-items.sql
//   node tools/scan-tasks.ts --out <dir> --drop-rows                    → <dir>/drop-rows-NN.sql too
// Safe to run again: a book on the site keeps its place and its printed title. With --since, only the books not in the
// older list get SQL. --drop-rows writes what takes away the rows of pages nobody has touched, from the time every page
// had one: a page with any work, lease, note or report keeps its row.
// It also writes apps/site/public/data/scans.json (each item's title), which the site's task links read, and
// apps/site/public/data/scan-sources.json (the library that scanned each book not scanned by the Bibliotheca
// Alexandrina), which the scan pages name.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { scanTask } from "../packages/core/src/index.ts";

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
  bonn: "مكتبة جامعة بون", bsb: "مكتبة ولاية بافاريا في ميونخ", auc: "مكتبة الجامعة الأمريكية بالقاهرة",
  // Prints that readers uploaded to archive.org themselves (data/scans/added.json).
  archive: "أرشيف الإنترنت",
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
  const record = ({ id, ia, sub, full, leaves, title, poet, author, year, manuscript }: any) => JSON.stringify({ id, ia, sub, full, leaves, title, poet, author: author || undefined, year, manuscript });
  writeFileSync(`${out}/scan-items.sql`, items.map((x) =>
    `INSERT INTO scan_items (id, title, author, year, press, pages, died, task, rnd) VALUES (${q(x.id)}, ${q(x.title)}, ${q(x.poet ?? x.author)}, ${q(x.year)}, ${q(x.press)}, ${Number(x.pages)}, ${Number(x.died) || "NULL"}, ${q(record(x))}, abs(random() % 1000000000) / 1000000000.0) ` +
    "ON CONFLICT(id) DO UPDATE SET title = excluded.title, author = excluded.author, year = excluded.year, press = excluded.press, pages = excluded.pages, died = excluded.died, task = excluded.task, rnd = COALESCE(rnd, excluded.rnd);").join("\n") + "\n");
  if (process.argv.includes("--drop-rows")) {
    // Only books that have their record, only open pages, and only those no other table names.
    const TOUCH = ["submissions", "leases", "notes", "audits", "disputes", "checker_reports", "source_issues", "slips"];
    const drop = items.map((x) => `DELETE FROM tasks WHERE id >= 'scan/${x.id}/' AND id < 'scan/${x.id}0' AND +section = 'scan' AND +status = 'open' AND EXISTS (SELECT 1 FROM scan_items i WHERE i.id = ${q(x.id)} AND i.task IS NOT NULL) AND ` +
      TOUCH.map((t) => `NOT EXISTS (SELECT 1 FROM ${t} x WHERE x.task_id = tasks.id)`).join(" AND ") + ";");
    for (let i = 0, n = 1; i < drop.length; i += 1000, n++) writeFileSync(`${out}/drop-rows-${String(n).padStart(2, "0")}.sql`, drop.slice(i, i + 1000).join("\n") + "\n");
  }
  console.error(`${items.length} books, ${items.reduce((s, x) => s + x.pages, 0)} pages`);
}
