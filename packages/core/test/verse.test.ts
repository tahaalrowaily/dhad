import { test } from "node:test";
import assert from "node:assert/strict";
import { checkVerseSubmission, verseRuns, verseTasksOf, versePoints } from "../src/index.ts";

// Two verses a book quotes one after the other, from two poems in two meters, then a line of prose with «...».
const text = [
  "# وقال امرؤ القيس:",
  "# (الطويل)",
  "# قفا نبك من ذكرى حبيب ومنزل %~% بسقط اللوى بين الدخول فحومل",
  "# PageV01P012",
  "# (فخر على الألاءة لم يوسد ... كأن جبينه سيف صقيل) «3»",
  "# وهذا كلام ... لا وزن له ولا قافية فيه أصلا",
  "### | باب آخر",
  "# قفا نبك من ذكرى حبيب ومنزل %~% بسقط اللوى بين الدخول فحومل",
].join("\n");
const IMRU = { sadr: "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ", ajuz: "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ" };
const GHANMA = { sadr: "فَخَرَّ عَلَى ٱلْأَلَاءَةِ لَمْ يُوَسَّدْ", ajuz: "كَأَنَّ جَبِينَهُۥ سَيْفٌ صَقِيلُ" };

test("verses in a book part: paragraphs with one separator, page marks and meter names inside a run", () => {
  const runs = verseRuns(text);
  // The run takes the two verses (the page mark between them does not break it); the prose line with «...» is
  // also taken (its halves are word-counted alike), and «### |» ends the run.
  assert.equal(runs.length, 2);
  assert.equal(runs[0].meter_hint, "الطويل");
  assert.deepEqual(runs[0].lines.map((l) => l.sadr), ["قفا نبك من ذكرى حبيب ومنزل", "فخر على الألاءة لم يوسد", "وهذا كلام"]);
  assert.equal(runs[0].lines[1].ajuz, "كأن جبينه سيف صقيل");
  const [s, e] = runs[0].lines[0].at;
  assert.equal(text.slice(s, e), "قفا نبك من ذكرى حبيب ومنزل %~% بسقط اللوى بين الدخول فحومل");
  // A verse inside a quotation already tied to a diwan poem is left to the diwan.
  const second = text.lastIndexOf("قفا");
  assert.equal(verseRuns(text, [{ start: second, end: text.length }]).length, 1);
  const tasks = verseTasksOf({ id: "citation/b/part001", text, found: [{ start: second, end: text.length, refs: ["poem/x/p1#1"] }] });
  assert.deepEqual(tasks.map((t) => t.id), ["verse/b/part001/r001"]);
});

test("a verse task: each line in its own meter, prose answered as not a verse", () => {
  const [task] = verseTasksOf({ id: "citation/b/part001", text });
  assert.equal(task.lines.length, 3);
  const answer = (extra: object[] = []) => ({ task: task.id, lines: [{ n: 1, ...IMRU, meter: "tawil" }, { n: 2, ...GHANMA, meter: "wafir" }, ...extra] });
  const prose = [{ n: 3, not_verse: true, reason: "نثر فيه ثلاث نقاط" }];
  const v = checkVerseSubmission(task, answer(prose));
  assert.equal(v.verdict, "ACCEPTED", (v as any).reason);
  assert.deepEqual((v as any).output.lines.map((l: any) => l.meter), ["tawil", "wafir"]);
  assert.equal(versePoints((v as any).output, task.price), task.price);
  // A wrong meter, a changed letter, a missing line, a reason too short: refused.
  assert.match((checkVerseSubmission(task, { task: task.id, lines: [{ n: 1, ...IMRU, meter: "kamil" }, { n: 2, ...GHANMA, meter: "wafir" }, ...prose] }) as any).reason, /does not fit/);
  assert.match((checkVerseSubmission(task, { task: task.id, meter: "tawil", lines: [{ n: 1, ...IMRU, sadr: "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلٍ ي" }, { n: 2, ...GHANMA, meter: "wafir" }, ...prose] }) as any).reason, /letters/);
  assert.match((checkVerseSubmission(task, { task: task.id, meter: "tawil", lines: [{ n: 1, ...IMRU }] }) as any).reason, /line 2 is missing/);
  assert.match((checkVerseSubmission(task, answer([{ n: 3, not_verse: true, reason: "نثر" }])) as any).reason, /why it is not a verse/);
  // All prose: accepted, one point.
  const allProse = checkVerseSubmission(task, { task: task.id, lines: task.lines.map((l) => ({ n: l.n, not_verse: true, reason: "ليس بيتاً بل نثر" })) });
  assert.equal(allProse.verdict, "ACCEPTED");
  assert.equal(versePoints((allProse as any).output, task.price), 1);
});
