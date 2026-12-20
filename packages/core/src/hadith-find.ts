// Finding a hadith by its words. tools/hadith-index.ts writes the index; the API reads it to answer a search.
// The index knows, for each two words that follow each other, the narrations that have them. A quotation is then
// found by the pairs of words in it, with no text stored or read: the text itself comes from its own place after.
import { matchKey } from "./normalize.ts";

export const SHARDS = 512;
/** The collections in the order results are shown: the Six Books, the Muwatta, the Musnad. An index number counts through them. */
export const HADITH_ORDER = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmad"];
const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", AT = new Map([...A].map((c, i) => [c, i]));

/** The words of a text as the index knows them: letters only, page marks and quotation marks left out. */
export const findWords = (t: string) => matchKey(String(t).replace(/@\w+@|PageV\d+P\d+|\bms\d+\b|[A-Za-z]+\d*/g, " ")).split(" ").filter(Boolean);
/** Each two words that follow each other, once. */
export const pairsOf = (w: string[]) => [...new Set(w.slice(1).map((x, i) => w[i] + " " + x))];

/** Where a pair stands: its file, and its name in it (four letters: in a file of a few thousand, two pairs do not share one). */
export function pairAt(pair: string): { shard: number; key: string } {
  let a = 0x811c9dc5, b = 0x1000193;
  for (let i = 0; i < pair.length; i++) { const c = pair.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ c, 0x5bd1e995) >>> 0; b ^= b >>> 13; }
  a ^= a >>> 15; b = (b ^ (b >>> 16)) >>> 0;
  return { shard: (a >>> 0) % SHARDS, key: A[b & 63] + A[(b >>> 6) & 63] + A[(b >>> 12) & 63] + A[(b >>> 18) & 63] };
}

/** Rising numbers as letters: the step from each to the next, five bits a letter. */
export function packList(L: number[]): string {
  let s = "", last = -1;
  for (const x of L) { let d = x - last - 1; last = x; while (d > 31) { s += A[32 + (d & 31)]; d >>>= 5; } s += A[d]; }
  return s;
}
export function unpackList(s: string): number[] {
  const out: number[] = []; let last = -1, v = 0, sh = 0;
  for (const c of s) { const x = AT.get(c)!; v += (x & 31) * 2 ** sh; if (x & 32) sh += 5; else { last += v + 1; out.push(last); v = 0; sh = 0; } }
  return out;
}
/** A file is one line for each pair, its name then its list, in the order of the names. */
export const shardFile = (m: Map<string, number[]>) => [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, L]) => k + packList(L)).join("\n");
function listIn(file: string, key: string): number[] {
  const at = file.startsWith(key) ? 0 : file.indexOf("\n" + key) + 1;
  if (!at && !file.startsWith(key)) return [];
  const end = file.indexOf("\n", at); return unpackList(file.slice(at + 4, end < 0 ? undefined : end).trimEnd());
}

/** Pairs asked for in one search: a long quotation is known by a dozen of them, spread over it. */
const ASK = 12;
/**
 * The narrations that hold the words of q, the whole quotation first. When none has all of it, those that have the
 * most of it (more than half): a reader often writes a word or two differently. read(n) gives file n of the index.
 */
export async function findHadith(q: string, read: (shard: number) => Promise<string | null>): Promise<{ hits: number[]; whole: boolean }> {
  const all = pairsOf(findWords(q).slice(0, 60)); if (!all.length) return { hits: [], whole: false };
  const step = Math.max(1, all.length / ASK), ask = all.length <= ASK ? all : Array.from({ length: ASK }, (_, i) => all[Math.floor(i * step)]);
  const lists = await Promise.all(ask.map(async (p) => { const { shard, key } = pairAt(p), f = await read(shard); if (f == null) throw new Error("the index did not answer"); return listIn(f, key); }));
  const n = new Map<number, number>(); for (const L of lists) for (const x of L) n.set(x, (n.get(x) ?? 0) + 1);
  const whole = [...n].filter((x) => x[1] === ask.length).map((x) => x[0]).sort((a, b) => a - b);
  if (whole.length || ask.length < 3) return { hits: whole, whole: true };
  const need = Math.floor(ask.length / 2) + 1;
  return { hits: [...n].filter((x) => x[1] >= need).sort((a, b) => b[1] - a[1] || a[0] - b[0]).map((x) => x[0]), whole: false };
}

/** The part of a narration that holds the words of q, with a few words on each side. */
export function around(text: string, q: string, size = 30): string {
  const W = String(text).replace(/@QB@\s*/g, "﴿").replace(/\s*@QE@/g, "﴾").replace(/PageV\d+P\d+|\bms\d+\b/g, " ").split(/\s+/).filter(Boolean), K = W.map((w) => matchKey(w)), P = new Set(pairsOf(findWords(q)));
  if (W.length <= size) return W.join(" ");
  const hit = K.map((k, i) => (i + 1 < K.length && P.has(k + " " + K[i + 1]) ? 1 : 0)); let best = 0, at = 0, sum = hit.slice(0, size).reduce((a: number, b) => a + b, 0);
  for (let i = 0; i + size <= W.length; i++) { if (i) sum += (hit[i + size - 1] ?? 0) - hit[i - 1]; if (sum > best) { best = sum; at = i; } }
  const first = hit.indexOf(1, at); let s = Math.max(0, Math.min(first < 0 ? at : Math.max(0, first - 6), W.length - size)); if (s < 4) s = 0;
  return (s ? "… " : "") + W.slice(s, s + size).join(" ") + (s + size < W.length ? " …" : "");
}
