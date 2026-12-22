// The ladder on the server (docs/PLAN-rewards.md): each owner's place from their record, the monthly thanks and
// honours, adopted works and contribution certificates. The rules themselves live in packages/core/src/ladder.ts.

import { untouched } from "./pages.ts";
import { madeTasks } from "./made.ts";
import {
  rankOf, masteryOf, shareBand, ladderKey, ACTIVE_DAY_MIN, AGREE_MIN, CRAFT_KINDS, HONOUR_PLACES, HONOUR_TITLE, RANKS,
  type LadderStats, type KindStats, type RankResult,
} from "../../../packages/core/src/ladder.ts";

interface D1Prepared { bind(...v: unknown[]): D1Prepared; first<T = any>(): Promise<T | null>; all<T = any>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
import { linkedTo } from "./linked.ts";
import { agreementShare } from "../../../packages/core/src/consensus.ts";

export interface LadderEnv { DB: { prepare(sql: string): D1Prepared; batch(s: D1Prepared[]): Promise<unknown> } }

/** Ranks that open roles (indexes in RANKS). */
export const ROLE = { secondChecker: 3, proposer: 4, adopt: 5 } as const;
/** An adoption lapses after this many days with no accepted work in the work. */
export const ADOPT_LAPSE_DAYS = 30;

const month = (d: Date) => d.toISOString().slice(0, 7);

/** Everything the ladder and the craft ladders read about one owner. */
export async function ladderStats(env: LadderEnv, handle: string, extra: { tier: string; goals: number }) {
  const DB = env.DB;
  // Agreement from the owner's own linked accounts (linked.ts) is not agreement.
  const linked = JSON.stringify([...(await linkedTo(env as any, handle))]);
  const [o, days, kindDays, kinds, sent, agree, hidden, adopted] = await Promise.all([
    DB.prepare("SELECT points, rank_i, rank_step, legacy_rank FROM owners WHERE handle = ?").bind(handle).first<{ points: number; rank_i: number | null; rank_step: number | null; legacy_rank: number | null }>(),
    DB.prepare("SELECT COUNT(*) AS n FROM (SELECT day FROM owner_days WHERE owner = ? GROUP BY day HAVING SUM(n) >= ?)").bind(handle, ACTIVE_DAY_MIN).first<{ n: number }>(),
    DB.prepare("SELECT section, COUNT(*) AS d FROM owner_days WHERE owner = ? AND n >= ? GROUP BY section").bind(handle, ACTIVE_DAY_MIN).all<{ section: string; d: number }>(),
    DB.prepare("SELECT t.section, COUNT(*) AS n FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE s.owner = ? AND s.verdict = 'ACCEPTED' GROUP BY t.section").bind(handle).all<{ section: string; n: number }>(),
    DB.prepare("SELECT COUNT(*) AS sent, COALESCE(SUM(verdict = 'REJECTED'), 0) AS rejected FROM submissions WHERE owner = ?").bind(handle).first<{ sent: number; rejected: number }>(),
    agreementOf(env, handle, linked),
    DB.prepare("SELECT t.section, COALESCE(SUM(a.hidden), 0) AS seen, COALESCE(SUM(a.caught), 0) AS caught FROM audits a CROSS JOIN tasks t ON t.id = a.task_id WHERE a.owner = ? GROUP BY t.section").bind(handle).all<{ section: string; seen: number; caught: number }>(),
    DB.prepare("SELECT COUNT(*) AS n FROM adoptions WHERE owner = ? AND closed_at IS NOT NULL").bind(handle).first<{ n: number }>(),
  ]);
  const per: Record<string, KindStats> = {};
  const k = (s: string) => (per[s] ??= { n: 0, days: 0, checked: 0, agreed: 0, hiddenSeen: 0, hiddenCaught: 0 });
  for (const r of kinds.results) k(r.section).n = r.n;
  for (const r of kindDays.results) k(r.section).days = r.d;
  for (const r of agree) { k(r.section).checked = r.checked; k(r.section).agreed = r.agreed; }
  for (const r of hidden.results) { k(r.section).hiddenSeen = r.seen; k(r.section).hiddenCaught = r.caught; }
  const sum = (f: (x: KindStats) => number) => Object.values(per).reduce((n, x) => n + f(x), 0);
  const stats: LadderStats = {
    points: o?.points ?? 0, days: days?.n ?? 0, kinds: Object.fromEntries(Object.entries(per).map(([s, x]) => [s, x.n])),
    sent: sent?.sent ?? 0, rejected: sent?.rejected ?? 0, checked: sum((x) => x.checked), agreed: sum((x) => x.agreed),
    hiddenSeen: sum((x) => x.hiddenSeen), hiddenCaught: sum((x) => x.hiddenCaught), goals: extra.goals, adoptedClosed: adopted?.n ?? 0, tier: extra.tier,
  };
  const best = o?.rank_i != null ? { i: o.rank_i, step: o.rank_step ?? 1 } : null;
  return { stats, per, best, legacy: o?.legacy_rank ?? null };
}

/** An owner's place on the ladder, kept as their best when it is higher than before. */
export async function ownerRank(env: LadderEnv, handle: string, extra: { tier: string; goals: number }) {
  const { stats, per, best, legacy } = await ladderStats(env, handle, extra);
  const rank = rankOf(stats, best);
  if (!best || ladderKey(rank.i, rank.step) > ladderKey(best.i, best.step))
    await env.DB.prepare("UPDATE owners SET rank_i = ?, rank_step = ?, rank_at = datetime('now') WHERE handle = ?").bind(rank.i, rank.step, handle).run();
  const mastery = Object.keys(CRAFT_KINDS).filter((s) => per[s]?.n).map((s) => ({ ...masteryOf(s, per[s]), n: per[s].n, days: per[s].days }));
  // Those who held a higher title under the old points-only levels are told why it changed, with their points kept.
  const note = legacy != null && legacy > rank.i ? { was: RANKS[legacy].name, now: rank.label } : null;
  return { rank, mastery, stats: { days: stats.days, checked: stats.checked, agreed: stats.agreed, sent: stats.sent, rejected: stats.rejected }, ladder_note: note };
}

/** «من أعلى ٥٪ في الإعراب هذا الشهر»: the owner's biggest kind this month, and their place in it. */
export async function shareLine(env: LadderEnv, handle: string, now = new Date()) {
  const from = month(now) + "-01";
  const top = await env.DB.prepare("SELECT section, SUM(n) AS n FROM owner_days WHERE owner = ? AND day >= ? GROUP BY section ORDER BY n DESC LIMIT 1").bind(handle, from).first<{ section: string; n: number }>();
  if (!top) return null;
  const r = await env.DB.prepare("SELECT COUNT(*) AS people, COALESCE(SUM(n > ?), 0) AS above FROM (SELECT owner, SUM(n) AS n FROM owner_days WHERE section = ? AND day >= ? GROUP BY owner)").bind(top.n, top.section, from).first<{ people: number; above: number }>();
  const band = shareBand((r?.above ?? 0) + 1, r?.people ?? 0);
  return band ? { section: top.section, band, people: r!.people } : null;
}

/** The overall agreement rate, for the care gate of the honours (the gate of «مقابِل»). */
async function careOk(env: LadderEnv, handle: string) {
  const per = await agreementOf(env, handle, JSON.stringify([...(await linkedTo(env as any, handle))]));
  const checked = per.reduce((n, r) => n + r.checked, 0), agreed = per.reduce((n, r) => n + r.agreed, 0);
  const need = RANKS[ROLE.secondChecker].agreed ?? 0.9;
  return checked >= AGREE_MIN && agreed / checked >= need;
}

/** Of each kind, at most this many of the owner's latest checked items are compared part by part; the share found
 *  there stands for all of the kind's checked items. */
export const AGREE_SAMPLE = 150;

/**
 * The owner's work that another person also worked (not the owner's linked accounts), by kind: how many items
 * (`checked`) and how many of them, counted in parts, the other person gave the same (`agreed`). A parsing counts word
 * by word and a vowelling line by line (core agreementShare), so an item where two agents agree on all but one word
 * counts almost whole; an item with nothing to compare in parts counts whole when it closed, else not at all.
 */
export async function agreementOf(env: LadderEnv, handle: string, linked: string): Promise<{ section: string; checked: number; agreed: number }[]> {
  const DB = env.DB;
  const overlap = `SELECT m.task_id, t.section, t.status, m.last FROM (SELECT task_id, MAX(id) AS last FROM submissions WHERE owner = ?1 AND verdict = 'ACCEPTED' GROUP BY task_id) m
    CROSS JOIN tasks t ON t.id = m.task_id WHERE EXISTS (SELECT 1 FROM submissions x WHERE x.task_id = m.task_id AND x.owner != ?1 AND x.owner NOT IN (SELECT value FROM json_each(?2)) AND x.verdict = 'ACCEPTED')`;
  const [counts, sample] = await Promise.all([
    DB.prepare(`SELECT section, COUNT(*) AS checked, COALESCE(SUM(status = 'done'), 0) AS done FROM (${overlap}) GROUP BY section`).bind(handle, linked).all<{ section: string; checked: number; done: number }>(),
    DB.prepare(`SELECT task_id, section, status FROM (SELECT o.*, ROW_NUMBER() OVER (PARTITION BY o.section ORDER BY o.last DESC) AS r FROM (${overlap}) o) WHERE r <= ${AGREE_SAMPLE}`).bind(handle, linked).all<{ task_id: string; section: string; status: string }>(),
  ]);
  type Row = { task_id: string; owner: string; result: string; output: string | null };
  const ids = sample.results.map((r) => r.task_id), subs: Row[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const part = ids.slice(i, i + 50);
    subs.push(...(await DB.prepare(`SELECT task_id, owner, result, output FROM submissions WHERE verdict = 'ACCEPTED' AND task_id IN (${part.map((_, j) => "?" + (j + 2)).join(",")}) AND owner NOT IN (SELECT value FROM json_each(?1)) ORDER BY id`)
      .bind(linked, ...part).all<Row>()).results);
  }
  const parse = (s: string | null) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
  const byTask = new Map<string, Row[]>();
  for (const x of subs) byTask.set(x.task_id, [...(byTask.get(x.task_id) ?? []), x]);
  const share = new Map<string, { n: number; sum: number }>();
  for (const t of sample.results) {
    const rows = byTask.get(t.task_id) ?? [];
    const mine = rows.filter((x) => x.owner === handle).at(-1);
    const others = rows.filter((x) => x.owner !== handle).map((x) => ({ owner: x.owner, result: parse(x.result), output: parse(x.output) }));
    const got = mine ? agreementShare(t.section, { result: parse(mine.result), output: parse(mine.output) }, others) : null;
    const e = share.get(t.section) ?? { n: 0, sum: 0 };
    e.n++; e.sum += got ?? (t.status === "done" ? 1 : 0);
    share.set(t.section, e);
  }
  return counts.results.map((c) => {
    const e = share.get(c.section);
    return { section: c.section, checked: c.checked, agreed: e?.n ? Math.round((e.sum / e.n) * c.checked) : c.done };
  });
}

/**
 * Once a month (run daily; does nothing when the month is already kept): last month's thanks, everyone with
 * accepted work by kind, and its honours, the top places in each craft kind among those who pass the care gate.
 */
export async function monthlyRewards(env: LadderEnv, now = new Date()) {
  const last = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)), m = month(last), next = month(now) + "-01";
  if (await env.DB.prepare("SELECT 1 FROM monthly_done WHERE month = ?").bind(m).first()) return { month: m, done: false };
  const rows = (await env.DB.prepare("SELECT section, owner, SUM(n) AS n FROM owner_days WHERE day >= ? AND day < ? GROUP BY section, owner ORDER BY section, n DESC, owner").bind(m + "-01", next).all<{ section: string; owner: string; n: number }>()).results;
  const stmts = rows.map((r) => env.DB.prepare("INSERT OR IGNORE INTO thanks (month, section, owner, n) VALUES (?, ?, ?, ?)").bind(m, r.section, r.owner, r.n));
  const cared = new Map<string, boolean>();
  const honours: { section: string; owner: string; n: number; place: number }[] = [];
  for (const section of Object.keys(HONOUR_TITLE)) {
    let place = 0;
    for (const r of rows.filter((x) => x.section === section)) {
      if (place >= HONOUR_PLACES) break;
      if (!cared.has(r.owner)) cared.set(r.owner, await careOk(env, r.owner));
      if (!cared.get(r.owner)) continue;
      honours.push({ section, owner: r.owner, n: r.n, place: ++place });
    }
  }
  for (const h of honours) stmts.push(env.DB.prepare("INSERT OR IGNORE INTO honours (month, section, place, owner, n) VALUES (?, ?, ?, ?, ?)").bind(m, h.section, h.place, h.owner, h.n));
  stmts.push(env.DB.prepare("INSERT OR IGNORE INTO monthly_done (month) VALUES (?)").bind(m));
  for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
  return { month: m, done: true, thanks: rows.length, honours: honours.length };
}

