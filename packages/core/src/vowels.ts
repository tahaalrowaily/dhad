// Scoring vowel-marking (تشكيل) programs: a program is given hemistichs with no vowels and must give them
// back with vowels, changing no letter. Its output is compared, letter by letter, with vowellings that the
// meter checker accepted.
//
// Conventions (written on the programs page too):
//   - Text is NFC-normalised; alif wasla «ٱ» counts as the letter «ا»; tatweel is dropped.
//   - The marks are fatha, damma, kasra, the three tanwins, shadda, sukun, dagger alif «ٰ» and the small
//     waw and ya «ۥ ۦ». Each letter's marks are compared as a set.
//   - No mark and sukun count the same: vowellers differ on writing sukun over a long-vowel letter.
//   - A line whose letters differ from the input counts every one of its letters as wrong.

const MARKS = /[ً-ْٰۥۦ]/;
const MARKS_G = /[ً-ْٰۥۦ]/g;
const SUKUN = "ْ";
const isLetter = (c: string) => /[ء-يٱ]/.test(c);

/** The bare letters of a line: what a program is given. */
export function stripVowels(s: string): string {
  return s.normalize("NFC").replace(/ـ/g, "").replace(/ٱ/g, "ا").replace(MARKS_G, "").replace(/\s+/g, " ").trim();
}

/** Each letter of a line with its marks, as a sorted string (sukun dropped). Words are split on spaces. */
export function letterMarks(s: string): { marks: string; last: boolean }[][] {
  const t = s.normalize("NFC").replace(/ـ/g, "").replace(/\s+/g, " ").trim();
  return t.split(" ").filter(Boolean).map((w) => {
    const out: { marks: string[] }[] = [];
    for (const c of w) {
      if (MARKS.test(c)) { if (out.length && c !== SUKUN) out[out.length - 1].marks.push(c); }
      else if (isLetter(c)) out.push({ marks: [] });
      // anything else (punctuation, digits) carries no vowels and is not scored
    }
    return out.map((x, i) => ({ marks: [...new Set(x.marks)].sort().join(""), last: i === out.length - 1 }));
  });
}

/** How much of a line carries marks: a reference with few is not a full vowelling and is not used. */
export function markedShare(s: string): number {
  const ws = letterMarks(s).flat();
  return ws.length ? ws.filter((x) => x.marks).length / ws.length : 0;
}

export interface LineScore { letters: number; errors: number; endLetters: number; endErrors: number; words: number; wordErrors: number; mismatch: boolean }

export function scoreLine(reference: string, output: string): LineScore {
  const ref = letterMarks(reference);
  const letters = ref.reduce((a, w) => a + w.length, 0), words = ref.length;
  if (stripVowels(output) !== stripVowels(reference)) {
    return { letters, errors: letters, endLetters: words, endErrors: words, words, wordErrors: words, mismatch: true };
  }
  const out = letterMarks(output);
  let errors = 0, endErrors = 0, wordErrors = 0;
  ref.forEach((w, i) => {
    let wrong = false;
    w.forEach((l, k) => {
      if (l.marks !== out[i][k].marks) { errors++; wrong = true; if (l.last) endErrors++; }
    });
    if (wrong) wordErrors++;
  });
  return { letters, errors, endLetters: words, endErrors, words, wordErrors, mismatch: false };
}

export interface Score {
  lines: number; letters: number; words: number; mismatched: number;
  der: number;        // diacritic error rate: wrong letters / letters
  der_no_end: number; // the same, leaving out each word's last letter (its case ending)
  wer: number;        // words with any wrong mark / words
}

/** The score of a program's output lines against the reference lines (same order and number). */
export function scoreVowelling(references: string[], outputs: string[]): Score {
  let letters = 0, errors = 0, endLetters = 0, endErrors = 0, words = 0, wordErrors = 0, mismatched = 0;
  references.forEach((r, i) => {
    const s = scoreLine(r, outputs[i] ?? "");
    letters += s.letters; errors += s.errors; endLetters += s.endLetters; endErrors += s.endErrors;
    words += s.words; wordErrors += s.wordErrors; if (s.mismatch) mismatched++;
  });
  const rate = (a: number, b: number) => (b ? Math.round((a / b) * 10000) / 10000 : 0);
  return {
    lines: references.length, letters, words, mismatched,
    der: rate(errors, letters), der_no_end: rate(errors - endErrors, letters - endLetters), wer: rate(wordErrors, words),
  };
}

/** A registered program; the vowel-programs Action runs it (tools/vowel-programs.ts). */
export interface Program { id: number; owner: string; name: string; repo: string; commit: string; dir: string; run: string; image: string; registered_at: string }

/** The images a program may run in; the Action pulls these and nothing else. */
export const IMAGES: Record<string, string> = {
  python: "ghcr.io/astral-sh/uv:python3.12-bookworm-slim",
  node: "node:24-bookworm-slim",
};

const REPO = /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/, SHA = /^[0-9a-f]{40}$/, DIR = /^[A-Za-z0-9_.\/-]{1,200}$/;

/** A program record as the Action may use it: every field its shell sees is checked here. */
export function validProgram(p: any): p is Program {
  return !!p && Number.isInteger(p.id) && p.id > 0 && typeof p.dir === "string" && programFieldsProblem(p) === null
    && typeof p.registered_at === "string" && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(p.registered_at);
}

/** The fields a program is registered with, checked the same way by the site and by the Action. */
export function programFieldsProblem(p: any): string | null {
  if (typeof p?.repo !== "string" || !REPO.test(p.repo) || p.repo.includes("..")) return 'repo: give the public GitHub repository as "owner/name"';
  if (typeof p.commit !== "string" || !SHA.test(p.commit)) return "commit: give the full 40-letter commit id (a branch or tag can change)";
  if (typeof (p.dir ?? "") !== "string" || ((p.dir ?? "") !== "" && (!DIR.test(p.dir) || p.dir.startsWith("/") || p.dir.split("/").includes("..")))) return "dir: a folder inside the repository, like src/model";
  if (typeof p.run !== "string" || p.run.length < 1 || p.run.length > 300 || /[\r\n\0]/.test(p.run)) return 'run: one command line, like "python3 vowel.py"';
  if (typeof p.image !== "string" || !(p.image in IMAGES)) return `image: one of ${Object.keys(IMAGES).join(", ")}`;
  return null;
}
