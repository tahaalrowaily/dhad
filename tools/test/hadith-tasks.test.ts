import { test } from "node:test";
import assert from "node:assert/strict";
import { hadithTasks, markText } from "../hadith-tasks.ts";

// Placeholder words stand for the narrations: the tests type no hadith.
test("the text agents mark drops page marks and puts a quotation between ﴿ ﴾", () => {
  assert.equal(markText("كلام  أول PageV01P004 ثم @QB@ كلام مقتبس @QE@ وآخر ms012 كلام"), "كلام أول ثم ﴿كلام مقتبس﴾ وآخر كلام");
});

test("each narration gets names, figures and hard words, pointing at its own text when it is the same", () => {
  const hadiths = [
    { id: "malik/1", isnad: "حدثنا", matn: "كلام أول ثان ثالث رابع" },
    { id: "malik/2", isnad: "حدثنا", matn: "كلام @QB@ أول ثان @QE@ ثالث رابع" },
    { id: "malik/3", isnad: "حدثنا", matn: "قصير جدا" },
  ];
  const refs = new Map([["malik/1", { isnad: "1:0:9", matn: "1:10:40" }], ["malik/2", { isnad: "1:50:9", matn: "1:60:50" }]]);
  const tasks = hadithTasks("malik", hadiths, refs, [], ["names", "rhetoric", "gloss"]);
  assert.deepEqual(tasks.map((t) => t.id), ["names/hadith/malik/1", "rhetoric/hadith/malik/1", "gloss/hadith/malik/1", "names/hadith/malik/2", "rhetoric/hadith/malik/2", "gloss/hadith/malik/2"]);
  assert.deepEqual(tasks[0]._body, { text: "1:10:40" });
  assert.equal(tasks[0].text, undefined);
  assert.equal(tasks[3].text, "كلام ﴿أول ثان﴾ ثالث رابع");
  assert.equal(tasks[3]._body, undefined);
  assert.equal(tasks[2].hadith, "malik/1");
});
