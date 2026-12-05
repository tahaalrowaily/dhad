import { test } from "node:test";
import assert from "node:assert/strict";
import { proverbTasks } from "../heritage-tasks.ts";

// A small book in the edition's two layouts: «# | proverb» then its explanation, up to «أشهر ممن قاد الجمل»;
// from «أشجى من حمامة» on, «# proverb» then «# | explanation». Chapter 30 (sayings, not proverbs) is left out.
const book = [
  "#META#Header#End#",
  "# | إن من البيان لسحرا",
  "# قاله النبي حين وفد عليه عمرو بن الأهتم",
  "~~يضرب في استحسان المنطق",
  "# | أشهر ممن قاد الجمل و من الشمس",
  "~~ويروى الشجر",
  "# أشجى من حمامة",
  "# | يجوز أن يكون من شجى يشجى أي حزن",
  "# وقعوا في وادي جدبات",
  "# | قد كثرت الرواية في هذا المثل يضرب",
  "~~لمن ms697 وقع في هلكة",
  "# وقعوا في تحوط",
  "# | أي سنة جدبة",
  "# قد نراك فلست بشيء",
  "# | يضرب للصلف الذي يزيف على السبك PageV02P130 الباب الثاني والعشرون",
  "# فيما أوله كاف",
  "# كان كراعا فصار ذراعا",
  "# | يضرب للذليل يعز",
  "~~والله حسبنا ونعم الوكيل الباب الثلاثون",
  "# في نبذ من كلام النبي صلى الله عليه وسلم",
  "# | المسلم من سلم المسلمون من لسانه ويده",
].join("\n");

test("Maydani proverbs: each entry opens with its own proverb, in both layouts", () => {
  const t = proverbTasks(book);
  assert.deepEqual(t.map((x) => x.proverb), ["إن من البيان لسحرا", "أشهر ممن قاد الجمل و من الشمس", "أشجى من حمامة", "وقعوا في وادي جدبات", "وقعوا في تحوط", "قد نراك فلست بشيء", "كان كراعا فصار ذراعا"]);
  for (const x of t) assert.ok(x.text.startsWith(x.proverb), x.id);
  assert.equal(t[3].text, "وقعوا في وادي جدبات قد كثرت الرواية في هذا المثل يضرب لمن وقع في هلكة");
  assert.equal(t[4].text, "وقعوا في تحوط أي سنة جدبة");
});

test("Maydani proverbs: chapter headings and chapter 30 stay out of the entries", () => {
  const t = proverbTasks(book);
  assert.equal(t[5].text, "قد نراك فلست بشيء يضرب للصلف الذي يزيف على السبك");
  assert.equal(t.at(-1)!.text, "كان كراعا فصار ذراعا يضرب للذليل يعز والله حسبنا ونعم الوكيل");
  assert.ok(!t.some((x) => /المسلم من سلم|فيما أوله|الباب/.test(x.text)));
});
