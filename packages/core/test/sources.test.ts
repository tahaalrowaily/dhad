import { test } from "node:test";
import assert from "node:assert/strict";
import { sourceInfo, arabicShare } from "../src/index.ts";

const SHA = "16ef2958043f734f4296c596e254846e4a33c3e1";

test("OpenITI addresses: pinned to a commit, or refused with a hint", () => {
  const ok = sourceInfo(`https://github.com/OpenITI/0375AH/blob/${SHA}/data/0354Mutanabbi/0354Mutanabbi.Diwan/x-ara1`)!;
  assert.equal(ok.host, "openiti");
  assert.equal(ok.pinned, true);
  assert.equal(ok.fetchUrl, `https://raw.githubusercontent.com/OpenITI/0375AH/${SHA}/data/0354Mutanabbi/0354Mutanabbi.Diwan/x-ara1`);
  const branch = sourceInfo("https://github.com/OpenITI/0375AH/blob/master/data/0354Mutanabbi/0354Mutanabbi.Diwan/x-ara1")!;
  assert.equal(branch.pinned, false);
  assert.ok(branch.hint);
  // Same file, raw address: the same source.
  assert.equal(sourceInfo(`https://raw.githubusercontent.com/OpenITI/0375AH/${SHA}/data/0354Mutanabbi/0354Mutanabbi.Diwan/x-ara1`)!.key, ok.key);
});

test("other trusted hosts, and everything else refused", () => {
  assert.equal(sourceInfo("https://ar.wikisource.org/w/index.php?title=x&oldid=123")!.pinned, true);
  assert.equal(sourceInfo("https://ar.wikisource.org/wiki/x")!.pinned, false);
  assert.equal(sourceInfo("https://archive.org/details/diwan-abc")!.key, "archive:diwan-abc");
  assert.equal(sourceInfo("https://www.hindawi.org/books/12345678/")!.host, "hindawi");
  assert.equal(sourceInfo("https://example.com/diwan.txt"), null);
  assert.equal(sourceInfo("http://archive.org/details/x"), null);
  assert.equal(sourceInfo("https://github.com/someone/OpenITI/blob/x/data/y"), null);
  assert.equal(sourceInfo("not a url"), null);
});

test("arabic share of a text", () => {
  assert.ok(arabicShare("قفا نبك من ذكرى حبيب ومنزل") > 0.99);
  assert.ok(arabicShare("<html><body>Hello world</body></html>") < 0.1);
});
