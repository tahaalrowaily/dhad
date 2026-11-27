// Turns a tasks file into SQL for D1: node scripts/seed.ts <tasks.json> > seed.sql
import { readFileSync } from "node:fs";
import { matchKey } from "../../../packages/core/src/index.ts";

const file = process.argv[2];
if (!file) { console.error("usage: node scripts/seed.ts <tasks.json>"); process.exit(1); }
const data = JSON.parse(readFileSync(file, "utf8"));
const q = (v: unknown) => `'${String(v).replace(/'/g, "''")}'`;

export function seedSql(d: any): string {
  const out: string[] = [];
  for (const t of d.tasks ?? []) {
    const { price = 10, ...task } = t;
    out.push(`INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (${q(t.id)}, ${q(t.section)}, ${q(JSON.stringify(task))}, ${Number(price)}, ${q(d.data_version)});`);
  }
  for (const x of d.quotes ?? []) {
    out.push(`INSERT OR REPLACE INTO quotes (id, kind, display, text_key, source, label) VALUES (${q(x.id)}, ${q(x.kind)}, ${q(x.display)}, ${q(matchKey(x.display))}, ${q(x.source)}, ${q(x.label ?? "checked")});`);
  }
  return out.join("\n") + "\n";
}

process.stdout.write(seedSql(data));
