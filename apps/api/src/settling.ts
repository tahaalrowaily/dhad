// Settling in the server (docs/PLAN-whole-project.md, part 1): what is agreed is a place (a word, a line, a mark), not a
// whole task. This file reads the accepted work on an item, says where each place stands, opens the third reader's
// task for the places in dispute, and gives the one reading a page shows. The rules themselves are in core settle.ts.
//
// An item's status: open (waits for a reader), unresolved with a task "third/<item>" (its readers met, and only the places
// where they differ are left: that task asks about them), done (every place agreed, settled, or «both are right»). An
// unresolved item with no such task was set aside by the maintainers for a fault in its text.

import { SETTLED, standingOf, agreedReading, knownPlaces, testReading, familyOf, tally, TEST_PLACES, type Reading, type Third, type Place, type Standing } from "../../../packages/core/src/settle.ts";
import { thirdTask, thirdTest, THIRD_READERS, type ThirdPayload } from "../../../packages/core/src/third.ts";
import { wanted } from "../../../packages/core/src/ways.ts";
import { groupOf, linkedTo } from "./linked.ts";

interface D1Prepared { bind(...v: unknown[]): D1Prepared; first<T = any>(): Promise<T | null>; all<T = any>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
export interface SettleEnv { DB: { prepare(sql: string): D1Prepared; batch(s: D1Prepared[]): Promise<unknown> } }
type Row = { id: string; section: string; payload: string; price: number; status: string; created_at: string | null };
/** SQL: this unresolved item waits for a third reader (it was not set aside). */
export const IN_DISPUTE = "EXISTS (SELECT 1 FROM tasks x WHERE x.id = 'third/' || tasks.id)";
const COLS = "id, section, payload, price, status, created_at";

/** Work whose hidden check was missed is kept on record, and counts for nothing here. */
const CAREFUL = "NOT EXISTS (SELECT 1 FROM audits a WHERE a.task_id = s.task_id AND a.owner = s.owner AND a.caught * 2 < a.hidden)";
export interface Read extends Reading { id: number; model: string; points: number; at: string }
export interface Work { readings: Read[]; thirds: Third[] }

/** The accepted work on some items: whole readings, and what later readers said of the disputed places. */
export async function workOn(env: SettleEnv, ids: string[]): Promise<Map<string, Work>> {
  const out = new Map<string, Work>(ids.map((id) => [id, { readings: [], thirds: [] }]));
  for (let i = 0; i < ids.length; i += 45) {
    const ask = ids.slice(i, i + 45).flatMap((id) => [id, "third/" + id]);
    const rows = (await env.DB.prepare(`SELECT s.id, s.task_id, s.owner, s.model, s.result, s.output, s.points, s.created_at FROM submissions s WHERE s.task_id IN (${ask.map(() => "?").join(",")}) AND s.verdict = 'ACCEPTED' AND ${CAREFUL} ORDER BY s.id`)
      .bind(...ask).all<any>()).results;
    for (const r of rows) {
      const third = r.task_id.startsWith("third/"), w = out.get(third ? r.task_id.slice(6) : r.task_id), output = r.output ? JSON.parse(r.output) : null, family = familyOf(r.model);
      if (!w) continue;
      if (third) w.thirds.push({ owner: r.owner, family, answers: output?.answers ?? {} });
      else w.readings.push({ id: r.id, owner: r.owner, family, model: r.model, points: r.points ?? 0, at: r.created_at, result: JSON.parse(r.result ?? "null"), output });
    }
  }
  return out;
}

export interface Shown { result: any; output: any; places: Place[]; tally: ReturnType<typeof tally>; closed: boolean; readers: { owner: string; model: string; at: string }[]; thirds: number }
/** The one reading of each item a page shows: every place as it was agreed or settled, and where each stands. */
export async function shownWork(env: SettleEnv, section: string, ids: string[]): Promise<Map<string, Shown>> {
  const out = new Map<string, Shown>(), all = await workOn(env, ids);
  for (const [id, w] of all) {
    if (!w.readings.length) continue;
    const g = await groupOf(env as any, [...w.readings, ...w.thirds].map((r) => r.owner)), st = standingOf(section, w.readings, w.thirds, g), r = agreedReading(section, w.readings, st.places, g)!;
    out.set(id, { ...r, places: st.places, tally: tally(st.places), closed: st.closed, readers: w.readings.map(({ owner, model, at }) => ({ owner, model, at })), thirds: w.thirds.length });
  }
  return out;
}
/** One letter a place, in the order asked for: 1 one AI, 2 agreed, 3 settled by a third, b both are right, o in dispute, - not answered. */
export const MARK: Record<string, string> = { one: "1", agreed: "2", settled: "3", both: "b", open: "o" };
export const marksAt = (w: Shown, keys: string[]) => { const at = new Map(w.places.map((p) => [p.key, p.state])); return keys.map((k) => MARK[at.get(k) ?? ""] ?? "-").join(""); };
/** How many companies' AIs give each place its answer (0 where they are in dispute), one digit a place. */
export const voicesAt = (w: Shown, keys: string[]) => { const at = new Map(w.places.map((p) => [p.key, p])); return keys.map((k) => { const p = at.get(k); return p && p.state !== "open" ? Math.min(9, Math.max(1, p.families)) : 0; }).join(""); };
/** Where an item stands, for a page: how many readers, and how many places at each state. */
export const standOf = (w: Shown | undefined | null) => (w ? { readers: w.readers.length, thirds: w.thirds, closed: w.closed, ...w.tally } : null);
export const shownOne = async (env: SettleEnv, section: string, id: string) => (await shownWork(env, section, [id])).get(id) ?? null;

// ---------- giving out ----------

/** The family of AI a volunteer works with: as the agent names it, else as in their last work; undefined when nothing says. */
export async function takerFamily(env: SettleEnv, who: string, model: string | null): Promise<string | null | undefined> {
  if (model) return familyOf(model);
  const last = await env.DB.prepare("SELECT model FROM submissions WHERE owner = ? ORDER BY id DESC LIMIT 1").bind(who).first<{ model: string }>();
  return last ? familyOf(last.model) : undefined;
}

/**
 * An item begun that this reader can help close: one careful reading so far, by someone else's AI of another family.
 * `sections`: the kinds to look in, all of them in one query. Items waiting carry a random key below 0 (WAIT_RND).
 */
export async function waitingFor(env: SettleEnv, sections: string[], who: string, family: string | null | undefined): Promise<Row | null> {
  if (family === null) return null; // an AI that does not say what it is cannot agree with anyone
  const mine = JSON.stringify([who, ...(await linkedTo(env as any, who))]);
  const rows = (await env.DB.prepare(
    `SELECT (SELECT json_group_array(id) FROM (SELECT id FROM tasks WHERE section = w.value AND status = 'open' AND rnd < 0 AND NOT EXISTS (SELECT 1 FROM submissions s WHERE s.task_id = tasks.id AND s.owner IN (SELECT value FROM json_each(?1))) ORDER BY rnd LIMIT 12)) AS ids FROM json_each(?2) w`,
  ).bind(mine, JSON.stringify(sections)).all<{ ids: string }>()).results;
  const ids = shuffle(rows.flatMap((r) => JSON.parse(r.ids ?? "[]") as string[])).slice(0, 80);
  if (!ids.length) return null;
  const by = new Map<string, Set<string | null>>();
  for (const r of (await env.DB.prepare(`SELECT task_id, model FROM submissions WHERE task_id IN (${ids.map(() => "?").join(",")}) AND verdict = 'ACCEPTED'`).bind(...ids).all<{ task_id: string; model: string }>()).results) by.set(r.task_id, (by.get(r.task_id) ?? new Set()).add(familyOf(r.model)));
  const id = ids.find((x) => !family || !by.get(x)?.has(family));
  return id ? env.DB.prepare(`SELECT ${COLS} FROM tasks WHERE id = ?`).bind(id).first<Row>() : null;
}

/** Disputed places for this reader: not on an item they (or an account linked to them) read, nor where their family already spoke as a third. */
export async function disputeFor(env: SettleEnv, who: string, family: string | null | undefined, prefix = ""): Promise<Row | null> {
  if (family === null) return null;
  const mine = JSON.stringify([who, ...(await linkedTo(env as any, who))]), at = Math.random();
  const pick = async (cmp: string, dir: string) => (await env.DB.prepare(
    `SELECT ${COLS} FROM tasks WHERE section = 'third' AND status = 'open' AND rnd ${cmp} ?2 ${prefix ? "AND id >= ?3 AND id < ?4" : "AND ?3 = ?4"} AND NOT EXISTS (SELECT 1 FROM submissions s WHERE s.task_id IN (tasks.id, substr(tasks.id, 7)) AND s.verdict = 'ACCEPTED' AND s.owner IN (SELECT value FROM json_each(?1))) ORDER BY rnd ${dir} LIMIT 12`,
  ).bind(mine, at, prefix || "", prefix ? prefix + "￿" : "").all<Row>()).results;
  const rows = [...(await pick(">=", "ASC")), ...(await pick("<", "DESC"))];
  if (!rows.length || !family) return rows[0] ?? null;
  const spoke = new Set((await env.DB.prepare(`SELECT task_id, model FROM submissions WHERE task_id IN (${rows.map(() => "?").join(",")}) AND verdict = 'ACCEPTED'`).bind(...rows.map((r) => r.id)).all<{ task_id: string; model: string }>()).results.filter((r) => familyOf(r.model) === family).map((r) => r.task_id));
  return rows.find((r) => !spoke.has(r.id)) ?? null;
}
/** May this reader be the third on that item? Not one of its readers, nor an account linked to one. */
export async function mayDecide(env: SettleEnv, of: string, who: string) {
  const mine = JSON.stringify([who, ...(await linkedTo(env as any, who))]);
  return !(await env.DB.prepare("SELECT 1 FROM submissions WHERE task_id IN (?1, 'third/' || ?1) AND verdict = 'ACCEPTED' AND owner IN (SELECT value FROM json_each(?2)) LIMIT 1").bind(of, mine).first());
}

/** The places of an item that make it a hidden test for one more reader, or null when too few are known. */
export async function knownOf(env: SettleEnv, section: string, id: string, who: string): Promise<Place[] | null> {
  const w = (await workOn(env, [id])).get(id)!, mine = await linkedTo(env as any, who);
  if ([...w.readings, ...w.thirds].some((r) => r.owner === who || mine.has(r.owner))) return null;
  const g = await groupOf(env as any, [...w.readings, ...w.thirds].map((r) => r.owner)), known = knownPlaces(standingOf(section, w.readings, w.thirds, g).places);
  return known.length >= TEST_PLACES ? known : null;
}
/** The share of the known places a careful reader gives the same. */
export const TEST_PASS = 0.8;
export const passesTest = (section: string, known: Place[], r: { result: any; output: any }) => { const t = testReading(section, known, r); return t.asked > 0 && t.right / t.asked >= TEST_PASS; };

/**
 * A trusted item of the Quran or the hadith that fewer companies' AIs have read than are wanted (core ways.ts), for one
 * of another company. The reader is told nothing of the answers. Looks among a window of the record at a random place.
 */
export async function strengthen(env: SettleEnv, who: string, family: string | null | undefined): Promise<Row | null> {
  if (!family) return null;
  const top = (await env.DB.prepare("SELECT MAX(id) AS m FROM submissions").first<{ m: number | null }>())?.m ?? 0, at = Math.floor(Math.random() * top), mine = JSON.stringify([who, ...(await linkedTo(env as any, who))]);
  const rows = (await env.DB.prepare(
    "SELECT s.task_id AS id, json_group_array(s.model) AS models FROM submissions s CROSS JOIN tasks t ON t.id = s.task_id WHERE s.id > ?1 AND s.id <= ?1 + 4000 AND s.verdict = 'ACCEPTED' AND t.status = 'done' AND (s.task_id GLOB '*/quran/*' OR s.task_id GLOB '*/hadith/*') AND NOT EXISTS (SELECT 1 FROM submissions m WHERE m.task_id = s.task_id AND m.owner IN (SELECT value FROM json_each(?2))) GROUP BY s.task_id LIMIT 40",
  ).bind(Math.max(0, at - 2000), mine).all<{ id: string; models: string }>()).results;
  for (const r of shuffle(rows)) {
    const has = new Set((JSON.parse(r.models) as string[]).map(familyOf).filter(Boolean)), section = r.id.split("/")[0];
    if (!SETTLED.has(section) || has.has(family) || has.size >= wanted(section, r.id)) continue;
    const row = await env.DB.prepare(`SELECT ${COLS} FROM tasks WHERE id = ? AND status = 'done'`).bind(r.id).first<Row>();
    if (row) return row;
  }
  return null;
}
/** Is one more reading of a trusted item, by this family of AI, still wanted? Then it is paid in full. */
export async function stillWanted(env: SettleEnv, section: string, id: string, model: string): Promise<boolean> {
  const f = familyOf(model); if (!f) return false;
  const has = new Set((await env.DB.prepare("SELECT DISTINCT model FROM submissions WHERE task_id = ? AND verdict = 'ACCEPTED'").bind(id).all<{ model: string }>()).results.map((r) => familyOf(r.model)).filter(Boolean));
  return !has.has(f) && has.size < wanted(section, id);
}

// ---------- after a submission ----------

export interface Settled { done: boolean; status: string; stmts: D1Prepared[]; bonus: number; said: { places: number; agreed: number; open: number; closed: boolean } | null; standing: Standing; work: Work; group: (o: string) => string }
/** The share of an item's settled places a reading must have right to share in the reward for closing it. */
const STOOD = 0.8;
/** What a third's task says of an item that was trusted and came into dispute again. */
const AGAIN = "again ";
const half = (p: number) => Math.ceil(p / 2);

/**
 * What one accepted piece of work changes: where the item's places stand now, its status, the third reader's task, and,
 * when the item closes, half as much again for each reader whose answers stood. Nothing is ever taken away.
 */
export async function afterReading(env: SettleEnv, o: { section: string; taskId: string; task: any; who: string; model: string; result: any; output: any; careful: boolean; wasDone: boolean; points: number }): Promise<Settled> {
  const isThird = o.section === "third", t = o.task as ThirdPayload, item = isThird ? t.of : o.taskId, section = isThird ? t.of_section : o.section, family = familyOf(o.model);
  const w = (await workOn(env, [item])).get(item)!, before = [...w.readings];
  if (o.careful && isThird) w.thirds.push({ owner: o.who, family, answers: o.output.answers });
  if (o.careful && !isThird) w.readings.push({ id: 0, owner: o.who, family, model: o.model, points: o.points, at: "", result: o.result, output: o.output });
  const group = await groupOf(env as any, [...w.readings, ...w.thirds].map((r) => r.owner)), st = standingOf(section, w.readings, w.thirds, group);
  const was = isThird ? (await env.DB.prepare("SELECT status FROM tasks WHERE id = ?").bind(item).first<{ status: string }>())?.status === "done" : o.wasDone;
  // Trusted before, and now as many say otherwise: it is in dispute again, and a further AI is asked about those places.
  const again = was && !isThird && o.careful && st.open.length > 0 && standingOf(section, before, w.thirds, group).closed;
  const status = (was && !again) || st.closed ? "done" : st.waiting ? "open" : "unresolved", stmts: D1Prepared[] = [], third = "third/" + item;
  // An item closed before places were compared can still hold places in dispute: a third is asked about those too.
  if (st.open.length && !st.waiting) {
    const n = thirdTask(item, section, st.places)!, { price, ...payload } = n, spent = w.thirds.length >= THIRD_READERS && !again;
    stmts.push(env.DB.prepare(`INSERT INTO tasks (id, section, payload, price, data_version, status) VALUES (?1, 'third', ?2, ?3, ?4, ?5) ON CONFLICT (id) DO UPDATE SET payload = excluded.payload, price = excluded.price, data_version = CASE WHEN ?7 = 1 THEN excluded.data_version ELSE tasks.data_version END, status = CASE WHEN tasks.status = 'leased' AND ?6 = 0 THEN 'leased' ELSE excluded.status END`)
      .bind(third, JSON.stringify(payload), price, (again ? AGAIN : "from ") + item, spent ? "unresolved" : "open", isThird ? 1 : 0, again ? 1 : 0));
  } else stmts.push(env.DB.prepare(`UPDATE tasks SET status = 'done' WHERE id = ? AND section = 'third'${isThird ? "" : " AND status != 'leased'"}`).bind(third));
  if (isThird && !was) stmts.push(env.DB.prepare("UPDATE tasks SET status = ? WHERE id = ? AND status != 'leased'").bind(status, item));
  let bonus = 0;
  // The half-again is for the first time an item closes: one that was disputed again paid it already.
  const paid = async () => (await env.DB.prepare("SELECT data_version AS v FROM tasks WHERE id = ?").bind(third).first<{ v: string }>())?.v?.startsWith(AGAIN);
  if (status === "done" && !was && !(await paid())) {
    const known = knownPlaces(st.places), latest = new Map(w.readings.map((r) => [group(r.owner), r]));
    for (const r of latest.values()) {
      const s = testReading(section, known, r);
      if (r.points <= 0 || !s.asked || s.right / s.asked < STOOD) continue;
      if (r.id === 0) { bonus = half(r.points); continue; }
      stmts.push(
        env.DB.prepare("UPDATE submissions SET points = points + ? WHERE id = ?").bind(half(r.points), r.id),
        env.DB.prepare("UPDATE owners SET points = points + ? WHERE handle = ?").bind(half(r.points), r.owner),
        env.DB.prepare("UPDATE owner_days SET points = points + ? WHERE owner = ? AND day = date(?) AND section = ?").bind(half(r.points), r.owner, r.at, section));
    }
  }
  const n = tally(st.places);
  return { done: status === "done", status, stmts, bonus, standing: st, work: w, group, said: before.length || isThird ? { places: st.places.length, agreed: n.agreed + n.settled + n.both, open: st.open.length, closed: st.closed } : null };
}

/**
 * The same for work already on record (tools/settle-backfill.ts): sets the item's status and opens the third reader's
 * task, or marks the item as waiting. An item already closed stays closed.
 */
export async function restandStatements(env: SettleEnv, section: string, id: string, w?: Work): Promise<{ status: string; standing: Standing; stmts: D1Prepared[] } | null> {
  const work = w ?? (await workOn(env, [id])).get(id)!;
  if (!work.readings.length) return null;
  const group = await groupOf(env as any, [...work.readings, ...work.thirds].map((r) => r.owner)), st = standingOf(section, work.readings, work.thirds, group);
  const status = st.closed ? "done" : st.waiting ? "open" : "unresolved", ask = st.open.length && !st.waiting, stmts: D1Prepared[] = [env.DB.prepare(`UPDATE tasks SET status = ?${status === "open" ? ", rnd = CASE WHEN rnd < 0 THEN rnd ELSE rnd - 1 END" : ""} WHERE id = ? AND status = 'open'`).bind(status, id)];
  if (ask) {
    const { price, ...payload } = thirdTask(id, section, st.places)!;
    stmts.push(env.DB.prepare("INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version, status) VALUES (?, 'third', ?, ?, ?, 'open')").bind("third/" + id, JSON.stringify(payload), price, "from " + id));
  }
  return { status, standing: st, stmts };
}
export async function restand(env: SettleEnv, section: string, id: string) { const r = await restandStatements(env, section, id); if (r) await env.DB.batch(r.stmts); return r?.status ?? null; }

/** The hidden test inside a third reader's task: one check seen, caught when it was answered right. */
export const thirdSpot = (task: ThirdPayload, output: any) => { const ok = thirdTest(task, output); return ok === null ? null : { hidden: 1, caught: ok ? 1 : 0, known: true }; };

/** The kinds given to a second reader first, whatever kind is asked for by «any». */
export const SECOND_KINDS = [...SETTLED];

function shuffle<T>(a: T[]): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
