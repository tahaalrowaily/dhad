// A passage cut from a book's part. The parts of the books already lie in pack files as their files have them, with
// OpenITI's markers inside; a task made from a file (apps/api/src/made.ts) points at a stretch of one and this gives
// its words to read. The same function finds the places when the tasks are cut (tools/made-tasks.ts) and when one is
// taken, so an offset means the same thing in both. A change here would move every offset: add a new version instead.

/** The words of raw[from, to) without the markers: each paragraph on its own line, Quran quotations in their brackets. */
export function cutText(raw: string, from = 0, to = raw.length): string {
  return raw.slice(from, to)
    .replace(/#META#[^\n]*/g, " ")
    .replace(/PageV\d+P\d+[A-Za-z]?|\bms\d+\b|\bPageBeg\w*|\bPageEnd\w*/g, " ")
    .replace(/@QB@/g, "﴿").replace(/@QE@/g, "﴾")
    .replace(/@[A-Z]{1,6}\d{0,4}@?|\b(?:QUR|URI|YB|YD|YY)\d+\b/g, " ")
    .replace(/\n~~/g, " ").replace(/~~/g, " ")
    .replace(/^#+[ \t]*(?:\|+|\$+|@+[A-Z_]*|[A-Z_]+\d*)*[ \t]*/gm, "")
    .replace(/%~%/g, " … ").replace(/[%~|$^*\\]+/g, " ").replace(/<[^>\n]{0,80}>/g, " ")
    .replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{2,}/g, "\n").trim();
}

const MARK = /[ً-ٰٟۖ-ۭـ]/;
const SAME: Record<string, string> = { "آ": "ا", "أ": "ا", "إ": "ا", "ٱ": "ا", "ى": "ي", "ة": "ه" };
/** The text as a pattern reads it: no vowels, one form of alif, ya and ta marbuta; `at[i]` is where letter i stands in the text. */
export function foldAt(text: string): { s: string; at: Int32Array } {
  const at = new Int32Array(text.length + 1), out: string[] = [];
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (MARK.test(c)) continue; at[out.length] = i; out.push(SAME[c] ?? c); }
  at[out.length] = text.length;
  return { s: out.join(""), at };
}
