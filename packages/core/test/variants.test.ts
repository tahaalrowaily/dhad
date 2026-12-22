// Which word is right where two copies differ: what is asked, what the agent sees, what is accepted, and how two answers meet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkVariants, lettered, variantPlaces, variantPrice, variantTask, variantView, worthAsking, type VariantCut } from "../src/variants.ts";
import { SETTLED, standingOf } from "../src/settle.ts";
import { wayOf } from "../src/ways.ts";

const raw = "# حدثنا القاضي قال: دخلت البصرة سنة تسعمائة، فرأيت بها ~~ المضر بن أحمد، وكان من أهل العلم PageV01P010 والأدب، ثم خرج إلى الشام فمات بها.";
const at = (w: string): [number, number] => { const s = raw.indexOf(w); return [s, s + w.length]; };
const slim: VariantCut = { id: "variant/0300Test.Kitab/00001", section: "variant", book: { title: "كتاب" }, _cut: { ref: "1:0:1", from: 0, to: raw.length }, places: [at("تسعمائة"), at("المضر")], v: [[["وتسمعائة", [0, 1]]], [["النضر", [0]], ["المصر", [1]]]], prints: ["طبعة بيروت", "طبعة القاهرة"] };
// The offsets of a line are into the part's text as the reader sees it, without the file's marks.
const clean = variantTask({ ...slim, places: [[0, 1], [0, 1]] }, raw).text, put = (w: string): [number, number] => { const s = clean.indexOf(w); return [s, s + w.length]; };
const task = variantTask({ ...slim, places: [put("تسعمائة"), put("المضر")] }, raw);

test("the text's own word is the first reading of a place", () => {
  assert.deepEqual(task.places.map((p) => p.readings), [["تسعمائة", "وتسمعائة"], ["المضر", "النضر", "المصر"]]);
  assert.ok(!/PageV|~~|#/.test(task.text));
});
test("the agent gets the passage with the words taken out, and nothing says which copy has which", () => {
  const v = variantView(task), s = JSON.stringify(v);
  assert.match(v.text, /سنة ⟦1⟧، فرأيت بها\s+⟦2⟧ بن أحمد/); assert.ok(!/بيروت|القاهرة|readings|from|"at"/.test(s));
  assert.deepEqual(v.places.map((p: any) => [p.a, p.b, p.c].filter(Boolean).sort()), task.places.map((p) => [...p.readings].sort()));
});
test("the site's own word is not always the same letter", () => {
  const first = Array.from({ length: 400 }, (_, i) => lettered(`variant/x/${i}`, { n: 1, readings: ["أ", "ب"] })[0]).filter((x) => x === 0).length;
  assert.ok(first > 140 && first < 260, String(first));
  assert.deepEqual([...lettered("variant/x/7", { n: 2, readings: ["أ", "ب", "ج"] })].sort(), [0, 1, 2]);
});
const letterOf = (n: number, reading: number) => "abc"[lettered(task.id, task.places[n - 1]).indexOf(reading)], why = "هو المعروف في كتب التراجم";
const answer = (a: any, b: any) => ({ task: task.id, picks: [{ n: 1, why, ...a }, { n: 2, why, ...b }] });
test("a letter is read back as the copy it stands for", () => {
  const r: any = checkVariants(task, answer({ pick: letterOf(1, 0) }, { pick: letterOf(2, 1) })); assert.equal(r.verdict, "ACCEPTED", r.reason);
  assert.deepEqual(r.output.picks.map((p: any) => p.pick), [0, 1]); assert.equal(r.output.picks[1].here, "المضر"); assert.deepEqual(r.output.picks[1].others, [["النضر", ["طبعة بيروت"]], ["المصر", ["طبعة القاهرة"]]]);
  assert.deepEqual([...variantPlaces(r.output).values()], ["0", "1"]);
});
test("what is refused: a place left out, no reason, a reason that is not Arabic, a letter that is not there, a word already given", () => {
  const bad = (s: any, re: RegExp) => { const r: any = checkVariants(task, s); assert.equal(r.verdict, "REJECTED"); assert.match(r.reason, re); };
  bad({ task: task.id, picks: [{ n: 1, pick: "a", why }] }, /every place once/); bad(answer({ pick: "a", why: "" }, { pick: "a" }), /place 1: "why"/); bad(answer({ pick: "a" }, { pick: "a", why: "the known name of the man" }), /place 2: "why"/);
  bad(answer({ pick: "c" }, { pick: "a" }), /place 1: "pick" is one of a, b, both, neither/); bad(answer({ pick: "neither" }, { pick: "a" }), /comes with "own"/); bad(answer({ pick: "neither", own: "تسعمائة" }, { pick: "a" }), /one of the readings/); bad(answer({ pick: "a", own: "سبعمائة" }, { pick: "a" }), /goes with "neither" only/);
  assert.equal(checkVariants(task, answer({ pick: "neither", own: "سبعمائة" }, { pick: "both" })).verdict, "ACCEPTED");
});
test("two who choose the same word agree on that place; the other place alone is in dispute", () => {
  assert.ok(SETTLED.has("variant")); assert.equal(wayOf("variant"), "judge");
  const read = (id: number, owner: string, family: string, a: any, b: any) => { const result = answer(a, b), r: any = checkVariants(task, result); return { id, owner, family, model: family, points: 1, at: "", result, output: r.output }; };
  const s = standingOf("variant", [read(1, "anna", "claude", { pick: letterOf(1, 0) }, { pick: letterOf(2, 1) }), read(2, "badr", "gpt", { pick: letterOf(1, 0) }, { pick: "both" })] as any, [], undefined as any);
  assert.deepEqual(s.places.map((p) => p.state), ["agreed", "open"]); assert.equal(s.closed, false);
});
test("what is asked: a letter that changes the word, not a spelling, a shortened word or another wording", () => {
  for (const [a, b] of [["قضاة", "قصاة"], ["تسعمائة", "تسمعائة"], ["جريج", "جريح"], ["المضر", "النضر"], ["البصرة", "النصرة"], ["إلى", "إلا"], ["عل", "على"], ["البزاز", "البزار"], ["لأنه", "لأن"], ["كان", "كانت"], ["عمر", "عمرو"]]) assert.ok(worthAsking(a, b), `${a} / ${b}`);
  for (const [a, b] of [["الصلاة", "الصلوة"], ["حدثنا", "ثنا"], ["فقال", "وقال"], ["العاص", "العاصي"], ["ذهب", "انطلق"], ["صلى الله عليه", "عليه السلام"], ["إبراهيم", "ابرهيم"], ["بغداذ", "بغداد"], ["البغداذي", "البغدادي"], ["داود", "داؤد"], ["منجا", "منجى"], ["الزنى", "الزنا"], ["وسئل", "وسيل"], ["الوطء", "الوطي"], ["الصائغ", "الصايغ"], ["يجزي", "يجزئ"], ["يستهزؤون", "يستهزؤن"], ["ذاك", "ذلك"], ["المؤلمة", "المولمة"], ["علي", "على"]]) assert.ok(!worthAsking(a, b), `${a} / ${b}`);
});
test("the price grows with the places, and stops", () => { assert.deepEqual([1, 4, 8, 40].map(variantPrice), [3, 5, 8, 12]); });
