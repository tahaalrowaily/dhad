// Covers for the books that had none: title pages of old printed copies (before 1931) from the Internet Archive, matched
// by title and author, and the title pages of the scanned Arabic books from their own scans.
//
//   node tools/covers-pack.ts --work <dir> --out <dir> --release covers-1 --first 800001 [--max 5000]
//     → <out>/<release>/shelf-NNNNNN.bin (upload them to that release), packs.sql, covers.sql (run on D1, in that order),
//       and data/scans/covers.json with the scanned books' covers added (then node tools/site-data.ts, and deploy the API)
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

interface Found { id: string; ok: number; ia: string; w: number; hh: number; ink: number; wide: number; tall: number; sat: number }
/** A scanned book's own leaves are taken only when plainly a title page: not a shelf number, a note, a list or a page of text.
 *  The scans of the Bibliotheca Alexandrina do not say which leaf is the title, and half of what is found is not. */
export const fit = (x: Found) => x.ok === 1 && !/gut$/.test(x.ia) && !x.id.startsWith("scan-AAlexandrina") && (x.id.startsWith("scan-") ? x.tall >= 0.62 && x.wide <= 0.17 && x.ink >= 0.015 && x.ink <= 0.16 : x.ink >= 0.012);

if (import.meta.main) {
  const arg = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
  const work = arg("--work")!, out = arg("--out")!, max = Number(arg("--max") ?? 1e9), kept = join(work, "packed.txt"), listed = "data/scans/covers.json";
  const before = new Set(existsSync(kept) ? readFileSync(kept, "utf8").split("\n").filter(Boolean) : []);
  const order = new Map([...JSON.parse(readFileSync(join(work, "books.json"), "utf8")), ...JSON.parse(readFileSync(join(work, "scans.json"), "utf8"))].map((b: { id: string }, i: number) => [b.id, i]));
  const L = readFileSync(join(work, "done.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Found).filter((x) => fit(x) && !before.has(x.id) && order.has(x.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!).slice(0, max);
  const bytes = new Bytes(out, Number(arg("--first")), arg("--release")!), sql: string[] = [], scans: Record<string, [number, number, string]> = existsSync(listed) ? JSON.parse(readFileSync(listed, "utf8")) : {};
  const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
  for (const x of L) {
    const ref = bytes.put(readFileSync(join(work, "img", x.id + ".jpg")));
    if (x.id.startsWith("scan-")) scans[x.id.slice(5)] = [x.w, x.hh, ref];
    else sql.push(`UPDATE shelf SET meta = json_set(meta, '$.cover', json('[${x.w},${x.hh}]'), '$.cv', ${q(ref)}, '$.cover_from', ${q(x.ia)}) WHERE id = ${q(x.id)} AND json_extract(meta, '$.cover') IS NULL;`);
  }
  bytes.flush();
  writeFileSync(join(out, "packs.sql"), packsSql(bytes.packs) + "\n"); writeFileSync(join(out, "covers.sql"), sql.join("\n") + "\n");
  writeFileSync(listed, "{\n" + Object.entries(scans).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}\n");
  appendFileSync(kept, L.map((x) => x.id + "\n").join(""));
  console.log(`${sql.length} books, ${L.length - sql.length} scans, ${bytes.packs.length} packs up to ${bytes.next - 1}, ${(bytes.packs.reduce((a, p) => a + p.bytes, 0) / 1e6).toFixed(1)} MB`);
}
