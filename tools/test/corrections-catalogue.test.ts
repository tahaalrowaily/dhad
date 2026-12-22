// The names, attributions and subjects put right by hand (data/openiti/corrections-catalogue.json) are in the catalogue and on the site.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { corrected } from "../catalog.ts";
import { authorNamed, build, pick } from "../../apps/site/src/works.js";

const read = (f: string) => JSON.parse(readFileSync(new URL("../../" + f, import.meta.url), "utf8"));
const D = "apps/site/public/data/", fix = read("data/openiti/corrections-catalogue.json"), works = read(D + "catalog.json").works as any[];
const texts = works.filter((w) => w.kind !== "scan" && w.kind !== "quran"), bookOf = (w: any) => w.id.replace(/^[a-z]+\//, "").split(".").slice(0, 2).join(".");
const C = build(read(D + "site/works.json"), read(D + "site/extra.json"));

test("every correction names a book or an author of the catalogue, and stands in it", () => {
  const books = new Map<string, any[]>(); for (const w of texts) books.set(bookOf(w), [...(books.get(bookOf(w)) ?? []), w]);
  const keys = new Set([...books.keys()].map((b) => b.split(".")[0]));
  // A book left out by hand (titles-ar.json) keeps its correction, for the day it comes back.
  const hand = JSON.parse(readFileSync(new URL("../../data/citation/titles-ar.json", import.meta.url), "utf8")).books, out = new Set(Object.keys(hand).filter((b) => hand[b].out).map((b) => b.split(".")[0]));
  for (const k of Object.keys(fix.authors)) assert.ok(keys.has(k) || out.has(k), k);
  for (const [b, o] of Object.entries(fix.works) as [string, any][]) { assert.ok(books.has(b), b); for (const w of books.get(b)!) for (const f of ["author", "title", "died"]) if (o[f]) assert.equal(w[f], o[f], b); }
  const seen = new Set<string>();
  for (const [g, l] of Object.entries(fix.genres) as [string, string[]][]) for (const b of l) { assert.ok(!seen.has(b), b + " under two subjects"); seen.add(b); for (const w of books.get(b) ?? assert.fail(b)) if (w.kind === "book") assert.equal(w.genre, g, b); }
});

test("a second pass changes nothing, and a translated book keeps its translator", () => {
  const again = corrected(structuredClone(works)); assert.deepEqual(again, works, "run: node tools/catalog.ts --scans");
  const key = Object.keys(fix.authors)[0], [w] = corrected([{ id: `citation/${key}.X.Y`, kind: "book", author: "فلان، ترجمة علان" } as any]);
  assert.equal(w.author, "فلان، ترجمة علان");
});

test("printed editions and typed books of an author stand together, and a name no longer used leads to them", () => {
  const former = read(D + "site/former.json");
  for (const [o, n] of Object.entries(former)) assert.equal(authorNamed(C, o, former), C.who.get(n), o);
  assert.equal(authorNamed(C, "أبو محمد الحسن بن علي بن محمد القطان المعروف بابن علويه", former), "ابن علويه القطان");
  for (const [old, now] of [["السيوطي", "جلال الدين السيوطي"], ["الجاحظ، عمرو بن بحر", "الجاحظ"], ["الجاحظ", "الجاحظ"]]) {
    assert.equal(authorNamed(C, old), now);
    const kinds = new Set(pick(C, { a: now }).rows.map((w: any) => w.kind)); assert.ok(kinds.has("book") && kinds.has("scan"), now);
  }
});

test("every typed book has a subject, and no typed author's name runs to a whole lineage", () => {
  const typed = works.filter((w) => w.kind === "book");
  assert.deepEqual(typed.filter((w) => !w.genre || w.genre === "other").map((w) => w.id), []);
  const long = [...new Set(typed.map((w) => w.author).filter((a) => a && !/ترجمة|مجهول|وجماعة/.test(a) && a.split(/\s+/).length > 8))];
  assert.deepEqual(long, []);
});
