import { test } from "node:test";
import assert from "node:assert/strict";
import { checkIrab, type IrabSubmission } from "../src/index.ts";

const task = { id: "irab/x/p1", section: "irab" as const, lines: [{ n: 1, sadr: "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ", ajuz: "بِسِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَحَوْمَلِ" }] };
// Tokens, counted from 0: قِفَ ا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَ مَنْزِلِ | بِ سِقْطِ ٱللِّوَى بَيْنَ ٱلدَّخُولِ فَ حَوْمَلِ
const good = (): IrabSubmission => ({ task: task.id, lines: [{ n: 1,
  sadr: [
    { w: "قِفَا", parts: [{ t: "قِفَ", role: "فعل أمر", case: "مبني" }, { t: "ا", role: "فاعل", case: "مبني", place: "رفع", of: 0 }] },
    { w: "نَبْكِ", role: "فعل مضارع", case: "جزم", sign: "حذف", of: 0 },
    { w: "مِنْ", role: "حرف جر" },
    { w: "ذِكْرَى", role: "اسم مجرور", case: "خفض", sign: "مقدرة", of: 3 },
    { w: "حَبِيبٍ", role: "مضاف إليه", case: "خفض", sign: "كسرة", of: 4 },
    { w: "وَمَنْزِلِ", parts: [{ t: "وَ", role: "حرف عطف" }, { t: "مَنْزِلِ", role: "معطوف", case: "خفض", sign: "كسرة", of: 5 }] },
  ],
  ajuz: [
    { w: "بِسِقْطِ", parts: [{ t: "بِ", role: "حرف جر" }, { t: "سِقْطِ", role: "اسم مجرور", case: "خفض", sign: "كسرة", of: 8 }] },
    { w: "ٱللِّوَى", role: "مضاف إليه", case: "خفض", sign: "مقدرة", of: 9 },
    { w: "بَيْنَ", role: "ظرف", case: "نصب", sign: "فتحة" },
    { w: "ٱلدَّخُولِ", role: "مضاف إليه", case: "خفض", sign: "كسرة", of: 11 },
    { w: "فَحَوْمَلِ", parts: [{ t: "فَ", role: "حرف عطف" }, { t: "حَوْمَلِ", role: "معطوف", case: "خفض", sign: "كسرة", of: 12 }] },
  ] }] });

test("i'rab: a correct parse of a verse is accepted", () => {
  const v = checkIrab(task, good());
  assert.equal(v.verdict, "ACCEPTED", (v as any).reason);
  assert.equal((v as any).output.tokens, 15);
});

