import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RECORD_KINDS, checkRecords, cutText, foldAt, guideFor, isVerse, numbersIn, partsOf, placesOf, recordPlaces, recordPrice, recordTask, relate, relateRecords, settle, vowelProblem, writesYear } from "../src/index.ts";

const task = (section: string, text: string, words: string[], more: any = {}): any => {
  let from = 0;
  return { id: `${section}/0400Muallif.Kitab.Test/00001`, section, book: { title: "كتاب" }, text, places: words.map((w, i) => { const s = text.indexOf(w, from); from = s + w.length; return { n: i + 1, at: [s, s + w.length], words: w }; }), ...more };
};
const T = task("lahn", "وتقول: هو النبق، بكسر الباء، ولا تقل النبق بفتحها. وتقول: امتلأت بطنه، والعامة تقول امتليت.", ["ولا تقل", "والعامة تقول"]);
const good = { task: T.id, records: [{ n: 1, right: "النبق", wrong: "النبق", why: "بكسر الباء" }, { n: 2, right: "امتلأت", wrong: "امتليت" }] };

test("cut: OpenITI's markers go, the words and the paragraphs stay", () => {
  const raw = "#META#Header\n### $ 12 - اسم الرجل\n# قال أبو عمرو PageV01P023 كذا\n~~وكذا ms014 وقال\n# @QB@ قل هو الله @QE@ وبعده\n# صدر البيت %~% عجزه";
  assert.equal(cutText(raw), "12 - اسم الرجل\nقال أبو عمرو كذا وكذا وقال\n﴿ قل هو الله ﴾ وبعده\nصدر البيت … عجزه");
  const f = foldAt("وَالعَامَّةُ تقولُ");
  assert.equal(f.s, "والعامه تقول"); assert.equal(f.at[f.s.indexOf("تقول")], "وَالعَامَّةُ تقولُ".indexOf("تقول"));
});

test("records: each place is copied from the passage, or is «no»", () => {
  const v: any = checkRecords(T, good);
  assert.equal(v.verdict, "ACCEPTED", v.reason);
  assert.equal(v.output.records[0].f.right.text, "النبق"); assert.deepEqual(v.output.records[1].at, T.places[1].at);
  assert.equal((checkRecords(T, { ...good, records: [good.records[0], { n: 2, no: true }] }) as any).output.records[1].no, true);
  const bad = (r: any[]) => (checkRecords(T, { task: T.id, records: r }) as any).reason;
  assert.match(bad([good.records[0]]), /missing: 2/);
  assert.match(bad([good.records[0], good.records[0]]), /answered twice/);
  assert.match(bad([{ n: 1, right: "الشمس", wrong: "النبق" }, good.records[1]]), /not word for word/);
  assert.match(bad([{ n: 1, right: "النبق" }, good.records[1]]), /"wrong" is wanted/);
  assert.match(bad([{ n: 1, right: "النبق", wrong: "النبق" }, good.records[1]]), /tell them apart/);
  assert.match(bad([{ ...good.records[0], judge: "صحيح" }, good.records[1]]), /not a field/);
  assert.match(bad([{ ...good.records[0], no: true }, good.records[1]]), /goes alone/);
  assert.match((checkRecords(T, { ...good, task: "lahn/other" }) as any).reason, /is for task/);
});

test("records: a foreign word is copied from the passage in its own letters", () => {
  const t = task("coined", "واستعملوا الميزان الحراري Thermometer لقياس الحرارة.", ["الحراري Thermometer"]), r = (foreign: string) => checkRecords(t, { task: t.id, records: [{ n: 1, term: "الميزان الحراري", foreign, kind: "term" }] }) as any;
  assert.equal(r("thermometer").output.records[0].f.foreign.text, "Thermometer"); assert.equal(relateRecords("coined", [...recordPlaces("coined", r("Thermometer").output).values()][0], [...recordPlaces("coined", r("thermometer").output).values()][0]), "same");
  assert.match(r("Barometer").reason, /does not stand in the passage/); assert.match(r("ثرمومتر").reason, /Latin letters/);
});

