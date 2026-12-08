import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hadithAgreement, bare } from "../agreement.ts";

const N1 = { isnad: "حدثنا عبد الله بن يوسف قال أخبرنا مالك عن هشام بن عروة عن أبيه عن عائشة أم المؤمنين رضي الله عنها", matn: "أن الحارث بن هشام رضي الله عنه سأل رسول الله صلى الله عليه وسلم فقال يا رسول الله كيف يأتيك الوحي" };
const N2 = { isnad: "حدثنا يحيى بن بكير قال حدثنا الليث عن عقيل عن ابن شهاب عن عروة بن الزبير عن عائشة أم المؤمنين", matn: "أنها قالت أول ما بدئ به رسول الله صلى الله عليه وسلم من الوحي الرؤيا الصالحة في النوم فكان لا يرى رؤيا إلا جاءت مثل فلق الصبح" };
const N3 = { isnad: "حدثنا موسى بن إسماعيل قال حدثنا أبو عوانة قال حدثنا موسى بن أبي عائشة قال حدثنا سعيد بن جبير", matn: "عن ابن عباس في قوله تعالى لا تحرك به لسانك لتعجل به قال كان رسول الله صلى الله عليه وسلم يعالج من التنزيل شدة" };

test("each narration is read against the other edition by its words, not its number", () => {
  const root = mkdtempSync(join(tmpdir(), "agree-"));
  mkdirSync(join(root, "data/hadith/editions"), { recursive: true });
  writeFileSync(join(root, "data/hadith/bukhari.json"), JSON.stringify({ source: { repo: "t" }, hadiths: [
    { id: "bukhari/1", ...N1 }, { id: "bukhari/2", ...N2 }, { id: "bukhari/3", ...N3 },
  ] }));
  // The edition numbers them differently, writes «ما لك» apart, adds a word to the second, and has a heading.
  writeFileSync(join(root, "data/hadith/editions/bukhari-sultaniyya.json"), JSON.stringify({ source: { repo: "t" }, hadiths: [
    { id: "s/10", book: "كتاب بدء الوحي", chapter: "باب كيف كان بدء الوحي", isnad: N1.isnad.replace("مالك", "مالك،"), matn: N1.matn, page: { v: 1, p: 6 } },
    { id: "s/11", chapter: "باب", isnad: N2.isnad, matn: N2.matn.replace("في النوم", "في النوم الصادقة"), page: { v: 1, p: 7 } },
  ] }));
  const r = hadithAgreement("bukhari", root);
  assert.equal(r.units["bukhari/1"].s.sultaniyya, "a");
  assert.deepEqual(r.units["bukhari/1"].at!.sultaniyya, { id: "s/10", v: 1, p: 6 });
  assert.equal(r.units["bukhari/2"].s.sultaniyya, "d");
  assert.deepEqual(r.units["bukhari/2"].d!.sultaniyya, [["", "الصادقة"]]);
  assert.equal(r.units["bukhari/3"].s.sultaniyya, "x");
  assert.deepEqual(r.counts, { units: 3, agree: 1, differs: 1, absent: 1 });
});

test("words shown in a difference lose the punctuation around them", () => {
  assert.equal(bare("«تغنيان، وتدففان،»"), "تغنيان وتدففان");
});
