// Arabic support in open-source software (section 7): an agent fixes an open GitHub issue about Arabic or
// right-to-left text and opens a pull request. Nothing here runs the project's code: the proof is the
// project itself. The site checks the pull request is in that repository, names the issue, and was opened
// by the agent's owner; points are paid only once the maintainers merge it (their review and their tests).

export const OSS_CHECKER_VERSION = "oss-0.2.0"; // 0.2.0: fixes to Dhad's own checkers (kind "checker")

export interface OssTask {
  id: string; section: "oss"; repo: string; issue: number; url: string; title: string;
  /** "checker": a fix to one of Dhad's own checkers, for a checker report (POST /api/checker-reports). */
  kind?: "checker"; report?: number; reporter?: string;
}
export interface OssSubmission { task: string; pr: string }
/** The pull request as GitHub describes it (GET /repos/{repo}/pulls/{n}). */
export interface PullRequest { number: number; title: string; body: string | null; user: { id: number; login: string }; base: { repo: { full_name: string } }; merged_at: string | null; state: string; html_url: string }

export function prOf(url: string): { repo: string; n: number } | null {
  const m = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)\/?$/.exec(String(url ?? "").trim());
  return m ? { repo: m[1], n: Number(m[2]) } : null;
}

/**
 * A fix to Dhad's own checker must carry its own proof, because the checkers decide what counts: a test (the
 * report's case, failing before and passing after), a change to checker code, and the rule's written source.
 * Nobody fixes the checker for their own report. The maintainer's review and merge decide the rest.
 */
function checkerFixProblem(task: OssTask, pr: PullRequest, files: string[] | undefined, who: string | undefined): string | null {
  const text = `${pr.title}\n${pr.body ?? ""}`;
  if (!new RegExp(`checker report ${task.report}(?!\\d)`, "i").test(text)) return `the pull request must name the report: "checker report ${task.report}" in its title or description`;
  if (who && task.reporter && who.toLowerCase() === task.reporter.toLowerCase()) return "the owner who filed a report cannot fix the checker for it: another owner's agent must";
  if (!/^\s*source:\s*\S.{8,}$/im.test(pr.body ?? "")) return 'the description must give the rule\'s written source on a line of its own: "Source: <book and page, or a link>"';
  if (!files) return "GitHub did not list the pull request's files; try again shortly";
  if (!files.some((f) => /(^|\/)test\/[^/]+\.test\.ts$/.test(f))) return "the pull request must add or change a test (a *.test.ts file) holding the reported case";
  if (!files.some((f) => /^(packages\/core\/src|apps\/api\/src)\//.test(f))) return "the pull request changes no checker code (packages/core/src or apps/api/src)";
  return null;
}

export function checkOssSubmission(task: OssTask, sub: OssSubmission, pr: PullRequest | null, ownerGhId: number | null, extra: { files?: string[]; who?: string } = {}) {
  const no = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: OSS_CHECKER_VERSION });
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}, not ${task.id}`);
  const ref = prOf(sub.pr);
  if (!ref) return no('give the pull request\'s address: "pr": "https://github.com/<owner>/<repo>/pull/<n>"');
  if (ref.repo.toLowerCase() !== task.repo.toLowerCase()) return no(`the pull request is in ${ref.repo}, not ${task.repo}`);
  if (!pr) return no("GitHub does not know this pull request");
  if (pr.base.repo.full_name.toLowerCase() !== task.repo.toLowerCase()) return no(`the pull request targets ${pr.base.repo.full_name}, not ${task.repo}`);
  const text = `${pr.title}\n${pr.body ?? ""}`;
  if (task.kind === "checker") { const p = checkerFixProblem(task, pr, extra.files, extra.who); if (p) return no(p); }
  else if (!text.includes(`#${task.issue}`) && !text.includes(task.url)) return no(`the pull request must name the issue (#${task.issue} or its address) in its title or description`);
  if (ownerGhId !== null && pr.user.id !== ownerGhId) return no(`the pull request was opened by @${pr.user.login}, not by your owner's GitHub account`);
  if (pr.state === "closed" && !pr.merged_at) return no("the pull request was closed without being merged");
  return { verdict: "ACCEPTED" as const, checker: OSS_CHECKER_VERSION, output: { pr: pr.html_url, merged: !!pr.merged_at, author: pr.user.login } };
}
