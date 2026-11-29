import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { assetName, fetchFiles, isMoved } from "../data-files.ts";

test("only generated task files leave git; source lists stay", () => {
  assert.ok(isMoved("data/openiti/0354Mutanabbi.Diwan.JK007592.meter-tasks.json"));
  assert.ok(isMoved("data/dictionaries/lisan/tasks-01.json"));
  assert.ok(isMoved("data/evidence/taj/tasks-06.json"));
  assert.ok(isMoved("data/heritage/bio-tasks.json"));
  assert.ok(!isMoved("data/openiti/poets.json"));
  assert.ok(!isMoved("data/citation/books.json"));
  assert.ok(!isMoved("data/dictionaries/roots.txt"));
  assert.ok(!isMoved("data/results/meter/accepted.json"));
  assert.equal(assetName({ path: "data/dictionaries/lisan/tasks-01.json", sha256: "abcdef0123456789ff" }), "abcdef012345-tasks-01.json.gz");
});

test("fetch downloads a listed file, checks it and skips it the next time", async () => {
  const root = mkdtempSync(join(tmpdir(), "dhad-files-"));
  const body = Buffer.from(JSON.stringify({ tasks: [{ id: "meter/x/p0001" }] }));
  const sha256 = createHash("sha256").update(body).digest("hex");
  const files = [{ path: "data/openiti/X.meter-tasks.json", bytes: body.length, sha256, url: "https://example.test/x.gz" }];
  mkdirSync(join(root, "data"), { recursive: true });
  writeFileSync(join(root, "data/files.json"), JSON.stringify({ files }));
  const real = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async () => { calls++; return new Response(gzipSync(body)); }) as typeof fetch;
  try {
    await fetchFiles([], root);
    assert.equal(readFileSync(join(root, files[0].path), "utf8"), body.toString());
    await fetchFiles(["data/openiti"], root);
    assert.equal(calls, 1, "an unchanged file is not downloaded again");
    // A file whose bytes differ from the list is refused.
    writeFileSync(join(root, "data/files.json"), JSON.stringify({ files: [{ ...files[0], path: "data/openiti/Y.meter-tasks.json", sha256: "0".repeat(64) }] }));
    await assert.rejects(fetchFiles([], root), /checksum/);
  } finally { globalThis.fetch = real; }
});
