import { test } from "node:test";
import assert from "node:assert/strict";
import { checkProverbAcross, findQuote, proverbWords, type ProverbAcrossTask } from "../src/index.ts";

const askari = "وقولهم إن الشقي وافد البراجم يضرب لمن يوقع نفسه في الهلكة طمعا وأصله أن عمرو بن هند أحرق مائة من تميم";
const other = "وقولهم أشبه امرأ بعض بزه يضرب للرجل يشبه أباه";
const task: ProverbAcrossTask = {
  id: "pacross/maydani/0006", section: "pacross", from: "proverb/maydani/0006", proverb: "إن الشقي وافد البراجم",
  text: "إن الشقي وافد البراجم قاله عمرو بن هند الملك",
  candidates: [
    { id: "proverb/askari/0100", proverb: "وقولهم إن الشقي وافد البراجم", text: askari },
    { id: "proverb/askari/0008", proverb: "وقولهم أشبه امرأ بعض بزه", text: other },
  ],
};
const story = "يضرب لمن يوقع نفسه في الهلكة طمعا";

test("across: findQuote locates folded words and ignores vowels", () => {
  const at = findQuote(askari, "يُضْرَبُ لِمَنْ يوقع");
  assert.ok(at);
  assert.equal(askari.slice(at!.start, at!.end), "يضرب لمن يوقع");
  assert.equal(findQuote(askari, "يضرب لمن لا يوقع"), null);
  assert.deepEqual(proverbWords("وقولهم إن الشقي"), ["ان", "الشقي"]);
});

test("across: the same proverb with its story, another proverb set aside, is accepted", () => {
  const v = checkProverbAcross(task, { task: task.id, matches: [{ id: "proverb/askari/0100", same: true, story }, { id: "proverb/askari/0008", same: false }] });
  assert.equal(v.verdict, "ACCEPTED", (v as any).reason);
  assert.equal((v as any).output.matches[0].story.text, story);
});

test("across: a missing candidate, a story not in the entry, an identical proverb called different are refused", () => {
  const sub = (matches: any[]) => checkProverbAcross(task, { task: task.id, matches });
  assert.equal(sub([{ id: "proverb/askari/0100", same: true, story }]).verdict, "REJECTED");
  assert.equal(sub([{ id: "proverb/askari/0100", same: true, story: "يضرب لمن ألقى بيده" }, { id: "proverb/askari/0008", same: false }]).verdict, "REJECTED");
  assert.equal(sub([{ id: "proverb/askari/0100", same: false }, { id: "proverb/askari/0008", same: false }]).verdict, "REJECTED");
  assert.equal(sub([{ id: "proverb/askari/0100", same: true }, { id: "proverb/askari/0008", same: false }]).verdict, "REJECTED"); // the entry has a story
  assert.equal(sub([{ id: "proverb/askari/0100", same: true, story }, { id: "proverb/askari/0008", same: true, story: "يضرب للرجل يشبه أباه" }]).verdict, "REJECTED"); // too few shared words
  assert.equal(sub([{ id: "proverb/x", same: true }]).verdict, "REJECTED");
});

import { checkWit, witDiff, type WitTask } from "../src/index.ts";

const book = "وهذا كقول بشار الأعمى : # وعي الفعال كعي المقال %~% وفي الصمت عي كعي الكلم # وهذا المذهب شبيه";
const vs = book.indexOf("وعي"), ve = book.indexOf("الكلم") + 5;
const wit: WitTask = {
  id: "wit/bashshar/p0836", section: "wit", poem: { id: "meter/bashshar/p0836", title: "القصيدة", poet: "بشار بن برد" },
  lines: [{ n: 1, sadr: "وعي الفعال كعي المقال", ajuz: "وفي الصمت عي كعي الكلم" }],
  passages: [{ id: "q1", part: "citation/jahiz/part001", ref: 1, text: book, at: [vs, ve] }],
};
const ok = { id: "q1", line: 1, quote: "وعي الفعال كعي المقال %~% وفي الصمت عي كعي الكلم", said: "بشار الأعمى" };

test("wit: the verse as the book writes it, with the name it gives, is accepted and sorted", () => {
  const v = checkWit(wit, { task: wit.id, passages: [ok] }) as any;
  assert.equal(v.verdict, "ACCEPTED", v.reason);
  assert.deepEqual(v.output.passages[0].diff, ["same"]);
  assert.equal(v.output.passages[0].poet, "same");
  const none = checkWit(wit, { task: wit.id, passages: [{ ...ok, said: null }] }) as any;
  assert.equal(none.output.passages[0].poet, "none");
});

test("wit: a word changed or the order turned is named; a quote not in the passage, a name not before it, a false 'not this poem' are refused", () => {
  const other = { ...wit, lines: [{ n: 1, sadr: "وعي الفعال كعي الكلام", ajuz: "وفي الصمت عي كعي الكلم" }] };
  assert.deepEqual((checkWit(other, { task: wit.id, passages: [ok] }) as any).output.passages[0].diff, ["word"]);
  const turned = { ...wit, lines: [{ n: 1, sadr: "كعي المقال وعي الفعال", ajuz: "وفي الصمت عي كعي الكلم" }] };
  assert.deepEqual(witDiff(book, { start: vs, end: ve }, turned.lines[0]), ["order"]);
  const no = (a: any) => checkWit(wit, { task: wit.id, passages: [{ ...ok, ...a }] }).verdict;
  assert.equal(no({ quote: "وعي الفعال كعي الكلام" }), "REJECTED");
  assert.equal(no({ said: "أبو نواس" }), "REJECTED");
  assert.equal(no({ line: null }), "REJECTED");
  assert.equal(no({ line: 2 }), "REJECTED");
  assert.equal(checkWit(wit, { task: wit.id, passages: [] }).verdict, "REJECTED");
});
