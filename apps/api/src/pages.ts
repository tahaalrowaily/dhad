// The pages of the printed books: one row a book in `scan_items`, and a row in `tasks` only for a page an agent has
// taken. Every other page is open, and its task is worked out from the book's record (scan_items.task) with the same
// scanTask() that used to write the rows. So a book costs the database one row, however many pages it has.
import { scanTask } from "../../../packages/core/src/index.ts";

interface PagesEnv { DB: any }
export interface PageRow { id: string; section: string; payload: string; price: number; status: string; created_at: string | null; untouched?: true }

const no = (id: string) => Number(id.slice(id.lastIndexOf("/") + 2)), name = (item: string, n: number) => `scan/${item}/n${String(n).padStart(4, "0")}`;
const past = (p: string) => p.slice(0, -1) + String.fromCharCode(p.charCodeAt(p.length - 1) + 1);

function make(task: string, n: number): PageRow {
  const { price, ...t } = scanTask(JSON.parse(task), n);
  return { id: t.id, section: "scan", payload: JSON.stringify(t), price, status: "open", created_at: null, untouched: true };
}
// A book taken off the site keeps its row under «held:<its id>» with no `rnd`: no address opens it and no pick reaches it.
const bookOf = (env: PagesEnv, item: string): Promise<{ pages: number; task: string } | null> =>
  env.DB.prepare("SELECT pages, task FROM scan_items WHERE id = ? AND id NOT LIKE 'held:%' AND task IS NOT NULL").bind(item).first();
async function taken(env: PagesEnv, item: string): Promise<Set<number>> {
  const at = `scan/${item}/`;
  return new Set((await env.DB.prepare("SELECT id FROM tasks WHERE id >= ? AND id < ?").bind(at, past(at)).all()).results.map((r: { id: string }) => no(r.id)));
}

/** The page's task when no agent has taken it yet; null when there is no such page. Look in `tasks` first. */
export async function pageRow(env: PagesEnv, id: string): Promise<PageRow | null> {
  const m = /^scan\/([^/]+)\/n(\d{4,5})$/.exec(id);
  if (!m) return null;
  const b = await bookOf(env, m[1]), n = Number(m[2]);
  return b && n < b.pages && name(m[1], n) === id ? make(b.task, n) : null;
}

/** Every page of a book with its state, whether it has a row or not. */
export async function bookPages(env: PagesEnv, item: string): Promise<{ id: string; status: string; worked: number }[]> {
  const at = `scan/${item}/`;
  const [b, rows] = await Promise.all([bookOf(env, item), env.DB.prepare("SELECT t.id, t.status, EXISTS (SELECT 1 FROM submissions s WHERE s.task_id = t.id AND s.verdict = 'ACCEPTED') AS worked FROM tasks t WHERE t.id >= ? AND t.id < ? AND +t.section = 'scan' ORDER BY t.id").bind(at, past(at)).all()]);
  if (!b) return rows.results;
  const known = new Map<string, { id: string; status: string; worked: number }>(rows.results.map((r: any) => [r.id, r]));
  return Array.from({ length: b.pages }, (_, n) => known.get(name(item, n)) ?? { id: name(item, n), status: "open", worked: 0 });
}

/** The pages under a work key that no agent has taken: «scan/<book>/» all of them, «scan/<book>/n0012» that page. */
export async function untouched(env: PagesEnv, key: string): Promise<{ n: number; first: string | null }> {
  const m = /^scan\/([^/]+)\/(n\d{4,5})?$/.exec(key);
  if (!m) return { n: 0, first: null };
  if (m[2]) {
    const has = await env.DB.prepare("SELECT 1 FROM tasks WHERE id = ?").bind(key).first(), p = has ? null : await pageRow(env, key);
    return p ? { n: 1, first: key } : { n: 0, first: null };
  }
  const [b, t] = await Promise.all([bookOf(env, m[1]), taken(env, m[1])]);
  if (!b) return { n: 0, first: null };
  let n = 0, first: string | null = null;
  for (let i = 0; i < b.pages; i++) if (!t.has(i)) { n++; first ??= name(m[1], i); }
  return { n, first };
}

/** An untouched page at random: of any book, or of the book (or books) a prefix names. */
export async function randomPage(env: PagesEnv, prefix = "scan/"): Promise<PageRow | null> {
  if (!prefix.startsWith("scan/")) return null;
  const [item, page] = [prefix.slice(5).split("/")[0], prefix.slice(5).split("/")[1] ?? ""];
  const one = prefix.slice(5).includes("/"), in_ = item ? (one ? "AND id = ?2" : "AND id >= ?2 AND id < ?3") : "", args = item ? (one ? [item] : [item, past(item)]) : [];
  // A few books in a row, in case every page of one has been taken.
  for (const [cmp, dir, at] of [[">=", "ASC", Math.random()], ["<", "DESC", 1]] as const) {
    const books = (await env.DB.prepare(`SELECT id, pages, task FROM scan_items WHERE task IS NOT NULL AND rnd ${cmp} ?1 ${in_} ORDER BY rnd ${dir} LIMIT 4`).bind(one ? (cmp === ">=" ? 0 : 1) : at, ...args).all()).results as { id: string; pages: number; task: string }[];
    for (const b of books) {
      const t = await taken(env, b.id), free: number[] = [];
      for (let i = 0; i < b.pages; i++) if (!t.has(i) && (!page || name(b.id, i).startsWith(prefix))) free.push(i);
      if (free.length) return make(b.task, free[Math.floor(Math.random() * free.length)]);
    }
    if (one) return null;
  }
  return null;
}

/** The row an agent's page gets as it is taken. */
export const pageInsert = (env: PagesEnv, r: PageRow) =>
  env.DB.prepare("INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (?, 'scan', ?, ?, 'scan_items')").bind(r.id, r.payload, r.price);

/** How many pages no agent has taken, for the totals: all the books' pages, less the rows these books have. */
export async function untouchedTotal(env: PagesEnv): Promise<number> {
  // Rows are counted by section, less those of the few books without a record: looking up the book of every row
  // (millions at first) used up the database's budget, and the totals never came.
  const [all, rows, bare] = await Promise.all([
    env.DB.prepare("SELECT COALESCE(SUM(pages), 0) AS n FROM scan_items WHERE task IS NOT NULL AND id NOT LIKE 'held:%'").first<{ n: number }>(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM tasks WHERE section = 'scan'").first<{ n: number }>(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM scan_items i JOIN tasks t ON t.id >= 'scan/' || i.id || '/' AND t.id < 'scan/' || i.id || '0' WHERE i.task IS NULL AND +t.section = 'scan'").first<{ n: number }>(),
  ]);
  return Math.max(0, (all?.n ?? 0) - (rows?.n ?? 0) + (bare?.n ?? 0));
}
