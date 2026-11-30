// The SQL that loads the hadith narrations and their links into the site's database, and the release packs
// that hold their chains and texts (same scheme as the task texts, data/texts).
//   node tools/hadith-seed.ts --release texts-N --out <dir>   → <dir>/texts-*.jsonl, packs.sql, packs.json, hadith-NN.sql
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { Packer } from "./pack-texts.ts";
import { formatRef } from "../packages/core/src/index.ts";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ""; };
const release = arg("--release"), out = arg("--out");
if (!release || !out) { console.error("usage: node tools/hadith-seed.ts --release texts-N --out <dir>"); process.exit(1); }
mkdirSync(out, { recursive: true });
const packs = JSON.parse(readFileSync("data/texts/packs.json", "utf8")) as { id: number }[];
const INDEX = "data/cache/texts-index.json";
const packer = new Packer(out, Math.max(...packs.map((p) => p.id)) + 1, existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, "utf8")) : {});
const q = (s: string | null | undefined) => (s == null ? "NULL" : "'" + String(s).replace(/'/g, "''") + "'");
const lines: string[] = [];
for (const f of readdirSync("data/hadith").filter((f) => f.endsWith(".json") && f !== "links.json").sort()) {
  const d = JSON.parse(readFileSync(`data/hadith/${f}`, "utf8"));
  for (const h of d.hadiths) {
    const body: Record<string, string> = { isnad: formatRef(packer.put(JSON.stringify(h.isnad))), matn: formatRef(packer.put(JSON.stringify(h.matn))) };
    if (h.comment) body.comment = formatRef(packer.put(JSON.stringify(h.comment)));
    lines.push(`INSERT OR REPLACE INTO hadiths (id, col, n, k, pos, ch, book, chapter, payload) VALUES (${q(h.id)}, ${q(d.collection)}, ${h.n}, ${h.k}, ${h.pos}, ${h.ch}, ${q(h.book)}, ${q(h.chapter)}, ${q(JSON.stringify({ _body: body }))});`);
  }
}
const links = JSON.parse(readFileSync("data/hadith/links.json", "utf8")).links as Record<string, { id: string; score: number; label: string }[]>;
for (const [a, list] of Object.entries(links)) for (const l of list) lines.push(`INSERT OR REPLACE INTO hadith_links (a, b, score, label) VALUES (${q(a)}, ${q(l.id)}, ${l.score}, ${q(l.label)});`);
const manifest = packer.manifest(release);
writeFileSync(`${out}/packs.json`, JSON.stringify(manifest, null, 1));
writeFileSync(`${out}/packs.sql`, manifest.map((p) => `INSERT OR IGNORE INTO packs (id, url, bytes, sha256) VALUES (${p.id}, ${q(p.url)}, ${p.bytes}, ${q(p.sha256)});`).join("\n") + "\n");
writeFileSync(INDEX, JSON.stringify(packer.index));
for (let i = 0, n = 1; i < lines.length; i += 40000, n++) writeFileSync(`${out}/hadith-${String(n).padStart(2, "0")}.sql`, lines.slice(i, i + 40000).join("\n") + "\n");
console.error(`${lines.length} rows; ${manifest.length} packs`);
