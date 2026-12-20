// Typed prints and manuscripts as sources (PLAN-sources ideas 2 and 3, and step 3 «the printed diwans in our scans as
// they get typed»): once two owners typed a page the same way («كتابة الصفحة»), the page is settled. When most of a
// scanned print's or a manuscript's pages are settled, its text joins the work's other versions in tools/agreement.ts,
// as one more source with its page numbers.
//
//   node tools/typed-sources.ts    reads the settled pages from D1 for every print of a work the site holds
//                                  (data/scans/works.json) and every manuscript (data/manuscripts/list.json), and writes
//                                  data/cache/typed/<item>.txt (OpenITI-like: verses as «sadr %~% ajuz»; a PageV01P<n>
//                                  mark before image n, so its words are placed on page n+1, images counted from 1) and data/cache/typed/index.json { <work>: [{ item, label, … }] }
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const TYPED = "data/cache/typed";
/** Share of an item's pages that must be settled before it counts: a half-typed print would look like a print that lacks most of the text. */
export const MIN_SETTLED = 0.9;

export type Typed = { item: string; label: string; lineage: string; kind: "print" | "manuscript"; pages: number; settled: number };

/** The typed sources of a work, for tools/agreement.ts (empty until tools/typed-sources.ts has found any). */
export function typedFor(work: string): (Typed & { file: string })[] {
  if (!existsSync(`${TYPED}/index.json`)) return [];
  const all = JSON.parse(readFileSync(`${TYPED}/index.json`, "utf8")) as Record<string, Typed[]>;
  return (all[work] ?? []).filter((t) => t.settled / t.pages >= MIN_SETTLED && existsSync(`${TYPED}/${t.item}.txt`)).map((t) => ({ ...t, file: `${TYPED}/${t.item}.txt` }));
}

/** A settled page's text, as an OpenITI file writes it. */
export function pageText(r: any) {
  if (r.blank) return "";
  return [...(r.verses ?? []).map((v: any) => `# ${v.sadr} %~% ${v.ajuz ?? ""}`), ...(r.prose ?? []).map((p: string) => `# ${p}`)].join("\n");
}

export function query(sql: string): any[] {
  const env = { ...process.env }; delete env.CLOUDFLARE_API_TOKEN;
  const npx = process.platform === "win32" ? [process.execPath, join(dirname(process.execPath), "node_modules", "npm", "bin", "npx-cli.js")] : ["npx"];
  const out = execFileSync(npx[0], [...npx.slice(1), "-y", "wrangler@4", "d1", "execute", "dhad", "--remote", "--json", "--command", sql],
    { cwd: new URL("../apps/api/", import.meta.url), env, encoding: "utf8", maxBuffer: 1 << 28 });
  return JSON.parse(out.slice(out.indexOf("[")))[0]?.results ?? [];
}

if (process.argv[1]?.endsWith("typed-sources.ts")) {
  const works = JSON.parse(readFileSync("data/scans/works.json", "utf8")).works as Record<string, string[]>;
  const items = new Map<string, any>((JSON.parse(readFileSync("data/scans/items.json", "utf8")).items as any[]).map((x) => [x.id, x]));
  const mss = JSON.parse(readFileSync("data/manuscripts/list.json", "utf8")).items as any[];
  // Work ids as the version files name them (the meter, citation and dictionary task files).
  const ids = [...new Set(readdirSync("data/openiti").map((f) => f.split(".").slice(0, 3).join(".")).filter((f) => /^\d{4}/.test(f)))];
  const todo: { work: string; item: string; label: string; kind: "print" | "manuscript" }[] = [];
  for (const [key, list] of Object.entries(works)) {
    const work = ids.find((w) => w.startsWith(key + "."));
    if (!work) continue;
    for (const item of list) { const it = items.get(item); todo.push({ work, item, kind: "print", label: `${it?.title ?? item}${it?.year ? "، طبعة " + it.year : ""} (ممسوحة ضوئياً، كتبها الوكلاء)` }); }
  }
  for (const m of mss) todo.push({ work: m.work, item: m.id, kind: "manuscript", label: `مخطوطة ${m.library}، ${m.shelfmark} (${m.copied})` });
  mkdirSync(TYPED, { recursive: true });
  const index: Record<string, Typed[]> = {};
  for (const t of todo) {
    // Each page's settled text: a submission whose letters another owner typed the same way.
    const rows = query(`SELECT t.id, (SELECT s.result FROM submissions s WHERE s.task_id = t.id AND s.verdict = 'ACCEPTED' ORDER BY s.id LIMIT 1) AS result, t.status
      FROM tasks t WHERE t.id >= 'scan/${t.item}/' AND t.id < 'scan/${t.item}0' AND +t.section = 'scan' ORDER BY t.id`);
    const settled = rows.filter((r) => r.status === "done" && r.result);
    (index[t.work] ??= []).push({ item: t.item, label: t.label, lineage: t.item, kind: t.kind, pages: rows.length, settled: settled.length });
    if (settled.length) writeFileSync(`${TYPED}/${t.item}.txt`, settled.map((r) => `PageV01P${String(Number(r.id.split("/n").pop())).padStart(3, "0")}\n` + pageText(JSON.parse(r.result)) + "\n").join(""));
    console.log(t.work, t.item, `${settled.length}/${rows.length} pages settled`);
  }
  writeFileSync(`${TYPED}/index.json`, JSON.stringify(index, null, 1) + "\n");
}
