// What volunteers have taken down of the kinds whose tasks lie in files (made.ts), as a page shows it: for a kind, item
// after item in the order of their books (a book's id begins with the year its author died, so the oldest come first);
// for one part of a book, whatever was taken down there, of every kind.
//
//   GET /api/made?kind=dialect&said=1[&n=24][&after=<item>]      { kind, items, next }
//   GET /api/said?of=<work>&part=<n>                             { of, part, items }
//
// A list goes on from the item it stopped at, so a page reads only what it shows, however many there are.
import { shownWork, type SettleEnv, type Shown } from "./settling.ts";
import { madeKinds, type MadeIndex } from "./made.ts";

type SaidEnv = SettleEnv & { MADE_INDEX?: MadeIndex };
type Said = string | number | string[];
interface PickOf { at: [number, number]; here: string; others: [string, string[]][]; pick: number | "both" | "neither"; own?: string; why: string; near: [string, string] }
export interface SaidPlace { f: Record<string, Said>; state: string; ais: number; fields?: Record<string, string>; /** where two copies differ: the word of the text shown, and where it stands from the passage's start */ word?: string; from?: number; at?: number }
export interface SaidItem { id: string; kind: string; work: string; title: string; part?: number; page?: string; about?: Record<string, unknown>; places: SaidPlace[]; owners: string[]; closed: boolean }

const past = (p: string) => p + "\u{10FFFF}";
/** A field as words: what was copied, a list of what was copied, or the answer itself. */
const plain = (v: any): Said => (Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : x.text)) : v && typeof v === "object" ? v.text : v);

/** A word two copies have in two ways, as it was settled: the right one, the other, and why (in the words of a reader who chose it). */
function picked(w: Shown): SaidPlace[] {
  const at = new Map(w.places.map((p) => [p.key, p])), bare = (s: string) => s.replace(/[\u064B-\u065F\u0670\u0640]/g, ""), q = (L: string[]) => L.map((x) => `«${x}»`).join(" و");
  return (w.output?.picks ?? []).map((p: PickOf): SaidPlace => {
    const s = at.get(p.at.join("-")), mine = p.pick === "neither" ? "own" : String(p.pick), a = s?.answers[0] ?? mine, words = [bare(p.here), ...p.others.map((o) => o[0])];
    const own = a.startsWith("own"), right = a === "both" ? words : own ? [mine === "own" ? p.own! : a.slice(4)] : [words[Number(a)]], other = words.filter((x) => !right.includes(x)), copy = [...new Set(p.others.filter((o) => a !== "both" && right.includes(o[0]) && !right.includes(words[0])).flatMap((o) => o[1]))];
    return { f: { right: a === "both" ? q(right) : right[0], ...(other.length ? { other } : {}), ...(a === "both" ? { both: "yes" } : {}), near: `${p.near[0]}… ${p.near[1]}`.replace(/\s+/g, " ").trim(), ...(right.includes(words[0]) ? {} : { here: words[0] }), ...(copy.length ? { copy } : {}), ...(a.split(":")[0] === mine ? { why: p.why } : {}) }, state: s?.state ?? "one", ais: s?.families ?? 1, word: p.here, at: p.at[0] };
  });
}
/** The places of an item that say something. What two readers dispute is shown as disputed, not left out. */
function places(kind: string, w: Shown): SaidPlace[] {
  const at = new Map(w.places.map((p) => [p.key, p])), f = (o: any) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, plain(v)]));
  if (w.output?.records) return w.output.records.filter((r: any) => !r.no && r.f).map((r: any) => { const p = at.get(`${r.at[0]}-${r.at[1]}`); return { f: f(r.f), state: p?.state ?? "one", ais: p?.families ?? 1 }; });
  if (w.output?.picks) return picked(w);
  if (!w.output?.f || w.output.f.none) return [];
  // A form's fields each stand by themselves: the whole is as sure as the least sure of them.
  const order = ["open", "one", "both", "agreed", "settled"], S = w.places.map((p) => p.state), least = order.find((s) => S.includes(s as any)) ?? "one";
  return [{ f: f(w.output.f), state: least, ais: Math.max(1, Math.min(...w.places.map((p) => p.families))), fields: Object.fromEntries(w.places.map((p) => [p.key, p.state])) }];
}

async function items(env: SaidEnv, rows: { id: string; section: string; payload: string }[]): Promise<SaidItem[]> {
  const by = new Map<string, Shown>();
  for (const kind of new Set(rows.map((r) => r.section))) for (const [k, v] of await shownWork(env, kind, rows.filter((r) => r.section === kind).map((r) => r.id))) by.set(k, v);
  return rows.flatMap((r) => {
    const w = by.get(r.id); if (!w) return [];
    const P = places(r.section, w); if (!P.length) return [];
    const { book = {}, _cut, places: _p, ...own } = JSON.parse(r.payload);
    // A form is about a thing that is no passage: the word, or the page of a manuscript, goes with its answer.
    const { id: _i, section: _s, head: _h, ...about } = own;
    return [{ id: r.id, kind: r.section, work: r.id.slice(r.section.length + 1).replace(/\/\d{5,}$/, ""), title: book.title ?? "", ...(book.part ? { part: Number(book.part) } : {}), ...(book.page ? { page: String(book.page) } : {}), ...(_cut ? {} : { about }), places: _cut ? P.map((x) => (x.word === undefined ? x : { ...x, from: _cut.from })) : P, owners: [...new Set(w.readers.map((x) => x.owner))], closed: w.closed }];
  });
}

/** A kind's items that have accepted work, `n` at a time, after the one named. */
export async function saidOf(env: SaidEnv, kind: string, n = 24, after = "") {
  if (!madeKinds(env as any).some((k) => k.kind === kind)) return null;
  const from = after.startsWith(kind + "/") ? after : kind + "/", lim = Math.min(60, Math.max(1, Math.floor(n) || 24));
  const ids = (await env.DB.prepare("SELECT DISTINCT task_id AS id FROM submissions WHERE task_id > ? AND task_id < ? AND verdict = 'ACCEPTED' ORDER BY task_id LIMIT ?").bind(from, past(kind + "/"), lim + 1).all<{ id: string }>()).results.map((r) => r.id);
  const more = ids.length > lim, show = ids.slice(0, lim);
  const rows = show.length ? (await env.DB.prepare(`SELECT id, section, payload FROM tasks WHERE id IN (${show.map(() => "?").join(",")}) ORDER BY id`).bind(...show).all<any>()).results : [];
  return { kind, items: await items(env, rows), next: more ? show[show.length - 1] : null };
}

/** Whatever was taken down in one part of a book, of every kind. An item has a row only once an agent has taken it. */
export async function saidIn(env: SaidEnv, work: string, part: number) {
  // Each kind's rows of this book are looked up by their ids; the same as one long OR reads the whole table (five million rows).
  const at = JSON.stringify(madeKinds(env as any).map((k) => `${k.kind}/${work}/`));
  const rows = (await env.DB.prepare("SELECT t.id, t.section, t.payload FROM json_each(?) r CROSS JOIN tasks t ON t.id >= r.value AND t.id < r.value || char(1114111) WHERE json_extract(t.payload, '$.book.part') = ? LIMIT 400").bind(at, part).all<any>()).results.sort((x, y) => (x.id < y.id ? -1 : 1));
  return { of: work, part, items: await items(env, rows) };
}
