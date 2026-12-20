import { test } from "node:test";
import assert from "node:assert/strict";
import { Shared } from "../src/shared.ts";
import { once } from "../../site/src/works.js";

const never = () => new Promise<any>(() => {}), soon = (v: any, ms = 5) => new Promise<any>((ok) => setTimeout(() => ok(v), ms));

test("a value is worked out once for all who ask together, and kept", async () => {
  let n = 0; const s = new Shared<number>({ patience: 200 }), make = () => { n++; return soon(7); };
  assert.deepEqual(await Promise.all([s.get("a", make), s.get("a", make), s.get("a", make)]), [7, 7, 7]);
  assert.equal(await s.get("a", make), 7); assert.equal(n, 1); assert.equal(s.peek("a"), 7);
});
test("what a reader who left had begun never ends: the next ones begin it again, once", async () => {
  let n = 0; const s = new Shared<number>({ patience: 20 });
  void s.get("a", never);
  const again = () => { n++; return soon(8); };
  assert.deepEqual(await Promise.all([s.get("a", again), s.get("a", again), s.get("a", again)]), [8, 8, 8]);
  assert.equal(n, 1); assert.equal(s.peek("a"), 8);
});
test("a failure is not kept, an old value is made again, and only the latest few stay", async () => {
  const s = new Shared<number>({ size: 2, ms: 15 });
  await assert.rejects(s.get("a", () => Promise.reject(new Error("no")))); assert.equal(await s.get("a", () => soon(1)), 1);
  await soon(0, 25); assert.equal(await s.get("a", () => soon(2)), 2);
  s.put("b", 1); s.put("c", 1); assert.equal(s.peek("a"), undefined); assert.equal(s.peek("c"), 1);
});
test("the site's catalogue: the same", async () => {
  let n = 0; const f = once(() => (n++ ? soon(9) : never()), 20);
  void f(); assert.deepEqual(await Promise.all([f(), f()]), [9, 9]); assert.equal(n, 2); assert.equal(await f(), 9); assert.equal(n, 2);
  let k = 0; const g = once(() => (k++ ? soon(1) : Promise.reject(new Error("no"))), 20); await assert.rejects(g()); assert.equal(await g(), 1);
});
