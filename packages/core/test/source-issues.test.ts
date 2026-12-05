import { test } from "node:test";
import assert from "node:assert/strict";
import { sourceIssuesProblem, splitSourceIssues } from "../src/index.ts";

test("source notes: any answer may carry them; form checked; never a reading on the Quran or hadith", () => {
  const note = { where: "line 6", what: "«الأسوة» breaks the meter and the sense", reading: "الأسود" };
  assert.equal(sourceIssuesProblem("meter/x/p0001", undefined), null);
  assert.equal(sourceIssuesProblem("meter/x/p0001", [note]), null);
  assert.match(sourceIssuesProblem("meter/x/p0001", { where: "x" })!, /must be a list/);
  assert.match(sourceIssuesProblem("meter/x/p0001", [{ where: "line 6", what: "wrong" }])!, /10 to 600/);
  assert.match(sourceIssuesProblem("irab/quran/s002a001", [note])!, /no reading on the Quran/);
  assert.match(sourceIssuesProblem("hadith/bukhari/n0001", [note])!, /no reading/);
  assert.equal(sourceIssuesProblem("irab/quran/s002a001", [{ where: "verse 3", what: "the book splits this verse in two" }]), null);
  assert.match(sourceIssuesProblem("bio/taqrib/1", Array(11).fill(note))!, /at most 10/);
  // The section's checker sees the answer without the notes.
  const { result, notes } = splitSourceIssues({ task: "t", lines: [], source_issues: [note] });
  assert.deepEqual(result, { task: "t", lines: [] });
  assert.deepEqual(notes, [note]);
  assert.deepEqual(splitSourceIssues({ task: "t" }).notes, []);
});
