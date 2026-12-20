import assert from "node:assert/strict";
import { test } from "node:test";
import { bare, clean, order } from "./shelf-wikisource.ts";
import { joined } from "./shelf-wikiscans.ts";
import { said, tidy } from "./wiki-said.ts";

const en = (x: string) => clean(x, "en").replace(/\s+/g, " "), fr = (x: string) => clean(x, "fr").replace(/\s+/g, " ");
test("English: letters, years and words the templates hold", () => {
  assert.equal(en("{{di|T}}he {{ls}}ervant of Jo{{ls}}eph, {{c|1909}}"), "The servant of Joseph, 1909");
  assert.equal(en("{{dropinitial|W|3em}}hen {{sc|{{ls}}he}} came{{gap}}home, 2{{sfrac|1|2}} {{SIC|teh|the}} {{...|5}}"), "When she came home, 21/2 teh …");
  assert.equal(en("{{hi|2em|First entry}} x{{sup|2}} {{bar|3}} {{sidenote|In the margin}}{{DNB lkpl|Hurd, Richard|Bishop Hurd}}"), "First entry x² — Bishop Hurd");
});
test("English: a word cut by the end of a page stands once", () => {
  assert.equal(en(joined(["a matter of {{hws|juris|jurisdiction}}", "{{hwe|diction|jurisdiction}} here"])), "a matter of jurisdiction here");
  assert.equal(en("of {{hws|juris|jurisdiction}}\n{{hwe|diction|jurisdiction}} here"), "of jurisdiction here");
});
test("French: titles, centuries and ordinals", () => {
  assert.equal(fr("{{M.|le}} comte et {{Mme}} de Staël, {{Mlle|de}} Gournay"), "M. le comte et Mme de Staël, Mlle de Gournay");
  assert.equal(fr("au {{s|XVI}}, {{s-|XV|e}}, {{roi|Christian|VII}}, le {{1er}} mai, {{corr|A|À}} Paris, {{n°|1774}}"), "au XVIe siècle, XVe, Christian VII, le 1er mai, À Paris, n° 1774");
  assert.equal(fr(joined(["les {{tiret|corres|pondants}}", "{{tiret2|corres|pondants}} et"])), "les correspondants et");
});
test("cells of a table cut by its page lose their styling and bars", () => {
  assert.equal(en('colspan="2" {{ts|ac}} | Chapter I\n| The Facts\n{{ts|ar}} | 85'), "Chapter I The Facts 85");
  assert.equal(en("[[Songs of the Seas/The King|The King]] and [[Obituary (DNB00)|E[dmund] B[utcher] ]]wrote"), "The King and E[dmund] B[utcher] wrote");
});
test("other languages keep the general rule", () => assert.equal(clean("{{M.|le}} {{gap}}x"), "le x"));
test("a template's size is not its text, and the first letter of a page stays", () => assert.equal(clean("{{f*|w=200%|h=normal|R}}ozmowa {{c|w=90%|h=normal|Tom III}}", "pl"), "Rozmowa Tom III"));

test("a template never closed keeps every page it took in", () => {
  const page = "A long page of the book. ".repeat(20);
  assert.equal(said("en", "center", ["LONDON", page, page]), ["LONDON", page, page].join("\n"));
  assert.ok(clean("{{block center|[[Image:a.png|left|70px|]]n a somer seson,\nWhan softe was the sonne}}", "en").includes("Whan softe was the sonne"));
});

test("a link never closed takes no text with it", () => {
  assert.equal(en("One [[w:A|Alpha here.\n\nTwo [[B|beta]] three.\n\nFour [w:C|Gamma]] five."), "One w:A|Alpha here. Two beta three. Four [w:C|Gamma five.");
});

test("the last of templates and tables goes, the text stays", () => {
  assert.equal(tidy("f=90%\nVia Ennio\nl=0.5emXXIV. uno\ncolspan=\"2\" C| Ciclo\nv=2\nstart=follow\ne=offering a convenience\nS=1423 m\nE = mc"), "Via Ennio\nXXIV. uno\nCiclo\noffering a convenience\nS=1423 m\nE = mc");
  assert.equal(tidy("A\n/Chapter 1\n/Chapter 2/\n/Preface\nB / C"), "A\n\nB / C");
  assert.equal(tidy("one\n/ two\n/three"), "one\n/ two\n/three");
  assert.equal(tidy("one\n\n\n\n\n\u2064Chapter 2\n\n\ntwo"), "one\n\n\n\n\n\u2064Chapter 2\n\n\ntwo");
});
test("a title's codes are read", () => assert.equal(bare("Livingston&#39;s Executrix, &amp;c.&nbsp;1"), "Livingston's Executrix, &c. 1"));
test("a title's quotation marks too", () => assert.equal(bare("&bdquo;Pisma wybrane&rdquo; Conrada"), "„Pisma wybrane” Conrada"));
test("chapters named in words follow the scanned book, not the alphabet; with no scan, their numbers", () => {
  const page = (n: number) => `<pages index="A.djvu" from=${n} to=${n + 5} />`, t = ["P", "P/Rozdział czwarty", "P/Rozdział drugi", "P/Rozdział pierwszy"];
  assert.deepEqual(order(t, new Map([[t[0], ""], [t[1], page(50)], [t[2], page(20)], [t[3], page(10)]])), [t[0], t[3], t[2], t[1]]);
  assert.deepEqual(order(["B", "B/10", "B/2"], new Map()), ["B", "B/2", "B/10"]);
});
