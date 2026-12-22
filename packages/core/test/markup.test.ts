import { test } from "node:test";
import assert from "node:assert/strict";
import { checkMarkup, markupFrom, poemText, gatherMarks, poemSpan } from "../src/index.ts";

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
  assert.match((checkMarkup("structure", st, { task: st.id, marks: [{ label: "verse", ...sp(text, "حدثنا أبو حاتم") }] }) as any).reason, /no sign between its halves/);
  assert.equal(checkMarkup("structure", st, { task: st.id, marks: [], none: true }).verdict, "ACCEPTED");
  assert.equal(checkMarkup("structure", st, { task: st.id, marks: [] }).verdict, "REJECTED");
});

test("a marked span of a poem falls on the words of its halves, also across a line break", () => {
  const lines = [{ n: 1, sadr: "وليل كموج البحر أرخى سدوله", ajuz: "علي بأنواع الهموم ليبتلي" }, { n: 2, sadr: "فقلت له لما تمطى بصلبه", ajuz: "وأردف أعجازا وناء بكلكل" }];
  const t = poemText(lines), at = (w: string) => { const s = t.indexOf(w); return poemSpan(lines, s, s + w.length); };
  assert.deepEqual(at("كموج البحر"), [{ n: 1, half: "sadr", from: 1, to: 2 }]);
  assert.deepEqual(at("ليبتلي\nفقلت له"), [{ n: 1, half: "ajuz", from: 3, to: 3 }, { n: 2, half: "sadr", from: 0, to: 1 }]);
  assert.deepEqual(at("بكلكل"), [{ n: 2, half: "ajuz", from: 3, to: 3 }]);
  const g = gatherMarks(t, [{ owner: "a", output: { marks: [{ label: "antithesis", start: 0, end: 4, pair: [5, 9] }] } }]);
  assert.deepEqual([g[0].start, g[0].end, g[0].at], [0, 4, [5, 9]]);
});

test("markup: gist is one to three whole sentences of the part, 8 to 60 words each", () => {
  // A made-up part: three sentences; the second carries what it is about.
  const text = "قال المؤلف في أول هذا الباب كلاماً قصيراً. والمقصود من هذا الباب كله بيان أن الكرم خلق يحمد في كل زمان ومكان. ثم ذكر أمثلة كثيرة على ذلك";
  const task = { id: "gist/demo/part001", text };
  const key = "والمقصود من هذا الباب كله بيان أن الكرم خلق يحمد في كل زمان ومكان.";
  const mark = (s: string) => ({ ...sp(text, s), label: "gist" });
  const ok = checkMarkup("gist", task, { task: task.id, marks: [mark(key)] }) as any;
  assert.equal(ok.verdict, "ACCEPTED", ok.reason);
  const no = (marks: any[]) => checkMarkup("gist", task, { task: task.id, marks }).verdict;
  assert.equal(no([mark("بيان أن الكرم خلق يحمد في كل زمان ومكان.")]), "REJECTED"); // not from the sentence's start
  assert.equal(no([mark("ثم ذكر أمثلة")]), "REJECTED"); // too short
  assert.equal(no([mark(key), mark(key)]), "REJECTED"); // overlap
  assert.equal(no([]), "REJECTED");
  const many = [mark(key), mark(key), mark(key), mark(key)];
  assert.equal(no(many), "REJECTED"); // more than three
});
