// Covers for the books that had none: title pages of old printed copies (before 1931) from the Internet Archive, matched
// by title and author, and the title pages of the scanned Arabic books from their own scans.
//
//   node tools/covers-pack.ts --work <dir> --out <dir> --release covers-1 --first 800001 [--max 5000] [--picked final.jsonl]
//     → <out>/<release>/shelf-NNNNNN.bin (upload them to that release), packs.sql, covers.sql (run on D1, in that order),
//       and data/scans/covers.json with the scanned books' covers added (then node tools/site-data.ts, and deploy the API)
//
// --picked names a list in <work> already looked over (id, ia, w, hh, img: the file), instead of done.jsonl. A picture
// from Project Gutenberg has "gutenberg" for its source. covers.sql holds many books in a statement, each under 8,000
// letters, what one wrangler command takes on Windows: node tools/covers-pack.ts --run covers.sql sends them one by one.
//
// <work> is what the finder keeps: done.jsonl (a line a book, with what its picture is like), img/<id>.jpg, and
// packed.txt (the ids already packed, which this tool adds to). Covers have pack numbers of their own, from 800001, so
// they never meet those of the texts. They are packed in the list's order, the best known books first, so the covers
// of one page of the shelf lie in one pack.
//
// Undo: UPDATE shelf SET meta = json_remove(meta, '$.cover', '$.cv', '$.cover_from') WHERE json_extract(meta, '$.cover_from') IS NOT NULL;

import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Bytes } from "./shelf-many.ts";
import { packsSql } from "./pack-texts.ts";
import { d1 } from "./d1.ts";

interface Found { id: string; ok: number; ia: string; w: number; hh: number; ink: number; wide: number; tall: number; sat: number }
/** A scanned book's own leaves are taken only when plainly a title page: not a shelf number, a note, a list or a page of text.
 *  The scans of the Bibliotheca Alexandrina do not say which leaf is the title, and half of what is found is not. */
export const fit = (x: Found) => x.ok === 1 && !/gut$/.test(x.ia) && !x.id.startsWith("scan-AAlexandrina") && (x.id.startsWith("scan-") ? x.tall >= 0.62 && x.wide <= 0.17 && x.ink >= 0.015 && x.ink <= 0.16 : x.ink >= 0.012);

if (import.meta.main) {
  const run = process.argv.indexOf("--run");
  if (run > 0) {
    // one statement after another; what is done is kept beside the file, so a stopped run goes on where it was
    const f = process.argv[run + 1], done = f + ".done", L = readFileSync(f, "utf8").split("\n").filter(Boolean); let at = existsSync(done) ? Number(readFileSync(done, "utf8")) : 0;
    for (; at < L.length; at++) { for (let k = 1; ; k++) try { d1(L[at]); break; } catch (e) { if (k === 4) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15000 * k); } writeFileSync(done, String(at + 1)); console.log(`${at + 1} of ${L.length}`); }
    process.exit(0);
  }
  const arg = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
  const work = arg("--work")!, out = arg("--out")!, max = Number(arg("--max") ?? 1e9), kept = join(work, "packed.txt"), listed = "data/scans/covers.json";
  const before = new Set(existsSync(kept) ? readFileSync(kept, "utf8").split("\n").filter(Boolean) : []);
  const order = new Map([...JSON.parse(readFileSync(join(work, "books.json"), "utf8")), ...JSON.parse(readFileSync(join(work, "scans.json"), "utf8"))].map((b: { id: string }, i: number) => [b.id, i]));
  const picked = arg("--picked");
  const L = readFileSync(join(work, picked ?? "done.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Found & { img?: string }).filter((x) => (picked || fit(x)) && !before.has(x.id) && order.has(x.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!).slice(0, max);
  const bytes = new Bytes(out, Number(arg("--first")), arg("--release")!), rows: string[] = [], scans: Record<string, [number, number, string]> = existsSync(listed) ? JSON.parse(readFileSync(listed, "utf8")) : {};
  const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
  for (const x of L) {
    const ref = bytes.put(readFileSync(join(work, x.img ?? `img/${x.id}.jpg`)));
    if (x.id.startsWith("scan-")) scans[x.id.slice(5)] = [x.w, x.hh, ref];
    else rows.push(JSON.stringify([x.id, x.w, x.hh, ref, x.ia]));
  }
  bytes.flush();
  // D1 refuses a long VALUES list in a query, so the books of a statement come as one JSON text
  const sql: string[] = []; for (let i = 0; i < rows.length;) { let v = rows[i++]; while (i < rows.length && v.length + rows[i].length < 7000) v += "," + rows[i++]; sql.push(`UPDATE shelf SET meta = json_set(meta, '$.cover', json_array(v.w, v.h), '$.cv', v.r, '$.cover_from', v.f) FROM (SELECT value->>0 AS i, value->>1 AS w, value->>2 AS h, value->>3 AS r, value->>4 AS f FROM json_each(${q("[" + v + "]")})) v WHERE shelf.id = v.i AND json_extract(shelf.meta, '$.cover') IS NULL;`); }
  writeFileSync(join(out, "packs.sql"), packsSql(bytes.packs) + "\n"); writeFileSync(join(out, "covers.sql"), sql.join("\n") + "\n");
  writeFileSync(listed, "{\n" + Object.entries(scans).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}\n");
  appendFileSync(kept, L.map((x) => x.id + "\n").join(""));
  console.log(`${rows.length} books in ${sql.length} statements, ${L.length - rows.length} scans, ${bytes.packs.length} packs up to ${bytes.next - 1}, ${(bytes.packs.reduce((a, p) => a + p.bytes, 0) / 1e6).toFixed(1)} MB`);
}
