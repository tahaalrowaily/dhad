import { test } from "node:test";
import assert from "node:assert/strict";
import { checkEvidenceSubmission, evidencePoints, poetBefore, type EvidenceTask } from "../src/index.ts";

const text = "] ألأ : الألاء بوزن العلاء : شجر . قال ابن غنمة : فخر على الألاءة لم يوسد ، كأن جبينه سيف صقيل وأرض مألأة : كثيرة الألاء .";
const vStart = text.indexOf("فخر"), vEnd = text.indexOf("صقيل") + 4;
const task: EvidenceTask = { id: "evidence/x/e1", section: "evidence", entry: "dict/x/e1", text, found: [] };
const good = { start: vStart, end: vEnd, poet: "ابن غنمة", sadr: "فَخَرَّ عَلَى ٱلْأَلَاءَةِ لَمْ يُوَسَّدْ", ajuz: "كَأَنَّ جَبِينَهُۥ سَيْفٌ صَقِيلُ", meter: "wafir" };

test("evidence: a vowelled, scanned, attributed verse is accepted", () => {
  const v = checkEvidenceSubmission(task, { task: task.id, verses: [good] }, new Map());
  assert.equal(v.verdict, "ACCEPTED", (v as any).reason);
  const o = (v as any).output.verses[0];
  assert.equal(o.poet, "ابن غنمة");
  assert.equal(o.form, "tam");
  assert.equal(evidencePoints((v as any).output, task, 10), 1);
});

test("evidence: changed letters, a wrong meter, a poet not in the entry are refused", () => {
  const bad = (x: object) => checkEvidenceSubmission(task, { task: task.id, verses: [{ ...good, ...x }] }, new Map());
  assert.match((bad({ ajuz: "كَأَنَّ جَبِينَهُۥ سَيْفٌ صَقِيلٌ حَادٌّ" }) as any).reason, /letters differ/);
  assert.match((bad({ meter: "kamil" }) as any).reason, /does not fit/);
  assert.match((bad({ poet: "امرؤ القيس" }) as any).reason, /does not stand just before/);
  assert.equal(bad({ poet: null }).verdict, "ACCEPTED");
  assert.equal(bad({ meter: undefined, unscannable: true, reason: "the entry's reading breaks the meter" }).verdict, "ACCEPTED");
});

test("evidence: a single hemistich may stand alone; a found diwan line may not be skipped", () => {
  const half = { start: vStart, end: text.indexOf("يوسد") + 4, poet: "ابن غنمة", sadr: "فَخَرَّ عَلَى ٱلْأَلَاءَةِ لَمْ يُوَسَّدْ", meter: "wafir" };
  assert.equal(checkEvidenceSubmission(task, { task: task.id, verses: [half] }, new Map()).verdict, "ACCEPTED");
  const withFound = { ...task, found: [{ start: vStart, end: vEnd, kind: "poem", refs: ["poem/x#1"] }] };
  assert.match((checkEvidenceSubmission(withFound, { task: task.id, verses: [] }, new Map()) as any).reason, /is missing/);
});

test("evidence: a diwan link must match the line", () => {
  const refs = new Map([["poem/x#1", "فخر على الألاءة لم يوسد كأن جبينه سيف صقيل"], ["poem/y#1", "قفا نبك من ذكرى حبيب ومنزل"]]);
  assert.equal(checkEvidenceSubmission(task, { task: task.id, verses: [{ ...good, refs: ["poem/x#1"] }] }, refs).verdict, "ACCEPTED");
  assert.equal(checkEvidenceSubmission(task, { task: task.id, verses: [{ ...good, refs: ["poem/y#1"] }] }, refs).verdict, "REJECTED");
  assert.ok(poetBefore(text, "ابن غنمة", vStart));
});

test("evidence: a few words of a hemistich are a fragment: accepted without a meter, no point, no text problem", () => {
  const s = text.indexOf("سيف"), e = text.indexOf("صقيل") + 4;
  const frag = { start: s, end: e, sadr: "سَيْفٌ صَقِيلُ", fragment: true, reason: "only two words of the hemistich are quoted" };
  const v = checkEvidenceSubmission(task, { task: task.id, verses: [frag] }, new Map()) as any;
  assert.equal(v.verdict, "ACCEPTED", v.reason);
  assert.equal(evidencePoints(v.output, task, 10), 0);
  assert.equal(v.output.verses[0].unscannable, undefined);
  assert.match((checkEvidenceSubmission(task, { task: task.id, verses: [{ ...good, ajuz: undefined, sadr: good.sadr + " " + good.ajuz, fragment: true, reason: "too long for one" }] }, new Map()) as any).reason, /at most six words/);
});
