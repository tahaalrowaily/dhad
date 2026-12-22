// Prosodic writing (الكتابة العروضية): turns one fully vowelled hemistich into a string
// of moving (1) and still (0) letters, the input the meter matcher works on.
//
// The submission format asks agents for fully marked text so the result is deterministic:
// every consonant carries a vowel, tanween or sukun; long vowels are unmarked ا و ي ى after
// the matching vowel; hamzat al-wasl may be written ٱ or as a bare alif at word start.
// These rules are the project's first draft and need a one-time review by a prosody expert.

import {
  isLetter, isMark, FATHA, DAMMA, KASRA, SUKUN, SHADDA, FATHATAN, DAMMATAN, KASRATAN,
  DAGGER_ALIF, ALIF_WASLA,
} from "./normalize.ts";

const ALIF = "ا";
const ALIF_MADDA = "آ";
const ALIF_MAQSURA = "ى";
const WAW = "و";
const YA = "ي";
const LAM = "ل";

export interface Cluster {
  ch: string;          // base letter
  marks: string;       // marks attached to it
  wordStart: boolean;
  wordEnd: boolean;
  pos: number;         // index of the letter in the input, for error messages
}

type Kind = "v" | "c" | "l" | "n"; // moving letter, still consonant, long vowel, the still nun of tanween

export interface ScanError { pos: number; letter: string; message: string }
export interface ScanResult { units: string; errors: ScanError[] }
/** Licences the scan may apply (tried by the checker only when the plain scan fits no meter). */
export interface ScanOptions {
  /** نقل حركة الهمزة: the word-opening hamzas (in order) whose vowel moves to the still letter before them. */
  naql?: (k: number) => boolean;
  /** «أنا» read short (أَنَ), its alif only written, as the poets use it before a moving letter. */
  ana?: boolean;
}

/** The written-only alif of «أنا» (also «وأنا»، «فأنا»): the word's last letter, after أ ن. */
function anaAlif(cs: Cluster[], i: number) {
  const c = cs[i];
  if (c.ch !== ALIF || !c.wordEnd || c.wordStart || i < 2 || cs[i - 1].ch !== "ن" || cs[i - 2].ch !== "أ") return false;
  return cs[i - 2].wordStart || (i >= 3 && cs[i - 3].wordStart && !cs[i - 2].wordStart && "وف".includes(cs[i - 3].ch));
}

/** The waw of «أولي، أولو، أولئك، أولاء، أولات» is written only: the word is read «أُلِي» (also after a one-letter prefix). */
function oluWaw(cs: Cluster[], i: number) {
  const hamza = cs[i - 1], lam = cs[i + 1], after = cs[i + 2];
  if (!hamza || hamza.ch !== "أ" || vowelOf(hamza) !== "u" || !lam || lam.ch !== LAM || lam.wordStart || lam.marks.includes(SHADDA) || !after || after.wordStart) return false;
  if (!(hamza.wordStart || (i >= 2 && cs[i - 2].wordStart && "وفبلكي".includes(cs[i - 2].ch)))) return false;
  const v = vowelOf(lam);
  if (v === "i") return after.ch === YA && after.wordEnd && after.marks === "";
  if (v === "u") return after.ch === WAW && after.wordEnd;
  return v === "a" && (after.ch === "ئ" || (after.ch === ALIF && !!cs[i + 3] && !cs[i + 3].wordStart && "ءئت".includes(cs[i + 3].ch)));
}

/**
 * After و ف ب ك an alif and lam open the article («وَالدَّارُ») unless the lam has its own short vowel: «وَالِدٌ»،
 * «بَالِغٌ» are one word. A lam with a kasra before another wasl is still the article («وَالِٱسْمُ»).
 */
const articleLam = (lam: Cluster, after: Cluster | undefined) =>
  vowelOf(lam) === null || lam.marks.includes(SHADDA) || (vowelOf(lam) === "i" && (after?.ch === ALIF || after?.ch === ALIF_WASLA));

export function clusters(text: string): Cluster[] {
  const out: Cluster[] = [];
  let boundary = true;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (isLetter(ch)) {
      if (out.length && boundary) out[out.length - 1].wordEnd = true;
      out.push({ ch, marks: "", wordStart: boundary, wordEnd: false, pos: i });
      boundary = false;
    } else if (isMark(ch)) {
      if (out.length && !boundary) out[out.length - 1].marks += ch;
    } else {
      boundary = true; // spaces, punctuation and anything else end a word
    }
  }
  if (out.length) out[out.length - 1].wordEnd = true;
  return out;
}

