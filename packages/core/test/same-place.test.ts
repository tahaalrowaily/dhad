// What the third measurement of the guides found (docs/INSTRUCTIONS.md, 2026-12-20): right answers that a checker
// refused, and equal answers that were counted as different.

import { test } from "node:test";
import assert from "node:assert/strict";
import { agreementShare, checkLinks, checkLost, checkMarkup, checkMeterSubmission, checkMorphSubmission, checkScanSubmission, checkTakhrij, consensus, meterKey, noSpaces, poetBefore, sameQuotes, matchLine } from "../src/index.ts";

const link = (start: number, end: number, more = {}) => ({ links: [{ id: "c1", yes: true, source: { ref: "b/1" }, quote: { start, end, text: "x" }, ...more }] });
const by = (section: string, ...o: any[]) => consensus(o.map((output, i) => ({ owner: "o" + i, section, result: {}, output, independent: true })));

test("two copies of one place are one answer; two places are two", () => {
  assert.equal(by("nihaya", link(751, 811), link(740, 845)).level, "confirmed");
  assert.equal(by("nihaya", link(100, 150), link(400, 460)).level, "single");
  assert.equal(by("difev", link(10, 60, { reading: "a" }), link(10, 60, { reading: "b" })).level, "single");
  // a title page's and a catalogue's fields are compared as they are
  assert.equal(by("record", link(1, 9, { field: "year" }), link(1, 14, { field: "year" })).level, "single");
  assert.equal(agreementShare("sense", { result: {}, output: link(0, 30) }, [{ owner: "b", result: {}, output: link(4, 30) }]), 1);
});
test("the first copy of a place stands for the later ones, and nothing else of them changes", () => {
  const [, b] = sameQuotes([{ output: link(0, 40) }, { output: link(5, 44, { label: "z" }) }], "sharh");
  assert.deepEqual([b.output.links[0].quote.end, b.output.links[0].label], [40, "z"]);
});

test("difev: the word the prints differ in decides, not the words around it", () => {
  const task: any = { id: "t", section: "difev", unit: { id: "u", title: "u" }, candidates: [{ id: "c1", source: { title: "التاج" }, text: "أن علته لم تمتد به فيعالج شدة الضنى ويقاسي علز الموت. وقد روي: لم يعالج", at: [27, 53], readings: { a: "شده الضني ويقاسي غلز الموت وقد", b: "شده الضني ويقاسي علز الموت وقد" } }] };
  const send = (reading: string) => checkLinks(task, { task: "t", links: [{ id: "c1", yes: true, reading, quote: "فيعالج شدة الضنى ويقاسي علز الموت" }] });
  assert.equal(send("b").verdict, "ACCEPTED");
  assert.equal(send("a").verdict, "REJECTED");
});

test("a meter by its Arabic name", () => {
  assert.deepEqual(["الوافر", "وافر", "بحر الوافر", "مجزوء الكامل", "tawil", "السريع", "لا بحر"].map(meterKey), ["wafir", "wafir", "wafir", "kamil", "tawil", "sari", null]);
});
test("lost: the Arabic name of the meter, and a verse the book's misprint breaks", () => {
  const text = "وقال كعب بن زهير:\nفقري في بلادك إن قوما ... متى يدعوا بلادهم يهونوا", at = [text.indexOf("فقري"), text.length];
  const task: any = { id: "t", section: "lost", unit: { id: "u", title: "", poet: "كعب بن زهير", rawi: "وا" }, candidates: [{ id: "c1", source: { title: "بهجة المجالس" }, text, at, sadr: "فقري في بلادك إن قوما", ajuz: "متى يدعوا بلادهم يهونوا" }] };
  const base = { id: "c1", yes: true, said: "كعب بن زهير" };
  const ok = checkLost(task, { task: "t", links: [{ ...base, meter: "الوافر", sadr: "فَقَرِّي فِي بِلَادِكِ إِنَّ قَوْمًا", ajuz: "مَتَى يَدَعُوا بِلَادَهُمُۥ يَهُونُوا" }] });
  assert.equal(ok.verdict, "ACCEPTED"); assert.equal((ok as any).output.links[0].meter, "wafir");
  assert.equal(checkLost(task, { task: "t", links: [{ ...base, unscannable: true, reason: "«فقري» خطأ طباعة" }] }).verdict, "ACCEPTED");
  assert.equal(checkLost(task, { task: "t", links: [{ ...base, unscannable: true }] }).verdict, "REJECTED");
});
test("rajaz with its last foot cut", () => {
  const line = "1010110" + "1010110";
  for (const end of ["101010", "11010", "1010110"]) assert.ok(matchLine(line + end, line + end, "rajaz"), end);
  assert.equal(matchLine(line + "10110", line + "10110", "rajaz"), null);
});

