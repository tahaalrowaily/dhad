// Open tasks read from files (core taskfile.ts): given out like any other, and given a row only when somebody takes one.
import { holder, totalOf, under, type Block, type Directory, type Filed, type TaskFile } from "../../../packages/core/src/taskfile.ts";

interface FiledEnv { DB: any }
/** Reads some bytes of a published file (index.ts packSlice: the edge cache, else GitHub). */
export type Slice = (pack: number, start: number, length: number) => Promise<Uint8Array>;
export interface FiledRow { id: string; section: string; payload: string; price: number; status: string; created_at: string | null; untouched: true }

/** What a row made from a file carries as its data_version, so the totals do not count it twice. */
export const FROM_FILE = "file";
const dec = new TextDecoder();
const dirs = new Map<string, { at: number; of: any; value: Directory }>();
/** The directory, kept in the snapshots table (tools/task-files.ts writes it), read again every ten minutes. */
export async function directory(env: FiledEnv, key = "task-files"): Promise<Directory> {
  let dir = dirs.get(key);
  if (dir && dir.of === env.DB && Date.now() - dir.at < 600e3) return dir.value;
  const row = await env.DB.prepare("SELECT value FROM snapshots WHERE key = ?").bind(key).first();
  dirs.set(key, (dir = { at: Date.now(), of: env.DB, value: row ? JSON.parse(row.value) : {} }));
  return dir.value;
}
const blocksOf = async (slice: Slice, f: TaskFile): Promise<Block[]> => JSON.parse(dec.decode(await slice(f.pack, f.at, f.len)));
const linesOf = async (slice: Slice, f: TaskFile, b: Block): Promise<Filed[]> => dec.decode(await slice(f.pack, b[1], b[2])).split("\n").filter(Boolean).map((l) => JSON.parse(l));
const row = ({ price, ...t }: Filed): FiledRow => ({ id: t.id, section: t.section, payload: JSON.stringify(t), price, status: "open", created_at: null, untouched: true });

/** A line of a file by its name, from the files that `key` lists. */
export async function filedLine(env: FiledEnv, slice: Slice, id: string, key?: string): Promise<Filed | null> {
  const f = holder((await directory(env, key))[id.split("/")[0]] ?? [], (x) => x.first, id);
  if (!f || id > f.last) return null;
  const b = holder(await blocksOf(slice, f), (x) => x[0], id);
  return (b && (await linesOf(slice, f, b)).find((x) => x.id === id)) || null;
}
/** A task by its name, when it is in a file. Look in `tasks` first. */
export async function filedRow(env: FiledEnv, slice: Slice, id: string): Promise<FiledRow | null> {
  const t = await filedLine(env, slice, id); return t ? row(t) : null;
}

/** What the comparison of a book with its other prints says of one part (tools/book-versions.ts), or null when it was not compared. */
export async function compared(env: FiledEnv, slice: Slice, of: string, part: number) {
  const id = "compared/" + of.replace(/^citation\//, ""), [head, unit] = await Promise.all([filedLine(env, slice, id, "compared-files"), filedLine(env, slice, `${id}/part${String(part).padStart(3, "0")}`, "compared-files")]);
  if (!head) return { of, part, sources: [] };
  const { counts, sources } = head; return { of, part, counts, sources, at: unit ? { s: unit.s, d: unit.d, dn: unit.dn, at: unit.at } : null };
}

/** A task of the section nobody has taken, at random; `prefix` keeps to the ids that start with it. */
export async function randomFiled(env: FiledEnv, slice: Slice, section: string, prefix = ""): Promise<FiledRow | null> {
  const files = ((await directory(env))[section] ?? []).filter((f) => !prefix || (f.last >= prefix && f.first < prefix + "￿"));
  // A few tries, in case every task of a block has been taken.
  for (let k = 0; k < 4 && files.length; k++) {
    let at = Math.random() * files.reduce((n, f) => n + f.n, 0); const f = files.find((x) => (at -= x.n) < 0) ?? files[0];
    const all = await blocksOf(slice, f), blocks = prefix ? under(all, prefix) : all;
    if (!blocks.length) continue;
    let w = Math.random() * blocks.reduce((n, b) => n + b[3], 0); const b = blocks.find((x) => (w -= x[3]) < 0) ?? blocks[0];
    const list = (await linesOf(slice, f, b)).filter((t) => t.id.startsWith(prefix));
    const taken = new Set((await env.DB.prepare("SELECT id FROM tasks WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(list.map((t) => t.id))).all()).results.map((r: { id: string }) => r.id));
    const free = list.filter((t) => !taken.has(t.id));
    if (free.length) return row(free[Math.floor(Math.random() * free.length)]);
  }
  return null;
}
export const filedShare = async (env: FiledEnv, section: string) => totalOf(await directory(env), section);

/** The row a task from a file gets as it is taken. */
export const filedInsert = (env: FiledEnv, r: FiledRow) =>
  env.DB.prepare("INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (?, ?, ?, ?, ?)").bind(r.id, r.section, r.payload, r.price, FROM_FILE);

/** For the totals: the tasks still only in files, by section. `rows`: how many rows of the section came from a file. */
export async function filedOpen(env: FiledEnv): Promise<{ section: string; n: number }[]> {
  const d = await directory(env), sections = Object.keys(d); if (!sections.length) return [];
  const out: { section: string; n: number }[] = [];
  for (const s of sections) {
    const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM tasks WHERE section = ? AND data_version = ?").bind(s, FROM_FILE).first())?.n ?? 0;
    out.push({ section: s, n: Math.max(0, totalOf(d, s) - n) });
  }
  return out;
}