test("records: a word may be copied without the particle written onto it", () => {
  const t = task("dialect", "وَالقلت في لغة تميم نقرة. ومنه قولهم للقلت بئر.", ["لغة تميم"]), r = (word: string) => checkRecords(t, { task: t.id, records: [{ n: 1, people: "تميم", word, says: "نقرة" }] }) as any;
  assert.equal(r("القلت").output.records[0].f.word.text, "القلت"); assert.equal(r("والقلت").output.records[0].f.word.text, "وَالقلت"); assert.equal(r("قلت").verdict, "REJECTED");
});

test("records: a year is one the passage writes", () => {
  assert.deepEqual(numbersIn("سنة خمس وثمانين وخمسمائة").map((x) => x.n), [585]);
  assert.deepEqual(numbersIn("سنة إحدى وعشرين وسبع مائة").map((x) => x.n), [721]);
  assert.ok(writesYear("توفي سنة ألف ومائتين وعشر", 1210)); assert.ok(writesYear("مات سنة خمس وثمانين", 185)); assert.ok(!writesYear("مات سنة خمس وثمانين ومائة", 285));
  const t = task("person", "أبو الطيب أحمد بن الحسين المتنبي الشاعر المشهور من أهل الكوفة. ولد سنة ثلاث وثلاثمائة وقتل سنة أربع وخمسين وثلاثمائة.", ["أبو الطيب أحمد"]);
  const r = { n: 1, name: "أبو الطيب أحمد بن الحسين المتنبي", was: "الشاعر المشهور", from: "الكوفة", born: 303, died: 354 };
  assert.equal(checkRecords(t, { task: t.id, records: [r] }).verdict, "ACCEPTED");
  assert.match((checkRecords(t, { task: t.id, records: [{ ...r, died: 356 }] }) as any).reason, /does not write the year 356/);
});

test("records: the Prophet's words are not taken down as sayings, and a verse is an address that exists", () => {
  const t = task("saying", "وكان يقال: من صبر ظفر. وقال النبي صلى الله عليه وسلم كذا وكذا من القول.", ["وكان يقال"]);
  assert.match((checkRecords(t, { task: t.id, records: [{ n: 1, who: "النبي", says: "كذا وكذا من القول" }] }) as any).reason, /Prophet/);
  assert.ok(isVerse("2:286")); assert.ok(!isVerse("2:287")); assert.ok(!isVerse("115:1"));
});

test("records: a vowelled word follows the book's description", () => {
  assert.equal(vowelProblem("بردة", "بُرْدَة", "بضم أوله وسكون ثانيه"), null);
  assert.match(vowelProblem("بردة", "بَرْدَة", "بضم أوله وسكون ثانيه")!, /damma/);
  assert.match(vowelProblem("بردة", "بُرُدات", "بضم أوله")!, /letters/);
  assert.match(vowelProblem("النبق", "النَّبَق", "بكسر الباء")!, /kasra/);
  assert.match(vowelProblem("بردة", "بردة", "بضم أوله")!, /no vowels/);
});

test("records: two readers agree by place; what one adds is no dispute", () => {
  const out = (records: any[]) => ({ output: (checkRecords(T, { task: T.id, records }) as any).output, result: { records } });
  const a = out(good.records), b = out([{ n: 1, right: "النبق", wrong: "النبق", why: "بكسر الباء، ولا تقل" }, { n: 2, right: "امتلأت", wrong: "امتليت" }]), c = out([good.records[0], { n: 2, no: true }]);
  const p = placesOf("lahn", a.result, a.output);
  assert.equal(p.get(T.places[1].at.join("-")), "right=امتلات | wrong=امتليت"); assert.deepEqual([...p], [...recordPlaces("lahn", a.output)]);
  assert.equal(partsOf("lahn", a.result, a.output).length, 2);
  const R = (o: any, owner: string, family: string) => ({ owner, family, ...o });
  assert.deepEqual(settle("lahn", [R(a, "x", "claude"), R(b, "y", "gpt")] as any).map((x) => x.state), ["agreed", "agreed"]);
  assert.deepEqual(settle("lahn", [R(a, "x", "claude"), R(c, "y", "gpt")] as any).map((x) => x.state), ["agreed", "open"]);
  const third = [{ owner: "z", family: "gemini", answers: { [T.places[1].at.join("-")]: ["right=امتلات | wrong=امتليت"] } }];
  assert.deepEqual(settle("lahn", [R(a, "x", "claude"), R(c, "y", "gpt")] as any, third).map((x) => x.state), ["agreed", "settled"]);
  assert.equal(relate("dialect", "people=اهل الحجاز | word=القلت | says=نقره", "people=الحجاز | word=القلت | says=شيء اخر"), "finer");
  assert.equal(relateRecords("term", "term=الحد | means=قول دال على ماهيه الشيء", "term=الرسم | means=قول دال"), "conflict");
  assert.equal(relateRecords("plural", "word=كتاب | plurals=كتب ؛ كتابات", "word=كتاب | plurals=كتب"), "finer");
  assert.equal(relateRecords("event", "what=مات فلان | kind=death", "what=مات فلان | kind=battle"), "conflict");
});

