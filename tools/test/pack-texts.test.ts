import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Packer, exportValues } from "../pack-texts.ts";
import { slimTask, fullTask, packName } from "../../packages/core/src/texts.ts";

const LINES = Array.from({ length: 20 }, (_, i) => ({ n: i + 1, sadr: "قفا نبك من ذكرى حبيب ومنزل " + i, ajuz: "بسقط اللوى بين الدخول فحومل" }));

test("long fields go to packs once; the small ones stay; the task comes back the same", async () => {
  const dir = mkdtempSync(join(tmpdir(), "packs-"));
  const p = new Packer(dir, 1);
  const meter = { id: "meter/x/p0001", section: "meter", poem: { title: "ت", poet: "امرؤ القيس", opening: "قفا نبك" }, lines: LINES };
  const gloss = { ...meter, id: "gloss/x/p0001", section: "gloss", brief: "short" };
  const a = slimTask(meter, p.put), b = slimTask(gloss, p.put);
  assert.equal(a.lines, undefined);
  assert.deepEqual(a.poem, meter.poem, "kept: the lists read it");
  assert.equal(a._n.lines, 20);
  assert.equal(a._first.ajuz, LINES[0].ajuz);
  assert.equal(a._body.lines, b._body.lines, "the same poem is stored once");
  assert.equal(b.brief, "short");
  p.manifest("texts-1");
  const bytes = readFileSync(join(dir, packName(1)));
  const get = async (r: { pack: number; start: number; length: number }) => bytes.subarray(r.start, r.start + r.length).toString("utf8");
  assert.deepEqual(await fullTask(a, get), meter);
  assert.deepEqual(await fullTask(b, get), gloss);
  const small = { id: "scan/x/n0001", section: "scan", item: "x", page: 1 };
  assert.equal(slimTask(small, p.put), small, "a short task is left as it is");
  assert.equal(await fullTask(small, get), small);
});

test("a long text keeps its first words for lists and search", () => {
  const p = new Packer(mkdtempSync(join(tmpdir(), "packs-")), 1);
  const t = slimTask({ id: "bio/taqrib/0001", section: "bio", text: "أحمد بن إبراهيم بن خالد الموصلي أبو علي نزيل بغداد صدوق من العاشرة " + "ك ".repeat(200) }, p.put);
  assert.ok(t._head.startsWith("أحمد بن إبراهيم"));
  assert.ok(t._head.length <= 60);
});

test("D1 export lines are read back exactly, quotes and all", () => {
  const line = `INSERT INTO "tasks" ("id","section","payload","price") VALUES('a/b','meter','{"t":"it''s, (here)"}',10,NULL,'2026-11-29 01:02:03');`;
  assert.deepEqual(exportValues(line), ["a/b", "meter", `{"t":"it's, (here)"}`, 10, null, "2026-11-29 01:02:03"]);
});
