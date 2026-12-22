import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRijal, gatherRijal } from "../src/index.ts";
import { listsOf } from "../../../tools/rijal-tasks.ts";

// Made-up entries in the Taqrib's form: a name, a word on him, the generation.
const narrators = new Map([
  ["bio/taqrib/0001", "زيد بن عمرو المدني صدوق من الثالثة"],
  ["bio/taqrib/0002", "خالد بن سعيد البصري ثقة من السادسة"],
  ["bio/taqrib/0003", "سالم بن نافع الكوفي ثقة من الرابعة"],
]);
const task: any = {
  id: "rijal/taqrib/0003", section: "rijal",
  unit: { id: "bio/taqrib/0003", title: "سالم بن نافع", text: narrators.get("bio/taqrib/0003") },
  tahdhib: { ref: "ref/tahdhib/9", title: "تهذيب الكمال", author: "المزي", text: "" },
  teachers: ["زيد بن عمرو المدني", "رجل آخر"], students: ["خالد بن سعيد"],
};
const sub = (links: any[], same = true) => ({ task: task.id, same, links });

test("rijal: a teacher and a student linked to their entries", () => {
  const v: any = checkRijal(task, sub([{ role: "teacher", n: 0, who: "bio/taqrib/0001" }, { role: "student", n: 0, who: "bio/taqrib/0002" }]), narrators);
  assert.equal(v.verdict, "ACCEPTED", v.reason);
  assert.deepEqual(v.output.links.map((l: any) => [l.role, l.n, l.who]), [["student", 0, "bio/taqrib/0002"], ["teacher", 0, "bio/taqrib/0001"]]);
});

test("rijal: the name, the generations and the narrator himself are held", () => {
  const no = (links: any[]) => checkRijal(task, sub(links), narrators).verdict;
  assert.equal(no([{ role: "teacher", n: 1, who: "bio/taqrib/0001" }]), "REJECTED"); // another name
  assert.equal(no([{ role: "teacher", n: 0, who: "bio/taqrib/0003" }]), "REJECTED"); // himself
  assert.equal(no([{ role: "student", n: 0, who: "bio/taqrib/0001" }]), "REJECTED"); // name differs
  const t2 = { ...task, teachers: ["خالد بن سعيد"] };
  assert.equal(checkRijal(t2, sub([{ role: "teacher", n: 0, who: "bio/taqrib/0002" }]), narrators).verdict, "REJECTED"); // a later generation cannot teach him
  assert.equal(no([{ role: "teacher", n: 5, who: "bio/taqrib/0001" }]), "REJECTED");
  assert.equal(no([{ role: "teacher", n: 0, who: "bio/taqrib/0001" }, { role: "teacher", n: 0, who: "bio/taqrib/0001" }]), "REJECTED");
  assert.equal(checkRijal(task, { task: task.id, same: false }, narrators).verdict, "ACCEPTED");
  assert.equal(checkRijal(task, { task: task.id, links: [] } as any, narrators).verdict, "REJECTED");
});

test("rijal: where the print's generation denies a man's own death year, the years decide", () => {
  const N = new Map([["bio/taqrib/0004", "بكر بن عمر الكوفي ثقة من الحادية عشرة مات سنة أربع ومائتين"], ["bio/taqrib/0005", "بكر بن عمر الكوفي ثقة من الحادية عشرة مات سنة تسعين ومائتين"]]);
  const t = { ...task, unit: { id: "bio/taqrib/0006", title: "سعد", text: "سعد بن زيد ثقة من العاشرة مات سنة سبع وخمسين ومائتين" }, teachers: ["بكر بن عمر"], students: [] }, with_ = (who: string) => checkRijal(t, { task: t.id, same: true, links: [{ role: "teacher", n: 0, who }] } as any, N).verdict;
  assert.equal(with_("bio/taqrib/0004"), "ACCEPTED"); assert.equal(with_("bio/taqrib/0005"), "REJECTED");
});

test("rijal: the lists are cut from the entry; owners gathered", () => {
  const { teachers, students } = listsOf("فلان. روى عن: زيد بن عمرو (خ م) ، وخالد بن سعيد (د) . روى عنه: سالم بن نافع، وعلي. قال فلان");
  assert.deepEqual(teachers, ["زيد بن عمرو", "خالد بن سعيد"]);
  assert.deepEqual(students, ["سالم بن نافع", "علي"]);
  const g = gatherRijal([
    { owner: "a", output: { same: true, links: [{ role: "teacher", n: 0, name: "زيد", who: "bio/taqrib/0001" }] } },
    { owner: "b", output: { same: true, links: [{ role: "teacher", n: 0, name: "زيد", who: "bio/taqrib/0001" }] } },
    { owner: "c", output: { same: false, links: [] } },
  ]);
  assert.deepEqual([g.other, g.links[0].owners], [1, 2]);
});
