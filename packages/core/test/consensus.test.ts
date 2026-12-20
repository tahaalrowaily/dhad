import { test } from "node:test";
import assert from "node:assert/strict";
import { consensus, partsOf, trustLevel, agreedByTwo, sameReading, agreementShare } from "../src/index.ts";

const meter = (owner: string, sadr2: string, independent = true) => ({ owner, section: "meter", independent, output: null,
  result: { meter: "tawil", lines: [{ n: 1, sadr: "قِفَا نَبْكِ", ajuz: "بِسِقْطِ ٱللِّوَى" }, { n: 2, sadr: sadr2, ajuz: "فَتُوضِحَ" }] } });

test("same work from several owners: grouped, counted, ranked", () => {
  const c = consensus([meter("a", "فَتُوضِحَ فَالْمِقْرَاةِ"), meter("b", "فَتُوضِحَ فَالْمِقْرَاةِ"), meter("c", "فَتُوضِحُ فَالْمِقْرَاةِ", false)]);
  assert.equal(c.owners, 3);
  assert.equal(c.independent, 2);
  assert.equal(c.level, "confirmed");          // the largest group of identical results has two owners
  assert.deepEqual(c.groups.map((g) => g.owners.length), [2, 1]);
  const line1 = c.parts.find((p) => p.key.startsWith("1:"))!;
  assert.equal(line1.owners, 3);               // all three agree on line 1
  assert.equal(line1.level, "trusted");
  assert.equal(line1.independent, 2);
});

test("an owner counts once, with their latest result; trust levels", () => {
  const c = consensus([meter("a", "x"), meter("a", "فَتُوضِحَ"), meter("b", "فَتُوضِحَ")]);
  assert.equal(c.owners, 2);
  assert.equal(c.level, "confirmed");
  assert.deepEqual([1, 2, 3, 5].map(trustLevel), ["single", "confirmed", "trusted", "trusted"]);
});

test("parts per section", () => {
  assert.deepEqual(partsOf("citation", null, [{ start: 3, end: 9, refs: ["b", "a"] }]), ["3-9:a,b"]);
  assert.deepEqual(partsOf("dictionary", null, { shape: "headword@0,sense@2" }), ["headword@0", "sense@2"]);
  assert.deepEqual(partsOf("lemma", { words: [{ kind: "noun", root: "أبد" }, { kind: "function" }] }, null), ["0:noun:ءبد", "1:function:"]);
  assert.deepEqual(partsOf("morph", null, { bab: "نصر", forms: [{ form: "IV", slot: "past", key: "IV.past.ءخرج" }] }), ["bab:نصر", "IV.past"]);
});

test("parsing: a word cut into parts another way differs alone, and «لا محل» or nothing says the same", () => {
  const w = (t: string, role: string, c?: string, place?: string) => ({ w: t, t, role, case: c, place });
  const a = { lines: [{ n: 1, sadr: [w("فَقَالَ", "فعل ماض", "مبني", "لا محل"), w("زَيْدٌ", "فاعل", "رفع"), w("فِي", "حرف جر", "لا محل"), w("ٱلدَّارِ", "اسم مجرور", "خفض")], ajuz: [] }] };
  const b = { lines: [{ n: 1, sadr: [{ w: "فَقَالَ", parts: [w("فَ", "حرف عطف"), w("قَالَ", "فعل ماض", "مبني")] }, w("زَيْدٌ", "فاعل", "رفع"), w("فِي", "حرف جر"), w("ٱلدَّارِ", "اسم مجرور", "خفض")], ajuz: [] }] };
  const pa = partsOf("irab", a, null), pb = new Set(partsOf("irab", b, null));
  assert.equal(pa.filter((k) => pb.has(k)).length, 3);
  assert.equal(agreedByTwo("irab", [{ owner: "x", result: a }, { owner: "y", result: b }]), false);
  // A third owner settles the first word: every word now has two owners who agree.
  assert.equal(agreedByTwo("irab", [{ owner: "x", result: a }, { owner: "y", result: b }, { owner: "z", result: a }]), true);
  assert.equal(agreedByTwo("irab", [{ owner: "x", result: a }, { owner: "x", result: a }]), false);
});

