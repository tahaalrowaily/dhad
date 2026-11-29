// Moves task texts out of the database into pack files published as GitHub release files
// (packages/core/src/texts.ts says how a task points at them).
//
// New content, before seeding:
//   node tools/pack-texts.ts --tasks <tasks.json>... --release texts-2 --out <dir>
//     → <dir>/texts-NNNN.jsonl (new packs), <dir>/<name>.sql for each input (its tasks with slim payloads
//       and their indexes), <dir>/packs.sql, <dir>/packs.json
//   gh release create texts-2 <dir>/texts-*.jsonl     then run packs.sql and the .sql files on D1
//
// The live database, once (2026-11-29):
//   wrangler d1 export dhad --remote --table tasks --output tasks.sql
//   node tools/pack-texts.ts --export tasks.sql --release texts-1 --out <dir>   → also <dir>/tasks-slim-NN.sql
//
// Equal values are stored once (the same poem is in six sections). data/cache/texts-index.json remembers
// what earlier runs stored; without it values are simply stored again.

import { createReadStream, readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { createInterface } from "node:readline";
import { join, basename } from "node:path";
import { slimTask, packName, PACK_BYTES, type TextRef } from "../packages/core/src/texts.ts";
import { seedSql } from "../apps/api/scripts/seed.ts";

export const REPO = "tahaalrowaily/dhad";
export const releaseUrl = (tag: string, pack: number) => `https://github.com/${REPO}/releases/download/${tag}/${packName(pack)}`;
const INDEX = "data/cache/texts-index.json";

/** Writes values into packs, each distinct value once. */
export class Packer {
  index: Record<string, string>;
  packs: { id: number; bytes: number; hash: ReturnType<typeof createHash>; chunks: Buffer[] }[] = [];
  next: number;
  dir: string;
  constructor(dir: string, first: number, index: Record<string, string> = {}) { this.dir = dir; this.next = first; this.index = index; }
  put = (json: string): TextRef => {
    const key = createHash("sha1").update(json).digest("base64");
    const old = this.index[key];
    if (old) { const [pack, start, length] = old.split(":").map(Number); return { pack, start, length }; }
    const data = Buffer.from(json + "\n", "utf8");
    let cur = this.packs.at(-1);
    if (!cur || cur.bytes + data.length > PACK_BYTES && cur.bytes > 0) {
      this.flush();
      cur = { id: this.next++, bytes: 0, hash: createHash("sha256"), chunks: [] };
      this.packs.push(cur);
    }
    const ref = { pack: cur.id, start: cur.bytes, length: data.length - 1 };
    cur.chunks.push(data);
    cur.hash.update(data); cur.bytes += data.length;
    this.index[key] = `${ref.pack}:${ref.start}:${ref.length}`;
    return ref;
  };
  /** Writes the pack being filled. */
  flush() { const c = this.packs.at(-1); if (c?.chunks.length) { writeFileSync(join(this.dir, packName(c.id)), Buffer.concat(c.chunks)); c.chunks = []; } }
  manifest(tag: string) {
    this.flush();
    return this.packs.map((p) => ({ id: p.id, url: releaseUrl(tag, p.id), bytes: p.bytes, sha256: p.hash.digest("hex") }));
  }
}

/** The values of one `INSERT INTO … VALUES(…);` line of a D1 export: strings, numbers and NULL. */
export function exportValues(line: string): (string | number | null)[] {
  const at = line.indexOf("VALUES(");
  if (at < 0) throw new Error("not an INSERT line");
  const out: (string | number | null)[] = [];
  let i = at + 7;
  while (i < line.length) {
    const c = line[i];
    if (c === "'") {
      let s = "", j = i + 1;
      for (;;) {
        const q = line.indexOf("'", j);
        if (q < 0) throw new Error("unclosed string");
        s += line.slice(j, q);
        if (line[q + 1] === "'") { s += "'"; j = q + 2; } else { j = q + 1; break; }
      }
      out.push(s); i = j;
    } else if (line.startsWith("NULL", i)) { out.push(null); i += 4; }
    else { const m = /^-?\d+(\.\d+)?/.exec(line.slice(i, i + 40)); if (!m) throw new Error(`bad value at ${i}`); out.push(Number(m[0])); i += m[0].length; }
    if (line[i] === ",") i++;
    else if (line[i] === ")") break;
  }
  return out;
}

const q = (v: unknown) => v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
export const packsSql = (packs: { id: number; url: string; bytes: number; sha256: string }[]) =>
  packs.map((p) => `INSERT OR IGNORE INTO packs (id, url, bytes, sha256) VALUES (${p.id}, ${q(p.url)}, ${p.bytes}, ${q(p.sha256)});`).join("\n");

function firstFree(dir: string, index: Record<string, string>) {
  let n = 1;
  for (const r of Object.values(index)) n = Math.max(n, Number(r.split(":")[0]) + 1);
  for (const f of existsSync(dir) ? readdirSync(dir) : []) { const m = /^texts-(\d+)\.jsonl$/.exec(f); if (m) n = Math.max(n, +m[1] + 1); }
  return n;
}

async function main() {
  const args = process.argv.slice(2), arg = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
  const out = arg("--out"), tag = arg("--release");
  if (!out || !tag) { console.error("usage: see the top of tools/pack-texts.ts"); process.exit(1); }
  mkdirSync(out, { recursive: true });
  const index = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, "utf8")) : {};
  const packer = new Packer(out, Number(arg("--first") ?? firstFree(out, index)), index);
  let tasks = 0, before = 0, after = 0;

  const exportFile = arg("--export");
  if (exportFile) {
    // A copy of the tasks table with slim payloads; the swap (apps/api/migrations/0014_packs.sql notes) is separate.
    let file = 0, size = 0, buf: string[] = [];
    const flush = () => { if (buf.length) writeFileSync(join(out, `tasks-slim-${String(++file).padStart(2, "0")}.sql`), buf.join("\n") + "\n"); buf = []; size = 0; };
    for await (const line of createInterface({ input: createReadStream(exportFile, "utf8"), crlfDelay: Infinity })) {
      if (!line.startsWith("INSERT")) continue;
      const [id, section, payload, price, status, known, version, created] = exportValues(line);
      const slim = JSON.stringify(slimTask(JSON.parse(payload as string), packer.put));
      before += (payload as string).length; after += slim.length; tasks++;
      const sql = `INSERT INTO tasks_new (id, section, payload, price, status, known_answer, data_version, created_at) VALUES (${[id, section, slim, price, status, known, version, created].map(q).join(", ")});`;
      buf.push(sql); size += sql.length;
      if (size > 20_000_000) flush();
    }
    flush();
  }
  for (let i = 0; i < args.length; i++) if (args[i] === "--tasks") {
    // Every file after --tasks until the next option.
    for (let j = i + 1; j < args.length && !args[j].startsWith("--"); j++) {
      const d = JSON.parse(readFileSync(args[j], "utf8")), payloads = new Map<string, string>();
      for (const t of d.tasks ?? []) {
        const { price, ...rest } = t, slim = JSON.stringify(slimTask(rest, packer.put));
        before += JSON.stringify(rest).length; after += slim.length; tasks++;
        payloads.set(t.id, slim);
      }
      // The tasks with slim payloads; their dictionary and evidence indexes come from the full tasks.
      writeFileSync(join(out, basename(args[j]).replace(/\.json$/, "") + ".sql"), seedSql(d, payloads));
    }
  }
  const packs = packer.manifest(tag);
  writeFileSync(join(out, "packs.json"), JSON.stringify(packs, null, 1) + "\n");
  writeFileSync(join(out, "packs.sql"), packsSql(packs) + "\n");
  mkdirSync("data/cache", { recursive: true });
  writeFileSync(INDEX, JSON.stringify(packer.index));
  const mb = (n: number) => (n / 1e6).toFixed(0) + "M chars";
  console.error(`${tasks} tasks: payloads ${mb(before)} → ${mb(after)} in the database; ${packs.length} packs, ${(packs.reduce((a, p) => a + p.bytes, 0) / 1e6).toFixed(0)} MB`);
}

if (import.meta.main) main().catch((e) => { console.error(e); process.exit(1); });
