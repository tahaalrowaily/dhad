import { test } from "node:test";
import assert from "node:assert/strict";
import { settle, relate, placesOf, familyOf, openPlaces, knownPlaces, testReading, type Reading } from "../src/settle.ts";

const W = (w: string, role: string, cs = "", more: object = {}) => ({ w, role, ...(cs ? { case: cs } : {}), ...more });
const irab = (owner: string, family: string | null, sadr: any[]): Reading => ({ owner, family, output: null, result: { lines: [{ n: 1, sadr, ajuz: [] }] } });
const waw = (role: string) => ({ w: "وَالْعَصْرِ", parts: [{ t: "وَ", role }, { t: "الْعَصْرِ", role: "اسم مجرور", case: "خفض" }] });
const states = (p: { state: string }[]) => p.map((x) => x.state).join(" ");

test("one reader; then two of different families who say the same", () => {
  const a = irab("a", "claude", [W("الصَّبْرُ", "مبتدأ", "رفع")]), b = irab("b", "deepseek", [W("الصَّبْرُ", "مبتدأ", "رفع")]);
  assert.equal(states(settle("irab", [a])), "one");
  assert.equal(states(settle("irab", [a, b])), "agreed");
});

test("two copies of one company's AI are not two opinions, nor is an unknown one", () => {
  const w = [W("الصَّبْرُ", "مبتدأ", "رفع")];
  const p = settle("irab", [irab("a", "claude", w), irab("b", "claude", w)]);
  assert.equal(p[0].state, "one"); assert.equal(p[0].kin, true);
  assert.equal(settle("irab", [irab("a", "claude", w), irab("b", null, w)])[0].state, "one");
});

test("one person's two accounts count once", () => {
  const w = [W("الصَّبْرُ", "مبتدأ", "رفع")];
  assert.equal(settle("irab", [irab("a", "claude", w), irab("a2", "gpt", w)], [], () => "a")[0].state, "one");
});

test("one word in dispute leaves the other words agreed", () => {
  const p = settle("irab", [irab("a", "claude", [W("الصَّبْرُ", "مبتدأ", "رفع"), W("جَمِيلٌ", "خبر", "رفع")]), irab("b", "gpt", [W("الصَّبْرُ", "مبتدأ", "رفع"), W("جَمِيلٌ", "نعت", "رفع")])]);
  assert.equal(states(p), "agreed open");
  assert.deepEqual(openPlaces(p), ["1:sadr:1"]);
});

test("saying more is not disagreeing: the fuller answer is kept", () => {
  const p = settle("irab", [irab("a", "deepseek", [waw("حرف")]), irab("b", "claude", [waw("حرف جر")])]);
  assert.equal(p[0].state, "agreed"); assert.match(p[0].answers[0], /حرف جر/);
  // A verb left whole, and the same verb cut from its pronoun.
  const whole = W("قَالُوا", "فعل ماض", "مبني"), cut = { w: "قَالُوا", parts: [{ t: "قَالُ", role: "فعل ماض", case: "مبني" }, { t: "وا", role: "فاعل", case: "مبني", place: "رفع" }] };
  const q = settle("irab", [irab("a", "deepseek", [whole]), irab("b", "claude", [cut])]);
  assert.equal(q[0].state, "agreed"); assert.match(q[0].answers[0], /فاعل/);
  // Whole, but called something else: a real difference.
  assert.equal(settle("irab", [irab("a", "deepseek", [W("قَالُوا", "مبتدأ", "رفع")]), irab("b", "claude", [cut])])[0].state, "open");
});

test("a vague answer that fits both sides backs neither", () => {
  const p = settle("irab", [irab("a", "deepseek", [waw("حرف")]), irab("b", "claude", [waw("حرف عطف")]), irab("c", "gpt", [waw("حرف استئناف")])]);
  assert.equal(p[0].state, "open");
});

test("a third AI, asked about that word alone, settles it, or says both are right", () => {
  const two = [irab("a", "deepseek", [waw("حرف عطف")]), irab("b", "claude", [waw("حرف استئناف")])], k = "1:sadr:0";
  const is = (role: string) => placesOf("irab", irab("x", null, [waw(role)]).result, null).get(k)!;
  const s = settle("irab", two, [{ owner: "c", family: "gpt", answers: { [k]: [is("حرف عطف")] } }]);
  assert.equal(s[0].state, "settled"); assert.match(s[0].answers[0], /عطف/);
  const b = settle("irab", two, [{ owner: "c", family: "gpt", answers: { [k]: [is("حرف عطف"), is("حرف استئناف")] } }]);
  assert.equal(b[0].state, "both"); assert.equal(b[0].answers.length, 2);
  // A third answer of its own settles nothing, and neither does one of the first two voting again.
  assert.equal(settle("irab", two, [{ owner: "c", family: "gpt", answers: { [k]: [is("حرف جر")] } }])[0].state, "open");
  assert.equal(settle("irab", two, [{ owner: "a", family: "gpt", answers: { [k]: [is("حرف عطف")] } }])[0].state, "open");
  // Nor one from the family of the side it takes: the same AI would only repeat itself.
  assert.equal(settle("irab", two, [{ owner: "c", family: "deepseek", answers: { [k]: [is("حرف عطف")] } }])[0].state, "open");
});

