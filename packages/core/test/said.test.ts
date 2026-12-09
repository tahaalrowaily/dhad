// «كلام النبي ﷺ» (said): narrations of al-Bukhari copied by script (test/fixtures/said.json, never typed). Spans are
// found by word, from the formulas around them, so no words of a narration are written here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkMarkup, saidCertain, saidOpen, matchKey } from "../src/index.ts";

const fx = JSON.parse(readFileSync(new URL("./fixtures/said.json", import.meta.url), "utf8"));
const H = (id: string) => fx.hadiths.find((h: any) => h.id === id);
const task = (h: any) => ({ id: `said/hadith/${h.id}`, section: "said", text: h.matn, lead: h.isnad.split(" ").slice(-30).join(" ") });
/** The span from the word after the k-th word «after» up to (not including) the first word «until» after it. */
function span(text: string, after: string, until: string | null) {
  const ws = [...text.matchAll(/\S+/g)], i = ws.findIndex((w) => matchKey(w[0]) === after);
  assert.ok(i >= 0, `no «${after}» in the text`);
  const j = until ? ws.findIndex((w, k) => k > i && matchKey(w[0]) === until) : ws.length;
  assert.ok(j > i + 1, `no «${until}» after «${after}»`);
  return { start: ws[i + 1].index!, end: ws[j - 1].index! + ws[j - 1][0].length };
}
const check = (h: any, marks: any[]) => checkMarkup("said", task(h), { task: `said/hadith/${h.id}`, marks: marks.map((m) => ({ label: "said", ...m })) }) as any;

test("the program tells his words by itself where the chain ends «قال رسول الله ﷺ» and no narrator speaks", () => {
  const h = H("bukhari/1");
  assert.equal(saidCertain(h.isnad, h.matn), true);
  assert.equal(saidOpen(h.isnad, h.matn), false);
});

test("a Companion's report of what the Prophet did holds no saying: no task", () => {
  const h = H("bukhari/6");
  assert.equal(saidCertain(h.isnad, h.matn), false);
});

test("a story with his words inside it is a task; his words after «سمعت رسول الله ﷺ يقول» are accepted", () => {
  const h = H("bukhari/31");
  assert.equal(saidOpen(h.isnad, h.matn), true);
  const v = check(h, [span(h.matn, "يقول", "فقلت")]);
  assert.equal(v.verdict, "ACCEPTED", v.reason);
  assert.equal(v.output.marks.length, 1);
});

test("the narrator's own words are refused: nobody speaks just before them", () => {
  const h = H("bukhari/31"), ws = [...h.matn.matchAll(/\S+/g)];
  const v = check(h, [{ start: ws[0].index, end: ws[3].index + ws[3][0].length }]);
  assert.equal(v.verdict, "REJECTED");
});

test("another man's words are refused: the Prophet is not named before them", () => {
  const h = H("bukhari/31");
  // «فقال أين تريد»: Abu Bakra asks; the Prophet has not been named yet in the text or at the chain's end.
  const v = check(h, [span(h.matn, "فقال", "قلت")]);
  assert.equal(v.verdict, "REJECTED");
  assert.match(v.reason, /not named/);
});

test("two marks over the same words are refused", () => {
  const h = H("bukhari/31"), s = span(h.matn, "يقول", "فقلت");
  const v = check(h, [s, { start: s.start, end: s.end - 3 }]);
  assert.equal(v.verdict, "REJECTED");
});
