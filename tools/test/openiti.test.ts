import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePoems, makeTasks, cleanHalf } from "../openiti-meter-tasks.ts";

// A made-up file in OpenITI's mARkdown shape, using the two lines our tests already know.
const SAMPLE = `######OpenITI#
#META# 000.SortField :: Shamela
#META#Header#End#
### | قافية اللام
# قفا نبك من ذكرى حبيب ومنزل %~% بسقط اللوى بين الدخول فحومل PageV01P001
# وما نيل المطالب بالتمني %~% ولكن تؤخذ الدنيا ms0001 غلابا
# Latin text %~% should be skipped
# كلمة %~% قصيرة
### | قافية الميم
# الخيل والليل والبيداء تعرفني %~%
~~والسيف والرمح والقرطاس والقلم
# نثر يفصل بين القصيدتين
`;

test("cleanHalf drops page markers, milestones and digits", () => {
  assert.equal(cleanHalf("ولكن تؤخذ الدنيا ms0001 غلابا PageV01P002 12"), "ولكن تؤخذ الدنيا غلابا");
});

test("poems are runs of verse lines, and unclean lines are skipped", () => {
  const poems = parsePoems(SAMPLE);
  assert.equal(poems.length, 2);
  assert.equal(poems[0].lines.length, 2);
  assert.deepEqual(poems[0].lines[1], { n: 2, sadr: "وما نيل المطالب بالتمني", ajuz: "ولكن تؤخذ الدنيا غلابا" });
  assert.equal(poems[1].lines[0].ajuz, "والسيف والرمح والقرطاس والقلم");
});

// The older percent layout, with a meter heading and a page marker mid-poem.
const PERCENT = `#META#Header#End#
### |
# البحر : طويل تام 1
# % قفا نبك من ذكرى حبيب ومنزل % % بسقط اللوى بين الدخول فحومل % 2
# % وما نيل المطالب بالتمني % ولكن تؤخذ الدنيا غلابا ؟ % % PageV01P001
~~البحر : - 1
# % الخيل والليل والبيداء تعرفني % % والسيف والرمح والقرطاس والقلم % 2
`;

test("a meter heading glued to the end of a verse closes the poem", () => {
  const poems = parsePoems(`#META#Header#End#
# % قفا نبك من ذكرى حبيب ومنزل % % بسقط اللوى بين الدخول فحومل % PageV01P004 البحر : بسيط تام
# % الخيل والليل والبيداء تعرفني % % والسيف والرمح والقرطاس والقلم % 2
`);
  assert.equal(poems.length, 2);
  assert.equal(poems[0].lines[0].ajuz, "بسقط اللوى بين الدخول فحومل");
  assert.equal(poems[1].meterHint, "بسيط تام");
});

test("the percent layout splits halves and reads the meter heading", () => {
  const poems = parsePoems(PERCENT);
  assert.equal(poems.length, 2);
  assert.equal(poems[0].meterHint, "طويل تام");
  assert.deepEqual(poems[0].lines[1], { n: 2, sadr: "وما نيل المطالب بالتمني", ajuz: "ولكن تؤخذ الدنيا غلابا" });
  assert.equal(poems[1].meterHint, "");
  assert.equal(poems[1].lines[0].sadr, "الخيل والليل والبيداء تعرفني");
});

test("a percent-layout half that wraps onto a ~~ line is joined, and a stray number line is ignored", () => {
  const poems = parsePoems(`#META#Header#End#
# % قفا نبك من ذكرى حبيب ومنزل % % بسقط اللوى بين
~~الدخول فحومل % % 13
# % وما نيل المطالب بالتمني % ولكن تؤخذ الدنيا غلابا %
~~% 14
# % الخيل والليل والبيداء تعرفني % %
~~والسيف والرمح والقرطاس والقلم % 15
`);
  assert.equal(poems.length, 1);
  assert.deepEqual(poems[0].lines.map((l) => l.ajuz), ["بسقط اللوى بين الدخول فحومل", "ولكن تؤخذ الدنيا غلابا", "والسيف والرمح والقرطاس والقلم"]);
});

test("tasks pin the source and long poems are chunked", () => {
  const out = makeTasks(SAMPLE, { repo: "OpenITI/0375AH", commit: "16ef2958043f", path: "data/x/0354Mutanabbi.Diwan.JK007610-ara1.completed", poet: "المتنبي", title: "ديوان المتنبي", license: "CC BY-NC-SA 4.0", chunk: 1 });
  assert.equal(out.tasks.length, 3);
  const t = out.tasks[0] as any;
  assert.equal(t.id, "meter/0354Mutanabbi.Diwan.JK007610/p0001-c1");
  assert.equal(t.source.commit, "16ef2958043f");
  assert.equal(out.quotes.length, 3);
});
