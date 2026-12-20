import assert from "node:assert/strict";
import test from "node:test";
import { HEADING } from "./shelf-wikisource.ts";
import { headings, joined, place, proofread, type Scan } from "./shelf-wikiscans.ts";

const scan = (levels: number[]): Scan => ({ id: 1, rev: 1, t: "Index:A.djvu", title: "A", author: "B", translator: "", year: "", volume: "", language: "", pages: levels.map((l, i) => [i + 1, l, 900] as [number, number, number]) });

test("a page of a scan is known by its name and number", () => {
  assert.deepEqual(place("Page:Hugo - Œuvres.djvu/21"), ["Hugo - Œuvres.djvu", 21]);
  assert.equal(place("Les Misérables/Tome 1"), null);
});

test("a scan is taken only when it is proofread to its end", () => {
  assert.equal(proofread(scan(Array(100).fill(3))), true);
  assert.equal(proofread(scan([...Array(50).fill(4), ...Array(50).fill(1)])), false);
});

test("pages are joined: paper-only parts go, a word cut by the page's end is whole again", () => {
  assert.equal(joined(["<noinclude>12 TITRE</noinclude>Il était par-", "ti de bonne heure."]), "Il était parti de bonne heure.");
  assert.equal(joined(["une chose {{tiret|ex|traordinaire}}", "{{tiret2|ex|traordinaire}} et belle"]).replace(/\s+/g, " "), "une chose extraordinaire et belle");
  assert.equal(joined(["A whole {{hws|won|wonderful}}", "{{hwe|derful|wonderful}} day"]).replace(/\s+/g, " "), "A whole wonderful day");
  assert.equal(joined(["Fin.", "", "Suite."]), "Fin.\nSuite.");
});

test("a short line that names a chapter becomes a heading", () => {
  const out = headings("CHAPITRE II\n\nIl était une fois un roi.");
  assert.ok(out.includes(HEADING + "CHAPITRE II"));
  assert.equal(headings("Il était une fois un roi."), "Il était une fois un roi.");
});
