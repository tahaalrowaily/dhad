// Tasks made from files. A kind of task whose items are worked out ahead (tools/made-tasks.ts) keeps them in the pack
// files, not in the database: millions of them cost no row. The database gets a row for one only when an agent takes it,
// as with a printed book's pages (pages.ts), and from then on it is a task like any other. (filed.ts keeps whole tasks in
// files, one a line; here an item only points into a book part that lies in a pack already, and a book's items can be listed.)
//
//   data/made/index.json   { works: <ref>, kinds: { <kind>: { n, ref } } }      kept in the Worker, a few lines
//   a kind's catalogue     [[<work>, <how many>, <ref>], …]
//   a work's items         { book, units: [ … ] }, or { book, parts: [<ref>, …] } where there are more than PART of them
//   Where two copies differ (variants.ts) a line ends with what the others have, and the work's items name the copies ("prints").
//   works                  { <work>: [<kind>, …] }                                which kinds a work has
//   data/made/held.json    { works: { <work>: { <kind>: <how many> } } }          books taken off the site: their items stay in the files, unseen
//
// An item is a line [<ref of the part's text>, from, to, [start, end, …], part, page, heading] for the record kinds (core
// records.ts), or a payload of its own. Its id is <kind>/<work>/<its number from 00001>, so a work's items, once
// published, keep their order for good: more of them are added at the end.
import { RECORD_KINDS, recordPrice, type RecordCut } from "../../../packages/core/src/records.ts";
import { variantPrice } from "../../../packages/core/src/variants.ts";
import type { PageRow } from "./pages.ts";
import { Shared } from "./shared.ts";
import INDEX_JSON from "../../../data/made/index.json" with { type: "json" };
import HELD_JSON from "../../../data/made/held.json" with { type: "json" };

export const PART = 100;
export interface MadeIndex { works: string | null; kinds: Record<string, { n: number; ref: string }> }
type Get = (ref: string) => Promise<any>;
type Catalogue = [work: string, n: number, ref: string][];
type Unit = [ref: string, from: number, to: number, places: number[], part: number | null, page: string | null, head?: string | null, v?: any[]] | Record<string, any>;
type Held = Record<string, Record<string, number>>;
interface MadeEnv { DB: any; MADE_INDEX?: MadeIndex; MADE_HELD?: Held }

const indexOf = (env: MadeEnv): MadeIndex => env.MADE_INDEX ?? (INDEX_JSON as unknown as MadeIndex);
/** Is this a kind whose tasks are made from files? */
export const isMade = (env: MadeEnv, section: string) => Object.hasOwn(indexOf(env).kinds, section);
const heldOf = (env: MadeEnv): Held => env.MADE_HELD ?? (HELD_JSON.works as Held);
/** How many items a kind has to give: all of them, less those of the books taken off the site. */
const many = (env: MadeEnv, kind: string) => Object.values(heldOf(env)).reduce((n, w) => n - (w[kind] ?? 0), indexOf(env).kinds[kind].n);
export const madeKinds = (env: MadeEnv) => Object.keys(indexOf(env).kinds).map((k) => ({ kind: k, n: many(env, k) }));

const values = new Shared<any>({ size: 12 });
const past = (p: string) => p + "\u{10FFFF}";
const name = (kind: string, work: string, i: number) => `${kind}/${work}/${String(i + 1).padStart(5, "0")}`;

/** `<kind>/<work>/<number>` cut up; a work's own id may hold a slash (quran/…), a number never does. */
function split(id: string): { kind: string; work: string; i: number | null } {
  const m = /^([a-z]+)\/(.*?)(?:\/(\d{5,}))?\/?$/.exec(id);
  return m ? { kind: m[1], work: m[2], i: m[3] ? Number(m[3]) - 1 : null } : { kind: "", work: "", i: null };
}

