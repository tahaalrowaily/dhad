import { test } from "node:test";
import assert from "node:assert/strict";
import { select, shortName, sciences, type Row } from "../openiti-select.ts";
import { shortTitle } from "../openiti-seed.ts";

const row = (o: Partial<Row>): Row => ({ version_uri: "", language: "ara", uncorrected_OCR: "False", date: "0255", author_ar: "الجاحظ", author_lat: "", book: "0255Jahiz.Bukhala",
  title_ar: "البخلاء", title_lat: "", id: "Shamela0010501", status: "pri", tok_length: "50000", local_path: "data/x", tags: "Shamela@الأدب والبلاغة", ...o });

test("OpenITI: Sunni-only religious works, authors died by 1375 AH, one version a book", () => {
  const { taken, left } = select([
    row({}),
    row({ book: "0255Jahiz.Bukhala", id: "JK007061", status: "sec" }),
    row({ book: "1380X.Kitab", date: "1380" }),
    // A Sunni book typed only by a Shia library: left out; with a Shamela version too: that one is taken.
    row({ book: "0256Bukhari.AdabMufrad", id: "Shia001", tags: "Shia@مصادر الحديث السنية ـ القسم العام", title_ar: "الأدب المفرد" }),
    row({ book: "0261Muslim.Kuna", id: "Shia002", tags: "Shia@مصادر الحديث السنية ـ القسم العام", title_ar: "الكنى" }),
    row({ book: "0261Muslim.Kuna", id: "Shamela0001", status: "sec", tags: "Shamela@علوم الحديث", title_ar: "الكنى" }),
    // An author of another school: his fiqh is left out, his poetry stays.
    row({ book: "0436SharifMurtada.Intisar", id: "Shia003", tags: "Shia@فقه الشيعة الى القرن الثامن", title_ar: "الانتصار", date: "0436" }),
    row({ book: "0436SharifMurtada.Dhakhira", id: "Shamela0002", tags: "Shamela@أصول الفقه والقواعد الفقهية", title_ar: "الذخيرة في علم الكلام", date: "0436" }),
    row({ book: "0436SharifMurtada.Diwan", id: "Shamela0003", tags: "Shamela@الدواوين الشعرية", title_ar: "ديوان الشريف المرتضى", date: "0436" }),
    row({ book: "0364YahyaIbnCadi.Injil", id: "Tertullian1", tags: "", title_ar: "في اختلاف لفظ الأناجيل" , date: "0364" }),
    row({ book: "1354Rida.Manar", id: "Shamela0004", tags: "", title_ar: "مجلة المنار", date: "1354" }),
  ], new Set());
  const t = new Set(taken.map((x) => x.book)), why = Object.fromEntries(left.map((x) => [x.book, x.reason]));
  assert.ok(t.has("0255Jahiz.Bukhala"));
  assert.equal(taken.find((x) => x.book === "0255Jahiz.Bukhala")!.version, "");
  assert.match(why["1380X.Kitab"], /after 1375/);
  assert.match(why["0256Bukhari.AdabMufrad"], /library of another school/);
  assert.equal(taken.find((x) => x.book === "0261Muslim.Kuna")!.library, "Shamela");
  assert.match(why["0436SharifMurtada.Dhakhira"], /author of another school/);
  assert.ok(t.has("0436SharifMurtada.Diwan"));
  assert.match(why["0364YahyaIbnCadi.Injil"], /another faith/);
  assert.match(why["1354Rida.Manar"], /magazine/);
});

test("OpenITI names and shelves", () => {
  assert.equal(shortName("أبو داود السجستاني :: سليمان بن الأشعث أبو داود (المتوفى: 275هـ)"), "أبو داود السجستاني");
  assert.equal(shortTitle("البيان والتبيين", "الجاحظ"), "البيان والتبيين للجاحظ");
  assert.equal(shortTitle("عيون الأخبار", "ابن قتيبة"), "عيون الأخبار لابن قتيبة");
  assert.equal(sciences("other", "كتاب أبقراط في الأخلاط", "GRAR"), "medicine");
  assert.equal(sciences("other", "سوفسطيقا لأرسطوطاليس", "GRAR"), "philosophy");
  assert.equal(sciences("history", "x", "GRAR"), "history");
});
