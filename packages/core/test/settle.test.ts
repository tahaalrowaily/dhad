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
