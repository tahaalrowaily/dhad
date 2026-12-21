import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { booksSql, cutsOf, layersSql } from "../open-layers.ts";

test("a book part gets its names, hard words and summary, a narration its roots; a second run adds nothing", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE tasks (id TEXT PRIMARY KEY, section TEXT, payload TEXT, price INTEGER, data_version TEXT, rnd REAL)");
  const add = (id: string, o: object) => db.prepare("INSERT INTO tasks VALUES (?, ?, ?, 10, 'x', 0.5)").run(id, id.split("/")[0], JSON.stringify({ id, section: id.split("/")[0], ...o }));
  add("structure/0001A.B.C/part001", { book: { title: "ك" }, _body: { text: "215:2769183:36640" } });
  add("structure/1332Z.B.C/part002", { _body: { text: "9:1:20" } });
  add("gloss/hadith/malik/9120", { hadith: "malik/9120", _body: { text: "120:1238982:214" } });
  add("gloss/hadith/malik/9121", { hadith: "malik/9121", text: "قال زيد" });
  add("gloss/hadith/malik/9122", { hadith: "malik/9122", _body: { text: "120:1:90000" } });
  add("gloss/0001A.Diwan/p0001", { lines: [] });
  const M = "dict/0770IbnMuhammadFayyumiHamawi.MisbahMunir.Shamela0012145/";
  for (const [e, o] of [["e00001", { root: "أبب" }], ["e00002", { root: "دحرج" }], ["e00003-p1", { root: "ضرب", part: 1 }]] as const) { add(M + e, o); db.prepare("UPDATE tasks SET section = 'dictionary' WHERE id = ?").run(M + e); }
  const run = () => { for (const s of layersSql()) db.exec(s); return db.prepare("SELECT id, section, price, payload FROM tasks WHERE data_version = 'open-layers-1' ORDER BY id").all() as any[]; };
  const r = run();
  assert.deepEqual(r.map((x) => x.id), ["gist/0001A.B.C/part001", "gist/1332Z.B.C/part002", "gloss/0001A.B.C/part001", "gloss/1332Z.B.C/part002", "lemma/hadith/malik/9120", "lemma/hadith/malik/9121", "morph/0770IbnMuhammadFayyumiHamawi.MisbahMunir.Shamela0012145/e00001", "names/0001A.B.C/part001", "names/1332Z.B.C/part002"]);
  assert.deepEqual([r[0].section, r[0].price], ["gist", 6]);
  assert.deepEqual(JSON.parse(r[2].payload), { id: "gloss/0001A.B.C/part001", section: "gloss", book: { title: "ك" }, _body: { text: "215:2769183:36640" } });
  assert.deepEqual([r[4].section, r[4].price, r[5].price], ["lemma", 4, 2]);
  assert.equal(run().length, 9);
});

test("the ranges follow one another, and a large book is cut inside", () => {
  const c = cutsOf([["0002B", 600], ["0001A", 700], ["0003C", 2500], ["0004D", 10]]);
  assert.deepEqual(c, ["0", "0002B/", "0003C/", ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `0003C/part${d}`), "0004D/", "~"]);
  assert.deepEqual([...c].sort(), c);
});

test("only the books named get their tasks, marked so that they can be undone alone", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE tasks (id TEXT PRIMARY KEY, section TEXT, payload TEXT, price INTEGER, data_version TEXT, rnd REAL)");
  const add = (id: string, section = "structure") => db.prepare("INSERT INTO tasks VALUES (?, ?, ?, 10, 'x', 0.5)").run(id, section, JSON.stringify({ id, section, _body: { text: "9:1:20" } }));
  add("structure/0001A.B.Hindawi/part001"); add("structure/0001A.B.Hindawi/part002", "held"); add("structure/0001A.B.HindawiX/part001"); add("structure/0002C.D.Other/part001"); add("gloss/0001A.B.Hindawi/part001", "gloss");
  for (const q of booksSql([["0001A.B.Hindawi", 2]], "hindawi-1")) db.exec(q);
  assert.deepEqual(db.prepare("SELECT id, price, payload FROM tasks WHERE data_version = 'hindawi-1'").all().map((x) => ({ ...x })), [{ id: "names/0001A.B.Hindawi/part001", price: 20, payload: '{"id":"names/0001A.B.Hindawi/part001","section":"names","_body":{"text":"9:1:20"}}' }, { id: "gist/0001A.B.Hindawi/part001", price: 6, payload: '{"id":"gist/0001A.B.Hindawi/part001","section":"gist","_body":{"text":"9:1:20"}}' }]);
  assert.equal(booksSql([["a", 500], ["b", 500], ["c", 100]]).length, 6);
});
