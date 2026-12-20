import { test } from "node:test";
import assert from "node:assert/strict";
import { cut, paragraphs, trim } from "./shelf-books.ts";

const long = (w: string) => `${w} ${"word ".repeat(60)}.`;

test("a marked heading after four line ends opens a chapter", () => {
  const text = `${long("One")}\n\n\n\n\u2064Chapter 2\n\n\n${long("Two")}`;
  const heads = paragraphs(text).filter((p) => p.k === "h");
  assert.deepEqual(heads, [{ t: "Chapter 2", k: "h", top: true }]);
  assert.deepEqual(cut(trim(paragraphs(text)), "A book").chapters.map((c) => c.title).slice(-1), ["Chapter 2"]);
});

test("a marked heading after two line ends stays inside its chapter", () => {
  const heads = paragraphs(`${long("One")}\n\n\u2064A smaller heading\n\n${long("Two")}`).filter((p) => p.k === "h");
  assert.deepEqual(heads, [{ t: "A smaller heading", k: "h", top: false }]);
});
