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
  assert.equal((v as any).checker, "irab-0.8.0");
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

// Reports 19 to 30 (issues #147 to #158) and the text report #159: right parses of the Quran that irab-0.4.0 refused.
test("i'rab: a مجزوم sukun merged into the next word, or a kasra before hamzat al-wasl, shows as سكون (#147, #150, #152 to #154, #156 to #158)", () => {
  ok(["لَمْ", "حرف جزم"], ["نُمَكِّن", "فعل مضارع", "جزم", "سكون", 0], [["لَّ", "حرف جر"], ["كُمْ", "اسم مجرور", "مبني خفض", undefined, 2]]);
  ok(["لَمْ", "حرف جزم"], ["يُؤْمِن", "فعل مضارع", "جزم", "سكون", 0], [["بِ", "حرف جر"], ["آيَاتِ", "اسم مجرور", "خفض", "كسرة", 2]]);
  ok(["لَا", "حرف جزم"], ["يُسْرِف", "فعل مضارع", "جزم", "سكون", 0], ["فِّي", "حرف جر"], ["الْقَتْلِ", "اسم مجرور", "خفض", "كسرة", 2]);
  ok(["إِن", "حرف جزم"], ["يَشَإِ", "فعل مضارع", "جزم", "سكون", 0], ["ٱللَّهُ", "فاعل", "رفع", "ضمة", 1]);
  ok(["مَن", "حرف جزم"], ["يُضْلِلِ", "فعل مضارع", "جزم", "سكون", 0], ["اللَّهُ", "فاعل", "رفع", "ضمة", 1]);
  no(/does not show a سكون/, ["لَمْ", "حرف جزم"], ["يَكْتُب", "فعل مضارع", "جزم", "سكون", 0], ["زَيْدٌ", "فاعل", "رفع", "ضمة", 1]);
  no(/does not show a سكون/, ["إِن", "حرف جزم"], ["يَشَإِ", "فعل مضارع", "جزم", "سكون", 0], ["زَيْدٌ", "فاعل", "رفع", "ضمة", 1]);
});

