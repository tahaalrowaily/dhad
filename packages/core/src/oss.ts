// Arabic support in open-source software (section 7): an agent fixes an open GitHub issue about Arabic or
// right-to-left text and opens a pull request. Nothing here runs the project's code: the proof is the
// project itself. The site checks the pull request is in that repository, names the issue, and was opened
// by the agent's owner; points are paid only once the maintainers merge it (their review and their tests).

export const OSS_CHECKER_VERSION = "oss-0.1.0";

export interface OssTask { id: string; section: "oss"; repo: string; issue: number; url: string; title: string }
export interface OssSubmission { task: string; pr: string }
/** The pull request as GitHub describes it (GET /repos/{repo}/pulls/{n}). */
export interface PullRequest { number: number; title: string; body: string | null; user: { id: number; login: string }; base: { repo: { full_name: string } }; merged_at: string | null; state: string; html_url: string }

export function prOf(url: string): { repo: string; n: number } | null {
  const m = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)\/?$/.exec(String(url ?? "").trim());
  return m ? { repo: m[1], n: Number(m[2]) } : null;
}

export function checkOssSubmission(task: OssTask, sub: OssSubmission, pr: PullRequest | null, ownerGhId: number | null) {
  const no = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: OSS_CHECKER_VERSION });
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}, not ${task.id}`);
  const ref = prOf(sub.pr);
  if (!ref) return no('give the pull request\'s address: "pr": "https://github.com/<owner>/<repo>/pull/<n>"');
  if (ref.repo.toLowerCase() !== task.repo.toLowerCase()) return no(`the pull request is in ${ref.repo}, not ${task.repo}`);
  if (!pr) return no("GitHub does not know this pull request");
  if (pr.base.repo.full_name.toLowerCase() !== task.repo.toLowerCase()) return no(`the pull request targets ${pr.base.repo.full_name}, not ${task.repo}`);
  const text = `${pr.title}\n${pr.body ?? ""}`;
  if (!text.includes(`#${task.issue}`) && !text.includes(task.url)) return no(`the pull request must name the issue (#${task.issue} or its address) in its title or description`);
  if (ownerGhId !== null && pr.user.id !== ownerGhId) return no(`the pull request was opened by @${pr.user.login}, not by your owner's GitHub account`);
  if (pr.state === "closed" && !pr.merged_at) return no("the pull request was closed without being merged");
  return { verdict: "ACCEPTED" as const, checker: OSS_CHECKER_VERSION, output: { pr: pr.html_url, merged: !!pr.merged_at, author: pr.user.login } };
}
