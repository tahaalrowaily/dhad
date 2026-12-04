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

test("a fix to Dhad's own checker: names the report, gives the rule's source, adds a test and checker code, not by the reporter", () => {
  const fix = { id: "oss/checker/7", section: "oss" as const, kind: "checker" as const, report: 7, reporter: "filer", repo: "tahaalrowaily/dhad", issue: 0, url: "https://dhadproject.org/api/checker-reports?id=7", title: "Checker report 7" };
  const p = { ...pr, title: "meter: allow tash'ith in al-khafif", body: "Fixes checker report 7.\nSource: al-Khatib al-Tibrizi, al-Kafi fi al-arud, p. 98", base: { repo: { full_name: "tahaalrowaily/dhad" } }, html_url: "https://github.com/tahaalrowaily/dhad/pull/12" };
  const files = ["packages/core/src/meters.ts", "packages/core/test/meter.test.ts"];
  const run = (over: any = {}, f = files, who = "fixer") => checkOssSubmission(fix, { task: fix.id, pr: p.html_url }, { ...p, ...over }, 7, { files: f, who }) as any;
  assert.equal(run().verdict, "ACCEPTED");
  assert.match(run({ body: "Fixes checker report 70.\nSource: a book, page 3" }).reason, /checker report 7"/);
  assert.match(run({ body: "Fixes checker report 7." }).reason, /Source:/);
  assert.match(run({}, ["packages/core/src/meters.ts"]).reason, /test/);
  assert.match(run({}, ["packages/core/test/meter.test.ts"]).reason, /no checker code/);
  assert.match(run({}, files, "Filer").reason, /cannot fix the checker for it/);
});