test("vowelling: the same reading written another way agrees; a different vowel does not", () => {
  assert.equal(sameReading("إِلَى ٱللَّٰهِ وَحْدَهُۥ "), sameReading("إِلَى اللَّهِ وَحدَهُ"));
  assert.notEqual(sameReading("مُنْصِبُ"), sameReading("مُنْصِبِ"));
  const r = (s: string) => ({ meter: "tawil", lines: [{ n: 1, sadr: s, ajuz: "عَجُزٌ" }] });
  assert.equal(agreedByTwo("meter", [{ owner: "x", result: r("بِٱلْهُدَى") }, { owner: "y", result: r("بِالهُدَى") }]), true);
  assert.equal(agreedByTwo("meter", [{ owner: "x", result: r("بِٱلْهُدَى") }, { owner: "y", result: r("بِالهُدِي") }]), false);
  assert.equal(agreedByTwo("citation", []), null);
});

test("agreement share: a parsing counts word by word, a vowelling line by line, the latest work of each person once", () => {
  const w = (t: string, role: string, c?: string) => ({ w: t, t, role, case: c });
  const a = { lines: [{ n: 1, sadr: [w("قَالَ", "فعل ماض", "مبني"), w("زَيْدٌ", "فاعل", "رفع"), w("فِي", "حرف جر"), w("ٱلدَّارِ", "اسم مجرور", "خفض")], ajuz: [] }] };
  const b = { lines: [{ n: 1, sadr: [w("قَالَ", "فعل ماض", "مبني"), w("زَيْدٌ", "مبتدأ", "رفع"), w("فِي", "حرف جر"), w("ٱلدَّارِ", "اسم مجرور", "خفض")], ajuz: [] }] };
  const c = { lines: [{ n: 1, sadr: [w("قَالَ", "فعل ماض", "مبني"), w("زَيْدٌ", "مبتدأ", "رفع"), w("فِي", "حرف عطف"), w("ٱلدَّارِ", "مفعول به", "نصب")], ajuz: [] }] };
  assert.equal(agreementShare("irab", { result: a, output: null }, [{ owner: "y", result: a, output: null }]), 1);
  assert.equal(agreementShare("irab", { result: a, output: null }, [{ owner: "y", result: b, output: null }]), 0.75);
  assert.equal(agreementShare("irab", { result: a, output: null }, [{ owner: "y", result: c, output: null }]), 0.25);
  // A word counts when any other person gave it the same.
  assert.equal(agreementShare("irab", { result: a, output: null }, [{ owner: "y", result: c, output: null }, { owner: "z", result: b, output: null }]), 0.75);
  // Each person's latest work counts, not an earlier one.
  assert.equal(agreementShare("irab", { result: a, output: null }, [{ owner: "y", result: a, output: null }, { owner: "y", result: c, output: null }]), 0.25);
  const r = (s1: string, s2: string, meter = "tawil") => ({ meter, lines: [{ n: 1, sadr: s1, ajuz: "عَجُزٌ" }, { n: 2, sadr: s2, ajuz: "عَجُزٌ" }] });
  // Meter and two lines: the meter and the first line agree, the second does not.
  assert.equal(agreementShare("meter", { result: r("بِٱلْهُدَى", "قَالَ"), output: null }, [{ owner: "y", result: r("بِالهُدَى", "قِيلَ"), output: null }]), 2 / 3);
  // Nobody else, or nothing to compare in parts: null, and the caller falls back to whether the item closed.
  assert.equal(agreementShare("irab", { result: a, output: null }, []), null);
  assert.equal(agreementShare("oss", { result: {}, output: {} }, [{ owner: "y", result: {}, output: {} }]), null);
  // Other kinds compare their parts.
  assert.equal(agreementShare("proverb", { result: {}, output: { shape: "a,b" } }, [{ owner: "y", result: {}, output: { shape: "a,c" } }]), 0.5);
});
