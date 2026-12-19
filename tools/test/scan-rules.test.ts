import { test } from "node:test";
import assert from "node:assert/strict";
import { printedCe, printedAh, catalogueCe, PD_YEAR, ahEndCe } from "../scan-harvest.ts";
import { printedLate, lateRule, oldPrintRule, printerAsAuthor } from "../scan-select.ts";
import { genreOf } from "../scan-genre.ts";

test("print years: CE up to 1955, Hijri up to 1375, placeholders out", () => {
  assert.equal(printedCe("1911."), 1911);
  assert.equal(printedCe("1940"), 1940);
  assert.equal(printedCe("1956"), null);
  assert.equal(printedCe("1900"), null);
  assert.equal(printedCe("1350 هـ"), 1931);
  assert.equal(printedCe("1376"), null);
  assert.equal(printedAh("1350 هـ"), 1350);
  assert.equal(printedAh("1911"), null);
  // The Bibliotheca Alexandrina's form: the Hijri year with its CE year in brackets, which must agree.
  assert.equal(printedAh("1323 [ 1905]"), 1323);
  assert.equal(printedCe("1320 [1902 او 1903]"), 1902);
  assert.equal(printedCe("1323 [1950]"), null);
  // A run of volumes: the last year, when every volume was out by then.
  assert.equal(printedAh("1313-1315 [1895-1898]"), 1315);
  assert.equal(printedCe("1886-1888."), 1888);
  assert.equal(printedCe("1954-1960."), null);
  assert.equal(printedCe("1900-1950"), null);
  assert.equal(catalogueCe("1948"), 1948);
  assert.equal(catalogueCe("1900"), null);
});

test("the public-domain year moves each January: 1930 in 2026", () => {
  assert.equal(PD_YEAR, new Date().getUTCFullYear() - 96);
  assert.equal(printedLate({ year: String(PD_YEAR) }), false);
  assert.equal(printedLate({ year: String(PD_YEAR + 1) }), true);
  // A Hijri year counts as late when it may end after PD_YEAR.
  const lastAh = Math.floor((PD_YEAR + 1 - 621.5774) / 0.970224) - 1;
  assert.ok(ahEndCe(lastAh) <= PD_YEAR + 1);
  assert.equal(printedLate({ year: String(PD_YEAR), ah: String(lastAh) }), false);
  assert.equal(printedLate({ year: String(PD_YEAR), ah: String(lastAh + 1) }), true);
});

test("a print after the US year: everyone with rights in it died by 1364 AH", () => {
  const ok = { take: true, reason: "Wikidata" };
  // A modern author who died 1350 AH: taken.
  assert.equal(lateRule({ source: "bibalex" }, { ...ok, died: 1350 }).take, true);
  // Died 1370 AH, or no certain year: held.
  assert.equal(lateRule({ source: "bibalex" }, { ...ok, died: 1370 }).take, false);
  assert.equal(lateRule({ source: "bibalex" }, ok).take, false);
  // An author of the past: the Alexandrina names no editor, so held.
  assert.match(lateRule({ source: "bibalex" }, { ...ok, died: 276 }).reason, /editor is not named/);
  // A library record naming the editor with dates: taken when he died by 1945, held otherwise.
  assert.equal(lateRule({ source: "toronto", creators: ["Ibn Qutaybah, 828-889", "Ṭanṭāwī, Aḥmad, 1870-1938, editor"] }, { ...ok, died: 276 }).take, true);
  assert.equal(lateRule({ source: "toronto", creators: ["Ibn Qutaybah, 828-889", "Shākir, Aḥmad Muḥammad, 1892-1958, editor"] }, { ...ok, died: 276 }).take, false);
  assert.equal(lateRule({ source: "toronto", creators: ["Ibn Qutaybah, 828-889", "Shākir, Aḥmad Muḥammad, editor"] }, { ...ok, died: 276 }).take, false);
  // A refused book stays refused.
  assert.equal(lateRule({}, { take: false, reason: "x" }).reason, "x");
});

test("the new shelves", () => {
  assert.equal(genreOf({ id: "a", title: "وفيات الاعيان" }), "biography");
  assert.equal(genreOf({ id: "a", title: "رحلة ابن بطوطة" }), "travel");
  assert.equal(genreOf({ id: "a", title: "تاريخ الطبري" }), "history");
  assert.equal(genreOf({ id: "a", title: "القانون في الطب" }), "medicine");
  assert.equal(genreOf({ id: "a", title: "مختصر علم الحساب" }), "math");
  assert.equal(genreOf({ id: "a", title: "كتاب دائرة المعارف", subjects: ["دوائر المعارف"] }), "encyclopedia");
  assert.equal(genreOf({ id: "a", title: "تربية المراة" }), "society");
  assert.equal(genreOf({ id: "a", title: "x", subjects: ["المقالات العربية.", "التربية."] }), "society");
  assert.equal(genreOf({ id: "a", title: "x", subjects: ["المقالات العربية."] }), "encyclopedia");
  assert.equal(genreOf({ id: "a", title: "x", catalog_title: "Tausend und eine Nacht" }), "adab");
});

test("an old print of an author with no known death year: taken to 1900, not a religious work, not an undated book", () => {
  const no = { take: false, reason: "author's death year not found" } as const;
  const r = (b: object, g: string | null) => oldPrintRule({ title: "ديوان نسمة السحر", year: "1887", ...b }, no, g).take;
  assert.equal(r({}, "poetry"), true);
  assert.equal(r({}, "fiqh"), false, "a religious work of an unknown author");
  assert.equal(r({}, "other"), false, "a work of no known subject");
  assert.equal(r({ title: "كتاب في علم الجفر" }, "science"), false, "letter magic");
  assert.equal(r({ year: "1901" }, "poetry"), false);
  assert.equal(r({ year: "1900" }, "poetry"), false, "«1900» alone is a book with no date");
  assert.equal(r({ year: "1900", ah: "1318" }, "poetry"), true, "1900 beside its Hijri year is read from the book");
  assert.equal(r({ date: "[1887?]" }, "poetry"), false, "a guessed date");
  const known = { take: false, reason: "a person of the same name died 1390 AH" };
  assert.equal(oldPrintRule({ title: "ديوان", year: "1887" }, known, "poetry"), known, "only a missing death year is passed over");
});

test("a printer is not an author", () => {
  for (const a of ["المطبعة الخيرية", "مطبعة الاباء اليسوعيين", "[د.ن.]", "د. ن", "E.J. Brill", "Anonymous"]) assert.ok(printerAsAuthor(a), a);
  for (const a of ["الشرتونى، سعيد الخورى.", "مطر، إلياس", "أبو تمام حبيب بن أوس", ""]) assert.ok(!printerAsAuthor(a), a);
});