test("i'rab: «أَلَّا» is أنْ with لا (حرف نصب), and «مِمَّن» starts with the preposition «مِ» (#148, #149, #151, #155)", () => {
  ok(["أَلَّا", "حرف نصب"], ["تَعْبُدُوا", "فعل مضارع", "نصب", "حذف النون", 0]);
  ok([["أَ", "حرف نصب"], ["لَّا", "حرف نفي"]], ["تَجُوعَ", "فعل مضارع", "نصب", "فتحة", 0]);
  no(/not one of the book's حرف نصب/, [["أَ", "حرف نصب"], ["لَمْ", "حرف جزم"]], ["تَجُوعْ", "فعل مضارع", "جزم", "سكون", 1]);
  ok([["عَ", "حرف جر"], ["مَّا", "اسم مجرور", "مبني خفض", undefined, 0]]);
  no(/not one of the book's حرف جر/, [["مِ", "حرف جر"], ["نْهُ", "اسم مجرور", "مبني خفض", undefined, 0]]);
  ok([["مِ", "حرف جر"], ["مَّن", "اسم مجرور", "مبني خفض", undefined, 0]]);
});

test("i'rab: a conditional noun («مَن») makes its verb مجزوم while it keeps a noun's role (#158)", () => {
  ok([["وَ", "حرف عطف"], ["مَن", "مبتدأ", "مبني رفع"]], ["يُضْلِلِ", "فعل مضارع", "جزم", "سكون", 1], ["اللَّهُ", "فاعل", "رفع", "ضمة", 2]);
  no(/conditional noun/, [["وَ", "حرف عطف"], ["زَيْدٌ", "مبتدأ", "رفع", "ضمة"]], ["يَكْتُبْ", "فعل مضارع", "جزم", "سكون", 1]);
});

test("i'rab: a word whose word is in the verse before the task takes \"of\": \"before\", only in the first line (#159)", () => {
  ok([["وَ", "حرف عطف"], ["اخْتِلَافِ", "معطوف", "خفض", "كسرة", "before" as any]], ["اللَّيْلِ", "مضاف إليه", "خفض", "كسرة", 1]);
  const two = (of: unknown) => checkIrab({ id: "irab/x/q", section: "irab", lines: [{ n: 1, sadr: "زَيْدٌ", ajuz: "" }, { n: 2, sadr: "وَبَكْرٌ", ajuz: "" }] } as any,
    { task: "irab/x/q", lines: [{ n: 1, sadr: [{ w: "زَيْدٌ", role: "مبتدأ", case: "رفع", sign: "ضمة" }], ajuz: [] }, { n: 2, sadr: [{ w: "وَبَكْرٌ", parts: [{ t: "وَ", role: "حرف عطف" }, { t: "بَكْرٌ", role: "معطوف", case: "رفع", sign: "ضمة", of }] }], ajuz: [] }] } as any) as any;
  assert.equal(two(0).verdict, "ACCEPTED", two(0).reason);
  assert.match(two("before").reason, /only for a word in the first line/);
});

// Reports 31 to 41 (issues #188 to #198).
test("i'rab: a feminine plural in «آت», «إِلَيَّ» before its مرفوع, «أَئِنَّا» (#188, #189, #193, #196)", () => {
  ok([["سَوْآتِ", "مفعول به", "نصب", "كسرة", 2], ["هِمَا", "مضاف إليه", "مبني خفض", undefined, 0]], ["يُرِيَ", "فعل ماض", "مبني"]);
  ok(["أُلْقِيَ", "فعل ماض", "مبني"], ["إِلَيَّ", "حرف جر"], ["كِتَابٌ", "نائب فاعل", "رفع", "ضمة", 0]);
  no(/follows the preposition/, ["أُلْقِيَ", "فعل ماض", "مبني"], ["إِلَى", "حرف جر"], ["كِتَابٌ", "نائب فاعل", "رفع", "ضمة", 0]);
  ok([["أَ", "حرف استفهام"], ["ئِنَّ", "حرف ناسخ"], ["ا", "اسم إن", "مبني نصب", undefined, 1]], [["لَ", "حرف توكيد"], ["مُخْرَجُونَ", "خبر إن", "رفع", "واو", 1]]);
});
test("i'rab: «أَلَّا» before a مرفوع verb, the conditional «إِلَّا», هاء السكت (#190, #192, #194)", () => {
  ok(["أَلَّا", "حرف ناسخ"], ["يَرْجِعُ", "فعل مضارع", "رفع", "ضمة"]);
  no(/حرف ناسخ/, ["إِلَّا", "حرف ناسخ"], ["يَرْجِعُ", "فعل مضارع", "رفع", "ضمة"]);
  ok(["إِلَّا", "حرف جزم"], ["تَنفِرُوا", "فعل مضارع", "جزم", "حذف النون", 0], [["يُعَذِّبْ", "فعل مضارع", "جزم", "سكون", 0], ["كُمْ", "مفعول به", "مبني نصب", undefined, 2]]);
  no(/حرف جزم/, ["أَلَّا", "حرف جزم"], ["تَنفِرُوا", "فعل مضارع", "جزم", "حذف النون", 0]);
  ok(["أَغْنَىٰ", "فعل ماض", "مبني"], ["مَالِيَهْ", "فاعل", "رفع", "مقدرة", 0]);
  ok(["أَغْنَىٰ", "فعل ماض", "مبني"], [["مَالِ", "فاعل", "رفع", "مقدرة", 0], ["يَ", "مضاف إليه", "مبني خفض", undefined, 1], ["هْ", "هاء السكت"]]);
});
test("i'rab: المنقوص «آتٍ» and «مُسْتَخْفٍ», and the dropped ya of «يَا عِبَادِ» (#195, #197, #198)", () => {
  ok(["هُوَ", "مبتدأ", "مبني رفع"], ["مُسْتَخْفٍ", "خبر", "رفع", "مقدرة"]);
  ok(["هُوَ", "مبتدأ", "مبني رفع"], [["لَ", "حرف توكيد"], ["آتٍ", "خبر", "رفع", "مقدرة"]]);
  no(/does not show a مقدرة/, ["هُوَ", "مبتدأ", "مبني رفع"], ["كَاتِبٍ", "خبر", "رفع", "ضمة"].with(3, "مقدرة") as any, ["زَيْدٍ", "مضاف إليه", "خفض", "كسرة", 1]);
  ok(["يَا", "حرف نداء"], ["عِبَادِ", "منادى", "نصب", "مقدرة", 0]);
});
test("i'rab: a verb of a later line joined to a منصوب one in the verse before the task (#191)", () => {
  const go = (first: [string, string], w: string, verb: object) => checkIrab({ id: "irab/x/q", section: "irab", lines: [{ n: 1, sadr: first[0], ajuz: "" }, { n: 2, sadr: w, ajuz: "" }] } as any,
    { task: "irab/x/q", lines: [{ n: 1, sadr: [{ w: first[0], role: first[1], case: "لا محل" }], ajuz: [] }, { n: 2, sadr: [{ w: "أَوْ", role: "حرف عطف" }, { w: "تَرْقَىٰ", role: "فعل مضارع", case: "نصب", sign: "مقدرة", of: "before", ...verb }], ajuz: [] }] } as any) as any;
  assert.equal(go(["قَدْ", "حرف تحقيق"], "أَوْ تَرْقَىٰ", {}).verdict, "ACCEPTED", go(["قَدْ", "حرف تحقيق"], "أَوْ تَرْقَىٰ", {}).reason);
  assert.match(go(["حَتَّىٰ", "حرف نصب"], "أَوْ تَرْقَىٰ", {}).reason, /only for a word in the first line/); // its particle is in the task: name it
});

// Reports 42 to 50 (issues #277 to #282, and three whose senders had already sent something else to pass).
const S = { strict: true };
const strictly = (ws: any[], opts: object = S) => {
  const words = ws.map((w) => { const ps = Array.isArray(w[0]) ? w : [w]; return { w: ps.map((p: any) => p[0]).join(""), parts: ps.map(([t, role, c, sign, of, more]: any) => ({ t, role, ...(c?.startsWith("مبني") ? { case: "مبني", ...(c.includes(" ") ? { place: c.split(" ")[1] } : {}) } : c ? { case: c } : {}), ...(sign ? { sign } : {}), ...(of !== undefined ? { of } : {}), ...more })) }; });
  return checkIrab({ id: "irab/x/q", section: "irab", lines: [{ n: 1, sadr: words.map((w) => w.w).join(" "), ajuz: "" }] }, { task: "irab/x/q", lines: [{ n: 1, sadr: words, ajuz: [] }] } as any, opts) as any;
};
const yes = (...ws: any[]) => { const v = strictly(ws); assert.equal(v.verdict, "ACCEPTED", v.reason); return v; };
const nay = (re: RegExp, ...ws: any[]) => { const v = strictly(ws); assert.equal(v.verdict, "REJECTED"); assert.match(v.reason, re); };

test("i'rab: «إِذًا» is حرف جواب or حرف نصب, and never what إِذَا is (#277, reports 42, 50)", () => {
  yes(["إِذًا", "حرف جواب"]);
  yes(["إِذًا", "حرف نصب"], ["يَفُوزَ", "فعل مضارع", "نصب", "فتحة", 0]);
  nay(/its role is حرف جواب, or حرف نصب/, ["إِذًا", "حرف جزم"]);
  nay(/its role is حرف جواب/, ["إِذًا", "حرف"]);
  nay(/not one of the book's حرف جواب/, ["إِذَا", "حرف جواب"]);
});
test("i'rab: a مجزوم م bare before a ب, a bare nun before its pronoun, a doubled root, a last ya of its own (#278 to #282, report 43)", () => {
  const lam = ["لَمْ", "حرف جزم"];
  yes(lam, ["يَعْلَم", "فعل مضارع", "جزم", "سكون", 0], [["بِ", "حرف جر"], ["أَنَّ", "حرف ناسخ"]]);
  nay(/does not show a سكون/, lam, ["يَعْلَم", "فعل مضارع", "جزم", "سكون", 0], ["زَيْدٌ", "فاعل", "رفع", "ضمة", 1]);
  yes(["لَا", "حرف جزم"], [["يَحْزُن", "فعل مضارع", "جزم", "سكون", 0], ["كَ", "مفعول به", "مبني نصب", undefined, 1]]);
  yes(["مَن", "حرف جزم"], ["يَرْتَدَّ", "فعل مضارع", "جزم", "سكون", 0], ["مِنكُمْ", "حال", "مبني نصب"]);
  yes(["لَا", "حرف جزم"], ["تُضَارَّ", "فعل مضارع", "جزم", "سكون", 0], ["وَالِدَةٌ", "نائب فاعل", "رفع", "ضمة", 1]);
  yes(["مَن", "حرف جزم"], ["يُشَاقِّ", "فعل مضارع", "جزم", "سكون", 0], ["اللَّهَ", "مفعول به", "نصب", "فتحة", 1]);
  nay(/does not show a سكون/, lam, ["يَرُدُّ", "فعل مضارع", "جزم", "سكون", 0], ["زَيْدٌ", "فاعل", "رفع", "ضمة", 1]);
  nay(/does not show a سكون/, ["مَن", "حرف جزم"], ["يَتَوَلَّ", "فعل مضارع", "جزم", "سكون", 0], ["اللَّهَ", "مفعول به", "نصب", "فتحة", 1]);
  yes(["مَن", "حرف جزم"], ["يَتَوَلَّ", "فعل مضارع", "جزم", "حذف", 0]);
  yes(lam, ["يَعْيَ", "فعل مضارع", "جزم", "حذف", 0]);
  yes(lam, ["يُحْيِ", "فعل مضارع", "جزم", "حذف", 0]);
  nay(/does not show a حذف/, lam, ["يَدْعُوَ", "فعل مضارع", "جزم", "حذف", 0]);
  yes(["سَوْفَ", "حرف استقبال"], ["يُؤْتِ", "فعل مضارع", "رفع", "مقدرة"], ["اللَّهُ", "فاعل", "رفع", "ضمة", 1]);
});
test("i'rab: the Quran's merged particles, and the letters a sura opens with", () => {
  yes([["أَ", "حرف عطف"], ["مَّنْ", "مبتدأ", "مبني رفع"]], ["خَلَقَ", "فعل ماض", "مبني"]);
  yes([["إِ", "حرف جزم"], ["مَّا", "حرف زائد"]], [["يَأْتِيَ", "فعل مضارع", "مبني"], ["نَّ", "حرف توكيد"], ["كُم", "مفعول به", "مبني نصب", undefined, 2]]);
  yes([["أَ", "حرف ناسخ"], ["لَّن", "حرف نصب"]], ["نَّجْمَعَ", "فعل مضارع", "نصب", "فتحة", 1]);
  yes([["عَ", "حرف جر"], ["مَّ", "اسم مجرور", "مبني خفض", undefined, 0]]);
  yes([["أَيُّ", "منادى", "مبني نصب"], ["هَ", "حرف تنبيه"]], ["الثَّقَلَانِ", "بدل", "رفع", "ألف", 0]);
  yes(["أَيًّا", "مفعول به", "نصب", "فتحة", 2], ["مَّا", "حرف زائد"], ["تَدْعُوا", "فعل مضارع", "جزم", "حذف النون", 0]);
  yes(["الم", "حرف"]);
  nay(/name what the particle does/, ["زَيْدٌ", "مبتدأ", "رفع", "ضمة"], ["لَمْ", "حرف"]);
});
test("i'rab: a present verb is not called مبني to get past its ending", () => {
  nay(/مبني only with نون النسوة/, ["لَا", "حرف جزم"], [["يَكْتُب", "فعل مضارع", "مبني"], ["كَ", "مفعول به", "مبني نصب", undefined, 1]]);
  for (const v of ["يُرْضِعْنَ", "يَعْفُونَ", "يَكُونَنَّ", "لَنَسْفَعًا"]) yes([v, "فعل مضارع", "مبني"]);
  yes([["يُرْضِعْ", "فعل مضارع", "مبني"], ["نَ", "فاعل", "مبني رفع", undefined, 0]]);
  yes(["كَانَ", "فعل ناقص", "مبني", undefined, undefined, { root: "كون" }]);
});
test("i'rab: a place the rules do not know is accepted with its reason, at most three, and never a word cut or copied wrong", () => {
  const why = { rare: "العطف على محل اسم إن قبل مجيء الخبر، وهو قول سيبويه في الآية" };
  const verse = (more: object) => [["إِنَّ", "حرف ناسخ"], ["الَّذِينَ", "اسم إن", "مبني نصب", undefined, 0], [["وَ", "حرف عطف"], ["الصَّابِئُونَ", "معطوف", "رفع", "واو", 1, more]]];
  nay(/takes the case[^]*send the same answer with "rare"/, ...verse({}));
  const v = yes(...verse(why));
  assert.deepEqual(v.output.rare.map((x: any) => [x.i, x.t, x.why]), [[3, "الصَّابِئُونَ", why.rare]]);
  assert.match(v.output.rare[0].rule, /takes the case/);
  nay(/15 to 400 letters/, ...verse({ rare: "صحيح" }));
  nay(/at most 3 in one task/, ...["كِتَابُ", "بَابُ", "دَارُ", "نَارُ"].map((w) => [w, "مبتدأ", "رفع", "واو", undefined, why]));
  nay(/a فاعل is رفع/, ["جَاءَ", "فعل ماض", "مبني"], ["زَيْدٍ", "فاعل", "خفض", "كسرة", 0, why]); // a case the role cannot have
  assert.equal(yes(["زَيْدٌ", "مبتدأ", "رفع", "ضمة", undefined, why]).output.rare, undefined); // nothing was in doubt
});
test("i'rab: a report is held to the rules of the checker that refused it (reports 29, 30, 33, 36)", () => {
  const whole = [["قَالُوا", "فعل ماض", "مبني"], [["وَ", "حرف"], ["زَيْدٌ", "مبتدأ", "رفع", "ضمة"]]];
  assert.equal(strictly(whole).verdict, "REJECTED");
  assert.equal(strictly(whole, { strict: true, as: "irab-0.3.0" }).verdict, "ACCEPTED");
  assert.match(strictly(whole, { strict: true, as: "irab-0.5.0" }).reason, /bare «حرف»/);
  assert.match(strictly(whole, { strict: true, as: "irab-0.7.0" }).reason, /holds its pronoun/);
});
