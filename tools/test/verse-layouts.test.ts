import { test } from "node:test";
import assert from "node:assert/strict";
import { pairRun, readHalves, readNumbered, readSeparated, rhymeLetter } from "../verse-layouts.ts";
import { parsePoems } from "../openiti-meter-tasks.ts";

const POEM = [
  "صلة الخيال على البعاد لقاء", "لو كان يملك عيني الإغفاء",
  "يا هاجري من غير ذنب في الهوى", "مهلا فهجرك والمنون سواء",
  "أغريت لحظك بالفؤاد فشفه", "ومن العيون على النفوس بلاء",
  "هي نظرة فامنن علي بأختها", "فالخمر من ألم الخمار شفاء",
];

test("the rhyme letter passes a final alif", () => {
  assert.equal(rhymeLetter("ولتهو أنجمها اللوامع غيبا"), "ب");
  assert.equal(rhymeLetter("لو كان يملك عيني الإغفاء"), "ء");
});

test("half-lines pair so that the second halves rhyme, even after a stray line", () => {
  assert.deepEqual(pairRun(POEM)[1], [POEM[2], POEM[3]]);
  const shifted = pairRun(["قال يتغزل في ليلة", ...POEM]);
  assert.equal(shifted.length, 4);
  assert.deepEqual(shifted[0], [POEM[0], POEM[1]]);
});

test("Hindawi layout: headings end poems, a carried-over word joins its line, footnote numbers are skipped", () => {
  const text = ["#META#Header#End#", "# | قافية الهمزة", "# قال في النسيب: (من الكامل)",
    ...POEM.slice(0, 4).map((h) => "# " + h), "# 1", ...POEM.slice(4, 7).map((h) => "# " + h), "# فالخمر من ألم الخمار", "~~شفاء",
    "# | قصيدة أخرى", "# أهلا بأيام السرور ومرحبا", "# الجالبات لنا النسيم الطيبا", "# أنعشتنا من بعد ما ترك الضنا", "# أجسامنا مثل الحنايا شحبا"].join("\n");
  const poems = parsePoems(readHalves(text));
  assert.equal(poems.length, 2);
  assert.equal(poems[0].meterHint, "كامل");
  assert.equal(poems[0].lines.length, 4);
  assert.equal(poems[0].lines[3].ajuz, "فالخمر من ألم الخمار شفاء");
  assert.equal(poems[1].lines[0].ajuz, "الجالبات لنا النسيم الطيبا");
});

test("separated layout: numbered run-on verses, a new rhyme starts a new poem", () => {
  const text = "#META#Header#End#\nمقدمة الديوان ) 1 ( صلة الخيال على البعاد لقاء ** لو كان يملك عيني الإغفاء )2 ( يا هاجري من غير ذنب في الهوى\n~~** مهلا فهجرك والمنون سواء )3 ( أهلا بأيام السرور ومرحبا ** الجالبات لنا النسيم الطيبا )4 ( أنعشتنا من بعد ما ترك الضنا ** أجسامنا مثل الحنايا شحبا )";
  const poems = parsePoems(readSeparated(text));
  assert.deepEqual(poems.map((p) => p.lines.length), [2, 2]);
  assert.equal(poems[0].lines[1].sadr, "يا هاجري من غير ذنب في الهوى");
});

test("numbered layout: the numbering starting again starts a new poem", () => {
  const text = "#META#Header#End#\n1 صلة الخيال على البعاد لقاء %~% لو كان يملك عيني الإغفاء\n2 يا هاجري من غير ذنب في الهوى %~% مهلا فهجرك والمنون سواء\n1 أهلا بأيام السرور ومرحبا %~% الجالبات لنا النسيم الطيبا\n2 أنعشتنا من بعد ما ترك الضنا %~% أجسامنا مثل الحنايا شحبا";
  assert.deepEqual(parsePoems(readNumbered(text)).map((p) => p.lines.length), [2, 2]);
});
