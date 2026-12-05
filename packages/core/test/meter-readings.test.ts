import { test } from "node:test";
import assert from "node:assert/strict";
import { checkMeterSubmission, withReadings } from "../src/index.ts";

// Two lines of al-Akhras (الخفيف), as the edition has them: line 6 with a typing slip («الأسوة» for «الأسود»),
// line 9 a mudawwar line whose word «زلتم» the edition cuts between the halves.
const ID = "meter/1290CabdGhaffarAkhras.Diwan.JK007640/p0091";
const task: any = { id: ID, section: "meter", poem: {}, source: {}, lines: [
  { n: 6, sadr: "ومحا الشرك بالمواضي غزاة", ajuz: "وسطا سطوة الأسوة جهادا" },
  { n: 9, sadr: "وابتغيتم رضا الإل ه ولا ز", ajuz: "لتم بعز يصاحب الآبادا" },
] };
const L6 = { n: 6, sadr: "وَمَحَا الشِّرْكَ بِالْمَوَاضِي غُزَاةً", ajuz: "وَسَطَا سَطْوَةَ الْأُسُودِ جِهَادَا" };
const L9 = { n: 9, sadr: "وَٱبْتَغَيْتُمْ رِضَا الْإِلَٰ هِ وَلَا زِ", ajuz: "لْتُمْ بِعِزٍّ يُصَاحِبُ الْآبَادَا" };
const READINGS = { [ID]: [{ n: 6, ajuz: "وسطا سطوة الأسود جهادا", edition: "الأسوة", why: "«الأسود» يقيم الوزن والمعنى" }] };

test("a mudawwar line is scanned whole; a reading lets a line follow corrected letters", () => {
  // Without the reading, line 6's letters are not the edition's.
  assert.match((checkMeterSubmission(task, { task: ID, meter: "khafif", lines: [L6, L9] }) as any).reason, /second half differ/);
  const v: any = checkMeterSubmission(withReadings(task, READINGS), { task: ID, meter: "khafif", lines: [L6, L9] });
  assert.equal(v.verdict, "ACCEPTED", v.reason);
  assert.equal(v.output.lines[0].reading, 1);
  assert.equal(v.output.lines[1].mudawwar, true);
  // A mudawwar scan is still a real scan: a wrong meter is refused.
  assert.equal(checkMeterSubmission(withReadings(task, READINGS), { task: ID, meter: "kamil", lines: [L6, L9] }).verdict, "REJECTED");
});