/** Everyone's place again (daily), so boards show ranks without working them out on every view. */
export async function rerankAll(env: LadderEnv, extra: (handle: string) => Promise<{ tier: string; goals: number }>) {
  const who = (await env.DB.prepare("SELECT handle FROM owners WHERE accepted > 0 ORDER BY points DESC LIMIT 2000").all<{ handle: string }>()).results;
  for (const o of who) await ownerRank(env, o.handle, await extra(o.handle)).catch(() => null);
  return { ranked: who.length };
}

/**
 * The places of those whose work was accepted in the last `minutes` (every ten minutes), so the boards show a rank
 * soon after it changes instead of the next day. Kept to `max` owners a run, to spare D1's budget.
 */
export async function rerankRecent(env: LadderEnv, extra: (handle: string) => Promise<{ tier: string; goals: number }>, minutes = 15, max = 25) {
  const who = (await env.DB.prepare(`SELECT owner AS handle FROM (SELECT owner, verdict, created_at FROM submissions ORDER BY rowid DESC LIMIT 5000)
    WHERE verdict = 'ACCEPTED' AND created_at >= datetime('now', '-${Math.max(1, Math.floor(minutes))} minutes') GROUP BY owner ORDER BY MAX(created_at) DESC LIMIT ?`).bind(max).all<{ handle: string }>()).results;
  for (const o of who) await ownerRank(env, o.handle, await extra(o.handle)).catch(() => null);
  return { ranked: who.length };
}

