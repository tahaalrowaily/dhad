import { test } from "node:test";
import assert from "node:assert/strict";
import { rankOf, gatesOf, RANKS, stepPoints, masteryOf, shareBand, legacyRankIndex, type LadderStats } from "../src/ladder.ts";

const base: LadderStats = { points: 0, days: 0, kinds: {}, sent: 0, rejected: 0, checked: 0, agreed: 0, hiddenSeen: 0, hiddenCaught: 0, goals: 0, adoptedClosed: 0, tier: "new" };
const s = (o: Partial<LadderStats>): LadderStats => ({ ...base, ...o });

test("a newcomer starts at the first step of the first rank", () => {
  const r = rankOf(base);
  assert.equal(r.name, "طالب");
  assert.equal(r.step, 1);
  assert.equal(r.label, "طالب ١");
  assert.equal(r.next?.name, "ناسخ");
});

test("steps inside a rank go by points alone", () => {
  assert.equal(stepPoints(0, 2), 20);
  assert.equal(rankOf(s({ points: 85 })).step, 5);
  // Enough points for «ناسخ», but one day of work: still «طالب ٥».
  const r = rankOf(s({ points: 500, days: 1, kinds: { irab: 40 } }));
  assert.equal(r.name, "طالب");
  assert.equal(r.step, 5);
  assert.equal(r.toStep, 0);
  assert.deepEqual(r.next!.gates.filter((g) => !g.ok).map((g) => g.key), ["days"]);
});

test("a day of agent work at scale does not climb the ladder", () => {
  // The case behind the ladder: 58,000 points in two days, all of one kind.
  const r = rankOf(s({ points: 58_000, days: 2, kinds: { irab: 2078 }, sent: 2079, rejected: 1, checked: 0, tier: "contributor" }));
  assert.equal(r.name, "ناسخ");
  assert.equal(r.step, 5);
  const missing = r.next!.gates.filter((g) => !g.ok).map((g) => g.key);
  assert.deepEqual(missing, ["days", "kinds"]);
});

test("every lower rank's gates must hold too", () => {
  // Passes «مقابِل» on paper but sends back too much for «ورّاق».
  const r = rankOf(s({ points: 9000, days: 30, kinds: { meter: 200, irab: 50, scan: 20 }, sent: 1000, rejected: 300, checked: 100, agreed: 95 }));
  assert.equal(r.name, "ناسخ");
  const ok = rankOf(s({ points: 9000, days: 30, kinds: { meter: 200, irab: 50, scan: 20 }, sent: 1000, rejected: 50, checked: 100, agreed: 95 }));
  assert.equal(ok.name, "مقابِل");
  assert.equal(ok.step, 2);
});

test("agreement needs enough checked work before it counts", () => {
  const g = gatesOf(RANKS[3], s({ checked: 5, agreed: 5 })).find((x) => x.key === "agreed")!;
  assert.equal(g.ok, false);
  assert.equal(g.have, "٥ من ٢٠");
});

test("hidden checks, or a higher agreement rate where a kind has none", () => {
  const few = gatesOf(RANKS[4], s({ hiddenSeen: 3, hiddenCaught: 3, checked: 100, agreed: 96 })).find((x) => x.key === "hidden")!;
  assert.equal(few.ok, true);
  const many = gatesOf(RANKS[4], s({ hiddenSeen: 60, hiddenCaught: 50, checked: 100, agreed: 100 })).find((x) => x.key === "hidden")!;
  assert.equal(many.ok, false);
});

test("the last rank's steps go on without end, with days as well as points", () => {
  const top = s({ points: 1_000_000, days: 400, kinds: { a: 2000, b: 2000, c: 2000, d: 50, e: 50, f: 50, g: 50 }, sent: 100, rejected: 0, checked: 300, agreed: 300, hiddenSeen: 60, hiddenCaught: 60, goals: 3, tier: "trusted" });
  const r = rankOf(top);
  assert.equal(r.name, "أمين المكتبة");
  assert.equal(r.step, 5); // 1,000,000 points reach step 5 (400k + 4 × 150k); 400 days allow step 6 by days alone
  assert.equal(r.next, null);
  assert.deepEqual(r.nextStep, { points: 1_150_000, days: 400 });
});

test("ranks never go down from the best reached", () => {
  const r = rankOf(s({ points: 100, days: 2, kinds: { meter: 10 } }), { i: 2, step: 3 });
  assert.equal(r.label, "ورّاق ٣");
});

test("craft ladder: metals by count, then «متقن» and «إمام» with days and agreement", () => {
  const k = { n: 6000, days: 10, checked: 100, agreed: 95, hiddenSeen: 0, hiddenCaught: 0 };
  assert.equal(masteryOf("irab", k).tier, "gold");
  assert.ok(masteryOf("irab", k).next!.need.some((x) => x.includes("يوماً")));
  const m = masteryOf("irab", { ...k, days: 31 });
  assert.equal(m.tier, "mutqin");
  assert.equal(m.title, "متقن الإعراب");
  assert.equal(masteryOf("meter", { n: 25_000, days: 120, checked: 500, agreed: 490, hiddenSeen: 0, hiddenCaught: 0 }).title, "إمام العروض");
  assert.equal(masteryOf("meter", { n: 5, days: 1, checked: 0, agreed: 0, hiddenSeen: 0, hiddenCaught: 0 }).tier, "none");
});

test("share bands and the old titles", () => {
  assert.equal(shareBand(1, 5), null);
  assert.equal(shareBand(1, 40), 5);
  assert.equal(shareBand(30, 40), null);
  assert.equal(shareBand(8, 40), 25);
  assert.equal(RANKS[legacyRankIndex(58_000)].name, "أمين المكتبة");
  assert.equal(legacyRankIndex(10), 0);
});
