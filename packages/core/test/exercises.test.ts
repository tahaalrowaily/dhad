import { test } from "node:test";
import assert from "node:assert/strict";
import { conjugationExercise, meterExercise, rootExercise, paradigm } from "../src/index.ts";

const fixed = () => 0.42;

test("exercises: the answer is the engine's form, the meter the checker accepted, the accepted root", () => {
  const c = conjugationExercise("كتب", "X", "present", null, fixed)!;
  assert.equal(c.answer, (paradigm("كتب", "X", null) as any).present);
  assert.equal(c.choices.length, 4);
  assert.ok(c.choices.includes(c.answer));
  assert.equal(new Set(c.choices).size, 4);
  const m = meterExercise("قِفَا نَبْكِ", "بِسِقْطِ ٱللِّوَى", "tawil", "meter/x/p1", fixed)!;
  assert.equal(m.answer, "الطويل");
  assert.ok(m.choices.includes("الطويل"));
  assert.equal(rootExercise("ذكرى", "ذكر", ["حبب", "نزل", "سقط", "ذكر"], "lemma/x/p1", fixed)!.choices.length, 4);
  assert.equal(rootExercise("ذكرى", "ذكر", ["حبب"], "lemma/x/p1", fixed), null);
});
