import { test } from "node:test";
import assert from "node:assert/strict";
import { FORM_KINDS, checkForm, formBrief, formLine, formPlaces, formPoints, proofProblem, guideFor, relate, settle, standingOf, wanted, wayOf } from "../src/index.ts";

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

const M: any = { id: "modern/wikidata-computing/00001", section: "modern", book: { title: "الحوسبة" }, term: "load balancing", about: "distributing work over several computers" };
const found = { task: M.id, arabic: ["موازنة الأحمال", "توزيع الحمل"], url: "https://uni.example.edu/ar/networks", quote: "تستعمل الشبكات موازنة الأحمال لتوزيع الطلبات على الخوادم" };
const page1 = "الدرس الثالث. تستعمل الشبكات مُوازنة الأحمال لتوزيع الطلبات على الخوادم، فلا يتعطل واحد منها.";
const opens = (text?: string) => async () => (text ? { ok: true, text } : { ok: false, why: "answer 404" });

test("forms: a modern term is one that a page people wrote uses, and the program reads the page itself", async () => {
  const v: any = checkForm(M, found); assert.equal(v.verdict, "ACCEPTED", v.reason);
  assert.equal(await proofProblem("modern", v.output, opens(page1)), null);
  assert.match((await proofProblem("modern", v.output, opens("صفحة عن الطبخ وأدواته")))!, /not on that page/);
  assert.match((await proofProblem("modern", v.output, opens()))!, /could not be read: answer 404/);
  const at = async (sub: any) => { const x: any = checkForm(M, { ...found, ...sub }); assert.equal(x.verdict, "ACCEPTED", x.reason); return proofProblem("modern", x.output, opens(page1)); };
  assert.match((await at({ url: "https://ar.wikipedia.org/wiki/x" }))!, /proves no use/); assert.match((await at({ url: "https://translate.google.com/x" }))!, /proves no use/);
  assert.match((await at({ arabic: ["ميزان الحواسيب"] }))!, /does not hold the term/);
  assert.equal(await at({ arabic: ["الموازنة"], quote: "الشبكات موازنة الأحمال لتوزيع الطلبات" }), null, "with the article or without it");
  assert.equal(await proofProblem("modern", (checkForm(M, { task: M.id, unfound: true }) as any).output, opens()), null);
  assert.match(no(checkForm(M, { ...found, url: "http://localhost/x" })), /https address/); assert.match(no(checkForm(M, { ...found, arabic: ["load balancing"] })), /Arabic letters/); assert.match(no(checkForm(M, { ...found, quote: "موازنة الأحمال" })), /4 to 40 words/);
});

test("forms: two readers agree on a term when they share one name, whatever pages they bring", () => {
  const p = (o: any) => formPlaces("modern", (checkForm(M, { ...found, ...o }) as any).output);
  assert.deepEqual([...p({}).keys()], ["none", "arabic"]);
  assert.equal(relate("modern", p({}).get("arabic")!, p({ arabic: ["توزيع الحمل"], url: "https://b.example.org/", quote: "ويسمى توزيع الحمل بين الخوادم" }).get("arabic")!), "finer");
  assert.equal(relate("modern", "موازنة الأحمال", "تقاسم العبء"), "conflict"); assert.equal(wanted("modern", M.id), 2);
});
