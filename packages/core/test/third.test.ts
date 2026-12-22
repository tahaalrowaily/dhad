import { test } from "node:test";
import assert from "node:assert/strict";
import { thirdTask, thirdView, checkThird, thirdTest } from "../src/third.ts";
import { standingOf, type Reading } from "../src/settle.ts";

const ROLES = ["مبتدأ", "خبر", "نعت", "فاعل", "مفعول به", "مضاف إليه", "بدل", "حال", "تمييز"];
const line = "زيد كريم شجاع قام الدرس البيت أخوه راكبا نفسا".split(" ");
const W = (i: number, role: string) => ({ w: line[i], role, case: "رفع" });
const read = (owner: string, family: string, change: Record<number, string> = {}): Reading => ({ owner, family, output: null, result: { lines: [{ n: 1, sadr: line.map((_, i) => W(i, change[i] ?? ROLES[i])), ajuz: [] }] } });
const task = { id: "irab/x/p1", section: "irab", lines: [{ n: 1, sadr: line.join(" "), ajuz: "" }], solved: "secret" };
const two = [read("a", "claude"), read("b", "gpt", { 2: "خبر" })], st = standingOf("irab", two), T = thirdTask(task.id, "irab", st.places)!;

test("only the disputed place is asked about, with one test among them, and nobody is told who said what", () => {
  assert.deepEqual(T.places.map((p) => p.key), ["1:sadr:2"]);
  assert.equal(T.price, 3);
  const v: any = thirdView(T, task, two);
  assert.equal(v.places.length, 2); assert.equal(v.original.solved, undefined);
  const p = v.places.find((x: any) => x.text.includes("⟦شجاع⟧"));
  assert.match(p.a + p.b, /نعت/); assert.match(p.a + p.b, /خبر/);
  assert.doesNotMatch(JSON.stringify(v), /claude|gpt|"right"|"wrong"|"test"/);
  assert.equal(thirdTask(task.id, "irab", standingOf("irab", [two[0]]).places), null);
});

const answer = (pick: (p: any) => object) => ({ task: T.id, places: (thirdView(T, task, two) as any).places.map((p: any) => ({ n: p.n, why: "هذا ما يقتضيه موقع الكلمة", ...pick(p) })) });
const side = (p: any, role: string) => (p.a.includes(role) ? "a" : p.b.includes(role) ? "b" : null);

test("an answer settles the item; the test tells a careful reader from a guess", () => {
  const right = checkThird(T, task, answer((p) => ({ pick: p.text.includes("⟦شجاع⟧") ? side(p, "نعت") : side(p, ROLES[line.indexOf(/⟦(.*)⟧/.exec(p.text)![1])]) })));
  assert.equal(right.verdict, "ACCEPTED", (right as any).reason);
  const out = (right as any).output;
  assert.equal(thirdTest(T, out), true);
  const s = standingOf("irab", two, [{ owner: "c", family: "gemini", answers: out.answers }]);
  assert.equal(s.closed, true); assert.equal(s.places[2].state, "settled"); assert.match(s.places[2].answers[0], /نعت/);
  const guess = (checkThird(T, task, answer((p) => ({ pick: p.text.includes("⟦شجاع⟧") ? "a" : side(p, ROLES[line.indexOf(/⟦(.*)⟧/.exec(p.text)![1])]) === "a" ? "b" : "a" }))) as any).output;
  assert.equal(thirdTest(T, guess), false);
});

test("both, and an answer of the reader's own", () => {
  const both = (checkThird(T, task, answer((p) => (p.text.includes("⟦شجاع⟧") ? { pick: "both" } : { pick: "a" }))) as any).output;
  assert.equal(standingOf("irab", two, [{ owner: "c", family: "gemini", answers: both.answers }]).places[2].state, "both");
  const own = checkThird(T, task, answer((p) => (p.text.includes("⟦شجاع⟧") ? { pick: "neither", own: { t: "شجاع", role: "بدل", case: "رفع" } } : { pick: "a" })));
  assert.equal(own.verdict, "ACCEPTED", (own as any).reason);
  assert.equal(standingOf("irab", two, [{ owner: "c", family: "gemini", answers: (own as any).output.answers }]).places[2].state, "open");
});

test("what is refused", () => {
  const bad = (r: any) => (checkThird(T, task, r) as any).reason;
  assert.match(bad({ task: "x" }), /submission is for/);
  assert.match(bad({ task: T.id, places: [{ n: 1, pick: "a", why: "a b c" }] }), /answer every place once/);
  assert.match(bad(answer(() => ({ pick: "z" }))), /"pick" is one of a, b, both, neither/);
  assert.match(bad(answer(() => ({ pick: "a", why: "نعم" }))), /say why/);
  assert.match(bad(answer((p) => ({ pick: "neither", own: { t: "كلمة", role: "خبر" } }))), /do not spell/);
});

