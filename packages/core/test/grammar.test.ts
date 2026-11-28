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
