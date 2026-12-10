// «تشكيل المطبوع» (PLAN-sources idea 2): many old printed diwans in our scans are fully vowelled. Once two owners
// typed a page's vowels the same way («نقل التشكيل», harakat tasks), its verses are lined up here with the diwan's
// lines as the site holds them, letters for letters. A poem line then shows the print's vowels beside the agents'.
//
// For each diwan with a scanned print (data/scans/works.json), reads the agreed harakat pages from D1 and writes
//   apps/site/public/data/printvowels/<work>.json  { work, prints: { <item>: title }, lines: { "<poem>#<n>": [{ item, page, sadr, ajuz }] } }
//   apps/site/public/data/printvowels/index.json   { <work>: lines found }
//
//   node tools/print-vowels.ts
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { matchKey, stripMarks } from "../packages/core/src/index.ts";

const OUT = "apps/site/public/data/printvowels";

/** A read-only query on the live D1, its rows as JSON. */
function query(sql: string): any[] {
  const env = { ...process.env }; delete env.CLOUDFLARE_API_TOKEN;
  const npx = process.platform === "win32" ? [process.execPath, join(dirname(process.execPath), "node_modules", "npm", "bin", "npx-cli.js")] : ["npx"];
  const out = execFileSync(npx[0], [...npx.slice(1), "-y", "wrangler@4", "d1", "execute", "dhad", "--remote", "--json", "--command", sql],
    { cwd: new URL("../apps/api/", import.meta.url), env, encoding: "utf8", maxBuffer: 1 << 28 });
  return JSON.parse(out.slice(out.indexOf("[")))[0]?.results ?? [];
}

/** The letters of a half-line, as the lines are matched: no marks, hamza forms and spellings folded. */
export const lineKey = (s: string) => matchKey(stripMarks(String(s ?? "")));

type Verse = { sadr: string; ajuz?: string };
type Line = { poem: string; n: number; sadr: string; ajuz: string };

/** The print's verses against the diwan's lines: both halves equal, else the first half alone when it is unique. */
export function align(verses: (Verse & { item: string; page: string })[], lines: Line[]) {
  const both = new Map<string, Line[]>(), first = new Map<string, Line[]>();
  const add = (m: Map<string, Line[]>, k: string, l: Line) => m.set(k, [...(m.get(k) ?? []), l]);
  for (const l of lines) { add(both, lineKey(l.sadr) + "|" + lineKey(l.ajuz), l); add(first, lineKey(l.sadr), l); }
  const out: Record<string, { item: string; page: string; sadr: string; ajuz: string }[]> = {};
  for (const v of verses) {
    if (!lineKey(v.sadr)) continue;
    let hit = both.get(lineKey(v.sadr) + "|" + lineKey(v.ajuz ?? ""));
    if (!hit) { const f = first.get(lineKey(v.sadr)); if (f?.length === 1 && lineKey(v.sadr).split(" ").length >= 3) hit = f; }
    for (const l of hit ?? []) (out[`${l.poem}#${l.n}`] ??= []).push({ item: v.item, page: v.page, sadr: v.sadr, ajuz: v.ajuz ?? "" });
  }
  return out;
}

if (process.argv[1]?.endsWith("print-vowels.ts")) {
  const works = JSON.parse(readFileSync("data/scans/works.json", "utf8")).works as Record<string, string[]>;
  const items = new Map<string, string>((JSON.parse(readFileSync("data/scans/items.json", "utf8")).items as any[]).map((x) => [x.id, x.title]));
  const meter = readdirSync("data/openiti").filter((f) => f.endsWith(".meter-tasks.json"));
  mkdirSync(OUT, { recursive: true });
  const index: Record<string, number> = {};
  for (const [key, scans] of Object.entries(works)) {
    const file = meter.find((f) => f.startsWith(key + "."));
    if (!file) continue;
    const verses: (Verse & { item: string; page: string })[] = [];
    for (const item of scans) {
      // Pages two owners vowelled the same way: one of their submissions, as typed.
      const rows = query(`SELECT s.task_id, s.result FROM submissions s WHERE s.task_id >= 'harakat/scan/${item}/' AND s.task_id < 'harakat/scan/${item}0' AND s.verdict = 'ACCEPTED'
        AND json_extract(s.output, '$.key') != 'plain' AND (SELECT COUNT(DISTINCT o.owner) FROM submissions o WHERE o.task_id = s.task_id AND o.verdict = 'ACCEPTED' AND json_extract(o.output, '$.key') = json_extract(s.output, '$.key')) >= 2
        GROUP BY s.task_id`);
      for (const r of rows) for (const v of JSON.parse(r.result).verses ?? []) verses.push({ ...v, item, page: r.task_id.slice("harakat/".length) });
    }
    const work = file.replace(/\.meter-tasks\.json$/, "");
    if (!verses.length) { console.log(work, "no vowelled page agreed yet"); continue; }
    const tasks = JSON.parse(readFileSync(`data/openiti/${file}`, "utf8")).tasks as any[];
    const lines: Line[] = tasks.flatMap((t) => t.lines.map((l: any) => ({ poem: t.id.replace(/-c\d+$/, ""), n: l.n, sadr: l.sadr, ajuz: l.ajuz })));
    const found = align(verses, lines);
    index[work] = Object.keys(found).length;
    writeFileSync(`${OUT}/${work}.json`, JSON.stringify({ work, prints: Object.fromEntries(scans.map((i) => [i, items.get(i) ?? i])), lines: found }) + "\n");
    console.log(work, verses.length, "verses typed,", index[work], "lines found");
  }
  writeFileSync(`${OUT}/index.json`, JSON.stringify(index) + "\n");
  console.log(`${OUT}/index.json`, Object.keys(index).length, "diwans");
}
