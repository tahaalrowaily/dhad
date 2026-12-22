// Saves the task rows of a section to a file, a page at a time, reading only (never a whole-table read):
//   node tools/export-rows.ts <section> <out.jsonl> [--per 5000] [--prefix meter/0001]
// Each line: { id, status, price, data_version, waits, payload }. Goes on from the last id in the file when run again.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { readdirSync } from "node:fs";

const [section, out] = process.argv.slice(2), opt = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
if (!section || !out) { console.error("usage: node tools/export-rows.ts <section> <out.jsonl> [--per 5000] [--prefix …]"); process.exit(1); }
const per = Number(opt("--per", "5000")), prefix = opt("--prefix", section + "/"), end = prefix.slice(0, -1) + String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1);
const kept = join(process.env.LOCALAPPDATA ?? "", "npm-cache", "_npx"), js = (existsSync(kept) ? readdirSync(kept) : []).map((d) => join(kept, d, "node_modules", "wrangler", "bin", "wrangler.js")).find(existsSync);
if (!js) throw new Error("wrangler not found: run npx wrangler@4 --version once");
const env = { ...process.env }; delete env.CLOUDFLARE_API_TOKEN;
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
export function rows(sql: string): any[] {
  const text = execFileSync(process.execPath, [js!, "d1", "execute", "dhad", "--remote", "--json", "--command", sql], { cwd: new URL("../apps/api/", import.meta.url), env, maxBuffer: 1 << 29, stdio: ["ignore", "pipe", "ignore"] }).toString();
  return JSON.parse(text.slice(text.indexOf("[")))[0].results;
}
let after = prefix, n = 0;
if (existsSync(out)) { const L = readFileSync(out, "utf8").trimEnd().split("\n"); n = L.length; after = JSON.parse(L[n - 1]).id; }
for (;;) {
  const r = rows(`SELECT id, status, price, data_version, COALESCE(rnd < 0, 0) AS waits, payload FROM tasks WHERE id > ${q(after)} AND id < ${q(end)} ORDER BY id LIMIT ${per}`);
  if (r.length) { appendFileSync(out, r.map((x) => JSON.stringify(x)).join("\n") + "\n"); n += r.length; after = r[r.length - 1].id; }
  console.log(n, after);
  if (r.length < per) break;
}
