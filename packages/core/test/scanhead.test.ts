import { test } from "node:test";
import assert from "node:assert/strict";
import { checkScanHead, gatherScanHeads, scanHeadTaskFrom } from "../src/index.ts";

// A made-up typed page: two verses, a short line that heads the second, and a long paragraph.
const typed = { verses: [{ sadr: "صدر أول", ajuz: "عجز أول" }, { sadr: "صدر ثان", ajuz: "عجز ثان" }], prose: ["وقال في وصف الربيع", "كلام طويل ".repeat(20).trim()] };
const scan = { id: "scan/Demo-1/p0002", section: "scan", item: "Demo-1", page: 2, image: "x.jpg", book: { title: "ديوان" } };

test("scanhead: the task opens from the agreed typing, only where a short prose line is", () => {
  const t = scanHeadTaskFrom(scan.id, scan, typed)!;
  assert.equal(t.id, "scanhead/Demo-1/p0002");
  assert.deepEqual(t.verses, ["صدر أول", "صدر ثان"]);
  assert.equal(scanHeadTaskFrom(scan.id, scan, { verses: typed.verses }), null);
  assert.equal(scanHeadTaskFrom(scan.id, scan, { blank: true }), null);
});

test("scanhead: a heading is a short prose line placed before a verse", () => {
  const t = scanHeadTaskFrom(scan.id, scan, typed)!;
  const v: any = checkScanHead(t, { task: t.id, heads: [{ prose: 0, before: 1 }] });
  assert.equal(v.verdict, "ACCEPTED", v.reason);
  const no = (s: any) => checkScanHead(t, { task: t.id, ...s }).verdict;
  assert.equal(no({ heads: [{ prose: 1, before: 0 }] }), "REJECTED"); // a paragraph
  assert.equal(no({ heads: [{ prose: 0, before: 3 }] }), "REJECTED"); // no such verse
  assert.equal(no({ heads: [{ prose: 0, before: 0 }, { prose: 0, before: 1 }] }), "REJECTED"); // twice
  assert.equal(no({}), "REJECTED");
  assert.equal(no({ none: true }), "ACCEPTED");
  assert.equal(no({ none: true, heads: [{ prose: 0, before: 1 }] }), "REJECTED");
  const g = gatherScanHeads([{ owner: "a", output: v.output }, { owner: "b", output: v.output }]);
  assert.deepEqual(g.links, [{ prose: 0, before: 1, owners: 2 }]);
});
