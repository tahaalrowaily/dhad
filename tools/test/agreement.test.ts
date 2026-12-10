import { test } from "node:test";
import assert from "node:assert/strict";
import { compare, openitiStream, bare } from "../agreement.ts";

const N1 = { isnad: "حدثنا عبد الله بن يوسف قال أخبرنا مالك عن هشام بن عروة عن أبيه عن عائشة أم المؤمنين رضي الله عنها", matn: "أن الحارث بن هشام رضي الله عنه سأل رسول الله صلى الله عليه وسلم فقال يا رسول الله كيف يأتيك الوحي" };
const N2 = { isnad: "حدثنا يحيى بن بكير قال حدثنا الليث عن عقيل عن ابن شهاب عن عروة بن الزبير عن عائشة أم المؤمنين", matn: "أنها قالت أول ما بدئ به رسول الله صلى الله عليه وسلم من الوحي الرؤيا الصالحة في النوم فكان لا يرى رؤيا إلا جاءت مثل فلق الصبح" };
const N3 = { isnad: "حدثنا موسى بن إسماعيل قال حدثنا أبو عوانة قال حدثنا موسى بن أبي عائشة قال حدثنا سعيد بن جبير", matn: "عن ابن عباس في قوله تعالى لا تحرك به لسانك لتعجل به قال كان رسول الله صلى الله عليه وسلم يعالج من التنزيل شدة" };

test("each narration is read against the other edition by its words, not its number", () => {
  const base = [N1, N2, N3].map((h, i) => ({ id: "bukhari/" + (i + 1), text: h.isnad + " " + h.matn }));
  // The edition numbers them differently, writes «مالك،» with a comma, adds a word to the second, has headings
  // between narrations, and lacks the third. Its page marks give each narration's place in the print.
  const print = "PageV01P005 كتاب بدء الوحي باب كيف كان بدء الوحي " + N1.isnad.replace("مالك", "مالك،") + " " + N1.matn +
    " PageV01P006 باب " + N2.isnad + " " + N2.matn.replace("في النوم", "في النوم الصادقة") + " PageV01P007";
  const r = compare(base, [{ id: "sultaniyya", label: "الطبعة السلطانية", lineage: "بولاق", stream: () => openitiStream(print) }]);
  assert.equal(r.units["bukhari/1"].s.sultaniyya, "a");
  assert.deepEqual(r.units["bukhari/1"].at!.sultaniyya, { v: 1, p: 6 });
  assert.equal(r.units["bukhari/2"].s.sultaniyya, "d");
  assert.deepEqual(r.units["bukhari/2"].d!.sultaniyya, [["", "الصادقة"]]);
  assert.equal(r.units["bukhari/3"].s.sultaniyya, "x");
  assert.deepEqual({ units: r.counts.units, agree: r.counts.agree, differs: r.counts.differs, absent: r.counts.absent }, { units: 3, agree: 1, differs: 1, absent: 1 });
});

test("words shown in a difference lose the punctuation around them", () => {
  assert.equal(bare("«تغنيان، وتدففان،»"), "تغنيان وتدففان");
});
