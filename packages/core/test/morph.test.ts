import { test } from "node:test";
import assert from "node:assert/strict";
import { fitsSlot, checkMorphSubmission, morphPoints, paradigm, isSound } from "../src/index.ts";

test("words fit their slot's pattern, with weak letters, hamza, doubling and Form VIII's ت", () => {
  const yes: [string, string, any, any][] = [
    ["أخرج", "خرج", "IV", "past"], ["اخرج", "خرج", "IV", "past"], ["إخراج", "خرج", "IV", "masdar"], ["استخراج", "خرج", "X", "masdar"],
    ["يستخرج", "خرج", "X", "present"], ["اصطبر", "صبر", "VIII", "past"], ["ازدحم", "زحم", "VIII", "past"], ["اتصل", "وصل", "VIII", "past"],
    ["قال", "قول", "I", "past"], ["مقول", "قول", "I", "passive"], ["مد", "مدد", "I", "past"], ["سأل", "سأل", "I", "past"],
    ["تقاتل", "قتل", "VI", "past"], ["المقاتلة", "قتل", "III", "masdar"], ["كاتب", "كتب", "I", "active"], ["مكتوب", "كتب", "I", "passive"], ["انكسر", "كسر", "VII", "past"],
  ];
  for (const [w, r, f, s] of yes) assert.ok(fitsSlot(w, r, f, s), `${w} ${r} ${f} ${s}`);
  const no: [string, string, any, any][] = [["خرج", "خرج", "IV", "past"], ["أكرم", "كتب", "IV", "past"], ["نكسر", "كسر", "VII", "past"], ["كاتب", "كتب", "I", "passive"]];
  for (const [w, r, f, s] of no) assert.ok(!fitsSlot(w, r, f, s), `not ${w} ${r} ${f} ${s}`);
});

// A made-up entry in al-Razi's style.
const task = { id: "morph/t/e00001", root: "خرج", text: "خ ر ج الخروج ضد الدخول وقد خرج وبابه دخل وأخرجه غيره وخرجه أيضا واستخرجه واستخراج الشيء" };

test("an agent's reading of an entry: in the entry, fitting the slot, the class as stated", () => {
  const good = { task: task.id, bab: null, forms: [{ form: "IV", slot: "past", word: "وأخرجه" }, { form: "X", slot: "past", word: "واستخرجه" }, { form: "X", slot: "masdar", word: "واستخراج" }] } as any;
  const v = checkMorphSubmission(task, good);
  assert.equal(v.verdict, "ACCEPTED", (v as any).reason);
  assert.equal(morphPoints(good, 20), 3);
  const notThere = checkMorphSubmission(task, { ...good, forms: [{ form: "VII", slot: "past", word: "انخرج" }] });
  assert.match((notThere as any).reason, /not in the entry/);
  const wrongSlot = checkMorphSubmission(task, { ...good, forms: [{ form: "IV", slot: "masdar", word: "واستخراج" }] });
  assert.match((wrongSlot as any).reason, /does not fit/);
  const badBab = checkMorphSubmission(task, { task: task.id, bab: "ضرب", forms: [] } as any); // the entry says «وبابه دخل»: نصر
  assert.match((badBab as any).reason, /does not say/);
  const statedBab = checkMorphSubmission({ ...task, text: task.text + " وبابه نصر" }, { task: task.id, bab: "نصر", forms: [] } as any);
  assert.equal(statedBab.verdict, "ACCEPTED");
});

test("paradigms for sound roots; none guessed for weak, hamzated or doubled ones", () => {
  assert.deepEqual(paradigm("كتب", "I", "نصر"), { past: "كَتَبَ", present: "يَكْتُبُ", imperative: "اُكْتُبْ", active: "كَاتِبٌ", passive: "مَكْتُوبٌ", masdar: null });
  assert.equal(paradigm("خرج", "X")!.masdar, "اِسْتِخْرَاجٌ");
  assert.equal(paradigm("صبر", "VIII")!.past, "اِصْطَبَرَ");
  assert.equal(paradigm("زحم", "VIII")!.past, "اِزْدَحَمَ");
  assert.equal(paradigm("كتب", "I"), null); // Form I needs its class
  for (const r of ["قول", "سأل", "مدد", "وعد"]) assert.ok(!isSound(r) && paradigm(r, "X") === null, r);
});

test("a class is stated by its name or by one of its model verbs («من باب دخل»)", async () => {
  const { statedBabs, checkMorphSubmission } = await import("../src/index.ts");
  assert.deepEqual(statedBabs("خ ر ج خرج من باب دخل و مخرجا أيضا"), ["نصر"]);
  assert.deepEqual(statedBabs("وقد طرب من باب طرب وطربه غيره"), ["علم"]);
  assert.deepEqual(statedBabs("لا باب هنا"), []);
  const t = { id: "m", root: "خرج", text: "خ ر ج خرج من باب دخل وأخرجه غيره" };
  assert.equal(checkMorphSubmission(t, { task: "m", bab: "نصر", forms: [] } as any).verdict, "ACCEPTED");
  assert.equal(checkMorphSubmission(t, { task: "m", bab: "ضرب", forms: [] } as any).verdict, "REJECTED");
});
