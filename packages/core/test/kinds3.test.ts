import { test } from "node:test";
import assert from "node:assert/strict";
import { checkLinks, checkTakhrij, checkLost, checkWd } from "../src/index.ts";

test("across: the entry's own words are copied; another book's are not", () => {
  const t = { id: "across/taqrib/1356", section: "across", unit: { id: "bio/taqrib/1356", title: "خالد بن مهران الحذاء", text: "خالد بن مهران أبو المنازل البصري الحذاء ثقة من الخامسة ع" },
    candidates: [{ id: "c1", source: { title: "الكاشف", ref: "ref/kashif/1356" }, text: "1356- خالد بن مهران البصري أبو المنازل الحذاء الحافظ عن أبي عثمان النهدي ويزيد بن الشخير وعنه شعبة وابن علية ثقة إمام توفي 141 ع" }] };
  assert.equal(checkLinks(t, { task: t.id, links: [{ id: "c1", yes: true, quote: "خالد بن مهران البصري أبو المنازل الحذاء الحافظ" }] }).verdict, "ACCEPTED");
  assert.equal(checkLinks(t, { task: t.id, links: [{ id: "c1", yes: true, quote: "خالد بن مهران الكوفي ثقة" }] }).verdict, "REJECTED");
  assert.equal(checkLinks(t, { task: t.id, links: [{ id: "c1", yes: false }] }).verdict, "ACCEPTED");
});

test("nihaya and sharh: the book's explanation, not the quoted words themselves", () => {
  const text = "ومنه الحديث «كانت صلاته قصدا وخطبته قصدا» أي بين الطول والقصر، والقصد الوسط بين الطرفين.";
  const at: [number, number] = [text.indexOf("كانت"), text.indexOf("» ")];
  for (const section of ["nihaya", "sharh"]) {
    const t = { id: section + "/hadith/muslim/866", section, unit: { id: "muslim/866", title: "muslim/866" }, candidates: [{ id: "c1", source: { title: "النهاية" }, text, at }] };
    assert.equal(checkLinks(t, { task: t.id, links: [{ id: "c1", yes: true, quote: "أي بين الطول والقصر، والقصد الوسط بين الطرفين" }] }).verdict, "ACCEPTED", section);
    assert.equal(checkLinks(t, { task: t.id, links: [{ id: "c1", yes: true, quote: "كانت صلاته قصدا وخطبته قصدا" }] }).verdict, "REJECTED", section);
  }
});

test("books: the i'rab is copied from the book's passage", () => {
  const t = { id: "books/quran/s015/v021", section: "books", unit: { id: "quran/015/021", title: "15:21" },
    candidates: [{ id: "c1", source: { title: "التبيان في إعراب القرآن" }, text: "قوله تعالى: (إلا عندنا خزائنه) : الجملة في موضع رفع على الخبر. و «من شيء» : مبتدأ" }] };
  assert.equal(checkLinks(t, { task: t.id, links: [{ id: "c1", yes: true, quote: "الجملة في موضع رفع على الخبر" }] }).verdict, "ACCEPTED");
  assert.equal(checkLinks(t, { task: t.id, links: [{ id: "c1", yes: true, quote: "الجملة في موضع نصب على الحال" }] }).verdict, "REJECTED");
});

test("takhrij: the Companion's name must be copied from each chain", () => {
  const t: any = { id: "takhrij/bukhari/1", section: "takhrij", unit: { id: "bukhari/1", isnad: "حدثنا عبد الله بن يوسف قال أخبرنا مالك عن نافع عن عبد الله بن عمر", matn: "" },
    candidates: [{ id: "c1", ref: "muslim/2", isnad: "حدثنا يحيى بن يحيى قال قرأت على مالك عن نافع عن ابن عمر", matn: "" }] };
  assert.equal(checkTakhrij(t, { task: t.id, links: [{ id: "c1", same: true, ours: "عبد الله بن عمر", theirs: "ابن عمر" }] }).verdict, "ACCEPTED");
  assert.equal(checkTakhrij(t, { task: t.id, links: [{ id: "c1", same: true, ours: "أبي هريرة", theirs: "ابن عمر" }] }).verdict, "REJECTED");
});

test("lost: a no needs nothing more; a yes must give the naming words", () => {
  const t: any = { id: "lost/x/p0001", section: "lost", unit: { id: "meter/x/p0001", title: "", poet: "الفرزدق", rawi: "ص" },
    candidates: [{ id: "c1", source: { title: "المخصص" }, text: "وقال الفرزدق: سراويله ثلثا عشير مقدر ... وسرباله أضعافه وهو خالص", at: [14, 63], sadr: "سراويله ثلثا عشير مقدر", ajuz: "وسرباله أضعافه وهو خالص" }] };
  assert.equal(checkLost(t, { task: t.id, links: [{ id: "c1", yes: false }] }).verdict, "ACCEPTED");
  assert.equal(checkLost(t, { task: t.id, links: [{ id: "c1", yes: true, said: "وقال جرير", meter: "الطويل", sadr: "سراويله", ajuz: "وسرباله" }] }).verdict, "REJECTED");
});

test("wd in a book part: the output keeps the name the part gives", () => {
  const t = { id: "wd/0255Jahiz.BayanWaTabyin.Shamela0010614/part021-c1", section: "wd" as const, unit: { id: "citation/0255Jahiz.BayanWaTabyin.Shamela0010614/part021", name: "عمر بن الخطاب", text: "قال عمر بن الخطاب" },
    candidates: [{ id: "Q8605", label: "عمر بن الخطاب", died_ce: 644, died_ah: 23 }] };
  const v: any = checkWd(t, { task: t.id, item: "Q8605" });
  assert.equal(v.verdict, "ACCEPTED");
  assert.equal(v.output.name, "عمر بن الخطاب");
});
