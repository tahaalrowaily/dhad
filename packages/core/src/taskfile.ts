// Open tasks kept in files of a GitHub release instead of rows of the database (docs/PLAN-whole-project.md, storage).
// A task needs a row only once somebody takes it. Until then it is a line of a task file:
//
//   {"id":"source/…","price":12, …}      one task a line, the lines sorted by id
//   [["source/…",0,8123,40], …]          the last line: its blocks (first id, where it starts, how long, how many tasks)
//
// A block is what one read brings (about 64 KB). The directory, one small list for all the files, says which file holds
// which ids and where its last line is. So any task is found in two short reads, both kept by the edge cache, and a
// file never changes once published: tasks that are new go to a new file.
//
//   directory: { source: [{ pack: 900001, first: "source/…", last: "source/…", n: 5210, at: 3990112, len: 4410 }, …] }

export interface TaskFile { pack: number; first: string; last: string; n: number; at: number; len: number }
export type Directory = Record<string, TaskFile[]>;
export type Block = [first: string, start: number, length: number, n: number];
export interface Filed { id: string; section: string; price: number; [k: string]: any }

export const BLOCK_BYTES = 64_000;
export const TASK_FILE_BYTES = 8_000_000;
export const taskFileName = (pack: number) => `tasks-${pack}.jsonl`;

/** Cuts tasks (any order) into files of one section each, and says what the directory gains. */
export function taskFiles(tasks: Filed[], firstPack: number, max = TASK_FILE_BYTES): { files: { pack: number; bytes: Uint8Array }[]; directory: Directory } {
  const enc = new TextEncoder(), files: { pack: number; bytes: Uint8Array }[] = [], directory: Directory = {}, sections = new Map<string, Filed[]>();
  for (const t of tasks) { const l = sections.get(t.section); if (l) l.push(t); else sections.set(t.section, [t]); }
  let pack = firstPack;
  for (const [section, list] of [...sections].sort(([a], [b]) => (a < b ? -1 : 1))) {
    list.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    for (let i = 1; i < list.length; i++) if (list[i].id === list[i - 1].id) throw new Error(`two tasks named ${list[i].id}`);
    let chunks: Uint8Array[] = [], blocks: Block[] = [], at = 0, first = "", last = "", n = 0;
    const close = () => {
      if (!n) return;
      const tail = enc.encode(JSON.stringify(blocks) + "\n"), bytes = new Uint8Array(at + tail.length); let p = 0;
      for (const c of [...chunks, tail]) { bytes.set(c, p); p += c.length; }
      files.push({ pack, bytes }); (directory[section] ??= []).push({ pack, first, last, n, at, len: tail.length - 1 });
      pack++; chunks = []; blocks = []; at = 0; n = 0;
    };
    for (const t of list) {
      const line = enc.encode(JSON.stringify(t) + "\n");
      if (n && at + line.length > max) close();
      const b = blocks.at(-1);
      if (!b || (b[2] + line.length > BLOCK_BYTES && b[3] > 0)) blocks.push([t.id, at, line.length, 1]); else { b[2] += line.length; b[3]++; }
      if (!n) first = t.id;
      last = t.id; chunks.push(line); at += line.length; n++;
    }
    close();
  }
  return { files, directory };
}

/** The last of a sorted list that starts at or before an id: the file, or the block, that would hold it. */
export function holder<T>(list: T[], first: (x: T) => string, id: string): T | null {
  let lo = 0, hi = list.length - 1, at = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (first(list[mid]) <= id) { at = mid; lo = mid + 1; } else hi = mid - 1; }
  return at < 0 ? null : list[at];
}
/** The blocks that can hold ids starting with a prefix. */
export function under(blocks: Block[], prefix: string): Block[] {
  const end = prefix.slice(0, -1) + String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1);
  return blocks.filter((b, i) => b[0] < end && (i + 1 === blocks.length || blocks[i + 1][0] > prefix));
}
export const totalOf = (d: Directory, section: string) => (d[section] ?? []).reduce((n, f) => n + f.n, 0);
