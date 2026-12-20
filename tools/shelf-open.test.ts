import { test } from "node:test";
import assert from "node:assert/strict";
import { trim } from "./shelf-books.ts";
import { list } from "./shelf-open.ts";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("an open-licence book keeps its licence notice when its front matter is cut", () => {
  const body = "This is a real paragraph of the book, long enough to be read as running text by the rule that looks for the place where the book itself begins, and it says so in plain words.";
  const paras = [{ k: "h", t: "About this text" }, { k: "p", t: "This text is the book “X”, free under CC BY 4.0." }, { k: "p", t: "Publisher, City, 2001" }, { k: "p", t: "ISBN 1 2 3" }, { k: "h", t: "Chapter 1" }, ...Array.from({ length: 12 }, () => ({ k: "p", t: body }))] as Parameters<typeof trim>[0];
  const out = trim(paras);
  assert.deepEqual(out.slice(0, 2).map((p) => p.t), [paras[0].t, paras[1].t]);
  assert.ok(!out.some((p) => p.t.startsWith("ISBN")));
});

test("a record number shared by two records gives no book: its Arabic title could belong to the other", () => {
  const work = mkdtempSync(join(tmpdir(), "open-")); mkdirSync(join(work, "txt-open"));
  const o = (n: number, title: string) => ({ n, title, a: ["Doe, Jane"], e: [], y: "2020", pub: "P", lic: "https://creativecommons.org/licenses/by/4.0/", uri: "https://example.org/" + title });
  writeFileSync(join(work, "open-works.json"), JSON.stringify([o(2, "A"), o(2, "B"), o(5, "C")]));
  for (const n of [2, 5]) writeFileSync(join(work, "txt-open", n + ".txt"), "x");
  writeFileSync(join(work, "open.tsv"), "2\tأ\tscience\tجين دو\n5\tج\tscience\tجين دو\n");
  assert.deepEqual(list(work, join(work, "open.tsv")).map((b) => b.n), [5]);
});