test("nothing to mark is an answer", () => {
  const said = { id: "said/hadith/bukhari/1", text: "كان النبي صلى الله عليه وسلم إذا دخل الخلاء نزع خاتمه" };
  assert.equal(checkMarkup("said", said, { task: said.id, marks: [], none: true }).verdict, "ACCEPTED");
  assert.equal(checkMarkup("said", said, { task: said.id, marks: [] }).verdict, "REJECTED");
  assert.equal(checkMarkup("purpose", { id: "r", text: "x" }, { task: "r", marks: [], none: true }).verdict, "REJECTED"); // a poem always has a purpose
  const morph = { id: "m", root: "بقر", text: "البقر اسم جنس" };
  assert.equal(checkMorphSubmission(morph, { task: "m", forms: [], none: true }).verdict, "ACCEPTED");
  assert.equal(checkMorphSubmission(morph, { task: "m", forms: [] }).verdict, "REJECTED");
});

test("takhrij: a chain that names the Companion by his son", () => {
  const task: any = { id: "t", section: "takhrij", unit: { id: "ahmad/1", isnad: "ثنا وكيع ثنا مسعر حدثني عمرو بن سلمة عن أبيه", matn: "" }, candidates: [{ id: "bukhari/1", isnad: "حدثنا سليمان عن أيوب عن أبي قلابة عن عمرو بن سلمة عن سلمة الجرمي", matn: "", share: 0.8 }] };
  assert.equal(checkTakhrij(task, { task: "t", links: [{ id: "bukhari/1", same: true, ours: "أبيه", theirs: "سلمة الجرمي" }] }).verdict, "ACCEPTED");
});

test("evidence: «لابن مقبل» names ابن مقبل", () => {
  const t = "وأنشد لابن مقبل:\nيا دار سلمى", p = poetBefore(t, "ابن مقبل", t.indexOf("يا دار"));
  assert.equal(p && t.slice(p.start, p.end), "ابن مقبل");
  const g = "وأنشد للعجاج:\nيا دار سلمى", q = poetBefore(g, "العجاج", g.indexOf("يا دار"));
  assert.equal(q && g.slice(q.start, q.end), "للعجاج");
});

test("a page with a reference in Latin letters, and spaces that are no difference", () => {
  const task: any = { id: "s", section: "scan", item: "x", page: 1, image: "", book: { title: "" } };
  const send = (prose: string[]) => checkScanSubmission(task, { task: "s", prose });
  assert.equal(send(["الصفحة السابعة العدد الثامن البيت الخامس فلتحذف الكسرة", "أصلح: Bakri 61"]).verdict, "ACCEPTED");
  assert.equal(send(["al-lugha al-arabiyya"]).verdict, "REJECTED");
  const a: any = send(["ر ع د و بابه نصر"]), b: any = send(["رعد وبابه نصر"]);
  assert.equal(noSpaces(a.output.key), noSpaces(b.output.key));
  assert.equal(by("scan", a.output, b.output).level, "confirmed");
});