test("i'rab: a case against the rules, a sign the vowels do not show, a wrong particle are refused", () => {
  const edit = (f: (s: IrabSubmission) => void) => { const s = good(); f(s); return (checkIrab(task, s) as any).reason as string; };
  assert.match(edit((s) => { Object.assign(s.lines[0].sadr[4], { case: "رفع", sign: "ضمة" }); }), /مضاف إليه is خفض/);
  assert.match(edit((s) => { Object.assign(s.lines[0].ajuz[2], { sign: "ضمة", case: "رفع" }); }), /ظرف is نصب/);
  assert.match(edit((s) => { Object.assign(s.lines[0].sadr[4], { sign: "ياء" }); }), /does not show a ياء/);
  assert.match(edit((s) => { (s.lines[0].sadr[5] as any).parts[1].case = "نصب"; (s.lines[0].sadr[5] as any).parts[1].sign = "فتحة"; }), /does not show a فتحة|takes the case/);
  assert.match(edit((s) => { s.lines[0].sadr[2].role = "حرف ناسخ"; }), /not one of the book's/);
  assert.match(edit((s) => { s.lines[0].sadr[1].w = "نَبْكِي"; }), /is not «نَبْكِ»/);
  assert.match(edit((s) => { delete (s.lines[0].sadr[1] as any).of; }), /needs "of"/);
});

// From the Alfiyya: «مَا هَذَا بَشَرًا» (ما الحجازية), «نِعْمَ ٱلْعَبْدُ», «كَادَ ٱلْفَقْرُ يَكُونُ كُفْرًا».
const alf = { id: "irab/x/p2", section: "irab" as const, lines: [{ n: 1, sadr: "مَا هَذَا بَشَرًا نِعْمَ ٱلْعَبْدُ", ajuz: "كَادَ ٱلْفَقْرُ يَكُونُ كُفْرًا" }] };
const alfGood = (): IrabSubmission => ({ task: alf.id, lines: [{ n: 1,
  sadr: [
    { w: "مَا", role: "حرف مشبه بليس" },
    { w: "هَذَا", role: "اسم ما", case: "مبني", place: "رفع", of: 0 },
    { w: "بَشَرًا", role: "خبر ما", case: "نصب", sign: "فتحة", of: 0 },
    { w: "نِعْمَ", role: "فعل مدح أو ذم", case: "مبني", root: "نعم" },
    { w: "ٱلْعَبْدُ", role: "فاعل", case: "رفع", sign: "ضمة", of: 3 },
  ],
  ajuz: [
    { w: "كَادَ", role: "فعل مقاربة", case: "مبني", root: "كود" },
    { w: "ٱلْفَقْرُ", role: "اسم كاد", case: "رفع", sign: "ضمة", of: 5 },
    { w: "يَكُونُ", role: "فعل ناقص", case: "رفع", sign: "ضمة", root: "كون" },
    { w: "كُفْرًا", role: "خبر كان", case: "نصب", sign: "فتحة", of: 7 },
  ] }] });

test("i'rab: the Alfiyya's chapters (ما الحجازية، نعم وبئس، كاد وأخواتها) are known", () => {
  const v = checkIrab(alf, alfGood());
  assert.equal(v.verdict, "ACCEPTED", (v as any).reason);
  assert.equal((v as any).checker, "irab-0.4.0");
  const edit = (f: (s: IrabSubmission) => void) => { const s = alfGood(); f(s); return (checkIrab(alf, s) as any).reason as string; };
  assert.match(edit((s) => { Object.assign(s.lines[0].sadr[2], { case: "رفع", sign: "ضمة" }); }), /خبر ما is نصب/);
  assert.match(edit((s) => { s.lines[0].ajuz[0].root = "كتب"; }), /كاد وأخواتها/);
  assert.match(edit((s) => { s.lines[0].sadr[3].root = "حسن"; }), /نعم وبئس/);
});

// Reports 8 to 17 (issues #130 to #139): right parses of the Quran the checker used to refuse. One line each, its
// words as [word, role, case, sign, of], a word with attached parts as a list of those.
type P = [string, string, string?, string?, number?];
const parse = (...ws: (P | P[])[]) => {
  const tok = ([t, role, c, sign, of]: P) => ({ t, role, ...(c?.startsWith("مبني") ? { case: "مبني", ...(c.includes(" ") ? { place: c.split(" ")[1] } : {}) } : c ? { case: c } : {}), ...(sign ? { sign } : {}), ...(of !== undefined ? { of } : {}) });
  const words = ws.map((w) => { const ps = (Array.isArray(w[0]) ? w : [w]) as P[]; return { w: ps.map((p) => p[0]).join(""), parts: ps.map(tok) }; });
  return checkIrab({ id: "irab/x/q", section: "irab", lines: [{ n: 1, sadr: words.map((w) => w.w).join(" "), ajuz: "" }] }, { task: "irab/x/q", lines: [{ n: 1, sadr: words, ajuz: [] }] } as any) as any;
};
const ok = (...ws: (P | P[])[]) => { const v = parse(...ws); assert.equal(v.verdict, "ACCEPTED", v.reason); };
const no = (re: RegExp, ...ws: (P | P[])[]) => { const v = parse(...ws); assert.equal(v.verdict, "REJECTED"); assert.match(v.reason, re); };

test("i'rab: a sign on a letter the writing drops is مقدرة", () => {
  ok(["فَحَقَّ", "فعل ماض", "مبني"], ["وَعِيدِ", "فاعل", "رفع", "مقدرة", 0]);
  ok(["لَّمَّا", "حرف جزم"], ["يَذُوقُوا", "فعل مضارع", "جزم", "حذف النون", 0], ["عَذَابِ", "مفعول به", "نصب", "مقدرة", 1]);
  ok(["يَا", "حرف نداء"], ["عِبَادِ", "منادى", "نصب", "مقدرة", 0]);
  ok(["يَأْتِ", "فعل مضارع", "رفع", "مقدرة"]);
  ok(["يَدْعُ", "فعل مضارع", "رفع", "مقدرة"], ["الدَّاعِ", "فاعل", "رفع", "مقدرة", 0]);
  ok(["هَادٍ", "مبتدأ", "رفع", "مقدرة"]);
  // Not for a word whose last letter is written, a noun completed by another, or an ordinary verb.
  no(/does not show a مقدرة/, ["كِتَابُ", "مبتدأ", "رفع", "مقدرة"]);
  no(/does not show a مقدرة/, ["كِتَابِ", "مبتدأ", "رفع", "مقدرة"], ["اللَّهِ", "مضاف إليه", "خفض", "كسرة", 0]);
  no(/does not show a مقدرة/, ["كِتَابٍ", "مبتدأ", "رفع", "مقدرة"]);
  no(/does not show a مقدرة/, ["الْكِتَابِ", "مبتدأ", "رفع", "مقدرة"]);
  no(/does not show a مقدرة/, ["يَكْتُبُ", "فعل مضارع", "رفع", "مقدرة"]);
});

test("i'rab: واو الجماعة before a pronoun, a call without its particle, what follows a built منادى", () => {
  ok(["لَن", "حرف نصب"], [["يَتَمَنَّوْ", "فعل مضارع", "نصب", "حذف النون", 0], ["هُ", "مفعول به", "مبني نصب", undefined, 1]]);
  no(/does not show a حذف النون/, ["لَن", "حرف نصب"], ["يَدْعُوَ", "فعل مضارع", "نصب", "حذف النون", 0]);
  ok([["رَبَّ", "منادى", "نصب", "فتحة"], ["نَا", "مضاف إليه", "مبني خفض", undefined, 0]]);
  no(/a منادى needs "of"/, ["يَا", "حرف نداء"], ["رَبَّ", "منادى", "نصب", "فتحة"]);
  ok(["يَا", "حرف نداء"], [["أَيُّ", "منادى", "مبني نصب", undefined, 0], ["هَا", "حرف"]], ["النَّبِيُّ", "بدل", "رفع", "ضمة", 1]);
  no(/takes the case/, ["جَاءَ", "فعل ماض", "مبني"], ["هَٰذَا", "فاعل", "مبني رفع", undefined, 0], ["النَّبِيَّ", "بدل", "نصب", "فتحة", 1]);
});

test("i'rab: an extra preposition leaves its noun its own role, with مقدرة", () => {
  ok(["كَفَىٰ", "فعل ماض", "مبني"], [["بِ", "حرف جر زائد"], ["اللَّهِ", "فاعل", "رفع", "مقدرة", 0]]);
  no(/sign is مقدرة, not ضمة/, ["كَفَىٰ", "فعل ماض", "مبني"], [["بِ", "حرف جر زائد"], ["اللَّهِ", "فاعل", "رفع", "ضمة", 0]]);
  no(/give the preposition the role حرف جر زائد/, ["كَفَىٰ", "فعل ماض", "مبني"], [["بِ", "حرف جر"], ["اللَّهِ", "فاعل", "رفع", "ضمة", 0]]);
  no(/not one of the book's حرف جر زائد/, ["فِي", "حرف جر زائد"]);
});

test("i'rab: a participle or a masdar takes what its verb takes", () => {
  ok(["مَّجْمُوعٌ", "خبر", "رفع", "ضمة"], ["النَّاسُ", "نائب فاعل", "رفع", "ضمة", 0]);
  ok([["مَقْتُ", "مبتدأ", "رفع", "ضمة"], ["كُمْ", "مضاف إليه", "مبني خفض", undefined, 0]], ["أَنفُسَ", "مفعول به", "نصب", "فتحة", 0]);
  no(/a نائب فاعل depends on/, ["يَوْمٌ", "خبر", "رفع", "ضمة"], ["النَّاسُ", "نائب فاعل", "رفع", "ضمة", 0]);
  no(/a مفعول به depends on/, ["الْبَيْتُ", "مبتدأ", "رفع", "ضمة"], ["زَيْدًا", "مفعول به", "نصب", "فتحة", 0]);
});

test("i'rab: new work names a particle's meaning; a bare «حرف» is refused where the particle has a name, but old results stay valid", () => {
  const bare = good();
  (bare.lines[0].sadr[5] as any).parts[0].role = "حرف";
  const strict = checkIrab(task, bare, { strict: true });
  assert.equal(strict.verdict, "REJECTED");
  assert.match((strict as any).reason, /حرف عطف/);
  assert.match((strict as any).reason, /حرف استئناف/);
  assert.equal(checkIrab(task, bare).verdict, "ACCEPTED", "a re-check of work accepted before keeps it");
  assert.equal(checkIrab(task, good(), { strict: true }).verdict, "ACCEPTED");
  const named = good();
  (named.lines[0].sadr[5] as any).parts[0].role = "حرف استئناف";
  assert.equal(checkIrab(task, named, { strict: true }).verdict, "ACCEPTED", (checkIrab(task, named, { strict: true }) as any).reason);
  const wrong = good();
  (wrong.lines[0].sadr[5] as any).parts[0].role = "حرف تحقيق";
  assert.match((checkIrab(task, wrong, { strict: true }) as any).reason, /not one of the book's حرف تحقيق/);
});
