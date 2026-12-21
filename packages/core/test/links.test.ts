import { test } from "node:test";
import assert from "node:assert/strict";
import { checkLinks, type LinkTask } from "../src/index.ts";

const story = "وكان سبب هذه القصيدة أن النعمان بن المنذر غضب عليه فهرب إلى ملوك غسان ثم اعتذر إليه فقال";
const verse = "فإنك كالليل الذي هو مدركي وإن خلت أن المنتأى عنك واسع";
const text = story + " : # " + verse + " # وهذا من أحسن ما قيل في الاعتذار";
const occ: LinkTask = {
  id: "occasion/nabigha/p0010", section: "occasion", unit: { id: "meter/nabigha/p0010", title: "القصيدة" },
  candidates: [{ id: "c1", source: { title: "الأغاني", ref: "citation/aghani/part010" }, text, at: [text.indexOf("فإنك"), text.indexOf("واسع") + 4] }],
};

test("links: an occasion is the story by the verse, not the verse; a no needs no quote", () => {
  const ok = checkLinks(occ, { task: occ.id, links: [{ id: "c1", yes: true, quote: "أن النعمان بن المنذر غضب عليه فهرب إلى ملوك غسان ثم اعتذر إليه" }] }) as any;
  assert.equal(ok.verdict, "ACCEPTED", ok.reason);
  assert.equal(ok.output.links[0].source.title, "الأغاني");
  assert.equal(checkLinks(occ, { task: occ.id, links: [{ id: "c1", yes: false }] }).verdict, "ACCEPTED");
  const no = (a: any) => checkLinks(occ, { task: occ.id, links: [{ id: "c1", yes: true, ...a }] }).verdict;
  assert.equal(no({ quote: "فإنك كالليل الذي هو مدركي وإن خلت أن المنتأى" }), "REJECTED"); // the verse itself
  assert.equal(no({ quote: "النعمان غضب" }), "REJECTED"); // too short
  assert.equal(no({ quote: "أن النعمان بن المنذر رضي عنه فهرب إلى ملوك غسان ثم اعتذر" }), "REJECTED"); // not in the passage
  assert.equal(checkLinks(occ, { task: occ.id, links: [] }).verdict, "REJECTED");
});

test("links: quotedby names the source just before the shared run", () => {
  const t = "وقال الجاحظ في كتاب البيان : البلاغة أن يكون الاسم يحيط بمعناه ويجلي عن مغزاك وهذا حسن";
  const task: LinkTask = { id: "quotedby/jahiz/part001", section: "quotedby", unit: { id: "citation/jahiz/part001", title: "البيان" },
    candidates: [{ id: "c1", source: { title: "العمدة" }, text: t, at: [t.indexOf("البلاغة"), t.indexOf("مغزاك") + 5] }] };
  assert.equal(checkLinks(task, { task: task.id, links: [{ id: "c1", yes: true, quote: "وقال الجاحظ في كتاب البيان" }] }).verdict, "ACCEPTED");
  assert.equal(checkLinks(task, { task: task.id, links: [{ id: "c1", yes: true, quote: "وهذا حسن" }] }).verdict, "REJECTED");
});

test("links: difev names the reading its quote holds", () => {
  const t = "وأنشد أبو علي : قفا نبك من ذكرى حبيب وعرفان ورسم عفت آياته منذ أزمان";
  const task: LinkTask = { id: "difev/imru/p0001-1", section: "difev", unit: { id: "poem/imru/p0001#1", title: "البيت" },
    candidates: [{ id: "c1", source: { title: "الأمالي" }, text: t, at: [t.indexOf("قفا"), t.indexOf("أزمان") + 5], readings: { a: "حبيب ومنزل", b: "حبيب وعرفان" } }] };
  assert.equal(checkLinks(task, { task: task.id, links: [{ id: "c1", yes: true, reading: "b", quote: "قفا نبك من ذكرى حبيب وعرفان" }] }).verdict, "ACCEPTED");
  assert.equal(checkLinks(task, { task: task.id, links: [{ id: "c1", yes: true, reading: "a", quote: "قفا نبك من ذكرى حبيب وعرفان" }] }).verdict, "REJECTED");
});

test("links: record copies each field it gives, and needs one at least", () => {
  const t = "الكتاب : جمهرة الأمثال المؤلف : أبو هلال العسكري الناشر : دار الفكر - بيروت الطبعة : 1408 هـ";
  const task: LinkTask = { id: "record/askari/JK000972", section: "record", unit: { id: "version/askari/JK000972", title: "جمهرة الأمثال" }, candidates: [{ id: "c1", source: { title: "نسخة" }, text: t }] };
  const ok = checkLinks(task, { task: task.id, links: [{ id: "c1", yes: true, field: "publisher", quote: "دار الفكر" }, { id: "c1", yes: true, field: "place", quote: "بيروت" }] }) as any;
  assert.equal(ok.verdict, "ACCEPTED", ok.reason);
  assert.equal(checkLinks(task, { task: task.id, links: [{ id: "c1", yes: true, field: "editor", quote: "محمد أبو الفضل" }] }).verdict, "REJECTED");
  assert.equal(checkLinks(task, { task: task.id, links: [] }).verdict, "REJECTED");
});

test("links: nuzul is the report under the verse, not the verse or the chain's words alone", () => {
  // A made-up passage in al-Wahidi's layout: his quotation of the verse, a chain, then the report.
  const t = "قوله تعالى: {كلمات الآية هنا} {12} . أخبرنا فلان قال حدثنا فلان عن رجل قال: نزلت في قوم من أهل المدينة كانوا يقولون ما لا يفعلون فعاتبهم الله";
  const task: LinkTask = { id: "nuzul/quran/s002a0012", section: "nuzul", unit: { id: "quran/2:12", title: "2:12" },
    candidates: [{ id: "wahidi", source: { title: "أسباب النزول", author: "الواحدي" }, text: t, at: [t.indexOf("{"), t.indexOf("}") + 1] }] };
  const sub = (quote: string) => checkLinks(task, { task: task.id, links: [{ id: "wahidi", yes: true, quote }] }) as any;
  assert.equal(sub("نزلت في قوم من أهل المدينة كانوا يقولون ما لا يفعلون فعاتبهم الله").verdict, "ACCEPTED");
  assert.equal(sub("قوله تعالى: {كلمات الآية هنا}").verdict, "REJECTED"); // the verse quotation itself
  assert.equal(sub("نزلت في قوم").verdict, "REJECTED"); // too short
  assert.equal(sub("نزلت في قوم من أهل مكة كانوا يقولون ما لا يفعلون").verdict, "REJECTED"); // not in the passage
  assert.equal(checkLinks(task, { task: task.id, links: [{ id: "wahidi", yes: false }] }).verdict, "ACCEPTED");
});
