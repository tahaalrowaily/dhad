import { test } from "node:test";
import assert from "node:assert/strict";
import { checkMarkup, markupFrom, poemText, gatherMarks } from "../src/index.ts";

const sp = (text: string, s: string, from = 0) => ({ start: text.indexOf(s, from), end: text.indexOf(s, from) + s.length });

test("marked sections: names, purpose, rhetoric on a poem", () => {
  const lines = [{ n: 1, sadr: "قفا نبك من ذكرى حبيب ومنزل", ajuz: "بسقط اللوى بين الدخول فحومل" }];
  const task = markupFrom("names", { id: "meter/x/p1", section: "meter", lines, poem: {} });
  assert.equal(task.text, poemText(lines));
  assert.equal(checkMarkup("names", task, { task: task.id, marks: [{ label: "place", ...sp(task.text, "الدخول") }, { label: "place", ...sp(task.text, "حومل") }] }).verdict, "ACCEPTED");
  assert.match((checkMarkup("names", task, { task: task.id, marks: [{ label: "river", ...sp(task.text, "الدخول") }] }) as any).reason, /not one of/);
  const pt = markupFrom("purpose", { id: "meter/x/p1", section: "meter", lines, poem: {} });
  assert.equal(checkMarkup("purpose", pt, { task: pt.id, labels: ["غزل", "وصف"] }).verdict, "ACCEPTED");
  assert.match((checkMarkup("purpose", pt, { task: pt.id, labels: ["سياسة"] }) as any).reason, /not one of/);
  const rt = markupFrom("rhetoric", { id: "meter/y/p1", section: "meter", lines: [{ n: 1, sadr: "وليل كموج البحر أرخى سدوله", ajuz: "علي بأنواع الهموم ليبتلي" }], poem: {} });
  assert.equal(checkMarkup("rhetoric", rt, { task: rt.id, marks: [{ label: "simile", ...sp(rt.text, "وليل كموج البحر") }] }).verdict, "ACCEPTED");
  assert.match((checkMarkup("rhetoric", rt, { task: rt.id, marks: [{ label: "wordplay", ...sp(rt.text, "وليل"), pair: sp(rt.text, "الهموم") }] }) as any).reason, /look alike/);
  const g = gatherMarks(rt.text, [{ owner: "a", output: { marks: [{ label: "simile", ...sp(rt.text, "وليل كموج البحر") }] } }, { owner: "b", output: { marks: [{ label: "simile", ...sp(rt.text, "وليل كموج البحر") }] } }]);
  assert.deepEqual([g[0].label, g[0].owners], ["simile", 2]);
});

test("marked sections: a chain of narrators and the structure of a book part", () => {
  const text = "# حدثنا أبو بكر بن دريد قال حدثنا أبو حاتم عن الأصمعي قال : قال الشاعر : قفا نبك ... من ذكرى حبيب ومنزل";
  const it = markupFrom("isnad", { id: "citation/b/part001", section: "citation", text, found: [] });
  const chain = sp(text, "حدثنا أبو بكر بن دريد قال حدثنا أبو حاتم عن الأصمعي");
  assert.equal(checkMarkup("isnad", it, { task: it.id, marks: [{ label: "chain", ...chain }, { label: "narrator", ...sp(text, "أبو بكر بن دريد") }, { label: "narrator", ...sp(text, "الأصمعي") }] }).verdict, "ACCEPTED");
  assert.match((checkMarkup("isnad", it, { task: it.id, marks: [{ label: "chain", ...chain }] }) as any).reason, /narrators/);
  const st = markupFrom("structure", { id: "citation/b/part001", section: "citation", text, found: [] });
  assert.equal(checkMarkup("structure", st, { task: st.id, marks: [{ label: "verse", ...sp(text, "قفا نبك ... من ذكرى حبيب ومنزل") }] }).verdict, "ACCEPTED");
  assert.match((checkMarkup("structure", st, { task: st.id, marks: [{ label: "verse", ...sp(text, "حدثنا أبو حاتم") }] }) as any).reason, /two halves/);
});
