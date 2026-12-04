import { test } from "node:test";
import assert from "node:assert/strict";
import { applyRepairs, pairRun, quranic, readHalves, readNumbered, readSeparated, reshift, rhymeLetter, type ShiftReport } from "../verse-layouts.ts";
import { parsePoems, makeTasks } from "../openiti-meter-tasks.ts";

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

test("a stray half-line between two poems in one run does not shift the second poem", () => {
  const second = [
    "كل شيء غير البديع ظلام", "وهو نور الآفاق والأكوان",
    "حلقت هيبة فأشرق نور", "واعتلى العدل كفة الميزان",
    "وتلا الذكر خلفهم شهداء", "باركتهم مراحم الغفران",
    "تلكم الجنة التي قد وعدتم", "أدخلوها في غبطة وأمان",
    "فسلام أهل اليمين عليكم", "كل من في النعيم يهدى التهاني",
  ];
  const pairs = pairRun([...POEM, "الجنة الموعودة", ...second]);
  assert.equal(pairs.length, 9);
  assert.deepEqual(pairs[3], [POEM[6], POEM[7]]);
  assert.deepEqual(pairs[4], [second[0], second[1]]);
  assert.deepEqual(pairs[8], [second[8], second[9]]);
});

test("a half-line that is only a Quran phrase is not taken as verse", () => {
  assert.ok(quranic("ربنا لا تؤاخذنا إن نسينا أو أخطأنا"));
  assert.ok(quranic("بسم الله الرحمن الرحيم"));
  assert.ok(!quranic("صلة الخيال على البعاد لقاء"));
  const text = ["#META#Header#End#", "# | دعاء", "# ربنا لا تؤاخذنا إن نسينا أو أخطأنا", "# بسم الله الرحمن الرحيم",
    ...POEM.map((h) => "# " + h)].join("\n");
  const lines = parsePoems(readHalves(text)).flatMap((p) => p.lines);
  assert.equal(lines.length, 4);
  assert.ok(lines.every((l) => !quranic(l.sadr) && !quranic(l.ajuz)));
});

// Ibn al-Rumi's edition (OpenITI JK007589) shifts its halves by one in long stretches: each line holds the second
// half of one verse and the first half of the next, and a page mark on a line of its own cuts the poem.
const KHAFIF = [
  ["قمر نجتليه ملء عيون", "وصدور براعة وضياء"],
  ["لم يزل يجعل المساء صباحا", "كلما بدل الصباح مساء"],
  ["وارتضاه الأمير حين رآه", "وارتأى فيه رؤية وارتياء"],
  ["قال رأس الرؤوس لما رآه", "وصف البدر نفسه لاخفاء"],
  ["كل شيء أراه منك بشير", "صدق الله هذه البشراء"],
];
const NARCISSUS = `# البحر : - 1
# % يا حبذا النرجس ريحانة % % لأنف مغبوق ومصبوح % 2
# % كأنه من طيب أرواحه % % ركب من روح ومن روح % 3
# % يا حسنه العين يا حسنه % % من لامح للشرب ملموح % 4
# % كأنما الطل على نوره % % ماء عيون غير مطروح %
`;
const [A, B, C, D, E] = KHAFIF;
const SHIFTED = `# البحر : - 1
# % أيها القاسم القسيم رواء % % ${A[0]} % 2
# % ${A[1]} % % ${B[0]} % 3
# % ${B[1]} % % ${C[0]} % %
~~PageV01P157 4
# % ${C[1]} % % ${D[0]} % 5
# % ${D[1]} % % ${E[0]} % 6
# % ${E[1]} % % فاظلموا جهدكم فلن تستطيعوا % 7
`;

