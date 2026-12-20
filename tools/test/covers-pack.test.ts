import { test } from "node:test";
import assert from "node:assert/strict";
import { fit } from "../covers-pack.ts";

const page = { id: "pg-1", ok: 1, ia: "x", w: 360, hh: 560, ink: 0.06, wide: 0.05, tall: 0.8, sat: 0.1 };
test("a title page is taken; an empty leaf and a cover drawn by Gutenberg's program are not", () => { assert.equal(fit({ ...page, ia: "electricityforbo22766gut" }), false); assert.equal(fit(page), true); assert.equal(fit({ ...page, ink: 0.006 }), false); assert.equal(fit({ ...page, ok: 0 }), false); });
test("a scanned book's shelf number, note and page of text are not its cover", () => {
  const scan = { ...page, id: "scan-toronto1" };
  assert.equal(fit({ ...scan, id: "scan-AAlexandrina-1" }), false);
  assert.equal(fit(scan), true); assert.equal(fit({ ...scan, tall: 0.42 }), false); assert.equal(fit({ ...scan, wide: 0.25 }), false); assert.equal(fit({ ...scan, ink: 0.01 }), false);
});