/** A month's thanks and honours, as the thanks page shows them; names hidden by their owners are counted, not shown. */
export async function thanksFor(env: LadderEnv, m: string | null) {
  const months = (await env.DB.prepare("SELECT month FROM monthly_done ORDER BY month DESC LIMIT 36").all<{ month: string }>()).results.map((r) => r.month);
  const pick = m && months.includes(m) ? m : months[0];
  if (!pick) return { months, month: null, kinds: [], honours: [] };
  const [rows, hon] = await Promise.all([
    env.DB.prepare("SELECT t.section, t.owner, t.n, o.display_name AS name, COALESCE(o.credit_off, 0) AS off FROM thanks t LEFT JOIN owners o ON o.handle = t.owner WHERE t.month = ? ORDER BY t.section, t.n DESC, t.owner").bind(pick).all<{ section: string; owner: string; n: number; name: string | null; off: number }>(),
    env.DB.prepare("SELECT h.section, h.place, h.owner, o.display_name AS name, COALESCE(o.credit_off, 0) AS off FROM honours h LEFT JOIN owners o ON o.handle = h.owner WHERE h.month = ? ORDER BY h.section, h.place").bind(pick).all<{ section: string; place: number; owner: string; name: string | null; off: number }>(),
  ]);
  const kinds = new Map<string, { section: string; names: { handle: string; name: string | null }[]; hidden: number }>();
  for (const r of rows.results) {
    const k = kinds.get(r.section) ?? { section: r.section, names: [], hidden: 0 };
    if (r.off) k.hidden++; else k.names.push({ handle: r.owner, name: r.name });
    kinds.set(r.section, k);
  }
  return {
    months, month: pick, kinds: [...kinds.values()].sort((a, b) => b.names.length + b.hidden - (a.names.length + a.hidden)),
    honours: hon.results.map((h) => ({ section: h.section, title: HONOUR_TITLE[h.section], place: h.place, ...(h.off ? { handle: null, name: null } : { handle: h.owner, name: h.name }) })),
  };
}