test("a shifted run is paired again (second half of a line, first half of the next), across the page that cut it", () => {
  const rep = {} as ShiftReport;
  const poems = reshift(`#META#Header#End#\n${NARCISSUS}${SHIFTED}`, rep);
  // The narcissus poem rhymes in ح; its first halves only end alike (a pronoun ه): it is left as it is, number 1.
  assert.equal(poems[0].no, 1);
  assert.deepEqual(poems[0].lines.map((l) => l.ajuz), ["لأنف مغبوق ومصبوح", "ركب من روح ومن روح", "من لامح للشرب ملموح", "ماء عيون غير مطروح"]);
  // The shifted poem: one poem again under its first piece's number; its stray halves at either end are left out.
  assert.equal(poems.length, 2);
  assert.equal(poems[1].no, 2);
  assert.deepEqual(poems[1].lines.map((l) => [l.sadr, l.ajuz]), KHAFIF);
  assert.deepEqual(poems[1].lines.map((l) => l.n), [1, 2, 3, 4, 5]);
  assert.deepEqual(rep.joined, [[2, 3]]);
  assert.deepEqual(rep.gone, [3]);
  // Task ids follow the numbers: the untouched poem keeps p0001, the repaired one is p0002, p0003 is no more.
  const o = { repo: "OpenITI/0300AH", commit: "0".repeat(40), path: "data/x/0283IbnRumi.Diwan.JK007589-ara1", poet: "ابن الرومي", title: "ديوان ابن الرومي", license: "CC BY-NC-SA 4.0", chunk: 10, reshift: true };
  assert.deepEqual(makeTasks(`#META#Header#End#\n${NARCISSUS}${SHIFTED}`, o).tasks.map((t: any) => t.id), ["meter/0283IbnRumi.Diwan.JK007589/p0001", "meter/0283IbnRumi.Diwan.JK007589/p0002"]);
  assert.equal(makeTasks(`#META#Header#End#\n${NARCISSUS}${SHIFTED}`, { ...o, reshift: false }).tasks.length, 3);
});

test("a re-paired verse the diwan already gives correctly, or a splice where a copy starts again, is left out", () => {
  const copy = `# البحر : - 1\n${KHAFIF.slice(0, 3).map(([s, a], i) => `# % ${s} % % ${a} % ${i + 2}`).join("\n")}\n`;
  // The shifted copy's line 3 splices B's first half onto a half the copy gives with another partner.
  const spliced = SHIFTED.replace(`# % ${B[1]} % % ${C[0]} % %`, `# % ${B[1]} % % ${C[0]} % %\n# % ${D[1]} % % ${A[0]} % %`);
  const rep = {} as ShiftReport;
  const poems = reshift(`#META#Header#End#\n${copy}${spliced}`, rep);
  const shifted = poems.find((p) => p.no === 2)!;
  // D's second half now stands once with its own first half and once with C's: a tie, so neither pairing is
  // taken; A and B are in the copy already; E stands.
  assert.deepEqual(shifted.lines.map((l) => l.sadr), [E[0]]);
  assert.ok(rep.left.some((x) => x.why === "repeated" && x.sadr === A[0]));
  assert.ok(rep.left.some((x) => x.why === "seam"));
});

test("a hand repair pairs garbled rows again, keeps the rows where they were, and refuses a changed letter", () => {
  // Halves written in order, two to a line or one alone, with the next poem's meter glued on at the end.
  const text = [
    "#META#Header#End#", "# البحر : مجتث", "# % تنبهوا يا رقود % إلى متى ذا الجمود % 2", "# % فهذه الدار جمع % % 3",
    "# % تفنى ومابها يبيد % الخير فيها قليل % 4", "# % و الشر فيها عتيد % % 5", "# % و العمرينقص فيها % % وسيئاتيتزيد % 6 البحر : - 1",
    `# % ${POEM[0]} % % ${POEM[1]} % 2`,
  ].join("\n");
  const verses: [string, string][] = [["تنبهوا يا رقود", "إلى متى ذا الجمود"], ["فهذه الدار جمع", "تفنى ومابها يبيد"], ["الخير فيها قليل", "و الشر فيها عتيد"], ["و العمرينقص فيها", "وسيئاتي تزيد"]];
  const fixed = applyRepairs(text, [{ rows: [3, 7], verses, why: "test" }]);
  assert.equal(fixed.split("\n").length, text.split("\n").length);
  assert.equal(fixed.split("\n")[7], text.split("\n")[7]);
  const poems = parsePoems(fixed);
  assert.deepEqual(poems[0].lines.map((l) => [l.sadr, l.ajuz]), verses);
  assert.equal(poems[0].meterHint, "مجتث");
  assert.equal(poems[1].lines[0].sadr, POEM[0]);
  // A letter changed, or one left out, is refused.
  assert.throws(() => applyRepairs(text, [{ rows: [3, 7], verses: [...verses.slice(0, 3), ["و العمرينقص فيها", "وسيئاتي تزيذ"]], why: "test" }]));
  assert.throws(() => applyRepairs(text, [{ rows: [3, 7], verses: verses.slice(0, 3), why: "test" }]));
  // Text left out is named, and counts as kept.
  assert.doesNotThrow(() => applyRepairs(text, [{ rows: [3, 7], verses: [...verses.slice(0, 3), "و العمرينقص فيها وسيئاتيتزيد"], why: "test" }]));
});