export function vowelOf(c: Cluster | undefined): "a" | "u" | "i" | null {
  if (!c) return null;
  if (c.marks.includes(FATHA) || c.marks.includes(DAGGER_ALIF)) return "a";
  if (c.marks.includes(DAMMA)) return "u";
  if (c.marks.includes(KASRA)) return "i";
  return null;
}

function hasTanween(c: Cluster): boolean {
  return c.marks.includes(FATHATAN) || c.marks.includes(DAMMATAN) || c.marks.includes(KASRATAN);
}

/** Scan one hemistich (صدر or عجز). */
export function scanHemistich(text: string, opts: ScanOptions = {}): ScanResult {
  const cs = clusters(text);
  const units: string[] = [];
  const kinds: Kind[] = [];
  const errors: ScanError[] = [];
  let afterWasl = false; // a dropped hamzat al-wasl just before this point
  let waslAt = -1;       // index of the last hamzat al-wasl cluster

  const push = (u: "0" | "1", kind: Kind) => {
    // Two still letters meeting across a dropped wasl: the long vowel before it is shortened
    // (التقاء الساكنين), as in «في البيت» read «فِلْبَيْت».
    if (afterWasl && u === "0" && units.length && units[units.length - 1] === "0" && kinds[kinds.length - 1] === "l") {
      units.pop(); kinds.pop();
    }
    // The nun of tanween before a dropped wasl takes a kasra: «عَلِيًّا ٱبْنِي» is read «عَلِيًّنِ ٱبْنِي».
    else if (afterWasl && u === "0" && units.length && units[units.length - 1] === "0" && kinds[kinds.length - 1] === "n") {
      units[units.length - 1] = "1"; kinds[kinds.length - 1] = "v";
    }
    afterWasl = false;
    units.push(u); kinds.push(kind);
  };
  const err = (c: Cluster, message: string) => errors.push({ pos: c.pos, letter: c.ch, message });
  let hamzas = 0; // word-opening hamzas after a still letter, counted for opts.naql

  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    const prev = i > 0 ? cs[i - 1] : undefined;
    const next = i + 1 < cs.length ? cs[i + 1] : undefined;
    const bare = c.marks === "";

    // Hamzat al-wasl: ٱ, or a bare alif opening a word before lam (the article).
    // The article may follow a one-letter prefix in the same word: وال، فال، بال، كال.
    const opensWord = c.wordStart || (prev !== undefined && prev.wordStart && "وفبك".includes(prev.ch));
    const isWasl = c.ch === ALIF_WASLA || (c.ch === ALIF && bare && opensWord && next?.ch === LAM && !next.wordStart && (c.wordStart || articleLam(next, cs[i + 2])));
    if (isWasl) {
      waslAt = i;
      if (i === 0) push("1", "v"); // at the opening of a hemistich it is pronounced
      else afterWasl = true;       // mid-verse it is dropped
      continue;
    }

    // The lam of the article, right after a wasl.
    if (c.ch === LAM && waslAt === i - 1 && !c.wordStart) {
      if (next && next.marks.includes(SHADDA) && !c.marks.includes(FATHA) && !c.marks.includes(KASRA) && !c.marks.includes(DAMMA)) {
        continue; // sun letter: the lam is assimilated and not counted
      }
      if (bare || c.marks.includes(SUKUN)) { push("0", "c"); continue; }
    }

    // The article after the preposition لِ, whose alif is dropped in writing (لِلشَّاكِرِينَ، وَلِلدَّارِ):
    // before a sun letter its lam is assimilated just as after a wasl, and is not counted.
    if (c.ch === LAM && !c.wordStart && prev?.ch === LAM && prev.marks.includes(KASRA)
        && (prev.wordStart || (i >= 2 && cs[i - 2].wordStart && "وف".includes(cs[i - 2].ch)))
        && (bare || c.marks === SUKUN)
        && next && next.marks.includes(SHADDA) && vowelOf(next) !== null) {
      continue;
    }

    if (c.ch === ALIF_MADDA) { push("1", "v"); push("0", "l"); continue; }

    // Unmarked alif or alif maqsura: a long vowel after fatha, silent otherwise
    // (the alif after tanween fath or after the plural waw).
    if ((c.ch === ALIF || c.ch === ALIF_MAQSURA) && (bare || c.marks === SUKUN)) {
      if (opts.ana && anaAlif(cs, i)) continue;
      // «فِى», «قَوْلِى»: the ya many Egyptian prints write without its dots. («امْرِىءٍ»: there it only carries the hamza.)
      if (c.ch === ALIF_MAQSURA && c.wordEnd && bare && prev && !c.wordStart && vowelOf(prev) === "i" && !hasTanween(prev)) { push("0", "l"); continue; }
      if (prev && !c.wordStart && vowelOf(prev) === "a" && !hasTanween(prev) && !prev.marks.includes(SUKUN)) push("0", "l");
      else if (c.wordStart) err(c, "alif opening a word needs a hamza (أ إ) or a wasla (ٱ)");
      // else silent
      continue;
    }

    // The silent waw of «عمرو», after its tanween: «لِعَمْرٍو».
    if (c.ch === WAW && bare && c.wordEnd && !c.wordStart && prev && hasTanween(prev)) continue;

    // Unmarked waw or ya: a long vowel after the matching short vowel.
    if ((c.ch === WAW || c.ch === YA) && bare) {
      if (c.ch === WAW && oluWaw(cs, i)) continue;
      const v = vowelOf(prev);
      if (prev && !c.wordStart && ((c.ch === WAW && v === "u") || (c.ch === YA && v === "i")) && !hasTanween(prev)) {
        push("0", "l");
        continue;
      }
      // A final ya after fatha is the alif maqsura printed with its dots, as many editions print it («الثأي» for «الثأى»).
      if (c.ch === YA && prev && !c.wordStart && c.wordEnd && v === "a" && !hasTanween(prev)) { push("0", "l"); continue; }
      if (c.wordEnd && i === cs.length - 1) { push("0", "c"); continue; }
      err(c, "unmarked letter: add a vowel or a sukun");
      continue;
    }

    // نقل حركة الهمزة: a word-opening hamza after a still letter may drop, giving its vowel to that letter
    // («نَفْيًا أَوْ» read «نَفْيَنَوْ»), as the Alfiyya is recited.
    if ((c.ch === "أ" || c.ch === "إ") && c.wordStart && vowelOf(c) !== null && !c.marks.includes(SHADDA) && !hasTanween(c)
        && units.length && units[units.length - 1] === "0" && (kinds[kinds.length - 1] === "c" || kinds[kinds.length - 1] === "n")) {
      if (opts.naql?.(hamzas++)) { units[units.length - 1] = "1"; kinds[kinds.length - 1] = "v"; continue; }
    }

    // Any other consonant.
    const shadda = c.marks.includes(SHADDA);
    const vowel = vowelOf(c) !== null;
    const tanween = hasTanween(c);
    if (shadda) push("0", "c"); // the first, still half of a doubled letter
    if (vowel || tanween) {
      push("1", "v");
      if (tanween) push("0", "n"); // tanween is a still nun
      if (c.marks.includes(DAGGER_ALIF)) push("0", "l");
      // صلة: a small waw or small ya after a pronoun ha (هُۥ هِۦ) marks it sung long.
      else if (c.marks.includes("ۥ") || c.marks.includes("ۦ")) push("0", "l");
    } else if (c.marks.includes(SUKUN)) {
      if (shadda) { if (i !== cs.length - 1) err(c, "shadda needs a vowel"); } // a half that stops on a doubled letter («عَدّْ»): one still letter
      else {
        // A word opening on a still letter has lost its wasl in writing: «بن» between two names
        // (عَمْرُو بْنُ مَرْثَدِ), read like «ٱبْن», so a long vowel before it is shortened.
        if (c.wordStart && units.length) afterWasl = true;
        push("0", "c");
      }
    } else if (shadda) {
      if (i !== cs.length - 1) err(c, "shadda needs a vowel");
    } else if (i === cs.length - 1) {
      push("0", "c"); // the last letter of a hemistich may be left unmarked: it is still
    } else {
      err(c, "unmarked letter: add a vowel or a sukun");
    }
  }

  // إشباع: a hemistich never ends on a moving letter; its last vowel is lengthened.
  if (units.length && units[units.length - 1] === "1") { units.push("0"); kinds.push("l"); }
  return { units: units.join(""), errors };
}
