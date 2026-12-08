import { test } from "node:test";
import assert from "node:assert/strict";
import { effortOf, workOf, needOf, careOf, earned } from "../src/rewards.ts";

test("effort bands follow the price", () => {
  assert.equal(effortOf(2).name, "light");
  assert.equal(effortOf(4).name, "medium");
  assert.equal(effortOf(10).name, "heavy");
  assert.equal(effortOf(40).name, "hard");
});

test("the work a task belongs to", () => {
  assert.deepEqual(workOf("meter/0354Mutanabbi.Diwan.JK007610/p0412"), { key: "0354Mutanabbi.Diwan.JK007610", prefix: "meter/0354Mutanabbi.Diwan.JK007610/" });
  assert.deepEqual(workOf("isnad/hadith/bukhari/123"), { key: "hadith/bukhari", prefix: "isnad/hadith/bukhari/" });
});

test("need: normal, one source, last tasks, waiting, capped at 2", () => {
  const now = Date.parse("2026-12-08T00:00:00Z");
  assert.deepEqual(needOf({ oneSource: false, inTarget: false, openLeft: 50, createdAt: "2026-12-07 10:00:00", now }), { x: 1, why: [] });
  assert.deepEqual(needOf({ oneSource: true, inTarget: false, openLeft: null, createdAt: null, now }), { x: 1.5, why: ["one-source"] });
  assert.equal(needOf({ oneSource: false, inTarget: false, openLeft: 3, total: 44, createdAt: null, now }).x, 2);
  assert.equal(needOf({ oneSource: false, inTarget: false, openLeft: 3, total: 5, createdAt: null, now }).x, 1);
  const w = needOf({ oneSource: false, inTarget: false, openLeft: 99, createdAt: "2026-11-17 00:00:00", now });
  assert.deepEqual(w, { x: 1.3, why: ["waited"] });
  assert.equal(needOf({ oneSource: true, inTarget: true, openLeft: 99, createdAt: "2026-01-01 00:00:00", now }).x, 2);
});

test("care and the points earned", () => {
  assert.equal(careOf("trusted", 20, 20).x, 1.2);
  assert.equal(careOf("trusted", 10, 6).x, 0.5);
  assert.equal(careOf("new", 2, 0).x, 1);
  assert.equal(earned(10, 1.5, 1.2), 18);
  assert.equal(earned(2, 1, 1, true), 1);
  assert.equal(earned(0, 2, 1.2), 0);
});
