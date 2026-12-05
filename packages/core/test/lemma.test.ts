import { test } from "node:test";
import assert from "node:assert/strict";
import { checkLemmaSubmission, isFunctionWord, lemmaAgreement } from "../src/index.ts";

const roots = new Set(["خيل", "ليل", "بيد", "عرف", "سيف", "رمح", "قرطس", "قلم"]);
const isRoot = (r: string) => roots.has(r);
const task = { id: "lemma/t", words: "الخيل والليل والبيداء تعرفني والسيف والرمح والقرطاس والقلم".split(" ") };
const tag = (w: string, kind: any, root?: string, extra: any = {}) => ({ w, kind, ...(root ? { root } : {}), ...extra });
const good = [tag("الخيل", "noun", "خيل"), tag("والليل", "noun", "ليل"), tag("والبيداء", "noun", "بيد"), tag("تعرفني", "verb", "عرف", { form: "I", slot: "present" }),
  tag("والسيف", "noun", "سيف"), tag("والرمح", "noun", "رمح"), tag("والقرطاس", "noun", "قرطس"), tag("والقلم", "noun", "قلم")];

test("a tagged line: word for word, known roots carried by their words", () => {
  const v = checkLemmaSubmission(task, { task: task.id, words: good }, isRoot);
  assert.equal(v.verdict, "ACCEPTED", (v as any).reason);
  assert.equal((v as any).output.counts.noun, 7);
});

test("wrong order, unknown roots, letters missing, false function words and wrong forms are refused", () => {
  const swap = [good[1], good[0], ...good.slice(2)];
  assert.match((checkLemmaSubmission(task, { task: task.id, words: swap }, isRoot) as any).reason, /word for word/);
  const unknown = good.map((t, i) => (i === 0 ? tag("الخيل", "noun", "خول") : t));
  assert.match((checkLemmaSubmission(task, { task: task.id, words: unknown }, isRoot) as any).reason, /not a root/);
  const letters = good.map((t, i) => (i === 0 ? tag("الخيل", "noun", "قلم") : t));
  assert.match((checkLemmaSubmission(task, { task: task.id, words: letters }, isRoot) as any).reason, /does not carry/);
  const fn = good.map((t, i) => (i === 0 ? tag("الخيل", "function") : t));
  assert.match((checkLemmaSubmission(task, { task: task.id, words: fn }, isRoot) as any).reason, /function words/);
  const form = good.map((t, i) => (i === 3 ? tag("تعرفني", "verb", "عرف", { form: "X", slot: "past" }) : t));
  assert.match((checkLemmaSubmission(task, { task: task.id, words: form }, isRoot) as any).reason, /does not fit/);
});

test("function words with the letters attached before them; agreement between two taggings", () => {
  for (const w of ["في", "وفي", "فلم", "بها", "إلى", "على", "لكن", "الذي"]) assert.ok(isFunctionWord(w), w);
  // checker report 1 (al-Mutanabbi, poem 95): joined particles, nun al-wiqaya, the relative الأُلى
  for (const w of ["عما", "عمّا", "مما", "فيما", "أنني", "أنّني", "الألى", "الأُلى"]) assert.ok(isFunctionWord(w), w);
  assert.ok(!isFunctionWord("كتاب"));
  assert.equal(lemmaAgreement(["خيل", null, "عرف"], ["خيل", null, "عرف"]), 1);
  assert.equal(lemmaAgreement(["خيل", null, "عرف"], ["خيل", null, "عرض"]), 2 / 3);
});

test("checker report 4: a root's final ha written as a hamza (ماء from موه)", async () => {
  const { carriesRoot } = await import("../src/index.ts");
  assert.ok(carriesRoot("ماء", "موه"));
  assert.ok(carriesRoot("أمواه", "موه"));
  assert.ok(carriesRoot("مياه", "موه"));
  assert.ok(!carriesRoot("ماء", "مول"));
  assert.ok(!carriesRoot("ءمر", "همر")); // only the final root letter
  const t = { id: "lemma/r4", words: ["ماء"] };
  const v = checkLemmaSubmission(t, { task: t.id, words: [{ w: "ماء", kind: "noun", root: "موه" }] }, (r) => r === "موه");
  assert.equal(v.verdict, "ACCEPTED", (v as any).reason);
});
