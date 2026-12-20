import assert from "node:assert/strict";
import { test } from "node:test";
import { authorOf, bookTasks, contents, fold, inOrder, obscene, ofCreed, pageUrl, paragraphs, poemTasks, signed, verses } from "./wikisource-ar.ts";

const POEM = "{{رأسية\n| عنوان = قصيدة\n| مؤلف = [[مؤلف:أحمد شوقي|أحمد شوقي]]\n}}\n{{أبيات|\nقفا نبك من ذكرى حبيب ومنزل\\\\بسقط اللوى بين الدخول فحومل\nفتوضح فالمقراة لم يعف رسمها\\\\لما نسجتها من جنوب وشمأل\n}}";

test("a page's author comes from its header, with or without a link", () => {
  assert.equal(authorOf(POEM), "أحمد شوقي");
  assert.equal(authorOf("{{ترويسة\n|مؤلف=حافظ إبراهيم\n}}"), "حافظ إبراهيم");
  assert.equal(authorOf("نص بلا ترويسة"), "");
});
test("verses are read in pairs of halves, and a row with one half is left", () => {
  assert.deepEqual(verses(POEM)[0], ["قفا نبك من ذكرى حبيب ومنزل", "بسقط اللوى بين الدخول فحومل"]);
  assert.equal(verses(POEM).length, 2);
  assert.equal(verses("{{أبيات|\nشطر واحد هنا وحده\n}}").length, 0);
});
test("the forms of one letter are one when halves are compared", () => assert.equal(fold("أُسُدُ الشَّرى"), fold("اسد الشري")));
test("indecent verse is told from clean verse", () => {
  assert.equal(obscene(verses(POEM)), false);
  assert.equal(obscene([["لوطي يمر بنا", "كلام آخر هنا"]]), true);
  assert.equal(ofCreed([["بكيت على كربلاء", "والدمع جار"]]), true);
});
test("a page becomes headings, paragraphs and verses", () => {
  const p = paragraphs("{{ترويسة|عنوان=كتاب}}\n== الباب الأول ==\nهذا كلام المؤلف في بابه الأول.\n\n{{أبيات|\nقفا نبك من ذكرى حبيب ومنزل\\\\بسقط اللوى بين الدخول فحومل\n}}");
  assert.deepEqual(p, ["### | الباب الأول", "# هذا كلام المؤلف في بابه الأول.", "# قفا نبك من ذكرى حبيب ومنزل %~% بسقط اللوى بين الدخول فحومل"]);
});
test("pages follow the order of the contents, the rest after them", () => {
  const page = (t: string, x: string) => [t, { id: 1, rev: 1, ns: 0, t, x }] as any;
  const pages = new Map<string, any>([page("كتاب", "[[/الثاني|٢]] [[كتاب/الأول|١]]"), page("كتاب/الأول", ""), page("كتاب/الثاني", ""), page("كتاب/زائد", "")]);
  assert.deepEqual(contents("كتاب", "[[/الثاني|٢]] [[كتاب/الأول|١]]"), ["كتاب/الثاني", "كتاب/الأول"]);
  assert.deepEqual(inOrder("كتاب", pages).map((p) => p.t), ["كتاب", "كتاب/الثاني", "كتاب/الأول", "كتاب/زائد"]);
});
test("an article is its signer's only when no other writer is named", () => {
  assert.equal(signed("للأستاذ محمد كرد علي\n\nهذا نص المقالة.", "محمد كرد علي"), true);
  assert.equal(signed("للأستاذ عباس محمود العقاد\n\nهذا نص المقالة.\n\nمحمد كرد علي", "محمد كرد علي"), false);
  assert.equal(signed("{{رأسية\n|مؤلف=توفيق الحكيم\n}}\nهذا نص المقالة.", "محمد كرد علي"), false);
});
test("the source is the page at its revision", () => assert.equal(pageUrl(12), "https://ar.wikisource.org/w/index.php?oldid=12"));
test("a poem's part gives six tasks and a book's part four, all with one source", () => {
  const source = { name: "ويكي مصدر", url: pageUrl(12), license: "CC BY-SA 4.0" };
  const poem = { id: "meter/X.Diwan.WikisourceAr/p1/1", type: "meter", source, lines: [{ n: 1, sadr: "قفا نبك من ذكرى حبيب ومنزل", ajuz: "بسقط اللوى بين الدخول فحومل" }], passage: "قفا نبك" };
  const book = { id: "citation/X.Kitab.WikisourceAr/1", type: "citation", source, passage: "هذا كلام المؤلف", found: [] };
  assert.equal(poemTasks(poem).length, 6);
  assert.equal(bookTasks(book).length, 4);
  for (const t of [...poemTasks(poem), ...bookTasks(book)]) assert.equal(t.source.url, source.url);
  assert.equal(new Set([...poemTasks(poem), ...bookTasks(book)].map((t) => t.id)).size, 10);
});
