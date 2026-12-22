// What the site says of the kinds of work, beside what the program that checks the work says of them: the doors, the
// names, the fields, and the example of each branch page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DOOR_KINDS } from "../../packages/core/src/doors.ts";
import { RECORD_KINDS } from "../../packages/core/src/records.ts";
import { VARIANT_FIELDS } from "../../packages/core/src/variants.ts";
import { FORM_KINDS } from "../../packages/core/src/forms.ts";
import { WORK } from "../../packages/cli/src/friendly.ts";
// @ts-ignore: plain JavaScript
import { DOORS } from "../../apps/site/src/doors.js";
// @ts-ignore: plain JavaScript
import { FIELD, TOPICS, reads } from "../../apps/site/src/topics.js";
// @ts-ignore: plain JavaScript
import { WK } from "../../apps/site/src/work-names.js";

const made = Object.keys(JSON.parse(readFileSync(new URL("../../data/made/index.json", import.meta.url), "utf8")).kinds), rules: Record<string, { fields: Record<string, { ar: string }> }> = { ...RECORD_KINDS, ...FORM_KINDS, variant: { fields: VARIANT_FIELDS } } as any;

test("the doors of the site and the doors a volunteer may ask for are the same, kind for kind", () => {
  for (const d of DOORS) { assert.deepEqual([...d.kinds].sort(), [...DOOR_KINDS[d.k].kinds].sort(), d.k); assert.equal(d.t, DOOR_KINDS[d.k].name[0]); }
  const all = DOORS.flatMap((d: any) => d.kinds); assert.equal(new Set(all).size, all.length, "a kind stands behind one door only");
});
test("every kind behind a door has its name on the site and in the volunteer's program", () => {
  for (const k of DOORS.flatMap((d: any) => d.kinds)) { assert.ok(WK[k], "no name on the site: " + k); assert.ok(WORK[k], "no name in the program: " + k); }
});
test("every kind whose tasks lie in files stands behind a door and has a page", () => {
  const behind = new Set(DOORS.flatMap((d: any) => d.kinds));
  for (const k of made) { assert.ok(behind.has(k), "behind no door: " + k); assert.ok(TOPICS[k]?.say, "no page: " + k); assert.ok(rules[k], "nothing checks it: " + k); }
});
test("a branch page calls each field what the checker calls it", () => {
  for (const k of made) for (const [f, r] of Object.entries(rules[k].fields)) assert.equal(FIELD[k]?.[f], r.ar, `${k}.${f}`);
});
test("a branch page's example has only fields of its kind, taken from its passage, and reads as a sentence", () => {
  for (const [k, x] of Object.entries(TOPICS) as [string, any][]) {
    if (!x.f) continue;
    for (const f of Object.keys(x.f)) assert.ok(rules[k].fields[f], `${k} has no field ${f}`);
    const r = reads(k, x.f, x.about); assert.ok(r.L.length, k); assert.ok(!r.L.flat().some((s: any) => s === undefined || /undefined|\{/.test(String(s))), k);
  }
});
test("every branch of a door leads somewhere", () => {
  for (const d of DOORS) for (const [t, h] of d.B) assert.match(h, /^\//, `${d.t}: ${t}`);
});
