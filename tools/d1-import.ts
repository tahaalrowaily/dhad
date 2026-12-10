// Loads big SQL files into the live D1 database without stopping the site:
//   node tools/d1-import.ts <file.sql>… [--per 5000] [--pause 10] [--from <chunk>]
// `wrangler d1 execute --file` runs a file as an import, which holds the database until it ends: a file of 100,000
// task rows held it for minutes, and the API answered 500 meanwhile (2026-12-10). Here each file is cut into chunks
// of --per statements (a statement ends at a line ending in «;», as the task tools write them, one a line) and the
// chunks are imported one by one, --pause seconds apart, so visitors' requests get through between them. The chunk
// number is printed before each one; after a failure, --from <that number> goes on from there (INSERT OR IGNORE and
// INSERT OR REPLACE make a chunk safe to run twice).
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { wrangler } from "./d1.ts";

/** The statements of an SQL text: a statement ends at a line ending in «;»; comment and empty lines are dropped. */
export function statements(sql: string): string[] {
  const out: string[] = [];
  let cur: string[] = [];
  for (const line of sql.replace(/\r\n/g, "\n").split("\n")) {
    if (!cur.length && (!line.trim() || line.trim().startsWith("--"))) continue;
    cur.push(line);
    if (/;\s*$/.test(line)) { out.push(cur.join("\n")); cur = []; }
  }
  if (cur.length && cur.join("").trim()) out.push(cur.join("\n"));
  return out;
}

export function chunks<T>(xs: T[], per: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += per) out.push(xs.slice(i, i + per));
  return out;
}

if (import.meta.main) {
  const opt = (name: string, d: number) => { const i = process.argv.indexOf(name); return i > 0 ? Number(process.argv[i + 1]) : d; };
  const per = opt("--per", 5000), pause = opt("--pause", 10), from = opt("--from", 1);
  const files = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !all[i - 1]?.startsWith("--"));
  if (!files.length) { console.error("usage: node tools/d1-import.ts <file.sql>… [--per 5000] [--pause 10] [--from <chunk>]"); process.exit(1); }
  const all = chunks(files.flatMap((f) => statements(readFileSync(resolve(f), "utf8"))), per);
  const dir = join(tmpdir(), `dhad-d1-import-${process.pid}`);
  mkdirSync(dir, { recursive: true });
  console.error(`${all.reduce((n, c) => n + c.length, 0)} statements in ${all.length} chunks of up to ${per}, ${pause} s apart`);
  try {
    for (let k = from; k <= all.length; k++) {
      const f = join(dir, `chunk-${k}.sql`);
      writeFileSync(f, all[k - 1].join("\n") + "\n");
      console.error(`chunk ${k} of ${all.length}`);
      // Wrangler's import sometimes fails on D1's side («Not currently importing anything», 2026-12-10): the chunk is
      // safe to run again, so it is tried up to three more times, a minute apart.
      for (let tries = 0; ; tries++) {
        try { wrangler(["d1", "execute", "dhad", "--remote", "--yes", "--file", f]); break; }
        catch (e) { if (tries >= 3) throw e; console.error(`chunk ${k} failed; trying again in a minute`); await new Promise((r) => setTimeout(r, 60_000)); }
      }
      rmSync(f);
      if (k < all.length) await new Promise((r) => setTimeout(r, pause * 1000));
    }
  } catch (e) {
    console.error("stopped; go on with --from the chunk printed last");
    throw e;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
