import { test } from "node:test";
import assert from "node:assert/strict";
import { step, tally } from "../trust-history.ts";
import { nextVersion } from "../data-version.ts";

const idx = (sources: any[], made: string, counts = {}) => ({ sources, counts, made });

test("a unit's counts are kept when a new print changes them; unchanged units get nothing", () => {
  const one = [{ id: "a" }], two = [{ id: "a" }, { id: "b" }];
  const prev = { index: idx(one, "2026-12-01", { agree: 1 }), shards: { "0": { "x/1": { s: { a: "a" } }, "x/2": { s: { a: "d" } } } } };
  const next = { index: idx(two, "2026-12-10", { agree: 2 }), shards: { "0": { "x/1": { s: { a: "a", b: "a" } }, "x/2": { s: { a: "d" } } } } };
  const r = step(prev as any, next as any, {}, null);
  assert.deepEqual(r.hist, { "0": { "x/1": [["2026-12-10", 1, 1]] } });
  assert.deepEqual(r.work.work, [["2026-12-10", { agree: 1 }, 1]]);
  assert.equal(r.work.first, "2026-12-01");
});

test("a work's first build is its «first», with no unit entries", () => {
  const r = step(null, { index: idx([{ id: "a" }], "2026-12-08"), shards: { "0": { "x/1": { s: { a: "a" } } } } } as any, {}, null);
  assert.deepEqual(r, { hist: {}, work: { first: "2026-12-08", work: [] } });
});

test("two files of one print count once", () => {
  assert.deepEqual(tally([{ id: "a", lineage: "L" }, { id: "b", lineage: "L" }, { id: "c" }], { s: { a: "d", b: "a", c: "x" } }), { agree: 1, held: 1 });
});

test("data versions are the day, then .2, .3 the same day", () => {
  assert.equal(nextVersion("2026-12-10", null), "2026.12.10");
  assert.equal(nextVersion("2026-12-10", "2026.12.10"), "2026.12.10.2");
  assert.equal(nextVersion("2026-12-10", "2026.12.10.2"), "2026.12.10.3");
  assert.equal(nextVersion("2026-12-11", "2026.12.10.3"), "2026.12.11");
});
