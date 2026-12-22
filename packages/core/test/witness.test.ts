import { test } from "node:test";
import assert from "node:assert/strict";
import { witness, worthOf, independent } from "../src/witness.ts";

// A poem of Antara as the site's diwan has it, and as page 17 of the 1893 print gives it.
const ours = ["أعاتب دهرا لا يلين لعاتب وأطلب أمنا من صروف النوائب", "خدمت أناسا واتخذت أقاربا لعوني ولكن أصبحوا كالعقارب", "ولولا الهوى ما ذل مثلي لمثلهم ولا خضعت أسد الفلا للثعالب", "وليت خيالا منك يا عبل طارقا يرى فيض جفني بالدموع السواكب"];
const page = `١٧
وقال يعاتب دهره ويشكو من جور قومه
اعاتب دهرا لا يلين لعاتب    واطلب امنا من صروف النوائب
خدمت اناسا واتخذت اقاربا    لعوني ولكن اصبحوا كالعارب
ولولا الهوى ما ذل مثلي لمثلهم    ولا خضعت اسد الفلا للثعالب
وليت خيالا منك يا عبل طارقا    يرى فيض جسمي بالدموع السواكب
قافية التاء`;

test("a page of an old print is found and compared line by line", () => {
  const w = witness(ours, page);
  assert.equal(w.holds, true);
  assert.deepEqual(w.lines.map((l) => l.state), ["same", "differs", "same", "differs"]);
  assert.deepEqual([w.lines[3].ours, w.lines[3].theirs], ["جفني", "جسمي"]);
});

test("a page's own signs do not count as differences, and another poem is not a source", () => {
  assert.equal(witness(ours.slice(0, 1), "{{ترويسة|عنوان=عتاب}}\n==النص==\n*أعاتبُ دهرًا لا يلينُ لعاتبٍ…وأطلبُ أمنًا من صروفِ النوائبِ(1)").same, 1);
  assert.equal(witness(ours, "قفا نبك من ذكرى حبيب ومنزل بسقط اللوى بين الدخول فحومل").holds, false);
  assert.equal(witness([], page).holds, false);
  assert.equal(witness(["فيا ليت أن الدهر يدني أحبتي"], "تذكرهم فعلي ووقع مضاربي فياليت ان الدهر يدني احبتي").same, 1);   // one word there, two here
});

test("what a source is worth: a page that can be seen, a named print, or a copy that names nothing", () => {
  assert.equal(worthOf({ pages: true }), "scan");
  assert.equal(worthOf({ press: "دار الكتب المصرية", year: "١٣٤٥" }), "print");
  assert.equal(worthOf({ press: "دار الكتب المصرية" }), "copy");
  assert.equal(worthOf({}), "copy");
});

test("copies back nothing, one print counted twice is one, and a page without the text is none", () => {
  const own = "JK007526";
  assert.equal(independent(own, [{ holds: true, edition: "موقع" }]), 1);
  assert.equal(independent(own, [{ holds: true, pages: true, edition: "بيروت 1893" }, { holds: true, press: "المطبعة الأدبية", year: 1893, edition: "بيروت 1893" }]), 2);
  assert.equal(independent(own, [{ holds: false, pages: true, edition: "القاهرة 1911" }]), 1);
  assert.equal(independent(own, [{ holds: true, pages: true, edition: "بيروت 1893" }, { holds: true, pages: true, edition: "بيروت 1885" }]), 3);
});
