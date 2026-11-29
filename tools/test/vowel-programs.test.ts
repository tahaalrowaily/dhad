import { test } from "node:test";
import assert from "node:assert/strict";
import { validProgram, hiddenFor, pythonRequirements, npmDependencies, isoTime } from "../vowel-programs.ts";

const P = { id: 1, owner: "a", name: "x", repo: "a/vowels", commit: "0".repeat(40), dir: "", run: "python3 main.py", image: "python", registered_at: "2026-11-29 10:00:00" };

test("only well-formed programs reach the Action's shell", () => {
  assert.ok(validProgram(P));
  assert.ok(validProgram({ ...P, dir: "src/model" }));
  for (const bad of [{ repo: "a/b; rm -rf /" }, { repo: "../x" }, { commit: "HEAD" }, { dir: "../up" }, { dir: "/etc" }, { run: "a\nb" }, { image: "ubuntu" }, { registered_at: "now" }, { id: "1" }])
    assert.equal(validProgram({ ...P, ...bad }), false, JSON.stringify(bad));
});

test("a program is scored only on verses accepted after it, and never on its owner's own", () => {
  const set = [
    { text: "x", task: "t1", owner: "b", accepted_at: "2026-11-29 09:59:59" },
    { text: "y", task: "t2", owner: "b", accepted_at: "2026-11-29 10:00:01" },
    { text: "z", task: "t3", owner: "a", accepted_at: "2026-11-30 00:00:00" },
  ];
  assert.deepEqual(hiddenFor(P, set).map((h) => h.task), ["t2"]);
  assert.equal(isoTime(P.registered_at), "2026-11-29T10:00:00Z");
});

test("dependencies are names and versions only", () => {
  assert.ok(pythonRequirements("numpy>=1.26\n# a comment\ntorch==2.5.1  # cpu\npyarabic\nfoo[bar]~=1.0").ok);
  for (const bad of ["--index-url https://evil.test/simple", "data @ https://evil.test/d.whl", "git+https://github.com/x/y", "-r other.txt", "./local"])
    assert.equal(pythonRequirements(bad).ok, false, bad);
  assert.ok(npmDependencies({ dependencies: { "onnxruntime-node": "^1.20.0", "@scope/pkg": "1.2.3" } }).ok);
  for (const v of ["github:x/y", "https://evil.test/a.tgz", "file:../x", "git+ssh://x"])
    assert.equal(npmDependencies({ dependencies: { a: v } }).ok, false, v);
});