test("every kind shows its place in words a reader can judge", () => {
  const R = (result: any, output: any = null): Reading[] => [{ owner: "a", family: "claude", result, output }];
  const see = (section: string, t: any, key: string, answers: string[], r = R({})) => (thirdView({ id: "third/x", section: "third", of: "x", of_section: section, places: [{ key, answers }] }, t, r) as any).places[0];
  assert.match(see("meter", { lines: [{ n: 2, sadr: "قفا نبك", ajuz: "بسقط" }] }, "2", ["unscannable", "قِفَا نَبْكِ|بِسِقْطِ"]).a, /no meter fits/);
  assert.match(see("meter", { lines: [{ n: 1, sadr: "قفا نبك", ajuz: "بسقط" }] }, "meter", ["kamil", "tawil"]).a, /الكامل/);
  const s = see("scan", {}, "2", ["عازب", "غازب"], R({ verses: [{ sadr: "أراح الليل عازب", ajuz: "همه" }] })); assert.match(s.text, /الليل ⟦عازب⟧ \| همه/); assert.equal(s.b, "«غازب»");
  assert.match(see("names", { text: "سار زيد إلى مكة" }, "4-7:", ["no", "person"]).text, /سار ⟦زيد⟧ إلى/);
  assert.match(see("dictionary", { text: "الخلر : نبات أعجمي قيل هو الجلبان" }, "sense@1-3", ["no", "yes"]).text, /⟦نبات أعجمي⟧/);
  assert.match(see("sharh", { candidates: [{ id: "c1", source: { title: "فتح الباري" }, text: "قوله إنما الأعمال أي صحتها" }] }, "c1", ["no:::-", "yes:::0-17"]).b, /yes، «قوله إنما الأعمال»/);
  assert.match(see("lemma", { words: ["ملك", "جار"] }, "1", ["noun:جور", "verb:جور"]).b, /verb، جور/);
  assert.match(see("harakat", {}, "0:1", ["كَرِيمٌ", "كَرِيمٍ"], R(null, { lines: ["زَيْدٌ كَرِيمٌ"] })).text, /زيد ⟦كريم⟧/);
});

test("a judge who finds neither record right gives the right one, and the kind's own checker reads it", () => {
  const text = "وقال الفراء هذه لغة تميم في الكلمة وأما أهل الحجاز فيقولون غير ذلك في كلامهم كله", key = "0-40", t: any = { id: "third/fiqh/x/1", section: "third", of: "fiqh/x/1", of_section: "fiqh", places: [{ key, answers: ["no", "says=x"] }] }, task: any = { id: "fiqh/x/1", section: "fiqh", text, places: [{ n: 1, at: [0, 40], words: text.slice(0, 40) }] };
  const send = (own: any) => checkThird(t, task, { task: t.id, places: [{ n: 1, pick: "neither", own, why: "ليس في الموضع شيء من هذا" }] }) as any;
  assert.equal(send({ no: true }).verdict, "ACCEPTED"); assert.deepEqual(send({ no: true }).output.answers, { [key]: ["no"] });
  assert.match(send({ nonsense: "x" }).reason, /this place's record/);
  assert.equal((thirdView(t, task, []) as any).own, true); assert.equal((thirdView({ ...t, of_section: "proverb", places: [] }, { text }, []) as any).own, false);
});

test("two ways of cutting an entry are one question, and its answer says yes or no of every piece", () => {
  const text = "تع تعا وتعة إذا قاء مثل قولهم قاء يقيء", S = (L: [string, string][]) => ({ segments: L.map(([type, t]) => ({ type, text: t })) }), r = (owner: string, family: string, result: any): Reading => ({ owner, family, result, output: {} });
  const w = [r("x", "claude", S([["headword", "تع تعا وتعة"], ["sense", "إذا قاء"], ["example", "مثل قولهم قاء يقيء"]])), r("y", "gpt", S([["headword", "تع"], ["form", "تعا وتعة"], ["sense", "إذا قاء"], ["form", "مثل قولهم قاء يقيء"]]))];
  const st = standingOf("dictionary", w), t = thirdTask("dict/x/e1", "dictionary", st.places)!, v = thirdView(t, { text }, w) as any;
  assert.equal(st.open.length, 5); assert.equal(v.places.length, 2);
  assert.match(v.places[0].text, /⟦تع تعا وتعة⟧ إذا قاء/); assert.match(v.places[0].a, /headword «تع» then form «تعا وتعة»/); assert.match(v.places[1].a, /example «مثل قولهم قاء يقيء»/);
  const why = "ما بعد اللفظ الأول تصريف له", c = checkThird(t, { text }, { task: t.id, places: [{ n: 1, pick: "a", why }, { n: 2, pick: "a", why }] }) as any;
  assert.equal(c.verdict, "ACCEPTED"); assert.deepEqual(c.output.answers, { "headword@0-3": ["no"], "headword@0-1": ["yes"], "form@1-3": ["yes"], "example@5-9": ["yes"], "form@5-9": ["no"] });
  const end = standingOf("dictionary", w, [{ owner: "z", family: "gemini", answers: c.output.answers }]); assert.equal(end.open.length, 0); assert.ok(end.closed);
  const none = checkThird(t, { text }, { task: t.id, places: [{ n: 1, pick: "neither", why }, { n: 2, pick: "a", why }] }) as any; assert.equal(none.output.neither.length, 3);
});

test("a pause mark that stands alone in a verse is not counted as a word", () => {
  const v = thirdView({ id: "third/x", section: "third", of: "x", of_section: "irab", places: [{ key: "1:sadr:2", answers: ["كريم=خبر:رفع:", "كريم=نعت:رفع:"] }] }, { lines: [{ n: 1, sadr: "الرجل ۖ جار كريم", ajuz: "" }] }, []) as any;
  assert.equal(v.places[0].text, "الرجل جار ⟦كريم⟧");
});
