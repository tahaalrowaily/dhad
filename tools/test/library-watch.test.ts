import { test } from "node:test";
import assert from "node:assert/strict";
import { fromArchive, keep, lookFrom, report, type New } from "../library-watch.ts";
import { gutenbergRule } from "../shelf-list.ts";

const scan = (o: object) => ({ identifier: "ldpd_1", title: "كتاب الأغاني", creator: ["Abū al-Faraj al-Iṣbahānī", "أبو الفرج الأصفهاني"], date: "1905-01-01T00:00:00Z", collection: ["ColumbiaUniversityLibraries"], addeddate: "2026-12-16T00:00:00Z", ...o });

test("a new scan is listed with its Arabic title, author and year; the others say why not", () => {
  assert.deepEqual(fromArchive(scan({}), new Set()), { lib: "archive.org", id: "ldpd_1", title: "كتاب الأغاني", author: "أبو الفرج الأصفهاني", year: "1905", url: "https://archive.org/details/ldpd_1", added: "2026-12-16" });
  assert.equal((fromArchive(scan({ identifier: "MS.ARA.1" }), new Set()) as New).note, "manuscript");
  assert.match(fromArchive(scan({}), new Set(["ldpd_1"])) as string, /on the site/);
  assert.match(fromArchive(scan({ date: "1980" }), new Set()) as string, /after 1955/);
  assert.equal(fromArchive(scan({ date: undefined }), new Set()), "no date");
  assert.match(fromArchive(scan({ title: "نهج البلاغة" }), new Set()) as string, /does not take/);
});

test("the list keeps what waits, drops what came to the site, and holds no book twice", () => {
  const b = (id: string): New => ({ lib: "x", id, title: id, author: "", year: "", url: "https://x.example/" + id, added: "2026-12-01" });
  assert.deepEqual(keep([b("a"), b("b")], [b("b"), b("c")], (x) => x.id === "a").map((x) => x.id), ["b", "c"]);
  const md = report([b("b"), b("c")], new Set(["c"]), { x: { "no date": 2 } }, ["y (500)"], "2026-12-22");
  assert.match(md, /1 new since the last look; 2 on the list/); assert.match(md, /2026-12-01 \*\*new\*\* \| \[c\]/); assert.match(md, /Not reached this time: y \(500\)/); assert.match(md, /x: 2 no date/);
  assert.equal(lookFrom("2026-12-22"), "2026-12-01"); assert.equal(lookFrom("", Date.parse("2026-12-31")), "2026-12-01");
});

test("Gutenberg's catalogue is read by the rule the shelf was made with", () => {
  const o = { Type: "Text", Title: "Les Misérables", Language: "fr", Authors: "Hugo, Victor, 1802-1885", Subjects: "Paris -- Fiction", LoCC: "PQ", Bookshelves: "" };
  assert.deepEqual(gutenbergRule(o), { shelf: "stories", check: "", late: false });
  assert.deepEqual(gutenbergRule({ ...o, Type: "Sound" }), { no: "not a text" });
  assert.deepEqual(gutenbergRule({ ...o, Subjects: "Bible -- Commentaries" }), { no: "religion" });
  assert.deepEqual(gutenbergRule({ ...o, Authors: "Someone, New, 1920-2001" }), { no: "someone died after 1975" });
  assert.equal((gutenbergRule({ ...o, Authors: "Nobody Knows" }) as { check: string }).check, "check");
});
