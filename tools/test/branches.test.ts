// The branches of Arabic under the six doors (apps/site/public/data/branches.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WK } from "../../apps/site/src/parts.js";

const read = (f: string) => JSON.parse(readFileSync(new URL("../../" + f, import.meta.url), "utf8"));
const doors = read("apps/site/public/data/branches.json") as { door: string; lines: { title: string; kinds?: string[]; shelf?: { subject: string } }[] }[];

test("the six doors stay as they are, in their order", () => {
  assert.deepEqual(doors.map((d) => d.door), ["القرآن", "الحديث", "الشعر", "الكتب", "اللغة", "الناس والأماكن"]);
});

test("every kind of task kept in files stands under one door, once, and has its Arabic name", () => {
  const placed = doors.flatMap((d) => d.lines.flatMap((l) => l.kinds ?? [])), made = Object.keys(read("data/made/index.json").kinds);
  assert.deepEqual([...placed].sort(), [...made].sort());
  for (const k of placed) assert.ok((WK as Record<string, string>)[k], k + " has no name");
});

test("a line's title is said once, and it leads somewhere", () => {
  const lines = doors.flatMap((d) => d.lines); assert.equal(new Set(lines.map((l) => l.title)).size, lines.length);
  for (const l of lines) { assert.ok(l.kinds?.length || l.shelf, l.title); assert.doesNotMatch(l.title, /·|التصوف/); }
});