test("one Companion named short and long", () => {
  const pair = (a: string, b: string) => checkTakhrij({ id: "t", section: "takhrij", unit: { id: "u", isnad: "حدثنا فلان عن فلان عن فلان عن " + a, matn: "" }, candidates: [{ id: "c", isnad: "حدثنا فلان عن فلان عن فلان عن " + b, matn: "", share: 0.8 }] }, { task: "t", links: [{ id: "c", same: true, ours: a, theirs: b }] }).verdict;
  for (const [a, b] of [["زيد بن خالد الجهني", "زيد بن خالد"], ["علي بن أبي طالب", "علي"], ["عائشة", "عائشة أم المؤمنين"]]) assert.equal(pair(a, b), "ACCEPTED", a);
  for (const [a, b] of [["عبد الله", "عبد الله بن عمر"], ["أبو سعيد", "أبو هريرة"], ["عبد الله بن عمر", "عبد الله بن عمرو"]]) assert.equal(pair(a, b), "REJECTED", a);
});
test("a ya printed without its dots, and a poem that changes its rhyme", () => {
  const line = { n: 1, sadr: "قلت المقام وناعب قال النوى", ajuz: "فعصيت قولى والمطاع غراب" };
  const send = (ajuz: string) => checkMeterSubmission({ id: "m", lines: [line] } as any, { task: "m", meter: "kamil", lines: [{ n: 1, sadr: "قُلْتُ المُقَامَ وَنَاعِبٌ قَالَ النَّوَى", ajuz }] });
  assert.equal(send("فَعَصَيْتُ قَوْلِى وَالمُطَاعُ غُرَابُ").verdict, "ACCEPTED");
  assert.equal(send("فَعَصَيْتُ قَوْلِي وَالمُطَاعُ غُرَابُ").verdict, "ACCEPTED");
  const two = { id: "m", lines: [{ n: 1, sadr: "رزقت البأس أجمع والمضاء", ajuz: "فكنت أحق من منع اللواء" }, { n: 2, sadr: "رسول الله يؤذن بالإياب", ajuz: "ويرجع بالأحبة والصحاب" }] } as any;
  const sub = { task: "m", meter: "wafir", lines: [{ n: 1, sadr: "رُزِقْتَ ٱلْبَأْسَ أَجْمَعَ وَٱلْمَضَاءَ", ajuz: "فَكُنْتَ أَحَقَّ مَنْ مَنَعَ ٱللِّوَاءَ" }, { n: 2, sadr: "رَسُولُ ٱللَّٰهِ يُؤْذِنُ بِٱلْإِيَابِ", ajuz: "وَيَرْجِعُ بِٱلْأَحِبَّةِ وَٱلصِّحَابِ" }] };
  assert.equal(checkMeterSubmission(two, sub).verdict, "REJECTED");
  assert.equal(checkMeterSubmission(two, { ...sub, rhyme_changes: true } as any).verdict, "ACCEPTED");
});
test("morph: a past verb with its subject", () => {
  const t = { id: "m", root: "حصد", text: "حصدت الزرع حصدا وحصدهم بالسيف" }, one = checkMorphSubmission(t, { task: "m", forms: [{ form: "I", slot: "past", word: "حصدت" }] } as any), two = checkMorphSubmission(t, { task: "m", forms: [{ form: "I", slot: "past", word: "وحصدهم" }] } as any);
  assert.equal(one.verdict, "ACCEPTED");
  assert.equal(by("morph", (one as any).output, (two as any).output).level, "confirmed");
});
test("«امرىء»: the ya under a hamza is not a long vowel", () => {
  const line = { n: 2, sadr: "وكل امرىء والله بالناس عالم", ajuz: "له عادة قامت عليها شمائله" };
  assert.equal(checkMeterSubmission({ id: "m", lines: [line] } as any, { task: "m", meter: "tawil", lines: [{ n: 2, sadr: "وَكُلُّ ٱمْرِىءٍ وَٱللَّٰهُ بِٱلنَّاسِ عَالِمٌ", ajuz: "لَهُۥ عَادَةٌ قَامَتْ عَلَيْهَا شَمَائِلُهْ" }] }).verdict, "ACCEPTED");
});
