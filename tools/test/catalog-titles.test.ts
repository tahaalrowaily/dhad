// How a title is tidied (tools/catalog.ts), and which scanned print is an edition of which typed work (tools/scan-works.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spellTitle, tidyTitle, volumeTitle } from "../catalog.ts";
import { diwanPrints, sameName, scanWorks } from "../scan-works.ts";
import { withPrints } from "../site-data.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL("../../" + f, import.meta.url), "utf8"));
const works = read("apps/site/public/data/catalog.json").works as any[];

test("what a library wrote into a title is taken out and kept beside it", () => {
  assert.deepEqual(tidyTitle("طرق حديث إن لله تسعة وتسعين اسما - مخطوط"), { title: "طرق حديث إن لله تسعة وتسعين اسما", copy: "مخطوط" });
  assert.deepEqual(tidyTitle("الخلافة - ط الفاروق"), { title: "الخلافة", copy: "طبعة الفاروق" });
  assert.deepEqual(tidyTitle("كتاب الزهد"), { title: "كتاب الزهد" });
});

test("a title is spelled as today, and a right word is not touched", () => {
  assert.equal(spellTitle("الاشواق و الاسرار"), "الأشواق والأسرار");
  for (const t of ["إن لله تسعة وتسعين اسما", "تاريخ الحرب الكبرى شعرا", "أبي المنجى ابن اللتي", "ليلى والمجنون"]) assert.equal(spellTitle(t), t);
  assert.equal(spellTitle("تفسير ﴿ان الانسان لفي خسر﴾"), "تفسير ﴿ان الانسان لفي خسر﴾", "a verse in a title is never respelled");
});

test("the number of a volume is written one way; a year or the number of a law is not a volume", () => {
  assert.equal(volumeTitle("تهذيب التهذيب مجلد- (11 و12)"), "تهذيب التهذيب، المجلدان 11 و12");
  assert.equal(volumeTitle("الكافي في تاريخ مصر / 2"), "الكافي في تاريخ مصر، الجزء 2");
  assert.equal(volumeTitle("لسان العرب 10"), "لسان العرب، الجزء 10");
  for (const t of ["قانون المعارف العامة رقم 28", "الأعداد 1 إلى 24", "الجنان 1870"]) assert.equal(volumeTitle(t), t);
});

test("no title of the catalogue keeps a stray sign, a hidden character or a Latin digit", () => {
  for (const w of works) { assert.doesNotMatch(w.title, /&\w+;|[\u200b-\u200f]| = |\s{2}/, w.id); if (!/[A-Za-z]/.test(w.title)) assert.doesNotMatch(w.title, /\d/, w.id); }
});

test("a print is an edition of a work only when the author is the same", () => {
  assert.ok(sameName("ابن منظور", "ابن منظور، محمد بن مكرم")); assert.ok(sameName("الفيروزآبادي، محمد بن يعقوب", "مجد الدين الفيروزابادي"));
  assert.ok(!sameName("جلال الدين السيوطي", "الداوودي")); assert.ok(!sameName("محمد عبده", "محمد دياب")); assert.ok(!sameName("", ""));
  const W = [{ id: "0354Mutanabbi.Diwan.X", kind: "diwan", title: "ديوان المتنبي", author: "المتنبي" }, { id: "a", kind: "scan", title: "ديوان أبي الطيب المتنبي", author: "المتنبي" }, { id: "b", kind: "scan", title: "قصيدة المتنبي في مدح الحسين", author: "المتنبي" }, { id: "c", kind: "scan", title: "ديوان المتنبي", author: "غيره" }];
  assert.deepEqual(diwanPrints(W, { "0354Mutanabbi": "المتنبي" }), [["0354Mutanabbi", "a"]]);
});

test("the list of prints is the one the script makes, and each work's page names them once", () => {
  const map = read("data/scans/works.json").works as Record<string, string[]>; assert.deepEqual(scanWorks(), map, "run: node tools/scan-works.ts");
  const P = withPrints(works, {}, map), id = works.find((w) => w.kind === "diwan" && w.title === "ديوان المتنبي").id;
  assert.ok(P[id].length >= 8); for (const l of Object.values(P)) assert.equal(new Set(l.map((x) => x[0])).size, l.length);
  assert.deepEqual(P[id].map((x) => x[1] || 9999), P[id].map((x) => x[1] || 9999).sort((a, b) => a - b), "the oldest first");
});