test("poetry: line by line, and a missing mark is not a different reading", () => {
  const poem = (owner: string, family: string, l2: string): Reading => ({ owner, family, output: null, result: { meter: "tawil", lines: [{ n: 1, sadr: "قِفَا نَبْكِ", ajuz: "بِسِقْطِ" }, { n: 2, sadr: l2, ajuz: "" }] } });
  assert.equal(states(settle("meter", [poem("a", "claude", "تَكْشِفُ الْبَلْوَى"), poem("b", "gpt", "تُكْشَفُ الْبَلْوَى")])), "agreed agreed open");
  assert.equal(states(settle("meter", [poem("a", "claude", "تَكْشِفُ الْبَلْوَى"), poem("b", "gpt", "تَكْشِفُ البَلوَى")])), "agreed agreed agreed");
});

test("a line one AI gave up on is not in dispute: it has one reading and waits for a second", () => {
  const poem = (owner: string, family: string, l1: object): Reading => ({ owner, family, output: null, result: { meter: "tawil", lines: [{ n: 1, ...l1 }] } });
  const line = { sadr: "قِفَا نَبْكِ", ajuz: "بِسِقْطِ" }, no = { unscannable: true };
  assert.equal(states(settle("meter", [poem("a", "claude", line), poem("b", "gpt", no)])), "agreed one");
  assert.equal(states(settle("meter", [poem("a", "claude", no), poem("b", "gpt", no)])), "agreed agreed");
});

test("kinds where the AI finds things: what one missed is asked about, the rest stands", () => {
  const names = (owner: string, family: string, marks: any[]): Reading => ({ owner, family, result: {}, output: { marks } });
  const p = settle("names", [names("a", "claude", [{ label: "person", start: 0, end: 3 }, { label: "place", start: 9, end: 10 }]), names("b", "gpt", [{ label: "person", start: 0, end: 3 }])]);
  assert.deepEqual(Object.fromEntries(p.map((x) => [x.key, x.state])), { "0-3:": "agreed", "9-10:": "open" });
});

test("hidden tests come from the agreed places, and a wrong answer is caught", () => {
  const good = [W("الصَّبْرُ", "مبتدأ", "رفع"), W("جَمِيلٌ", "خبر", "رفع")], known = knownPlaces(settle("irab", [irab("a", "claude", good), irab("b", "gpt", good)]));
  assert.deepEqual(testReading("irab", known, irab("c", "gemini", good)), { asked: 2, right: 2 });
  assert.deepEqual(testReading("irab", known, irab("c", "gemini", [good[0], W("جَمِيلٌ", "مضاف إليه", "خفض")])), { asked: 2, right: 1 });
});

test("the company behind a model's name", () => {
  assert.deepEqual(["claude-sonnet-5-5", "deepseek/deepseek-v4.1-flash", "gpt-6.3-astra", "gemini-4-hydrogen", "unknown", ""].map(familyOf), ["claude", "deepseek", "gpt", "gemini", null, null]);
  assert.equal(relate("gloss", "x", "y"), "conflict");
});

// ---------- typed pages, verses in books, passages ----------
import { standingOf, agreedReading, layOver, tally } from "../src/settle.ts";
const page = (owner: string, family: string, result: any): Reading => ({ owner, family, result, output: null });

test("a typed page is compared word by word, whatever its paragraphs and spaces", () => {
  const a = page("a", "claude", { verses: [{ sadr: "وصدر أراح الليل", ajuz: "تضاعف فيه الحزن" }], prose: ["قال أبو عمرو و بابه", "ثم رجع"] });
  const b = page("b", "gpt", { verses: [{ sadr: "وصدر اراح الليل", ajuz: "تضاعف فيه الخزن" }], prose: ["قال أبو عمرو وبابه ثم رجع"] });
  const s = standingOf("scan", [a, b]);
  assert.equal(s.open.length, 1); assert.equal(s.closed, false); assert.equal(tally(s.places).agreed, s.places.length - 1);
  const c = standingOf("scan", [a, b], [{ owner: "c", family: "gemini", answers: { [s.open[0]]: ["الخزن"] } }]);
  assert.equal(c.closed, true);
  assert.equal(agreedReading("scan", [a, b], c.places)!.result.verses[0].ajuz, "تضاعف فيه الخزن");
});

test("laying one typing over another: a word more, a word less, two for one", () => {
  const over = (a: string, b: string) => [...layOver(a.split(" "), b.split(" "))];
  assert.deepEqual(over("ا ب ج د", "ا ب ج د"), []);
  assert.deepEqual(over("ا ب ج د", "ا ب د"), [[2, ""]]);
  assert.deepEqual(over("ا ب د", "ا ب ج د"), [[1, "ب ج"]]);
  assert.deepEqual(over("ا ب ج د", "ا س د"), [[1, "س"], [2, ""]]);
  assert.deepEqual(over("ا بج د", "ا ب ج د"), []);
});

