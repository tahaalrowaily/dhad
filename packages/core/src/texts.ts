// Task texts live on GitHub, not in the database. A task's long fields (its text, poem lines, word lists,
// baseline quotes) are written once into pack files of a few MB, one JSON value per line, and published
// as files of a GitHub release (texts-N): GitHub limits neither the total size of releases nor their
// downloads, and the repository stays small. The database keeps the task's small fields and, for each
// long one, where its value is:
//
//   _body: { text: "12:34567:8901" }   pack 12 (texts-0012.jsonl), byte 34567, 8901 bytes long
//   _n:    { lines: 14 }               the length of each long list, for counts without fetching
//   _first:{ ajuz }                    the first line's second half (the rhyme on the poem lists)
//   _head: "أحمد بن …"                  the first words of a narrator's entry, for its list and search
//
// Pack files never change once published; the packs table gives each its download address, its size
// and its SHA-256, so a reference always reads the same bytes (tools/pack-texts.ts writes them).

/** Fields kept in the database whatever their length: the site's lists and queries read them. */
export const KEEP_FIELDS = new Set(["id", "section", "poem", "book", "dictionary", "root", "entry", "item", "proverb", "title"]);
/** Fields packed whatever their length: the same source note is on every task of a collection. */
export const PACK_FIELDS = new Set(["source"]);
/** Sections whose lists show the first words of the text. */
export const HEAD_SECTIONS = new Set(["bio"]);
/** A field longer than this (as JSON) goes to a pack. */
export const LONG_FIELD = 300;

export interface TextRef { pack: number; start: number; length: number }
export const formatRef = (r: TextRef) => `${r.pack}:${r.start}:${r.length}`;
export function parseRef(s: string): TextRef | null {
  const m = /^(\d+):(\d+):(\d+)$/.exec(s);
  return m ? { pack: +m[1], start: +m[2], length: +m[3] } : null;
}
export const packName = (pack: number) => `texts-${String(pack).padStart(4, "0")}.jsonl`;
/** Packs are a few MB, so a page reads a whole pack once and the edge cache keeps it. */
export const PACK_BYTES = 4_000_000;

/** A task with its long fields replaced by references; `put` stores one value (as JSON) and returns where. */
export function slimTask(task: Record<string, any>, put: (json: string) => TextRef): Record<string, any> {
  const slim: Record<string, any> = {}, body: Record<string, string> = {}, n: Record<string, number> = {};
  for (const [k, v] of Object.entries(task)) {
    const j = JSON.stringify(v);
    if (KEEP_FIELDS.has(k) || k.startsWith("_") || j === undefined || (j.length <= LONG_FIELD && !PACK_FIELDS.has(k))) { slim[k] = v; continue; }
    body[k] = formatRef(put(j));
    if (Array.isArray(v)) n[k] = v.length;
  }
  if (!Object.keys(body).length) return task;
  slim._body = body;
  if (Object.keys(n).length) slim._n = n;
  if (body.lines && Array.isArray(task.lines) && task.lines[0]) slim._first = { ajuz: task.lines[0].ajuz };
  if (body.text && typeof task.text === "string" && HEAD_SECTIONS.has(task.section)) slim._head = task.text.slice(0, 60);
  return slim;
}

/** The task again: `get` returns the JSON stored at a reference. A task with no references is returned as it is. */
export async function fullTask(slim: Record<string, any>, get: (ref: TextRef) => Promise<string>): Promise<Record<string, any>> {
  if (!slim?._body) return slim;
  const { _body, _n, _first, _head, ...task } = slim;
  await Promise.all(Object.entries(_body as Record<string, string>).map(async ([k, s]) => {
    const ref = parseRef(s);
    if (!ref) throw new Error(`bad text reference ${s}`);
    task[k] = JSON.parse(await get(ref));
  }));
  return task;
}
