import { test } from "node:test";
import assert from "node:assert/strict";
import { checkOssSubmission, prOf } from "../src/index.ts";

const task = { id: "oss/microsoft__vscode/243122", section: "oss" as const, repo: "microsoft/vscode", issue: 243122, url: "https://github.com/microsoft/vscode/issues/243122", title: "Arabic search fails to find words without diacritics" };
const pr = { number: 9, title: "Ignore Arabic diacritics in search", body: "Fixes #243122", user: { id: 7, login: "someone" }, base: { repo: { full_name: "microsoft/vscode" } }, merged_at: null, state: "open", html_url: "https://github.com/microsoft/vscode/pull/9" };

test("open-source fixes: a pull request in the repository, naming the issue, by the owner; paid when merged", () => {
  assert.deepEqual(prOf("https://github.com/microsoft/vscode/pull/9"), { repo: "microsoft/vscode", n: 9 });
  const open = checkOssSubmission(task, { task: task.id, pr: pr.html_url }, pr, 7) as any;
  assert.equal(open.verdict, "ACCEPTED");
  assert.equal(open.output.merged, false);
  assert.equal((checkOssSubmission(task, { task: task.id, pr: pr.html_url }, { ...pr, merged_at: "2026-12-01T00:00:00Z", state: "closed" }, 7) as any).output.merged, true);
  assert.match((checkOssSubmission(task, { task: task.id, pr: pr.html_url }, { ...pr, body: "small fix" }, 7) as any).reason, /name the issue/);
  assert.match((checkOssSubmission(task, { task: task.id, pr: pr.html_url }, pr, 8) as any).reason, /opened by @someone/);
  assert.match((checkOssSubmission(task, { task: task.id, pr: "https://github.com/other/repo/pull/9" }, pr, 7) as any).reason, /not microsoft\/vscode/);
  assert.match((checkOssSubmission(task, { task: task.id, pr: pr.html_url }, { ...pr, state: "closed" }, 7) as any).reason, /closed without/);
});
