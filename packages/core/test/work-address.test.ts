import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WORK_ORDER, idStart, isWork, workAt } from "../src/work-address.ts";

const K = ["scan", "book", "diwan", "dictionary"];
const rows = [["citation/0255Jahiz.Bukhala.X1", "jahiz-bukhala", "البخلاء", "", 0, 1], ["0354Mutanabbi.Diwan.X", "mutanabbi-diwan", "ديوان المتنبي", "", 0, 2], ["0393Jawhari.Sihah.X", "sihah", "الصحاح", "", 0, 3], ["AAlexandrina-028215", "", "ديوان", "", 0, 0]];
const at = (a: string) => workAt(a, () => ({ K, rows }))?.work ?? null;

test("a page of the site names the start of its work's task ids", () => {
  assert.equal(at("https://dhadproject.org/books/jahiz-bukhala"), "0255Jahiz.Bukhala.X1/");
  assert.equal(at("https://dhadproject.org/books/jahiz-bukhala/3?v=notes"), "0255Jahiz.Bukhala.X1/");
  assert.equal(at("dhadproject.org".replace(/.*/, "/poetry/mutanabbi-diwan")), "0354Mutanabbi.Diwan.X/");
  assert.equal(at("/dictionaries/sihah."), "0393Jawhari.Sihah.X/");
  assert.equal(at("/scans/AAlexandrina-028215"), "AAlexandrina-028215/");
  assert.equal(at("/scans/some_volume_2"), "some_volume_2/");
  assert.equal(at("/hadith/bukhari"), "hadith/bukhari/");
  assert.equal(at("/quran"), "quran/");
  assert.equal(at("/quran/2"), "quran/s002");
  assert.equal(at("/narrators"), "taqrib/");
  assert.equal(at("/proverbs/maydani"), "maydani/");
  assert.equal(workAt("https://dhadproject.org/translations/pg-11", () => null)?.shelf, "pg-11");
  for (const no of ["/give", "/books/none", "/books/mutanabbi-diwan", "/quran/115", "/hadith/none", "/poetry", "not an address"]) assert.equal(at(no), null, no);
});
test("every work address is a start the server takes; a looser one is not", () => {
  for (const a of ["/books/jahiz-bukhala", "/hadith/malik", "/quran", "/quran/114", "/narrators", "/proverbs/askari", "/scans/AAlexandrina-028215"]) assert.ok(isWork(at(a)!), a);
  for (const no of ["", "/", "hadith/", "a/b/c/", "0255", "x%/", "../../"]) assert.ok(!isWork(no), no);
});
test("the real catalogue: every work has an address that leads back to it", () => {
  const d = JSON.parse(readFileSync(new URL("../../../apps/site/public/data/site/works.json", import.meta.url), "utf8"));
  const seg: Record<string, string> = { scan: "scans", book: "books", diwan: "poetry", dictionary: "dictionaries" }, bad: string[] = [];
  for (const r of d.rows.filter((_: any, i: number) => i % 23 === 0)) if (seg[d.K[r[5]]]) { const w = workAt(`/${seg[d.K[r[5]]]}/${encodeURIComponent(r[1] || r[0])}`, () => d)?.work; if (w !== String(r[0]).replace(/^citation\//, "") + "/" || !isWork(w)) bad.push(r[0]); }
  assert.deepEqual(bad, []);
});
test("the sections a work is done in are known to the tool, with the id each one begins with", () => {
  assert.equal(idStart("dictionary", "X/"), "dict/X/"); assert.equal(idStart("harakat", "X/"), "harakat/scan/X/"); assert.equal(idStart("record", "X/"), "record/X"); assert.equal(new Set(WORK_ORDER).size, WORK_ORDER.length);
});
