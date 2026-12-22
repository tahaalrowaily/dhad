import { test } from "node:test";
import assert from "node:assert/strict";
import { checkEntrySubmission, entryText, carriesRoot, entryShape } from "../src/index.ts";

// A made-up entry in al-Razi's shape; the verse is a poetry fixture, not sacred text.
const task = { id: "dict/t/e00001", root: "أبد", text: "أ ب د الأبد الدهر والجمع آباد بوزن آمال قال الشاعر % الخيل والليل والبيداء تعرفني % والأبد أيضا الدائم" };
const refs = new Map([["poem/a#1", "الخيل والليل والبيداء تعرفني … والسيف والرمح والقرطاس والقلم"]]);
const seg = (type: any, text: string, ref?: string) => ({ type, text, ...(ref ? { ref } : {}) });
const good = [
  seg("headword", "أ ب د"), seg("headword", "الأبد"), seg("sense", "الدهر"), seg("form", "والجمع آباد بوزن آمال"),
  seg("authority", "قال الشاعر"), seg("verse", "% الخيل والليل والبيداء تعرفني %", "poem/a#1"), seg("headword", "والأبد"), seg("sense", "أيضا الدائم"),
];

test("a lossless split with typed pieces is accepted, and its shape is recorded", () => {
  const v = checkEntrySubmission(task, { task: task.id, segments: good }, refs);
  assert.equal(v.verdict, "ACCEPTED", v.reason);
  assert.equal(v.output!.counts.headword, 3);
  assert.equal(v.output!.shape, entryShape(good));
});

test("a changed, dropped or reordered letter is refused", () => {
  const changed = good.map((s, i) => (i === 2 ? seg("sense", "الدهور") : s));
  assert.match(checkEntrySubmission(task, { task: task.id, segments: changed }, refs).reason!, /do not rebuild/);
  const dropped = good.filter((_, i) => i !== 3);
  assert.equal(checkEntrySubmission(task, { task: task.id, segments: dropped }, refs).verdict, "REJECTED");
});

test("headwords must carry the root; verses must match the line they name; a sense is required", () => {
  const wrongHead = good.map((s, i) => (i === 2 ? seg("headword", "الدهر") : s));
  assert.match(checkEntrySubmission(task, { task: task.id, segments: wrongHead }, refs).reason!, /does not carry the root/);
  const wrongRef = good.map((s, i) => (i === 5 ? seg("verse", s.text, "poem/zz#1") : s));
  assert.match(checkEntrySubmission(task, { task: task.id, segments: wrongRef }, refs).reason!, /unknown reference/);
  const noSense = good.map((s) => (s.type === "sense" || s.type === "form" ? seg("text", s.text) : s));
  assert.match(checkEntrySubmission(task, { task: task.id, segments: noSense }, refs).reason!, /sense/);
  assert.equal(checkEntrySubmission(task, { task: task.id, segments: good.map((s) => (s.type === "sense" ? seg("text", s.text) : s)) }, refs).verdict, "ACCEPTED"); // an entry that only tells a form
  const badType = good.map((s, i) => (i === 0 ? seg("title", s.text) : s));
  assert.match(checkEntrySubmission(task, { task: task.id, segments: badType }, refs).reason!, /type must be/);
});

test("roots: strong letters in order; weak letters and hamza may change", () => {
  assert.ok(carriesRoot("آباد", "أبد"));
  assert.ok(carriesRoot("يقول", "قول"));
  assert.ok(carriesRoot("عدة", "وعد"));
  assert.ok(!carriesRoot("كتب", "قول"));
});

test("entry text drops page markers and joins continued lines", () => {
  assert.equal(entryText("# ] بثأ : بثاء موضع PageV01P002 معروف\n~~أنشد ms12 بنفسي\n# وقال"), "] بثأ : بثاء موضع معروف أنشد بنفسي\nوقال");
});

test("a doubled root's repeated letter may be written once", async () => {
  const { carriesRoot } = await import("../src/index.ts");
  assert.ok(carriesRoot("حبيك", "حبب"));
  assert.ok(carriesRoot("مد", "مدد"));
  assert.ok(!carriesRoot("حلو", "حبب"));
});
