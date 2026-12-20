import test from "node:test";
import assert from "node:assert/strict";
import { pressItems, readName } from "./scan-press.ts";

test("an issue's date and number are read from the names readers give their files", () => {
  const is = (name: string, want: object) => assert.deepEqual(readName(name), want, name);
  is("لسان_العرب-1921-0817", { year: 1921, month: 8, day: 17 });
  is("(N°051) 01-01-1909", { year: 1909, month: 1, day: 1, no: 51 });
  is("N°01(17-08-1920)", { year: 1920, month: 8, day: 17, no: 1 });
  is("جريدة القاهرة (1885)/جريدة القاهرة (1885) العدد 0001", { year: 1885, no: 1 });
  is("جريدة جراب الكردي_1908_11_10_السنة 2_العدد 001", { year: 1908, month: 11, day: 10, no: 1, vol: 2 });
  is("Kawkab-Amirka,39,Jan,6,1893,USA(ar,en)", { year: 1893, month: 1, day: 6, no: 39 });
  is("Elltaef_Elmoswara_01_Aug_1927", { year: 1927, month: 8, day: 1 });
  is("al-Lataef al-Musawwarah No.9 April 12 1915", { year: 1915, month: 4, day: 12, no: 9 });
  is("Aug 03 1911, البلاغ (Al-Balagh), #6, Ottoman Empire (ar)", { year: 1911, month: 8, day: 3, no: 6 });
  is("1927 10 25", { year: 1927, month: 10, day: 25 });
  is("جريدة أبو نظارة 02-01", { vol: 2, no: 1 });
  is("صحيفة_القدس-1909-37", { year: 1909, no: 37 });
  is("صحيفة_الشورى-1929-مجلد-5-العدد-214", { year: 1929, no: 214 });
});

test("issues after 1930, slips for lost issues and second scans are left out; every id is its own", () => {
  const meta = { "lissanularab-1921-1925": { t: "", files: ["لسان_العرب-1921-0817", "لسان_العرب-1921-0818", "لسان_العرب-1921-0819"] },
    "en-nadim-altonisia-1930": { t: "", files: ["N° 432 (04-01-1930)", "N° 432 bis (04-01-1930)", "N° 480 (04-01-1931)"] }, "1885-0134": { t: "", files: ["جريدة القاهرة (1885)/جريدة القاهرة (1885) العدد 0820"] } };
  const pages: Record<string, number> = {};
  for (const [id, m] of Object.entries(meta)) for (const f of m.files) pages[`${id}\t${f}`] = f.endsWith("0818") ? 1 : 4;
  const { items, left } = pressItems(meta, pages, { "1885-0134": [2319, 3731], "en-nadim-altonisia-1930": [1500, 2000], "lissanularab-1921-1925": [622, 993] });
  assert.deepEqual(items.map((x) => x.id).sort(), ["1885-0134~0820", "en-nadim-altonisia-1930~0432", "lissanularab-1921-1925~1921-08-17", "lissanularab-1921-1925~1921-08-19"]);
  assert.deepEqual(left, { "the same issue twice": 1, "after 1930": 1, "a slip for a lost issue": 1 });
  assert.equal(items.find((x) => x.paper === "lisan-al-arab")!.full, true);
  assert.equal(items.find((x) => x.paper === "al-qahira")!.full, undefined);
});
