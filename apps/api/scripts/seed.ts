// Turns a tasks file into SQL for D1: node scripts/seed.ts <tasks.json> > seed.sql
import { readFileSync } from "node:fs";
import { matchKey } from "../../../packages/core/src/index.ts";

const file = process.argv[2];
if (!file) { console.error("usage: node scripts/seed.ts <tasks.json>"); process.exit(1); }
const data = JSON.parse(readFileSync(file === "-" ? 0 : file, "utf8")); // "-" reads standard input
const q = (v: unknown) => `'${String(v).replace(/'/g, "''")}'`;

export function seedSql(d: any): string {
  const out: string[] = [];
  for (const t of d.tasks ?? []) {
    const { price = 10, ...task } = t;
    out.push(`INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (${q(t.id)}, ${q(t.section)}, ${q(JSON.stringify(task))}, ${Number(price)}, ${q(d.data_version)});`);
    if (t.section === "dictionary") {
      // The page index: dictionary, root and its first letter (hamza in any form, or written as a bare alif, filed under ء).
      const base = t.id.split("/")[1], letter = t.root[0].replace(/[أإآؤئا]/, "ء");
      out.push(`INSERT OR IGNORE INTO dict_index (task_id, base, root, letter, part, parts) VALUES (${q(t.id)}, ${q(base)}, ${q(t.root)}, ${q(letter)}, ${t.part ?? "NULL"}, ${t.parts ?? "NULL"});`);
    }
    if (t.section === "evidence") for (const f of t.found ?? []) if (f.kind === "poem") for (const r of f.refs)
      out.push(`INSERT OR IGNORE INTO evidence_links (poem_quote, task_id, entry, root, by) VALUES (${q(r)}, ${q(t.id)}, ${q(t.entry)}, ${q(t.root ?? "")}, 'baseline');`);
  }
  for (const x of d.quotes ?? []) {
    out.push(`INSERT OR REPLACE INTO quotes (id, kind, display, text_key, source, label) VALUES (${q(x.id)}, ${q(x.kind)}, ${q(x.display)}, ${q(matchKey(x.display))}, ${q(x.source)}, ${q(x.label ?? "checked")});`);
  }
  // Another edition of a book's parts (tools/edition-compare.ts --parts).
  if (d.edition) for (const p of d.parts ?? []) {
    const { id, label, ...source } = d.edition;
    out.push(`INSERT OR REPLACE INTO part_editions (task_id, edition, label, source, text, diffs) VALUES (${q(p.task)}, ${q(id)}, ${q(label)}, ${q(JSON.stringify({ ...source, range: p.range }))}, ${q(p.text)}, ${q(JSON.stringify(p.diffs))});`);
  }
  return out.join("\n") + "\n";
}

process.stdout.write(seedSql(data));
