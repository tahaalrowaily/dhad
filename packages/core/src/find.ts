// The words a title and its author are found by, in Arabic or in Latin letters: marks and accents gone, the forms of
// alif, ya and ta marbuta made one, and an Arabic word with «ال» kept without it as well, so «قاهرة» finds «القاهرة».
import { matchKey } from "./normalize.ts";

const STOP = new Set("the of and in to for a an or on at by with from as le la les de du des et un une der die das und von il lo gli di da el los las y في من على الى عن مع او ثم".split(" ").map((w) => matchKey(w) || w));
const fold = (s: string) => s.normalize("NFKD").replace(/\p{M}+/gu, "").toLowerCase().replace(/[’'ʻʿʾ`]/g, "").replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/ß/g, "ss").replace(/ø/g, "o").replace(/ł/g, "l");

/** The words of a text as they are searched, each once. */
export function findWords(text: string): string[] {
  const out = new Set<string>();
  for (const raw of text.replace(/[ً-ٰٟـ]/g, "").split(/[^\p{L}\p{M}\p{N}'’ʻʿʾ`]+/u)) {
    if (!raw) continue;
    const ar = matchKey(raw);
    if (ar) { if (STOP.has(ar)) continue; out.add(ar); if (ar.startsWith("ال") && ar.length > 4) out.add(ar.slice(2)); continue; }
    // «L'Égypte», «dell'arte»: the article goes.
    const w = fold(raw.replace(/^(?:l|d|j|n|s|c|m|t|qu|dell|dall|nell|sull|all|un|quell)['’](?=\p{L}{2})/iu, ""));
    // A language written without spaces is found by its pairs of characters.
    if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(w)) { const c = [...w]; if (c.length === 1) out.add(w); for (let i = 0; i + 1 < c.length; i++) out.add(c[i] + c[i + 1]); continue; }
    if (w && !STOP.has(w)) out.add(w);
  }
  return [...out];
}
/** What someone typed: each word is the beginning of a word of the title or the author. The longest comes first. */
export const askWords = (q: string): string[] => [...new Set(findWords(q).filter((w, _, all) => !all.some((x) => x === "ال" + w)).map((w) => (w.startsWith("ال") && w.length > 4 ? w.slice(2) : w)))].sort((a, b) => b.length - a.length).slice(0, 6);
