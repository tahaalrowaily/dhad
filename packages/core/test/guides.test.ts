import { test } from "node:test";
import assert from "node:assert/strict";
import { GUIDES, MARKUP, badCut, checkMarkup, consensus, guideFor, irabKey, isFunctionWord, lookupForms, partsOf, passageOf, pickEntries, poemText, sameMarks } from "../src/index.ts";

const part = (t: string, role: string) => ({ t, role }) as any;

test("guides: each has its three layers, and an unknown kind has none", () => {
  for (const [k, g] of Object.entries(GUIDES)) { assert.ok(g.hard.length && g.last, k); assert.match(guideFor(k)!, /No exceptions/); }
  assert.ok(!guideFor("no-such-kind"));
});

test("i'rab: the pronoun is cut from its verb, at the letters of the word", () => {
  assert.ok(badCut([{ ...part("قَالُوا", "فعل ماض"), case: "مبني" }]));
  assert.ok(badCut([part("لَكُ", "حرف جر"), part("مْ", "اسم مجرور")]));
  assert.ok(!badCut([{ ...part("قَالُ", "فعل ماض"), case: "مبني" }, part("وا", "فاعل")]));
  assert.ok(!badCut([part("يَعْمَلُونَ", "فعل مضارع")]));
  assert.ok(!badCut([part("لَ", "حرف جر"), part("كُمْ", "اسم مجرور")]));
});

test("i'rab: a verb's empty \"place\" is no disagreement", () => {
  assert.equal(irabKey({ role: "فعل ماض", case: "مبني", place: "رفع" } as any), irabKey({ role: "فعل ماض", case: "مبني" } as any));
  assert.notEqual(irabKey({ role: "فاعل", case: "رفع" } as any), irabKey({ role: "مفعول به", case: "نصب" } as any));
});

test("marks: one figure taken a word longer is the same figure", () => {
  const r = (owner: string, start: number, end: number, label = "metaphor") => ({ owner, section: "rhetoric", output: { marks: [{ label, start, end }] } });
  const [a, b, c, d] = sameMarks([r("a", 10, 18), r("b", 10, 24), r("c", 10, 24, "simile"), r("d", 30, 40)]);
  assert.deepEqual(a.output.marks[0], b.output.marks[0]);
  // The same words under another name are one place with two answers, for a third reader to settle.
  assert.equal(c.output.marks[0].end, 18); assert.equal(c.output.marks[0].label, "simile"); assert.equal(d.output.marks[0].start, 30);
  const k = consensus([r("a", 10, 18), r("b", 10, 24)].map((x) => ({ ...x, result: {}, independent: true })) as any);
  assert.equal(k.parts[0].owners, 2);
});

test("marks: two marks of one agent never become one", () => {
  const m = [{ label: "metaphor", start: 0, end: 30 }, { label: "metaphor", start: 2, end: 8 }];
  const out = sameMarks([{ owner: "a", section: "rhetoric", output: { marks: [{ label: "metaphor", start: 0, end: 30 }] } }, { owner: "b", section: "rhetoric", output: { marks: m } }])[1].output.marks;
  assert.equal(new Set(out.map((x: any) => `${x.start}-${x.end}`)).size, 2);
});

test("rhetoric: every line is marked or named in \"none\"; a جناس تام is one spelling twice", () => {
  const lines = [{ n: 1, sadr: "وليل كموج البحر أرخى سدوله", ajuz: "علي بأنواع الهموم ليبتلي" }, { n: 2, sadr: "الأيم كالأيم", ajuz: "مضى" }], text = poemText(lines), t = { id: "rhetoric/x/p1", text, lines };
  const sp = (w: string, from = 0) => { const start = text.indexOf(w, from); return { start, end: start + w.length }; };
  const marks = [{ label: "simile", ...sp("وليل كموج البحر") }];
  assert.equal(checkMarkup("rhetoric", t, { task: t.id, marks }).verdict, "ACCEPTED");
  assert.match((checkMarkup("rhetoric", t, { task: t.id, marks }, undefined, { strict: true }) as any).reason, /lines 2 have no mark/);
  assert.equal(checkMarkup("rhetoric", t, { task: t.id, marks, none: [2] }, undefined, { strict: true }).verdict, "ACCEPTED");
  assert.match((checkMarkup("rhetoric", t, { task: t.id, marks, none: [1, 2] }, undefined, { strict: true }) as any).reason, /line 1/);
  const a = sp("الأيم"), b = sp("أيم", a.end);
  assert.equal(checkMarkup("rhetoric", t, { task: t.id, marks: [{ label: "wordplay", ...a, pair: { start: b.start - 1, end: b.end } }] }).verdict, "ACCEPTED");
  assert.ok(MARKUP.rhetoric);
});

test("entries: brackets on either side of a cut change nothing", () => {
  const a = { segments: [{ type: "headword", text: "الحمز :" }, { type: "sense", text: "حرافة الشيء" }] }, b = { segments: [{ type: "headword", text: "الحمز" }, { type: "sense", text: ": حرافة الشيء" }] };
  assert.deepEqual(partsOf("dictionary", a, {}), partsOf("dictionary", b, {}));
});

test("lookup: derived words reach their root", () => {
  for (const [w, root] of [["الاستخارة", "خير"], ["وأستقدرك", "قدر"], ["عشيرتك", "عشر"], ["اجتمع", "جمع"], ["كتاب", "كتب"], ["الأبد", "ءبد"], ["فقالت", "قول"], ["مكتوب", "كتب"]]) assert.ok(lookupForms(w).includes(root), `${w}: ${lookupForms(w).join(" ")}`);
  assert.deepEqual(lookupForms("و"), []);
  const hits = [..."aaaaaaaaab"].map((root, i) => ({ root, i }));
  assert.ok(pickEntries(hits).some((h) => h.root === "b")); assert.equal(pickEntries(hits).length, 8);
});

test("lookup: a long entry shows the piece around the word", () => {
  const text = "خير ".repeat(300) + "والاستخارة أن تسأل خير الأمرين لك " + "كلام ".repeat(300), p = passageOf(text, "الاستخارة");
  assert.match(p, /والاستخارة أن تسأل/); assert.ok(p.length < 450); assert.ok(p.startsWith("…"));
  assert.equal(passageOf("نص قصير", "نص"), "نص قصير");
});

test("«ماذا» is a function word", () => assert.ok(isFunctionWord("ماذا")));
