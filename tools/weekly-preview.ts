// Renders one owner's weekly email from the live database, to look at before it is sent:
//   node tools/weekly-preview.ts <handle> [out.html]
// Reads D1 through wrangler (signed in by OAuth), sends nothing.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { weekOf, render, type Target } from "../apps/api/src/weekly.ts";

const handle = process.argv[2] ?? "tahaalrowaily";
const out = process.argv[3] ?? "weekly-preview.html";
const lit = (v: unknown) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
function run(sql: string, args: unknown[]) {
  let i = 0;
  const q = sql.replace(/\?/g, () => lit(args[i++]));
  const env = { ...process.env }; delete env.CLOUDFLARE_API_TOKEN;
  // Through the shell (npx on Windows needs one): the SQL is one double-quoted word, and holds no double quotes.
  if (q.includes('"')) throw new Error("no double quotes in preview SQL");
  const raw = execFileSync("npx", ["wrangler", "d1", "execute", "dhad", "--remote", "--json", "--command", `"${q}"`, "--config", "apps/api/wrangler.toml"], { env, encoding: "utf8", shell: true, maxBuffer: 64 << 20 });
  return JSON.parse(raw.slice(raw.indexOf("[")))[0].results as any[];
}
const DB = { prepare(sql: string) {
  let args: unknown[] = [];
  const st = { bind(...v: unknown[]) { args = v; return st; }, async first() { return run(sql, args)[0] ?? null; }, async all() { return { results: run(sql, args) }; }, async run() { throw new Error("read only"); } };
  return st;
} };
// The shared targets, as in apps/api/src/index.ts TARGETS.
const targets: Target[] = [
  { id: "abutalib", title: "وزن ديوان أبي طالب وتشكيله", prefix: "meter/0001AbuTalibCabdManaf.Diwan.JK007501/" },
  { id: "mutanabbi", title: "وزن ديوان المتنبي وتشكيله", prefix: "meter/0354Mutanabbi.Diwan.JK007610/" },
  { id: "bukhari-isnad", title: "تقطيع أسانيد صحيح البخاري", prefix: "isnad/hadith/bukhari/" },
  { id: "quran-irab", title: "إعراب القرآن الكريم", prefix: "irab/quran/" },
];
const w = await weekOf({ DB, SITE_URL: "https://dhadproject.org" } as any, handle, targets);
if (!w) { console.log(`${handle}: no work this week, so no email`); process.exit(0); }
const m = render(w, { site: "https://dhadproject.org", stop: "https://dhadproject.org/api/email/off?k=preview" });
writeFileSync(out, m.html);
writeFileSync(out.replace(/\.html$/, ".txt"), m.subject + "\n\n" + m.text);
console.log(m.subject); console.log(JSON.stringify({ ...w, sections: w.sections.length }, null, 1));