test("a verse in a book settles line by line; prose against verse is a dispute", () => {
  const v = (n: number, sadr: string) => ({ n, sadr, ajuz: "بِسِقْطِ" });
  const s = standingOf("verse", [page("a", "claude", { lines: [v(1, "قِفَا"), v(2, "نَبْكِ")] }), page("b", "gpt", { lines: [v(1, "قِفَا"), { n: 2, not_verse: true }] })]);
  assert.deepEqual(s.places.map((p) => p.state), ["agreed", "open"]);
});

test("the same yes shown by other words of the passage agrees; yes against no does not", () => {
  const l = (owner: string, family: string, links: any[]): Reading => ({ owner, family, result: null, output: { links } });
  const yes = (id: string, start: number, end: number) => ({ id, yes: true, quote: { start, end } });
  const s = standingOf("sharh", [l("a", "claude", [yes("c1", 0, 20), yes("c2", 5, 9)]), l("b", "gpt", [yes("c1", 50, 90), { id: "c2", yes: false }])]);
  assert.deepEqual(s.places.map((p) => [p.key, p.state]), [["c1", "agreed"], ["c2", "open"]]);
});

test("two families who both found nothing close the item; what one found and the other passed over is a dispute", () => {
  const m = (owner: string, family: string, marks: any[]): Reading => ({ owner, family, result: null, output: marks.length ? { marks } : { none: true, marks: [] } });
  assert.equal(standingOf("names", [m("a", "claude", []), m("b", "gpt", [])]).closed, true);
  assert.equal(standingOf("names", [m("a", "claude", [])]).closed, false);
  const s = standingOf("names", [m("a", "claude", []), m("b", "gpt", [{ label: "place", start: 1, end: 5 }])]);
  assert.deepEqual(s.open, ["1-5:"]);
});

test("the reading shown takes each word from the reader whose word stood", () => {
  const a = irab("a", "claude", [W("الصَّبْرُ", "مبتدأ", "رفع"), W("جَمِيلٌ", "نعت", "رفع")]), b = irab("b", "gpt", [W("الصَّبْرُ", "فاعل", "رفع"), W("جَمِيلٌ", "خبر", "رفع")]);
  const key = (i: number, w: any) => placesOf("irab", { lines: [{ n: 1, sadr: [w], ajuz: [] }] }, null).get("1:sadr:0")!;
  const s = standingOf("irab", [a, b], [{ owner: "c", family: "gemini", answers: { "1:sadr:0": [key(0, W("الصَّبْرُ", "مبتدأ", "رفع"))], "1:sadr:1": [key(1, W("جَمِيلٌ", "خبر", "رفع"))] } }]);
  assert.equal(s.closed, true);
  assert.deepEqual(agreedReading("irab", [a, b], s.places)!.result.lines[0].sadr.map((w: any) => w.role), ["مبتدأ", "خبر"]);
});

test("the same parsing said another way is no dispute", () => {
  const same = (a: string, b: string) => { assert.equal(relate("irab", a, b), "finer", `${a} / ${b}`); assert.equal(relate("irab", b, a), "finer", `${b} / ${a}`); };
  same("أنفق=فعل ماض:مبني:+تم=فاعل:مبني:رفع", "أنفقت=فعل ماض:مبني:+م=فاعل:مبني:رفع"); // cut a letter later
  same("كريم=خبر:رفع:", "كريم=خبر إن:رفع:");
  same("سكنا=مفعول به:نصب:", "سكنا=مفعول ثان:نصب:");
  same("مما=حرف::", "م=حرف جر::+ما=اسم مجرور:مبني:خفض");
  same("لم=حرف نفي::", "لم=حرف جزم::");
  for (const [a, b] of [["جميل=خبر:رفع:", "جميل=نعت:رفع:"], ["لا=حرف نفي::", "لا=حرف جزم::"], ["و=حرف عطف::", "و=حرف استئناف::"], ["زيد=مفعول ثان:نصب:", "زيد=حال:نصب:"], ["كريم=خبر:رفع:", "كريم=خبر كان:نصب:"], ["أنفق=فعل ماض:مبني:+تم=فاعل:مبني:رفع", "أنفق=فعل ماض:مبني:+تم=مفعول به:مبني:نصب"]]) assert.equal(relate("irab", a, b), "conflict", `${a} / ${b}`);
  // Of two cuts the one before the pronoun is shown.
  const w = (t: string, u: string) => ({ parts: [{ t, role: "فعل ماض", case: "مبني" }, { t: u, role: "فاعل", case: "مبني", place: "رفع" }] });
  const s = standingOf("irab", [irab("a", "claude", [w("أَنْفَقْتُ", "مْ")]), irab("b", "gpt", [w("أَنْفَقْ", "تُمْ")])]);
  assert.equal(s.closed, true); assert.match(s.places[0].answers[0], /\+تم=/);
});
