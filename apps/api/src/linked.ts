// Linked accounts (docs/PLAN-rewards.md): two accounts of one person must not agree with each other. Agreement closes
// a parsing or a vowelling, makes a known answer, and is a gate of the ladder, so work by accounts that look like one
// person counts as one owner's work there. Points and accepted work are never taken away for it.
//
// The rule is kept conservative, to mark few people who are not one person. Two accounts are linked when either:
//   1. they have the same verified email address (read from GitHub when the token is checked, never shown); or
//   2. they joined Dhad within an hour of each other AND worked at least LINK_SHARED of the same items AND on at
//      least LINK_TOGETHER of those items their work was accepted within LINK_HOURS of each other.
// A GitHub token belongs to one account, and a renamed account keeps its row (gh_id), so neither can be shared.
// No network address or device is recorded, so neither is used.

interface D1Prepared { bind(...v: unknown[]): D1Prepared; first<T = any>(): Promise<T | null>; all<T = any>(): Promise<{ results: T[] }> }
export interface LinkedEnv { DB: { prepare(sql: string): D1Prepared } }

export const LINK_JOIN_HOURS = 1;
export const LINK_SHARED = 10;
export const LINK_TOGETHER = 0.9;
export const LINK_HOURS = 1;

const memo = new Map<string, { at: number; set: Set<string> }>();
const MEMO_MS = 30 * 60e3;

/** The other accounts linked to an owner (an empty set for almost everyone). Kept for half an hour per isolate. */
export async function linkedTo(env: LinkedEnv, who: string): Promise<Set<string>> {
  const m = memo.get(who);
  if (m && Date.now() - m.at < MEMO_MS) return m.set;
  const set = new Set<string>();
  const me = await env.DB.prepare("SELECT created_at, email FROM owners WHERE handle = ?").bind(who).first<{ created_at: string; email: string | null }>();
  if (me) {
    if (me.email) for (const r of (await env.DB.prepare("SELECT handle FROM owners WHERE lower(email) = lower(?) AND handle != ?").bind(me.email, who).all<{ handle: string }>()).results) set.add(r.handle);
    const near = (await env.DB.prepare(
      `SELECT handle FROM owners WHERE handle != ? AND created_at BETWEEN datetime(?, '-${LINK_JOIN_HOURS} hours') AND datetime(?, '+${LINK_JOIN_HOURS} hours') LIMIT 50`,
    ).bind(who, me.created_at, me.created_at).all<{ handle: string }>()).results;
    for (const { handle } of near) {
      if (set.has(handle)) continue;
      const r = await env.DB.prepare(
        `SELECT COUNT(*) AS shared, COALESCE(SUM(ABS(julianday(a.at) - julianday(b.at)) * 24 <= ${LINK_HOURS}), 0) AS together
         FROM (SELECT task_id, MIN(created_at) AS at FROM submissions WHERE owner = ?1 AND verdict = 'ACCEPTED' GROUP BY task_id) a
         CROSS JOIN (SELECT task_id, MIN(created_at) AS at FROM submissions WHERE owner = ?2 AND verdict = 'ACCEPTED' GROUP BY task_id) b ON b.task_id = a.task_id`,
      ).bind(who, handle).first<{ shared: number; together: number }>();
      if (r && r.shared >= LINK_SHARED && r.together >= LINK_TOGETHER * r.shared) set.add(handle);
    }
  }
  memo.set(who, { at: Date.now(), set });
  return set;
}

/** For counting agreement among many owners: each owner mapped to one name for its linked group (itself, or the
 *  first of its group in sorted order). */
export async function groupOf(env: LinkedEnv, owners: string[]): Promise<(o: string) => string> {
  const map = new Map<string, string>();
  for (const o of new Set(owners)) {
    if (map.has(o)) continue;
    const g = [o, ...(await linkedTo(env, o))].sort()[0];
    map.set(o, map.get(g) ?? g);
    for (const x of await linkedTo(env, o)) if (!map.has(x)) map.set(x, map.get(o)!);
  }
  return (o) => map.get(o) ?? o;
}

/** Forget what is remembered (tests). */
export function forgetLinks() { memo.clear(); }
