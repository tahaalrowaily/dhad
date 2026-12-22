import { test } from "node:test";
import assert from "node:assert/strict";
import { FORM_KINDS, checkForm, formBrief, formLine, formPoints, guideFor, relate, settle, standingOf, wanted, wayOf } from "../src/index.ts";

const H: any = { id: "hand/wellcome-b1/00001", section: "hand", book: { title: "كتاب في الطب" }, image: "https://x/1.jpg" };
const page = { task: H.id, script: "نسخ", lines: 21, vowels: "some", first: "المظلم ثم نخرج عن البيت", last: "فان انفتح الانف وسلكت فيه الرطوبه", margin: "yes", colour: "yes" };
const A: any = { id: "amiya/wiktionary-misr/00001", section: "amiya", book: { title: "العامية المصرية" }, word: "إيه", meaning: ["what"] };
const word = { task: A.id, from: "عربي", root: "شيء", fusha: ["ما", "ماذا"], why: "من «أي شيء هو» وسقط آخرها" };
const isRoot = (r: string) => /^(شيء|كتب)$/.test(r);
const no = (v: any) => { assert.equal(v.verdict, "REJECTED"); return v.reason as string; };
const read = (section: string, owner: string, family: string, sub: any, task: any = H) => { const v: any = checkForm(task, sub, isRoot); assert.equal(v.verdict, "ACCEPTED", v.reason); return { owner, family, result: sub, output: v.output }; };

test("forms: every field is held to its form", () => {
  assert.equal((checkForm(H, page) as any).verdict, "ACCEPTED");
  assert.match(no(checkForm(H, { ...page, script: "جميل" })), /"script" is one of/);
  assert.match(no(checkForm(H, { ...page, lines: 0 })), /whole number from 1 to 80/);
  assert.match(no(checkForm(H, { ...page, first: "the first line" })), /Arabic letters/);
  assert.match(no(checkForm(H, { ...page, last: undefined })), /"last" is wanted/);
  assert.match(no(checkForm(H, { ...page, date: 1200 })), /not a field here/);
  assert.match(no(checkForm(H, { ...page, blank: true })), /goes alone/);
  assert.match(no(checkForm(H, { ...page, task: "hand/x/1" })), /is for task/);
  assert.equal((checkForm(H, { task: H.id, blank: true }) as any).output.f.none, true);
});

test("forms: a dialect word's root is one the dictionaries have, and goes with «عربي» only", () => {
  assert.equal((checkForm(A, word, isRoot) as any).verdict, "ACCEPTED");
  assert.match(no(checkForm(A, { ...word, root: "إيه" }, isRoot)), /not a root/);
  assert.match(no(checkForm(A, { ...word, root: undefined }, isRoot)), /"root" is wanted/);
  assert.match(no(checkForm(A, { ...word, from: "تركي" }, isRoot)), /goes with "from": "عربي" only/);
  assert.match(no(checkForm(A, { ...word, fusha: ["ما", "ما"] }, isRoot)), /twice/);
  assert.match(no(checkForm(A, { ...word, why: "كذا" }, isRoot)), /4 to 60 words/);
});

test("forms: each field is agreed by itself, and a field in dispute is asked about alone", () => {
  const one = read("hand", "a", "claude", page), two = read("hand", "b", "gpt", { ...page, first: "المُظلم ثم نخرج عن البيت", script: "معتاد" });
  const p = settle("hand", [one, two]), at = (k: string) => p.find((x) => x.key === k)!.state;
  assert.equal(at("lines"), "agreed"); assert.equal(at("first"), "agreed"); assert.equal(at("script"), "open"); assert.equal(at("catchword"), "agreed");
  assert.deepEqual(standingOf("hand", [one, two]).open, ["script"]);
  assert.equal(standingOf("hand", [one, two], [{ owner: "c", family: "gemini", answers: { script: ["نسخ"] } }]).closed, true);
});

test("forms: answers that share one are the same answer; a long text need not match to the letter", () => {
  assert.equal(relate("hand", "yes", "no"), "conflict"); assert.equal(relate("hand", "21", "22"), "conflict"); assert.equal(relate("hand", "some", "full"), "conflict");
  assert.equal(relate("amiya", "ما ؛ ماذا", "ماذا"), "finer"); assert.equal(relate("amiya", "ما", "أين"), "conflict");
  const long = Array.from({ length: 36 }, (_, i) => "كلمة" + "ابتثجحخدذرزسشصضطظعغفقكلمنهويءاب"[i % 28]).join(" ");
  assert.equal(relate("colophon", long, long.replace("كلمةا", "غيرها")), "finer");
  assert.equal(relate("colophon", long, long.split(" ").slice(0, 20).join(" ")), "conflict");
  assert.equal(relate("colophon", "تم الكتاب بعون الله", "تم الكتاب بحمد الله"), "conflict");
});

test("forms: a page agreed to be empty is closed, whatever one reader wrote in it", () => {
  const blank = (o: string, f: string) => read("hand", o, f, { task: H.id, blank: true }), full = read("hand", "b", "gpt", page);
  assert.equal(standingOf("hand", [blank("a", "claude"), blank("c", "gemini")]).closed, true);
  assert.deepEqual(standingOf("hand", [blank("a", "claude"), full]).open, ["none"]);
  assert.equal(standingOf("hand", [blank("a", "claude"), full, blank("c", "gemini")]).closed, true);
  assert.equal(standingOf("hand", [blank("a", "claude"), full, read("hand", "c", "gemini", page)]).closed, true);
  assert.equal(formPoints({ f: { none: true } }, 4), 1); assert.equal(formPoints(full.output, 4), 4);
});

test("forms: every kind has a brief, a guide and a place among the ways", () => {
  for (const [k, r] of Object.entries(FORM_KINDS)) {
    const b = formBrief(k); for (const f of Object.keys(r.fields)) assert.ok(b.includes(`"${f}"`), k + " " + f);
    assert.ok(guideFor(k, k + "/x/00001"), k); assert.equal(wanted(k, k + "/x/00001"), wayOf(k) === "judge" ? 3 : 2);
    assert.ok(!/·/.test(JSON.stringify(r)));
  }
  assert.equal(formLine("hand", { f: { script: "نسخ", lines: 21 } }), "نوع الخط: نسخ؛ عدد الأسطر: 21");
});
