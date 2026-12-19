import { test } from "node:test";
import assert from "node:assert/strict";
import { bookText, paragraphs, cut, names, makeBook } from "../shelf-books.ts";

const body = `*** START OF THE PROJECT GUTENBERG EBOOK A TALE ***




CHAPTER I

THE _ARRIVAL_


It was late when Anna came to
Cairo, and the city slept.

[Illustration: the city [from the north]]

She knew Cairo well; Anna had lived there for many years when she was a girl, in a house near the river, and she could still find every street of the old town.

  The moon is high,
  The river low.

* * *

“Good night,” said Anna.




CHAPTER II


In the morning Cairo woke.

Transcriber's Note: two commas were added.

*** END OF THE PROJECT GUTENBERG EBOOK A TALE ***
licence text`;

test("a book's own text, its paragraphs, verse, chapters and names", () => {
  assert.ok(!/Transcriber|GUTENBERG|licence|Illustration/.test(bookText(body)));
  const p = paragraphs(bookText(body));
  assert.deepEqual(p.map((x) => x.k).join(""), "hpppvphp");
  assert.equal(p[1].t, "THE ARRIVAL"); assert.equal(p[2].t, "It was late when Anna came to Cairo, and the city slept."); assert.equal(p[4].t, "The moon is high,\nThe river low.");
  const c = cut(p, "A Tale");
  assert.deepEqual(c.chapters, [{ title: "CHAPTER I: THE ARRIVAL", from: 1 }, { title: "CHAPTER II", from: 2 }]);
  assert.equal(c.passages.flatMap((x) => x.paras).length, p.length, "no paragraph is lost");
  assert.deepEqual(names(p, "en").map((n) => [n.src, n.count]), [["Anna", 3], ["Cairo", 3]]);
});
test("long chapters are cut at paragraph ends, long paragraphs at sentence ends", () => {
  const s = "One two three four five six seven eight nine ten. ".repeat(130).trim(); // 1,300 words
  const m = makeBook({ n: 1, subject: "stories", title: "T", author: "A", lang: "en" }, body.replace("In the morning Cairo woke.", s));
  assert.ok(m.passages.every((p) => p.words <= 600), m.passages.map((p) => p.words).join(" "));
  assert.equal(m.passages.flatMap((p) => p.paras).join(" ").split("One two").length - 1, 130);
});
