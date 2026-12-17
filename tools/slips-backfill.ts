// Rebuilds the possible-slips rows from the live site's parts, for near matches accepted before slips
// were recorded (or after the slip rules change). Prints SQL; rows already there are left alone.
//
//   node tools/slips-backfill.ts [--api https://dhadproject.org] > slips.sql
//   node tools/d1-import.ts slips.sql

import { slipsIn } from "../packages/core/src/index.ts";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const api = arg("--api", "https://dhadproject.org").replace(/\/$/, "");
const q = (v: unknown) => (typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const plainText = (t: string) => t.replace(/PageV\d+P\d+|\bms\d+\b|#META#[^\n]*|#+ ?\|?|~~/g, " ").replace(/\s+/g, " ").trim();

const get = async (path: string) => { const r = await fetch(api + path); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json() as Promise<any>; };
const { books } = await get("/api/books");
let n = 0;
for (const b of books) if (b.started) for (const part of (await get("/api/books?book=" + encodeURIComponent(b.id))).books[0].parts) {
  if (!part.agents) continue;
  const d = await get("/api/part/" + encodeURIComponent(part.id));
  for (const c of d.found) {
    if (c.by === "baseline" || c.label !== "near") continue;
    const ref = d.refs[c.refs[0]]?.display;
    if (!ref) continue;
    for (const s of slipsIn(d.text, c, ref)) {
      const before = plainText(d.text.slice(Math.max(0, s.start - 90), s.start)).slice(-70), after = plainText(d.text.slice(s.end, s.end + 90)).slice(0, 70);
      console.log(`INSERT OR IGNORE INTO slips (task_id, owner, ref, kind, start, end, book_words, ref_words, class, before, after, likely) VALUES (${[d.id, c.by, c.refs[0], c.kind, s.start, s.end, s.book, s.ref, s.class, before, after, "ref"].map(q).join(", ")});`);
      n++;
    }
  }
}
console.error(`${n} slips`);
