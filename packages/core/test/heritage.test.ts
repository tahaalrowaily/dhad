import { test } from "node:test";
import assert from "node:assert/strict";
import { readTaqrib, numberWords, checkBioSubmission, checkProverbSubmission } from "../src/index.ts";

const t1 = { id: "bio/taqrib/0001", section: "bio" as const, n: 1, text: "أحمد بن إبراهيم بن خالد الموصلي أبو علي نزيل بغداد صدوق من العاشرة مات سنة ست وثلاثين د فق" };

test("Taqrib: the program reads generation, full death year and book codes by Ibn Hajar's rules", () => {
  assert.deepEqual(readTaqrib(t1.text), { tabaqa: 10, death: 236, books: ["د", "فق"] });
  assert.equal(readTaqrib("فلان ثقة من الثالثة مات سنة عشر").death, 110);
  assert.equal(readTaqrib("فلان صحابي من الأولى مات سنة خمسين ع").death, 50);
  assert.equal(readTaqrib("فلان ثقة من السابعة مات سنة إحدى وستين ومائة م").death, 161);
  assert.deepEqual(numberWords("إحدى عشرة ومائة"), { n: 111, hundreds: true });
});

test("Taqrib bio-0.2.0: «رؤوس الطبقة», Companions, and words between «مات» and «سنة»", () => {
  // Sufyan ibn ʿUyayna (2451): «من رؤوس الطبقة الثامنة مات في رجب سنة ثمان وتسعين».
  const sufyan = "سفيان بن عيينة بن أبي عمران ميمون الهلالي أبو محمد الكوفي ثم المكي ثقة حافظ فقيه إمام حجة إلا أنه تغير حفظه بأخرة وكان ربما دلس لكن عن الثقات من رؤوس الطبقة الثامنة وكان أثبت الناس في عمرو بن دينار مات في رجب سنة ثمان وتسعين وله إحدى وتسعون سنة ع";
  assert.deepEqual(readTaqrib(sufyan), { tabaqa: 8, death: 198, books: ["ع"] });
  assert.deepEqual(readTaqrib("فلان صحابي مات بالشام سنة ثمان عشرة ع"), { tabaqa: 1, death: 18, books: ["ع"] });
  assert.equal(readTaqrib("فلان ثقة من كبار العاشرة مات بحمص سنة عشرين").death, 220);
  // A year he died near is no year he died in.
  assert.equal(readTaqrib("فلان ثقة من السادسة مات بعد سنة أربعين").death, null);
  assert.equal(readTaqrib("فلان ثقة من السادسة مات نحو سنة أربعين").death, null);
  assert.equal(readTaqrib("فلان صحابي مات في أيام الجمل وقيل سنة أربعين").death, null);
});

test("Taqrib: an entry as data is accepted; a wrong year, a name not in the entry are refused", () => {
  const good = { task: t1.id, name: "أحمد بن إبراهيم بن خالد الموصلي", kunya: "أبو علي", nisbas: ["الموصلي"], grade: "صدوق", tabaqa: 10, death: 236, books: ["د", "فق"] };
  assert.equal(checkBioSubmission(t1, good).verdict, "ACCEPTED");
  assert.match((checkBioSubmission(t1, { ...good, death: 36 }) as any).reason, /236/);
  assert.match((checkBioSubmission(t1, { ...good, name: "أحمد بن حنبل" }) as any).reason, /name/);
  assert.match((checkBioSubmission(t1, { ...good, grade: "نزيل بغداد" }) as any).reason, /grade/);
});

