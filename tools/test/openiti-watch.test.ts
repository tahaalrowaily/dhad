import { test } from "node:test";
import assert from "node:assert/strict";
import { diwansIn } from "../openiti-watch.ts";

test("the watch finds diwan text files of authors out of copyright, and nothing else", () => {
  const found = diwansIn("0675AH", [
    "data/0656BahaDinZuhayr/0656BahaDinZuhayr.Diwan/0656BahaDinZuhayr.Diwan.ShamAY0037942-ara1",
    "data/0656BahaDinZuhayr/0656BahaDinZuhayr.Diwan/0656BahaDinZuhayr.Diwan.ShamAY0037942-ara1.yml",
    "data/0672IbnMalik/0672IbnMalik.Alfiyya/0672IbnMalik.Alfiyya.Shamela0008522-ara1",
    "data/1372IbrahimNaji/1372IbrahimNaji.ShicrIrahimNaji/1372IbrahimNaji.ShicrIrahimNaji.Hindawi060469752-ara1.completed",
    "data/1380SomePoet/1380SomePoet.Diwan/1380SomePoet.Diwan.Hindawi1-ara1",
  ]);
  assert.deepEqual(found.map((f) => f.file), ["0656BahaDinZuhayr.Diwan.ShamAY0037942-ara1", "1372IbrahimNaji.ShicrIrahimNaji.Hindawi060469752-ara1.completed"]);
});
