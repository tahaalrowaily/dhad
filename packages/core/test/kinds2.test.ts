import { test } from "node:test";
import assert from "node:assert/strict";
import { checkHarakat, checkScanSubmission, checkWd, checkLinks } from "../src/index.ts";

const page = { id: "harakat/scan/AAlexandrina-133756/n0010", section: "harakat" as const, page: "scan/AAlexandrina-133756/n0010", image: "x" };
const plainSub = { task: "scan/AAlexandrina-133756/n0010", verses: [{ sadr: "كليني لهم يا أميمة ناصب", ajuz: "وليل أقاسيه بطيء الكواكب" }] };
const agreed = (checkScanSubmission({ id: plainSub.task, section: "scan", item: "", page: 10, image: "x", book: { title: "" } }, plainSub) as any).output.key;

test("harakat: the agreed letters with the print's marks are taken; other letters are not", () => {
  const ok = checkHarakat(page, { task: page.id, verses: [{ sadr: "كِلِينِي لِهَمٍّ يَا أُمَيْمَةَ نَاصِبِ", ajuz: "وَلَيْلٍ أُقَاسِيهِ بَطِيءِ الكَوَاكِبِ" }] }, agreed);
  assert.equal(ok.verdict, "ACCEPTED");
  assert.equal(checkHarakat(page, { task: page.id, verses: [{ sadr: "كِلِينِي لِهَمٍّ يَا أُمَيْمَةُ صَابِرِ", ajuz: "وَلَيْلٍ أُقَاسِيهِ بَطِيءِ الكَوَاكِبِ" }] }, agreed).verdict, "REJECTED");
  assert.equal(checkHarakat(page, { task: page.id, verses: plainSub.verses }, agreed).verdict, "REJECTED"); // no marks: say plain
  assert.equal(checkHarakat(page, { task: page.id, plain: true }, agreed).verdict, "ACCEPTED");
  assert.equal(checkHarakat(page, { task: page.id, plain: true }, null).verdict, "REJECTED");
});

test("wd: the pick is one of the candidates and its death year fits the entry's", () => {
  const t = { id: "wd/taqrib/0001", section: "wd" as const, unit: { id: "bio/taqrib/0001", name: "أحمد بن حنبل", text: "…", died_ah: 241 },
    candidates: [{ id: "Q1", label: "أحمد بن حنبل", died_ce: 855, died_ah: 241 }, { id: "Q2", label: "أحمد بن حنبل الصغير", died_ce: 950, died_ah: 339 }] };
  assert.equal(checkWd(t, { task: t.id, item: "Q1" }).verdict, "ACCEPTED");
  assert.equal(checkWd(t, { task: t.id, item: "Q2" }).verdict, "REJECTED");
  assert.equal(checkWd(t, { task: t.id, item: "Q9" }).verdict, "REJECTED");
  assert.equal(checkWd(t, { task: t.id, item: null }).verdict, "ACCEPTED");
});

test("place: the copy must be the unit itself, not a stretch around it", () => {
  const unit = "قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخول فحومل";
  const t = { id: "place/x/p0001", section: "place", unit: { id: "meter/x/p0001", title: "", text: unit },
    candidates: [{ id: "c1", source: { title: "نسخة" }, text: "قال امرؤ القيس: قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخول فحومل فتوضح فالمقراة لم يعف رسمها" }] };
  assert.equal(checkLinks(t as any, { task: t.id, links: [{ id: "c1", yes: true, quote: "قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخول فحومل" }] }).verdict, "ACCEPTED");
  assert.equal(checkLinks(t as any, { task: t.id, links: [{ id: "c1", yes: true, quote: "فحومل فتوضح فالمقراة لم يعف رسمها" }] }).verdict, "REJECTED");
  assert.equal(checkLinks(t as any, { task: t.id, links: [{ id: "c1", yes: false }] }).verdict, "ACCEPTED");
});
