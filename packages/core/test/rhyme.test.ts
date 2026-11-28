import { test } from "node:test";
import assert from "node:assert/strict";
import { lineRhyme, poemRhyme } from "../src/index.ts";

test("rhyme: letter, vowel, ردف, تأسيس and pattern of single lines", () => {
  const a = lineRhyme("بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ");
  assert.deepEqual([a.rawi, a.vowel, a.wasl, a.ridf, a.tasis, a.pattern], ["ل", "i", "ي", null, false, "المتدارك"]);
  const b = lineRhyme("كَأَنَّ جَبِينَهُۥ سَيْفٌ صَقِيلُ");
  assert.deepEqual([b.rawi, b.vowel, b.ridf, b.pattern], ["ل", "u", "ي", "المتواتر"]);
  const c = lineRhyme("بِهِنَّ فُلُولٌ مِنْ قِرَاعِ ٱلْكَتَائِبِ");
  assert.deepEqual([c.rawi, c.tasis, c.dakhil, c.pattern], ["ب", true, "ئ", "المتدارك"]);
  const d = lineRhyme("وَأَسْمَعَتْ كَلِمَاتِي مَنْ بِهِۦ صَمَمُ");
  assert.equal(d.pattern, "المتراكب");
  const e = lineRhyme("فَٱلْيَوْمَ أَشْرَبْ غَيْرَ مُسْتَحْقِبٍ إِثْمًا مِنَ ٱللهِ وَلَا وَاغِلْ".split(" ").slice(-3).join(" "));
  assert.equal(e.vowel, null); // a still rhyme letter (مقيدة)
});

test("rhyme: a poem's name and its faults", () => {
  const p = poemRhyme([
    { n: 1, ajuz: "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ" },
    { n: 2, ajuz: "لِمَا نَسَجَتْهَا مِنْ جَنُوبٍ وَشَمْأَلِ" },
    { n: 3, ajuz: "وَقِيعَانِهَا كَأَنَّهُ حَبُّ فُلْفُلُ" },
    { n: 4, ajuz: "لَدَى سَمُرَاتِ ٱلْحَيِّ نَاقِفُ حَنْظَلِ" },
    { n: 5, ajuz: "يَقُولُونَ لَا تَهْلِكْ أَسًى وَتَجَمَّلِ" },
    { n: 6, ajuz: "وَهَلْ عِنْدَ رَسْمٍ دَارِسٍ مِنْ مُعَوَّلِ" },
    { n: 7, ajuz: "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ" },
  ])!;
  assert.equal(p.name, "لامية مكسورة");
  assert.deepEqual(p.faults.find((f) => f.kind === "iqwa")?.lines, [3]);
  assert.deepEqual(p.faults.find((f) => f.kind === "repeat")?.lines, [7]);
  assert.equal(p.faults.find((f) => f.kind === "sinad-ridf"), undefined);
});

test("rhyme: المقصورة rhymes on the alif, and the meter checker accepts it", async () => {
  const { checkMeterSubmission } = await import("../src/index.ts");
  const p = poemRhyme([{ n: 1, ajuz: "وَبَابُهُ كُلُّ غُلَامٍ عَتَا" }, { n: 2, ajuz: "أُجَرِّبُهُۥ لَكَ فِي ذَا ٱلْفَتَى" }])!;
  assert.equal(p.maqsura, true);
  assert.equal(p.name, "مقصورة، رويّها الألف");
  // Different letters before the alif (الهوى، عتا) are one rhyme in a مقصورة.
  const task = { id: "m", section: "meter" as const, poem: {}, source: { repo: "", commit: "", path: "" }, lines: [
    { n: 1, sadr: "أرى مرهفا مدهش الصيقلين", ajuz: "وبابه كل غلام عتا" }, { n: 2, sadr: "أتأذن لي ولك السابقات", ajuz: "أجربه لك في ذا الهوى" }] };
  const v = checkMeterSubmission(task, { task: "m", meter: "mutaqarib", lines: [
    { n: 1, sadr: "أَرَى مُرْهَفًا مُدْهِشَ ٱلصَّيْقَلَيْنِ", ajuz: "وَبَابُهُ كُلُّ غُلَامٍ عَتَا" }, { n: 2, sadr: "أَتَأْذَنُ لِي وَلَكَ ٱلسَّابِقَاتُ", ajuz: "أُجَرِّبُهُۥ لَكَ فِي ذَا ٱلْهَوَى" }] });
  assert.equal(v.verdict, "ACCEPTED", v.reason);
  assert.equal((v.output as any).rawiy, "ى");
});
