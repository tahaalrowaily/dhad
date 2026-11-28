import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSajSubmission, checkGlossSubmission, pauseLetter } from "../src/index.ts";

const text = "قال : الحمد لله الذي جعل الكلام بيانا ، وجعل البيان برهانا ، وجعل البرهان سلطانا . ثم إن الناس اختلفوا في الشعر .";
const span = (s: string) => ({ start: text.indexOf(s), end: text.indexOf(s) + s.length });

test("saj': clauses that follow one another and end on one letter at a pause", () => {
  assert.equal(pauseLetter("بيانا"), "ن");
  const task = { id: "saj/x/part001", section: "saj" as const, text };
  const run = [span("الحمد لله الذي جعل الكلام بيانا"), span("وجعل البيان برهانا"), span("وجعل البرهان سلطانا")];
  assert.equal(checkSajSubmission(task, { task: task.id, runs: [{ clauses: run }] }).verdict, "ACCEPTED");
  assert.match((checkSajSubmission(task, { task: task.id, runs: [{ clauses: [run[0], span("ثم إن الناس اختلفوا في الشعر")] }] }) as any).reason, /ends on «ر»|does not follow/);
  assert.match((checkSajSubmission(task, { task: task.id, runs: [{ clauses: [run[0]] }] }) as any).reason, /2 to 20 clauses/);
});

test("gloss: the word carries the root, the entry is the root's, the quote is the entry's", () => {
  const task = { id: "gloss/x/p1", section: "gloss" as const, lines: [{ n: 1, sadr: "قفا نبك من ذكرى حبيب ومنزل", ajuz: "بسقط اللوى بين الدخول فحومل" }] };
  const entries = new Map([["dict/l/e1", { root: "سقط", text: "سقط : وسقط الرمل وسقطه : منقطعه ، وقيل : منقطع معظمه ." }], ["dict/l/e2", { root: "نزل", text: "نزل : المنزل موضع النزول ." }]]);
  const g = { n: 1, half: "ajuz" as const, i: 0, root: "سقط", entry: "dict/l/e1", explain: "وسقط الرمل وسقطه : منقطعه" };
  assert.equal(checkGlossSubmission(task, { task: task.id, glosses: [g] }, entries).verdict, "ACCEPTED");
  assert.match((checkGlossSubmission(task, { task: task.id, glosses: [{ ...g, i: 1 }] }, entries) as any).reason, /does not carry the root/);
  assert.match((checkGlossSubmission(task, { task: task.id, glosses: [{ ...g, entry: "dict/l/e2" }] }, entries) as any).reason, /entry for «نزل»/);
  assert.match((checkGlossSubmission(task, { task: task.id, glosses: [{ ...g, explain: "الرمل الكثير المجتمع" }] }, entries) as any).reason, /not in the entry/);
});