let reader: (env: any) => Get = () => () => Promise.reject(new Error("nothing reads the packs"));
/** How a value of a pack is read (index.ts packValue), told once as the Worker starts. */
export const readWith = (f: (env: any) => Get) => { reader = f; };

export function madeTasks(env: MadeEnv, get: Get = reader(env)) {
  const value = (ref: string) => values.get(ref, () => get(ref));
  const catalogue = async (kind: string): Promise<Catalogue> => (isMade(env, kind) ? (await value(indexOf(env).kinds[kind].ref)).filter((w: Catalogue[number]) => !Object.hasOwn(heldOf(env), w[0])) : []);
  const rowOf = (id: string) => env.DB.prepare("SELECT id, section, payload, price, status, created_at, rnd FROM tasks WHERE id = ?").bind(id).first();
  const taken = async (at: string) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM tasks WHERE id >= ? AND id < ?").bind(at, past(at)).first()).n as number;

  async function make(kind: string, [work, n, ref]: Catalogue[number], i: number): Promise<PageRow | null> {
    if (i < 0 || i >= n) return null;
    const w = await value(ref), unit: Unit | undefined = w.units ? w.units[i] : (await value(w.parts[Math.floor(i / PART)]))[i % PART], id = name(kind, work, i);
    if (!unit) return null;
    let payload: any, price: number;
    if (Array.isArray(unit)) {
      const [text, from, to, at, part, page, head, v] = unit, places: [number, number][] = [];
      for (let k = 0; k + 1 < at.length; k += 2) places.push([at[k], at[k + 1]]);
      payload = { id, section: kind, book: { ...w.book, ...(part ? { part } : {}), ...(page ? { page } : {}) }, ...(head ? { head } : {}), _cut: { ref: text, from, to }, places, ...(v ? { v, prints: w.prints ?? [] } : {}) } satisfies RecordCut;
      price = v ? variantPrice(places.length) : recordPrice(kind, places.length);
    } else { const { price: p, ...rest } = unit; payload = { id, section: kind, ...(w.book ? { book: w.book } : {}), ...rest }; price = p ?? 3; }
    return { id, section: kind, payload: JSON.stringify(payload), price, status: "open", created_at: null, untouched: true };
  }

  /** The task of an id no agent has taken yet; null when there is no such item. Look in `tasks` first. */
  async function row(id: string): Promise<PageRow | null> {
    const { kind, work, i } = split(id);
    if (i === null || !isMade(env, kind) || name(kind, work, i) !== id) return null;
    const w = (await catalogue(kind)).find((x) => x[0] === work);
    return w ? make(kind, w, i) : null;
  }

  /** An item at random that nobody has worked: of the kind, or of the works (or the one item) a prefix names. `skip`: ids handed back. */
  async function random(kind: string, prefix = kind + "/", skip: string[] = []): Promise<PageRow | null> {
    if (!isMade(env, kind) || !prefix.startsWith(kind + "/")) return null;
    const { i: only } = split(prefix), at = prefix.slice(kind.length + 1).replace(/\/\d{5,}$/, "/");
    const works = (await catalogue(kind)).filter((w) => !at || (w[0] + "/").startsWith(at)), all = works.reduce((s, w) => s + w[1], 0);
    if (!all) return null;
    const free = async (w: Catalogue[number], i: number) => {
      const id = name(kind, w[0], i);
      if (skip.includes(id)) return null;
      const has = await rowOf(id);
      if (!has) return make(kind, w, i);
      const { rnd, ...r } = has;
      return r.status === "open" && (rnd == null || rnd >= 0) ? (r as PageRow) : null; // handed back, and never read
    };
    if (only !== null) return works.length === 1 ? free(works[0], only) : null;
    for (let k = 0; k < 6; k++) {
      let x = Math.floor(Math.random() * all);
      const w = works.find((w) => (x -= w[1]) < 0) ?? works[works.length - 1], r = await free(w, w[1] + Math.min(-1, x));
      if (r) return r;
    }
    // Most are taken: the first gap, from a work at random on.
    const from = Math.floor(Math.random() * works.length);
    for (const w of [...works.slice(from), ...works.slice(0, from)].slice(0, 12)) { const i = await gap(kind, w, skip); if (i !== null) return make(kind, w, i); }
    return null;
  }
  /** The first item of a work that has no row. */
  async function gap(kind: string, w: Catalogue[number], skip: string[] = []): Promise<number | null> {
    const at = `${kind}/${w[0]}/`;
    for (let from = 0; from < w[1]; from += 500) {
      const has = new Set((await env.DB.prepare("SELECT id FROM tasks WHERE id >= ? AND id < ?").bind(name(kind, w[0], from), from + 500 < w[1] ? name(kind, w[0], from + 500) : past(at)).all()).results.map((r: { id: string }) => r.id));
      for (let i = from; i < Math.min(w[1], from + 500); i++) { const id = name(kind, w[0], i); if (!has.has(id) && !skip.includes(id)) return i; }
    }
    return null;
  }

  /** The items under a key that have no row: a kind's in a work («lahn/<work>/»), or one of them. */
  async function left(key: string): Promise<{ n: number; first: string | null }> {
    const { kind, work, i } = split(key), none = { n: 0, first: null };
    if (!isMade(env, kind) || !work) return none;
    if (i !== null) return (await rowOf(key)) || !(await row(key)) ? none : { n: 1, first: key };
    const w = (await catalogue(kind)).find((x) => x[0] === work);
    if (!w) return none;
    const n = Math.max(0, w[1] - (await taken(`${kind}/${work}/`))), g = n ? await gap(kind, w) : null;
    return { n, first: g === null ? null : name(kind, work, g) };
  }

  /** The next item of a work, of any made kind it has, in the order given. */
  async function ofWork(work: string, order: string[], skip: string[] = []): Promise<PageRow | null> {
    const at = indexOf(env).works, id = work.replace(/\/$/, "");
    const kinds: string[] = at && work.endsWith("/") ? ((await value(at))[id] ?? []) : [];
    for (const kind of [...order.filter((k) => kinds.includes(k)), ...kinds.filter((k) => !order.includes(k))]) { const r = await random(kind, `${kind}/${id}/`, skip); if (r) return r; }
    return null;
  }

  /** The totals with the made kinds' items that have no row: each is open. */
  function counted<T extends { section: string; status: string; n: number }>(counts: T[]): T[] {
    for (const { kind, n } of madeKinds(env)) {
      const free = Math.max(0, n - counts.filter((c) => c.section === kind).reduce((s, c) => s + c.n, 0)), open = counts.find((c) => c.section === kind && c.status === "open");
      if (open) open.n += free; else if (free) counts.push({ section: kind, status: "open", n: free } as T);
    }
    return counts;
  }

  /** What is made, for a page: every kind with its number, or one kind's works with theirs. */
  const list = async (kind: string | null) => (kind ? { kind, works: (await catalogue(kind)).map(([work, n]) => ({ work, n })) } : { kinds: madeKinds(env).map((k) => ({ ...k, record: !!RECORD_KINDS[k.kind] })) });

  // A file that cannot be read just now takes its own items out of the answer, and nothing else with them.
  const or = <A extends any[], T>(f: (...a: A) => Promise<T>, none: T) => (...a: A): Promise<T> => f(...a).catch((e) => { console.log(`made tasks: ${e?.message ?? e}`); return none; });
  return { row: or(row, null), random: or(random, null), left: or(left, { n: 0, first: null as string | null }), ofWork: or(ofWork, null), counted, list };
}

/** The row an item gets as it is taken. */
export const madeInsert = (env: MadeEnv, r: PageRow) =>
  env.DB.prepare("INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (?, ?, ?, ?, 'made')").bind(r.id, r.section, r.payload, r.price);
