// Arabic text helpers shared by every checker.

export const FATHA = "َ";
export const DAMMA = "ُ";
export const KASRA = "ِ";
export const SUKUN = "ْ";
export const SHADDA = "ّ";
export const FATHATAN = "ً";
export const DAMMATAN = "ٌ";
export const KASRATAN = "ٍ";
export const DAGGER_ALIF = "ٰ";
export const ALIF_WASLA = "ٱ";
export const TATWEEL = "ـ";

// Vowel marks, Quranic annotation marks, dagger alif and tatweel.
const MARKS = /[ً-ٰٟۖ-ۭـ]/g;

/** Is this character an Arabic base letter (hamza through ya, plus alif wasla)? */
export function isLetter(ch: string): boolean {
  return (ch >= "ء" && ch <= "ي") || ch === ALIF_WASLA;
}

/** Is this character a mark that attaches to the previous letter? */
export function isMark(ch: string): boolean {
  return (ch >= "ً" && ch <= "ٟ") || ch === DAGGER_ALIF || (ch >= "ۖ" && ch <= "ۭ");
}

/** Remove every vowel mark, Quranic mark, dagger alif and tatweel. */
export function stripMarks(s: string): string {
  return s.replace(MARKS, "");
}

/**
 * The letters of a text, for the "letters locked" rule: marks removed, alif wasla
 * written as plain alif, whitespace collapsed. Hamza forms stay distinct, so
 * changing أ to ا counts as changing a letter.
 */
export function lettersKey(s: string): string {
  return stripMarks(s)
    .replace(/ٱ/g, "ا")
    .replace(/[^ء-ي\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * A looser key for finding quotations in digitized books: also unifies alif forms,
 * alif maqsura with ya, and ta marbuta with ha, since digitized texts vary there.
 */
export function matchKey(s: string): string {
  return stripMarks(s)
    .replace(/[آأإٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^ء-ي\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function wordCount(s: string): number {
  const t = s.trim();
  return t ? t.split(/\s+/).length : 0;
}

/** Levenshtein distance, used for near matches caused by typos in digitized texts. */
export function editDistance(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array<number>(n + 1);
  let cur = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[n];
}
