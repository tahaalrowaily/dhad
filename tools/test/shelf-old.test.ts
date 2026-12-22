// The Greek, Latin and Japanese works for the shelf: what is the author's and what is the editors'.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { test } from "node:test";
import { blocks, foreign, number, plain, tidy } from "../shelf-classics.ts";
import { aozora, shelfOf, unzipText } from "../shelf-aozora.ts";
import { free, header, LANG, novel, number as eltec, spoiled } from "../shelf-eltec.ts";

const tei = (s: string) => `<TEI><text><body><div type="edition">${s}</div></body></text></TEI>`;
test("a Greek file: notes, marks and line numbers leave, sections join, a correction replaces the slip", () => {
  const b = blocks(tei('<div type="textpart" subtype="book" n="1"><div type="textpart" subtype="chapter" n="1"><div type="textpart" subtype="section" n="1"><p>Τῆς ἰατρικῆς <lb n="5"/>τέχνης σκο- <lb/>πὸς μὲν ἡ ὑγεία,<note>om. A</note> 5 τέλος δὲ</p></div><div type="textpart" subtype="section" n="2"><p>ἡ <choice><sic>κτησισ</sic><corr>κτῆσις</corr></choice> αὐτῆς.</p></div></div><div type="textpart" subtype="chapter" n="2"><p>δεῖ W, pr. S om. AC</p><p>Ἄλλο δέ <gap/> τι.</p></div></div><div type="textpart" subtype="book" n="2"><head>ΠΕΡΙ ΑΙΡΕΣΕΩΝ</head><p>Καὶ ταῦτα.</p></div>'), "grc");
  assert.deepEqual(b.map((x) => [x.k, x.t, !!x.top]), [["h", "Βιβλίον 1", true], ["p", "Τῆς ἰατρικῆς τέχνης σκοπὸς μὲν ἡ ὑγεία, τέλος δὲ ἡ κτῆσις αὐτῆς.", false], ["p", "Ἄλλο δέ … τι.", false], ["h", "Βιβλίον 2: ΠΕΡΙ ΑΙΡΕΣΕΩΝ", true], ["p", "Καὶ ταῦτα.", false]]);
  assert.equal(tidy("ο2ὐ εἶναι 12 τὸ | πρᾶγμα CAP. III. ἄλλο", "grc"), "οὐ εἶναι τὸ πρᾶγμα ἄλλο");
  assert.ok(foreign("ἓν δύο om cod τρία") > 0.3 && foreign("XIV Ὁ τῆς φύσεως πλοῦτος") === 0);
});
test("a Latin play: the speaker stands before his lines, an act opens a chapter, long verse is broken", () => {
  const lines = Array.from({ length: 50 }, (_, i) => `<l n="${i + 1}">versus numero ${"abcdefghij"[i % 10]}${i % 10 === 9 ? "." : ","}</l>`).join("");
  const b = blocks(tei(`<div type="textpart" subtype="act" n="1"><div type="textpart" subtype="scene" n="2"><stage>Lar</stage><sp><speaker>Lar.</speaker><l>Ne quis miretur qui sim,</l><l>paucis eloquar.</l></sp><sp><speaker>Evc</speaker>${lines}</sp></div></div>`), "la");
  assert.equal(b[0].t, "Actus 1, Scaena 2"); const v = b.filter((x) => x.k === "v"); assert.equal(v[0].t, "Lar:\nNe quis miretur qui sim,\npaucis eloquar."); assert.ok(v[1].t.startsWith("Evc:\n")); assert.equal(v.length, 4); assert.ok(v.every((x) => x.t.split("\n").length <= 36));
  assert.match(plain(b), /\u2063Ne quis miretur qui sim,\n\u2063paucis eloquar\./);
});
test("the numbers of the works do not meet", () => {
  assert.deepEqual(["004", "00401", "010x01", "abo011", "X01"].map(number), [4, 401, 10001, 11, 90001]);
  const rows = readFileSync("data/translated/classics.tsv", "utf8").trim().split(/\r?\n/).map((l) => l.split("\t")), who = new Set(readFileSync("data/translated/classics-authors.tsv", "utf8").trim().split("\n").map((l) => l.split("\t")[0]));
  assert.equal(new Set(rows.map(([g, w]) => g.replace(/\d+/g, "") + (+g.replace(/\D/g, "") * 100000 + number(w)))).size, rows.length);
  for (const [g, w, subject, ar] of rows) { assert.ok(who.has(g), g); assert.match(subject, /^(medicine|science|math|philosophy|language|history|biography|law|essays|drama|poetry|travel|myths|arts|society|stories|technology)$/, g + w); assert.match(ar, /^[\u0600-\u06ff «»؟:،]+$/, g + w); }
});
test("a Japanese file: readings, notes and the edition's lines leave", () => {
  const rule = "-".repeat(55), t = aozora(`題\r\n作者\r\n\r\n${rule}\r\n《》：ルビ\r\n${rule}\r\n\r\n［＃７字下げ］一［＃「一」は中見出し］\r\n\r\n　これは、私《わたし》が｜小さいとき※［＃「てへん＋劣」、第3水準1-84-77］に、［＃「※［＃「言＋公」、第3水準1-91-95］」は底本では「公」］聞いた。\r\n「そう／＼」\r\n二\r\n　おわり。\r\n\r\n底本：「本」\r\n入力：人\r\n`);
  assert.equal(t.trim(), "\u2064一\n\nこれは、私が小さいとき〓に、聞いた。\n\n「そう〳〵」\n\n\n\n\u2064二\n\nおわり。");
  assert.equal(aozora(`題\n作者\n\n春の\n海\n\n終日\n\n底本：本`, true), "\u2063春の\n\u2063海\n\n\u2063終日");
  assert.deepEqual(["NDC K913", "NDC 913", "NDC 912", "NDC 914"].map(shelfOf), ["children", "stories", "drama", "essays"]);
});
test("a ZIP is read by its directory, and every Japanese title has an Arabic one in Arabic letters", () => {
  const name = Buffer.from("a.txt"), body = deflateRawSync(Buffer.from("text")), l = Buffer.alloc(30), c = Buffer.alloc(46), e = Buffer.alloc(22);
  l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(5, 26); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(body.length, 20); c.writeUInt16LE(5, 28); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(1, 10); e.writeUInt32LE(35 + body.length, 16);
  assert.equal(unzipText(Buffer.concat([l, name, body, c, name, e])).toString(), "text");
  const rows = readFileSync("data/translated/aozora.tsv", "utf8").trim().split(/\r?\n/).map((x) => x.split("\t")); assert.equal(new Set(rows.map((r) => r[0])).size, rows.length); for (const [id, ar] of rows) assert.match(ar, /^[\u0600-\u06ff «»؟:،]+$/, id);
  assert.ok(existsSync("data/translated/aozora-authors.tsv"));
});
test("a novel of ELTeC: its name, its author's years as they were typed, and the rule on what is free", () => {
  const h = (a: string, date = 1890) => header(`<TEI><teiHeader><titleStmt><title ref="x">Manoil : ELTeC edition</title>${a}</titleStmt><bibl type="firstEdition"><date>${date}</date></bibl></teiHeader>`);
  const one = h("<author>Bolintineanu, Dimitrie (1819-l872)</author>"); assert.deepEqual(one, { title: "Manoil", author: "Dimitrie Bolintineanu (1819–1872)", died: [1872], first: 1890 }); assert.ok(free(one));
  assert.equal(h("<author>Сремац, Стеван (1855-1906) https://sr.wikipedia.org/x --></author>").author, "Стеван Сремац (1855–1906)"); assert.equal(h("<author>Бранко 1881-1939</author>").died[0], 1939);
  assert.ok(!free(h("<author>Šeinius, Ignas (1889-1959)</author>", 1913))); assert.ok(free(h("<author>Prokop, F. F. (?-?)</author>", 1900)) && !free(h("<author>Prokop, F. F. (?-?)</author>", 1901))); assert.ok(!free(h("", 0)));
  assert.equal(eltec("SRP1919b_x.xml"), 201919);
  assert.equal(novel('<TEI><text><front><p>titul</p></front><body><div type="chapter"><head>I.</head><p>Rašau<note>x</note> , galvoju.</p><quote><l>Vienas</l><l>du</l></quote></div><div type="chapter"><p>II</p><p>Tris &amp; <gap/> keturi</p></div></body></text></TEI>').trim(), "\u2064I.\n\nRašau, galvoju.\n\n\u2063Vienas\n\u2063du\n\n\n\n\u2064II\n\nTris & … keturi");
  assert.match(novel("<body><p>egye-ne¬sen meg¬ bün¬-hődte</p><p>|s37 Rozloučiv se</p></body>"), /^egye-nesen megbünhődte\n\nRozloučiv se$/); assert.ok(spoiled("ör^i^m^c^l orra") && !spoiled("Rózsa & Társa, 3 °C"));
  const rows = readFileSync("data/translated/eltec.tsv", "utf8").trim().split(/\r?\n/).map((l) => l.split("\t")); assert.equal(new Set(rows.map(([s, f]) => LANG[s] + eltec(f))).size, rows.length, "two books with one number");
  for (const [s, f, ar, by, subject] of rows) { assert.ok(LANG[s] && f); assert.match(ar, /^[\u0600-\u06ff «»؟!:،]+$/, f); assert.match(by, /^[\u0600-\u06ff .]+$/, f); assert.ok(!subject || /^[a-z]+$/.test(subject)); }
});