test("proverbs: the pieces rebuild the entry, a meaning piece holds «يضرب», who said it follows «أول من قال»", () => {
  const task = { id: "proverb/maydani/0009", section: "proverb" as const, proverb: "إن الجبان حتفه من فوقه", text: "إن الجبان حتفه من فوقه أي يأتيه من حيث لا مدفع له قال ابن الكلبي أول من قاله عمرو بن أمامة يضرب في قلة نفع الحذر من القدر" };
  const segs = [
    { type: "proverb", text: "إن الجبان حتفه من فوقه" }, { type: "gloss", text: "أي يأتيه من حيث لا مدفع له" },
    { type: "authority", text: "قال ابن الكلبي أول من قاله" }, { type: "said_by", text: "عمرو بن أمامة" },
    { type: "meaning", text: "يضرب في قلة نفع الحذر من القدر" }];
  assert.equal(checkProverbSubmission(task, { task: task.id, segments: segs }, new Map()).verdict, "ACCEPTED");
  assert.match((checkProverbSubmission(task, { task: task.id, segments: segs.slice(0, 4) }, new Map()) as any).reason, /rebuild/);
  assert.match((checkProverbSubmission(task, { task: task.id, segments: [segs[0], segs[1], { type: "authority", text: "قال ابن الكلبي أول من قاله عمرو بن أمامة" }, { type: "text", text: segs[4].text }] }, new Map()) as any).reason, /يضرب/);
});

test("chains: a narrator linked to Taqrib must be named there, and a student is not of an earlier generation", async () => {
  const { checkMarkup, markupFrom } = await import("../src/index.ts");
  const text = "# حدثنا أحمد بن إبراهيم الموصلي عن مالك بن أنس قال";
  const t = markupFrom("isnad", { id: "citation/b/part001", section: "citation", text, found: [] });
  const narrators = new Map([["bio/taqrib/0001", "أحمد بن إبراهيم بن خالد الموصلي أبو علي صدوق من العاشرة مات سنة ست وثلاثين د"], ["bio/taqrib/6425", "مالك بن أنس بن مالك الأصبحي أبو عبد الله المدني الفقيه إمام دار الهجرة من السابعة مات سنة تسع وسبعين ع"]]);
  const at = (s: string) => ({ start: text.indexOf(s), end: text.indexOf(s) + s.length });
  const marks = [{ label: "chain", ...at("حدثنا أحمد بن إبراهيم الموصلي عن مالك بن أنس") }, { label: "narrator", ...at("أحمد بن إبراهيم الموصلي"), who: "bio/taqrib/0001" }, { label: "narrator", ...at("مالك بن أنس"), who: "bio/taqrib/6425" }];
  assert.equal(checkMarkup("isnad", t, { task: t.id, marks }, narrators).verdict, "ACCEPTED");
  const swapped = [marks[0], { ...marks[1], who: "bio/taqrib/6425" }, { ...marks[2], who: "bio/taqrib/0001" }];
  assert.match((checkMarkup("isnad", t, { task: t.id, marks: swapped }, narrators) as any).reason, /not the name/);
});

test("chains: a narrator of the 7th generation cannot have heard from one of the 10th", async () => {
  const { checkMarkup, markupFrom } = await import("../src/index.ts");
  const text = "# حدثنا مالك بن أنس عن أحمد بن إبراهيم الموصلي قال";
  const t = markupFrom("isnad", { id: "citation/b/part002", section: "citation", text, found: [] });
  const narrators = new Map([["bio/taqrib/0001", "أحمد بن إبراهيم بن خالد الموصلي أبو علي صدوق من العاشرة مات سنة ست وثلاثين د"], ["bio/taqrib/6425", "مالك بن أنس بن مالك الأصبحي أبو عبد الله المدني من السابعة مات سنة تسع وسبعين ع"]]);
  const at = (s: string) => ({ start: text.indexOf(s), end: text.indexOf(s) + s.length });
  const marks = [{ label: "chain", ...at("حدثنا مالك بن أنس عن أحمد بن إبراهيم الموصلي") }, { label: "narrator", ...at("مالك بن أنس"), who: "bio/taqrib/6425" }, { label: "narrator", ...at("أحمد بن إبراهيم الموصلي"), who: "bio/taqrib/0001" }];
  assert.match((checkMarkup("isnad", t, { task: t.id, marks }, narrators) as any).reason, /cannot have heard/);
});
