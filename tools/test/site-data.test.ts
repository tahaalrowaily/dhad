// The lists the site's pages are drawn from (tools/site-data.ts, tools/site-numbers.ts) match the catalogue they came from.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { slugOf } from "../site-data.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL("../../" + f, import.meta.url), "utf8"));
const D = "apps/site/public/data/", works = read(D + "catalog.json").works as any[], site = read(D + "site/works.json"), slugs = read("data/site-slugs.json") as Record<string, string>;

test("every work of the catalogue is on the site, in the same order, with its title and size", () => {
  assert.equal(site.rows.length, works.length, "run: node tools/site-data.ts");
  works.forEach((w, i) => { const r = site.rows[i]; assert.deepEqual([r[0], r[2], r[7]], [w.id, w.title, w.size ?? 0], "run: node tools/site-data.ts"); });
});

test("every work has one address, and no two of a kind share one", () => {
  const seen = new Set<string>();
  for (const w of works) { const s = slugs[w.id]; assert.ok(s, w.id); const a = w.kind + "/" + s; assert.ok(!seen.has(a), a); seen.add(a); }
  assert.equal(slugOf("0354Mutanabbi.Diwan.JK007610"), "mutanabbi-diwan");
});

test("the numbers in the sitemaps cover every collection and dictionary", () => {
  const N = read(D + "site/numbers.json"), many = ([R, rest]: [number[], string[]]) => R.reduce((a, n, i) => a + (i % 2 ? n + 1 : -n), 0) + rest.length;
  for (const c of ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmad"]) assert.ok(many(N.hadith[c]) > 1000, c);
  for (const w of works.filter((w) => w.kind === "dictionary")) assert.ok(N.entries[w.id]?.[1].length + N.entries[w.id]?.[2].length > 0, w.title);
  assert.ok(many(N.narrators) > 8000);
});
