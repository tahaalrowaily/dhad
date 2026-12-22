// A part of a book against its other prints, read from files the way the tasks in files are.
import { test } from "node:test";
import assert from "node:assert/strict";
import { taskFiles } from "../../../packages/core/src/taskfile.ts";
import { compared } from "../src/filed.ts";

const line = (id: string, x: object) => ({ id, section: "compared", price: 0, ...x }), src = [{ id: "S1", label: "دار الكتب", lineage: "x" }];
const { files, directory } = taskFiles([line("compared/0255Jahiz.Hayawan.S", { counts: { units: 2 }, sources: src }), line("compared/0255Jahiz.Hayawan.S/part001", { s: { S1: "a" } }), line("compared/0255Jahiz.Hayawan.S/part002", { s: { S1: "d" }, d: { S1: [["طهر", "ظهر"]] } })], 800001);
const asked: string[] = [], env = { DB: { prepare: () => ({ bind: (k: string) => ({ first: async () => (asked.push(k), { value: JSON.stringify(k === "compared-files" ? directory : {}) }) }) }) } };
const slice = async (p: number, a: number, n: number) => files.find((f) => f.pack === p)!.bytes.slice(a, a + n);

test("a part says which print agrees and where one differs", async () => {
  const r: any = await compared(env, slice, "citation/0255Jahiz.Hayawan.S", 2);
  assert.deepEqual([r.sources, r.at.s, r.at.d], [src, { S1: "d" }, { S1: [["طهر", "ظهر"]] }]);
  assert.deepEqual([...new Set(asked)], ["compared-files"]); // never the list of what is given out as work
});
test("a book that was not compared says so, and so does a part it does not have", async () => {
  assert.deepEqual(await compared(env, slice, "citation/0300Nobody.Kitab.S", 1), { of: "citation/0300Nobody.Kitab.S", part: 1, sources: [] });
  assert.equal(((await compared(env, slice, "citation/0255Jahiz.Hayawan.S", 9)) as any).at, null);
});
