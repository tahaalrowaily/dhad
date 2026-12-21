// Opens kinds of work that a text already on the site lacks, from the rows D1 already holds: nothing is downloaded and
// no text is written, as each new task points at the same stored text as the one it is made from.
//
//   names/<book part>   the people, places, tribes and books a part of a book names   (from structure/<book part>)
//   gloss/<book part>   its hard words, explained from the dictionaries               (from structure/<book part>)
//   gist/<book part>    the part in its author's own sentences (one to three)         (from structure/<book part>)
//   lemma/hadith/<id>   the root of every word of a narration                         (from gloss/hadith/<id>)
//   morph/<misbah>/<e>  the verb classes and derived forms a root's entry names       (from dict/<misbah>/<e>)
//
//   node tools/open-layers.ts > layers.sql      then, a few statements at a time (a large batch
//                                              stops the database: it happened with a hundred counts in one call)
//
//   node tools/open-layers.ts --kinds gist > gist.sql   one kind alone, for every book part (as added on 2026-12-21)
//
//   node tools/open-layers.ts --books HindawiCC --as open-layers-hindawi > layers.sql
//                                              names and gloss for the books whose id holds that text, and no other;
//                                              --as marks the new tasks, so that they alone can be undone
//
// Only adds (INSERT OR IGNORE), so it is run again whenever books are added. A narration of more than about five hundred
// words is left out: its words would not fit one task. Undo, while no one has worked on them: DELETE … WHERE
// data_version = 'open-layers-1', kind by kind.

import { readFileSync } from "node:fs";

export const VERSION = "open-layers-1";
/** The text's length in bytes: the end of its address in a pack («120:1238982:214»), or the text itself. */
const REF = "json_extract(payload, '$._body.text')", AFTER = `substr(${REF}, instr(${REF}, ':') + 1)`;
const BYTES = `COALESCE(CAST(substr(${AFTER}, instr(${AFTER}, ':') + 1) AS INTEGER), length(CAST(json_extract(payload, '$.text') AS BLOB)), 0)`;
const LONGEST = 5000;
const MISBAH = "0770IbnMuhammadFayyumiHamawi.MisbahMunir.Shamela0012145", SECTION: Record<string, string> = { dict: "dictionary" };

/** One statement (+section: the range of ids is the index to read, not the section's whole list): the tasks of `to` for the tasks of `from` whose ids lie in [a, b). */
const open = (from: string, to: string, section: string, price: string, a: string, b: string, where = "") =>
  `INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version, rnd) SELECT '${to}' || substr(id, ${from.length + 1}), '${section}', json_set(payload, '$.id', '${to}' || substr(id, ${from.length + 1}), '$.section', '${section}'), ${price}, '${VERSION}', abs(random() % 1000000000) / 1000000000.0 FROM tasks WHERE id >= '${a}' AND id < '${b}' AND +section = '${SECTION[from.split("/")[0]] ?? from.split("/")[0]}'${where};`;

/** The kinds every book part gets, and their price. gist (2026-12-21): the part in its author's own sentences. */
const KINDS = ["names", "gloss", "gist"], PRICE: Record<string, string> = { names: "20", gloss: "20", gist: "6" };
const COLLECTIONS = ["abudawud", "ahmad", "bukhari", "ibnmajah", "malik", "muslim", "nasai", "tirmidhi"];
/** Where to cut the books' ids so that no statement takes more than about a thousand parts: the database answers nothing
 *  else while one runs. sizes: [a book's id, its parts]. Every id falls in some range, a book not listed too. */
export function cutsOf(sizes: [string, number][], most = 1000): string[] {
  const cuts = ["0"]; let n = 0;
  for (const [id, size] of [...sizes].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (n && n + size > most) { cuts.push(id + "/"); n = 0; }
    if (size > most) for (let d = 1; d <= 9; d++) cuts.push(`${id}/part${d}`);
    n += size;
  }
  return [...cuts, "~"]; // past 9 and the letters too: Wikisource books (WsAnonymous…) start with a letter
}
export function layersSql(sizes: [string, number][] = [], only?: string[]): string[] {
  const out: string[] = [], cuts = cutsOf(sizes);
  if (only) { for (const k of only) for (let i = 1; i < cuts.length; i++) out.push(open("structure/", k + "/", k, PRICE[k], "structure/" + cuts[i - 1], "structure/" + cuts[i])); return out; }
  for (const k of KINDS) for (let i = 1; i < cuts.length; i++) out.push(open("structure/", k + "/", k, PRICE[k], "structure/" + cuts[i - 1], "structure/" + cuts[i]));
  for (const c of COLLECTIONS) for (let d = 0; d <= 9; d++) out.push(open("gloss/hadith/", "lemma/hadith/", "lemma", `min(20, 2 + ${BYTES} / 100)`, `gloss/hadith/${c}/${d}`, `gloss/hadith/${c}/${d < 9 ? d + 1 : ":"}`, ` AND ${BYTES} BETWEEN 1 AND ${LONGEST}`));
  // After Mukhtar al-Sihah (tools/morph-tasks.ts), al-Misbah al-Munir is the dictionary that most often names a verb's class.
  out.push(open("dict/", "morph/", "morph", "12", `dict/${MISBAH}/`, `dict/${MISBAH}0`, " AND length(json_extract(payload, '$.root')) = 3 AND json_extract(payload, '$.part') IS NULL"));
  return out;
}

/** names and gloss for these books alone, by their ids: many small books to a statement, about `most` parts in each. */
export function booksSql(sizes: [string, number][], version = VERSION, most = 700): string[] {
  const groups: string[][] = []; let n = Infinity;
  for (const [id, size] of sizes) { if (n + size > most) { groups.push([]); n = 0; } groups.at(-1)!.push(id); n += size; }
  return KINDS.flatMap((k) => groups.map((g) => `INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version, rnd) SELECT '${k}/' || substr(t.id, 11), '${k}', json_set(t.payload, '$.id', '${k}/' || substr(t.id, 11), '$.section', '${k}'), ${PRICE[k]}, '${version}', abs(random() % 1000000000) / 1000000000.0 FROM (SELECT value AS book FROM json_each('${JSON.stringify(g).replace(/'/g, "''")}')) b CROSS JOIN tasks t ON t.id >= 'structure/' || b.book || '/' AND t.id < 'structure/' || b.book || '0' AND +t.section = 'structure';`));
}

if (import.meta.main) {
  const opt = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : ""; };
  const w = JSON.parse(readFileSync("apps/site/public/data/site/works.json", "utf8"));
  const sizes: [string, number][] = w.rows.filter((x: any[]) => w.K[x[5]] === "book").map((x: any[]) => [x[0].replace("citation/", ""), x[7]]), only = opt("--books");
  const kinds = opt("--kinds") ? opt("--kinds").split(",") : undefined; // --kinds gist: only these kinds, for every book part
  process.stdout.write((only ? booksSql(sizes.filter(([id]) => id.includes(only)), opt("--as") || VERSION) : layersSql(sizes, kinds)).join("\n") + "\n");
}
