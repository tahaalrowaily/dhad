import { test } from "node:test";
import assert from "node:assert/strict";
import { checkTranslate } from "../src/translate.ts";

const para = "It was a hot day and the old man did not say a word. " + "He walked along the road and looked at the trees and the river. ".repeat(12);
const task: any = { id: "translate/t-1/p0001", section: "translate", book: { title: "T", author: "A", lang: "en", passages: 1 }, passage: 1, paras: [para], kinds: "p", terms: [] };
const ar = "كان اليوم حارًّا، ولم ينبس الشيخ ببنت شفة. " + "ومضى في الطريق ينظر إلى الشجر والنهر، وقد زاد وزنك يا صاحبي كما قال له. ".repeat(9);
const hard = (x: string) => [{ src: "did not say a word", means: "سكت", ar: "ولم ينبس الشيخ ببنت شفة" }, { src: "the old man", means: "الرجل الكبير", ar: "الشيخ" }, { src: "walked along", means: "مشى", ar: x }];

test("a phrase polished after the list was made still counts; one that is not there does not", () => {
  const a = checkTranslate(task, { task: task.id, ar: [ar], hard: hard("ومضى في الطريق") }) as any; assert.equal(a.verdict, "ACCEPTED", a.reason);
  const b = checkTranslate(task, { task: task.id, ar: [ar], hard: hard("وزنك زاد") }) as any; assert.equal(b.verdict, "ACCEPTED", b.reason);
  assert.match((checkTranslate(task, { task: task.id, ar: [ar], hard: hard("جلس تحت السقف") }) as any).reason, /not in your translation/);
});
