import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTitles } from "../scan-titles.ts";

test("an agreed title replaces the catalogue title, which is kept once", () => {
  const list = [{ id: "a", title: "Dwn" }, { id: "b", title: "ديوان" }];
  assert.equal(applyTitles({ a: "ديوان جرمانوس فرحات" }, list), 1);
  assert.deepEqual(list[0], { id: "a", title: "ديوان جرمانوس فرحات", catalog_title: "Dwn" });
  assert.equal(applyTitles({ a: "ديوان المطران جرمانوس فرحات" }, list), 1);
  assert.equal(list[0].catalog_title, "Dwn");
  assert.equal(applyTitles({ a: "ديوان المطران جرمانوس فرحات" }, list), 0);
});
