import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { author, book, unfit } from "../shelf-tcp.ts";

const tei = (body: string) => `<TEI><teiHeader/><text xml:lang="eng"><front><div type="title_page"><p>Printed at London</p></div></front><body>${body}</body></text></TEI>`;
test("an early book: words cut at the line are joined, the long s and the great first letter read as today, title page left out", () => {
  const b = book(tei(`<div type="chapter"><head>The first Chapter.</head><p><seg rend="decorInit">T</seg>He eye<g ref="char:EOLhyphen"/>\n  ſight <note place="margin">Rasis.</note>doth <gap reason="illegible" extent="1 letter"><desc>•</desc></gap>onſiſt in y• <hi>diet</hi> <gap reason="illegible" extent="1 word"><desc>〈◊〉</desc></gap> &amp; <expan><am><g ref="char:abque"/></am><ex>que</ex></expan>.</p></div>`));
  assert.equal(b.text.trim(), "\u2064The first Chapter.\n\nThe eyesight doth …onsist in ye diet […] & que."); assert.equal(b.gaps, 1.3);
});
test("notes, lists, tables and verse of an early book", () => {
  const b = book(tei(`<div type="part"><head>Of Winds</head><p>Before the list <list><item>1 The North</item><item>2 The South</item></list> after it.<note>The qualities of the winds and the four quarters of the world as Pliny has them.</note></p><table><row><cell>Wind</cell><cell>Quarter</cell></row><row><cell>Boreas</cell><cell>North</cell></row></table><table><row><cell>1 20 300</cell><cell>4000 5</cell></row></table><lg><l>Blow, wind,</l><l>and crack.</l></lg></div>`)).text;
  assert.equal(b.trim(), "\u2064Of Winds\n\nBefore the list\n\n1 The North\n\n2 The South\n\nafter it.\n\n[Note: The qualities of the winds and the four quarters of the world as Pliny has them.]\n\n\u2063Wind | Quarter\n\u2063Boreas | North\n\n[…]\n\n\u2063Blow, wind,\n\u2063and crack.");
});
test("a book that is damaged, short, not English, about the church or hostile to Islam stays out; a bare mention does not keep a book out", () => {
  const plain = "the ship went to the port of the city and the men sold cloth for gold in that place with great profit ".repeat(200);
  assert.equal(unfit(plain, 0), ""); assert.equal(unfit(plain, 60), "unreadable places"); assert.equal(unfit(plain.slice(0, 5000), 0), "short"); assert.equal(unfit("arma virumque cano troiae qui primus ab oris ".repeat(500), 0), "not in English");
  assert.equal(unfit(plain + "Christ our Saviour and the holy church ".repeat(60), 0), "church matters"); assert.equal(unfit(plain + "there reigned Mahomet the second, who took the city. " + plain, 0), ""); assert.equal(unfit(plain + "their false prophet Mahomet " + plain, 0), "speaks of Islam");
});
test("names as the catalogue writes them, turned the usual way round", () => {
  for (const [a, b] of [["Boyle, Robert, 1627-1691.; Sharrock, Robert, 1630-1684.", "Robert Boyle (1627–1691)"], ["Halifax, George Savile, Marquis of, 1633-1695.", "George Savile (1633–1695)"], ["Pratt, Mr. (Samuel Jackson), 1749-1814.", "Samuel Jackson Pratt (1749–1814)"], ["Pliny, the Elder.", "Pliny the Elder"], ["Hippocrates.", "Hippocrates"], ["", "Anonymous"], ["Defoe, Daniel, attributed name. 1661?-1731,", "Daniel Defoe (1661–1731)"]]) assert.equal(author(a), b);
});
test("every early book has an Arabic title and author in Arabic letters, a year and a subject the shelf knows", () => {
  const rows = readFileSync("data/translated/tcp.tsv", "utf8").trim().split(/\r?\n/).map((l) => l.split("\t")); assert.equal(new Set(rows.map((r) => r[0])).size, rows.length);
  const S = new Set("stories children biography history science essays poetry medicine technology travel drama society economics philosophy arts law general education language math orient home".split(" "));
  for (const [id, ar, by, name, year, s] of rows) { assert.match(ar, /^[\u0600-\u06ff «»؟!:،]+$/, id); assert.match(by, /^[\u0600-\u06ff ]+$/, id); assert.ok(name && +year >= 1470 && +year <= 1830, id); assert.ok(S.has(s), id + s); }
});