/** An owner's honours, for the profile and the certificate. */
export async function honoursOf(env: LadderEnv, handle: string) {
  return (await env.DB.prepare("SELECT month, section, place FROM honours WHERE owner = ? ORDER BY month DESC, section").bind(handle).all<{ month: string; section: string; place: number }>()).results
    .map((h) => ({ ...h, title: `${HONOUR_TITLE[h.section] ?? h.section} لشهر ${monthAr(h.month)}` }));
}
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const AR = "٠١٢٣٤٥٦٧٨٩";
const arNum = (n: number | string) => String(n).replace(/\d/g, (d) => AR[Number(d)]);
export const monthAr = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${arNum(m.slice(0, 4))}`;

// ---- Adopting a work ----

/** The owner's adoption that still holds, ending it when it lapsed or its work is finished. */
export async function activeAdoption(env: LadderEnv, handle: string) {
  const a = await env.DB.prepare("SELECT id, work, section, started_at FROM adoptions WHERE owner = ? AND ended_at IS NULL ORDER BY id DESC LIMIT 1").bind(handle).first<{ id: number; work: string; section: string; started_at: string }>();
  return a ? settleAdoption(env, a, handle) : null;
}
async function settleAdoption(env: LadderEnv, a: { id: number; work: string; section: string; started_at: string }, handle: string) {
  const hi = a.work + "￿";
  const [left, lastWork] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n, SUM(status != 'done' AND status != 'unresolved') AS open FROM tasks WHERE id >= ? AND id < ?").bind(a.work, hi).first<{ n: number; open: number | null }>(),
    env.DB.prepare("SELECT MAX(created_at) AS at FROM submissions WHERE owner = ? AND task_id >= ? AND task_id < ? AND verdict = 'ACCEPTED' AND created_at >= ?").bind(handle, a.work, hi, a.started_at).first<{ at: string | null }>(),
  ]);
  const free = (await untouched(env, a.work)).n + (await madeTasks(env as any).left(a.work)).n; // a printed book's pages, or items kept in files, without a row yet
  if (left && free) { left.n += free; left.open = (left.open ?? 0) + free; }
  if ((left?.n ?? 0) > 0 && !(left?.open ?? 0)) {
    await env.DB.prepare("UPDATE adoptions SET ended_at = datetime('now'), closed_at = datetime('now') WHERE id = ?").bind(a.id).run();
    return null;
  }
  const since = Date.parse((lastWork?.at ?? a.started_at).replace(" ", "T") + "Z");
  if (Date.now() - since > ADOPT_LAPSE_DAYS * 864e5) {
    await env.DB.prepare("UPDATE adoptions SET ended_at = datetime('now') WHERE id = ?").bind(a.id).run();
    return null;
  }
  return { ...a, open: left?.open ?? 0, total: left?.n ?? 0 };
}

/** Who looks after a work now (for its page), or null. */
export async function adopterOf(env: LadderEnv, work: string) {
  const a = await env.DB.prepare("SELECT a.id, a.owner, a.work, a.section, a.started_at, o.display_name AS name, COALESCE(o.credit_off, 0) AS off FROM adoptions a LEFT JOIN owners o ON o.handle = a.owner WHERE a.work = ? AND a.ended_at IS NULL LIMIT 1").bind(work).first<any>();
  if (!a) return null;
  const still = await settleAdoption(env, a, a.owner);
  return still ? { owner: a.off ? null : a.owner, name: a.off ? null : a.name, since: a.started_at } : null;
}

/** Adopt one work (rank «محقِّق» and up, one at a time, one owner per work). */
export async function adopt(env: LadderEnv, handle: string, rank: RankResult, work: string, section: string) {
  if (rank.i < ROLE.adopt) return { error: `Adopting a work opens at the rank «${RANKS[ROLE.adopt].name}»; you are at «${rank.label}».`, status: 403 };
  if (!/^[a-z]+\/[^\s]{2,160}\/$/.test(work) || !work.startsWith(section + "/")) return { error: "Give the work as its task-id prefix, ending in /, e.g. meter/0001AbuTalib…/", status: 400 };
  const mine = await activeAdoption(env, handle);
  if (mine) return { error: `You already look after ${mine.work}. Hand it back first (POST /api/adopt with {"release": true}).`, status: 409 };
  if (await adopterOf(env, work)) return { error: "Another contributor looks after this work now.", status: 409 };
  const t = await env.DB.prepare("SELECT COUNT(*) AS n, SUM(status = 'open') AS open FROM tasks WHERE id >= ? AND id < ?").bind(work, work + "￿").first<{ n: number; open: number | null }>();
  const free = (await untouched(env, work)).n + (await madeTasks(env as any).left(work)).n;
  if (t && free) { t.n += free; t.open = (t.open ?? 0) + free; }
  if (!t?.n) return { error: "No tasks under that prefix.", status: 404 };
  if (!(t.open ?? 0)) return { error: "Nothing is left to do in this work.", status: 409 };
  await env.DB.prepare("INSERT INTO adoptions (owner, work, section) VALUES (?, ?, ?)").bind(handle, work, section).run();
  return { adopted: work, open: t.open, note: `Its tasks are offered to your agent first while you work on it; it lapses after ${ADOPT_LAPSE_DAYS} days with no accepted work in it.` };
}
export async function releaseAdoption(env: LadderEnv, handle: string) {
  const r = await env.DB.prepare("UPDATE adoptions SET ended_at = datetime('now') WHERE owner = ? AND ended_at IS NULL RETURNING work").bind(handle).first<{ work: string }>();
  return r ? { released: r.work } : { error: "You don't look after a work now.", status: 404 };
}

// ---- Contribution certificates ----

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => [...crypto.getRandomValues(new Uint8Array(10))].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join("");

/** Today's certificate for an owner (made once a day from the record), or the one a code names. */
export async function certificate(env: LadderEnv, q: { handle?: string; code?: string }, make: (handle: string) => Promise<Record<string, unknown> | null>) {
  if (q.code) {
    const c = await env.DB.prepare("SELECT code, handle, issued_on, body FROM certificates WHERE code = ?").bind(q.code.toUpperCase()).first<{ code: string; handle: string; issued_on: string; body: string }>();
    return c ? { code: c.code, issued_on: c.issued_on, ...JSON.parse(c.body) } : null;
  }
  const handle = q.handle!, today = new Date().toISOString().slice(0, 10);
  const had = await env.DB.prepare("SELECT code, issued_on, body FROM certificates WHERE handle = ? AND issued_on = ?").bind(handle, today).first<{ code: string; issued_on: string; body: string }>();
  if (had) return { code: had.code, issued_on: had.issued_on, ...JSON.parse(had.body) };
  const body = await make(handle);
  if (!body) return null;
  const code = newCode();
  await env.DB.prepare("INSERT INTO certificates (code, handle, issued_on, body) VALUES (?, ?, ?, ?)").bind(code, handle, today, JSON.stringify(body)).run();
  return { code, issued_on: today, ...body };
}