test("records: every kind has a rule that can be answered, a name, a guide and a price", () => {
  for (const [k, r] of Object.entries(RECORD_KINDS)) {
    assert.ok(r.name[0] && r.name[1] && r.what && r.no, k); assert.ok(Object.values(r.fields).some((f) => f.need), k);
    for (const [f, x] of Object.entries(r.fields)) { assert.ok(x.say && x.ar, `${k}.${f}`); if (x.t === "one") assert.ok(x.of!.length > 1); if (x.t === "vowels") assert.ok(r.fields[x.like!]); }
    assert.match(guideFor(k)!, /No exceptions/); assert.ok(recordPrice(k, 1) >= 3 && recordPrice(k, 8) <= 16, k); assert.doesNotMatch(r.what + r.name[0], /·|التصوف/);
  }
});

test("records: a task whole from a line of a file", () => {
  const raw = "# مقدمة طويلة قبل الموضع\n# وتقول: امتلأت بطنه، والعامة PageV01P003\n~~تقول امتليت.\n# بعده", from = raw.indexOf("# وتقول"), to = raw.indexOf("# بعده");
  const cut = cutText(raw, from, to), s = cut.indexOf("والعامة تقول");
  const t = recordTask({ id: "lahn/w/00001", section: "lahn", book: { title: "كتاب" }, _cut: { ref: "1:0:1", from, to }, places: [[s, s + "والعامة تقول".length]] }, raw);
  assert.equal(t.text, "وتقول: امتلأت بطنه، والعامة تقول امتليت."); assert.equal(t.places[0].words, "والعامة تقول");
  assert.equal(checkRecords(t, { task: t.id, records: [{ n: 1, right: "امتلأت", wrong: "امتليت" }] }).verdict, "ACCEPTED");
});

test("records: both instruction files name every kind with its fields", () => {
  for (const f of ["join.txt", "join-ar.txt"]) {
    const s = readFileSync(new URL("../../../apps/site/public/" + f, import.meta.url), "utf8");
    for (const [k, r] of Object.entries(RECORD_KINDS)) { const at = s.search(new RegExp(`^  ${k} `, "m")); assert.ok(at >= 0, `${f}: ${k}`); for (const x of Object.keys(r.fields)) assert.ok(s.slice(at, at + 400).includes(x), `${f}: ${k}.${x}`); }
  }
});

test("a page mark of an unknown shape is taken out of the passage, its places move with the words, and a heading is a heading", () => {
  const raw = "ثم عاد إلى إربل PageVXXP0243 وسكنها. وله إجازة من PageVW0P028A\nقاضي المارستان", cut = cutText(raw), at = (w: string): [number, number] => [cut.indexOf(w), cut.indexOf(w) + w.length];
  const slim = { id: "office/x/00001", section: "office", book: { title: "ك" }, _cut: { ref: "", from: 0, to: raw.length }, places: [at("ثم عاد"), at("وله إجازة"), at("المارستان")] };
  const task = recordTask({ ...slim, head: "AUTO باب القضاة" }, raw);
  assert.equal(task.text, "ثم عاد إلى إربل وسكنها. وله إجازة من\nقاضي المارستان"); assert.deepEqual(task.places.map((p) => p.words), ["ثم عاد", "وله إجازة", "المارستان"]); assert.equal(task.head, "باب القضاة");
  for (const [a, b] of [["[Table of contents]", undefined], ["[ربب]", "ربب"], ["? باب الآباء", "باب الآباء"], ["- (باب الجنة)", "(باب الجنة)"], ["AUTO حرف الميم # بسم الله", "حرف الميم بسم الله"], ["32", undefined], ["1732- الزبير بن العوام", "1732- الزبير بن العوام"]]) assert.equal(recordTask({ ...slim, head: a }, raw).head, b);
});
