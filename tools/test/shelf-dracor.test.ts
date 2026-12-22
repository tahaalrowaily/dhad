import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CORPUS, header, play } from "../shelf-dracor.ts";

const tei = (body: string, front = "") => `<TEI xml:id="ger000171"><teiHeader><titleStmt><title type="main">Egmont</title><title type="main" xml:lang="en">Egmont (en)</title></titleStmt><publicationStmt><availability><licence target="https://creativecommons.org/publicdomain/zero/1.0/">CC0</licence></availability></publicationStmt></teiHeader><text>${front}<body>${body}</body></text></TEI>`;
test("a play in prose: persons, acts and scenes, the speaker before the words, directions in brackets", () => {
  const t = play(tei(`<div type="act"><head>Erster Akt</head><div type="scene"><head>1. Szene</head><stage>Garten.</stage>
    <sp who="#a"><speaker>KLARE.</speaker><stage>(leise)</stage><p>Komm <note>S. 3</note><stage>sie winkt</stage> her, lie-<lb/>ber Freund &amp; Bruder!</p><p>Bald.</p></sp>
    <sp who="#b"><speaker>BRACK:</speaker><stage>(geht ab).</stage></sp></div></div>`, "<front><docTitle><titlePart>Egmont</titlePart></docTitle><castList><head>Personen</head><castItem>Klare</castItem><castItem>Brack, <roleDesc>ihr Freund</roleDesc></castItem></castList></front>"));
  assert.equal(t.trim(), "Personen\n\nKlare; Brack, ihr Freund.\n\n\n\n\u2064Erster Akt\n\n\u20641. Szene\n\n(Garten.)\n\nKLARE (leise): Komm (sie winkt) her, lieber Freund & Bruder!\n\nBald.\n\nBRACK (geht ab).");
});
test("a play in verse: every line keeps its mark, a long speech is broken at the end of a sentence", () => {
  assert.equal(play(tei("<sp><speaker>Félix</speaker><lg><l>Sí doy.</l><stage>(vase)</stage><l>Pues di</l></lg></sp><sp><speaker>Meco</speaker><l>No.</l></sp>")), "\u2063Félix:\n\u2063Sí doy.\n\u2063(vase)\n\u2063Pues di\n\n\u2063Meco:\n\u2063No.");
  const long = play(tei(`<sp><speaker>A</speaker>${Array.from({ length: 50 }, (_, i) => `<l>verso ${i + 1}${i === 23 ? "." : ""}</l>`).join("")}</sp>`)).split("\n\n"); assert.deepEqual(long.map((p) => p.split("\n").length), [25, 26]);
});
test("a file's number, title and licence; one that forbids commercial use or states none is refused", () => {
  assert.deepEqual(header(tei("")), { id: "ger000171", title: "Egmont", licence: "CC0" });
  const with_ = (l: string) => header(tei("").replace(/<licence[\s\S]*<\/licence>/, l)).licence;
  assert.equal(with_('<licence target="http://creativecommons.org/licenses/by-sa/3.0/se/">x</licence>'), "CC BY-SA 3.0"); assert.equal(with_('<licence target="https://creativecommons.org/licenses/by-nc/3.0/">x</licence>'), ""); assert.equal(with_("<p>free to read</p>"), "");
});
test("every play has an Arabic title and author in Arabic letters, and an author's name with it", () => {
  const rows = readFileSync("data/translated/dracor.tsv", "utf8").trim().split(/\r?\n/).map((l) => l.split("\t")); assert.equal(new Set(rows.map((r) => r[0] + r[1])).size, rows.length);
  for (const [c, f, ar, by, author, year] of rows) { assert.ok(CORPUS[c] && f.endsWith(".xml") && author, f); assert.match(ar, /^[\u0600-\u06ff «»؟!:،]+$/, f); assert.match(by, /^[\u0600-\u06ff ]+$/, f); assert.ok(!year || +year <= 1930, f); assert.ok(!/(?:19[6-9]\d|195[6-9]|20\d\d)\)/.test(author), f); }
});
