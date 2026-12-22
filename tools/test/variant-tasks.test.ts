// Cutting the tasks: the places two copies differ in, and the passages they are asked about in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { asOne } from "../../packages/core/src/variants.ts";
import { differing, passages, quranRuns, PASSAGE, PLACES } from "../variant-tasks.ts";
import { linesOf } from "../made-tasks.ts";
import { openitiStream } from "../agreement.ts";
import { variantTask } from "../../packages/core/src/variants.ts";

const words = "ثم سار القوم إلى المدينة وكان معهم رجل من أهل الكوفة يعرف أخبار الناس وأيامهم فنزلوا عند بئر قديمة وأقاموا هناك حتى طلع الفجر ثم رحلوا نحو الجبل".split(" ");
const page = (n: number, word: string) => `# ${words.slice(n % 9).join(" ")} ${word} ${words.slice(0, 12 + (n % 7)).join(" ")} PageV01P${String(n + 1).padStart(3, "0")}`;
const N = 40, ours = Array.from({ length: N }, (_, i) => page(i, i === 5 ? "القصاة" : i === 20 ? "الصلاة" : "الخبر")).join("\n"), theirs = Array.from({ length: N }, (_, i) => page(i, i === 5 ? "القضاة" : i === 20 ? "الصلوة" : "الخبر")).join("\n");

test("a miscopied word is found, a spelling is not, and the passage around it is the book's own text", () => {
  const f = differing([{ clean: linesOf(ours).clean }], [openitiStream(theirs)], quranRuns([]));
  assert.equal(f[0].length, 1); assert.deepEqual([...f[0][0].others.keys()], ["القضاة"]);
  const U = passages(ours, "1:0:9", 1, f[0]); assert.equal(U.length, 1);
  const [ref, from, to, at, part, , , v] = U[0], t = variantTask({ id: "variant/x/00001", section: "variant", book: { title: "" }, _cut: { ref, from, to }, places: [[at[0], at[1]]], v, prints: ["أخرى"] }, ours);
  assert.deepEqual(t.places[0].readings, ["القصاة", "القضاة"]); assert.equal(part, 1); assert.ok(t.text.length <= PASSAGE + 400 && t.text.includes("القصاة"));
});
test("a copy full of slips is not asked about, nor a word inside a verse of the Quran", () => {
  const bad = Array.from({ length: N }, (_, i) => page(i, "الحبر")).join("\n");
  assert.equal(differing([{ clean: linesOf(ours).clean }], [openitiStream(bad)], quranRuns([]))[0].length, 0);
  const verse = quranRuns([[...words.slice(-2), "القصاة"].join(" ")]);
  assert.equal(differing([{ clean: linesOf(ours).clean }], [openitiStream(theirs)], verse)[0].length, 0);
});
test("a passage holds a few places only", () => {
  const raw = Array.from({ length: 30 }, (_, i) => `# ${words.slice(0, 6).join(" ")} كلمة${"ابتثجحخدذرزسشصضطظعغفقكلمنهويا"[i]} ${words.slice(6, 9).join(" ")}`).join("\n"), clean = linesOf(raw).clean;
  const found = [...clean.matchAll(/كلمة\S/g)].map((m) => ({ at: [m.index, m.index + m[0].length] as [number, number], others: new Map([["كلمه", new Set([0])]]) }));
  const U = passages(raw, "1:0:9", 1, found); assert.equal(U.reduce((n, u) => n + u[7].length, 0), 30); assert.ok(U.every((u) => u[7].length <= PLACES));
});

test("two spellings of one reading are given once, with the copies of both", () => {
  assert.deepEqual(asOne([["ننتهى", [0]], ["ننتهي", [2, 1]], ["تبتدئ", [3]]]), [["ننتهى", [0, 1, 2]], ["تبتدئ", [3]]]);
  assert.deepEqual(asOne([["إلى", [0]], ["إلا", [1]]]), [["إلى", [0]], ["إلا", [1]]]);
});
