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
