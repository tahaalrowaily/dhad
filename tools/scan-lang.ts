// What language a scanned book is printed in, from a sample of archive.org's own OCR text (…_djvu.txt): a catalogue
// may call a book Arabic when it is a European translation, or Persian, Ottoman Turkish or Urdu in Arabic letters.
// Read for the books tools/scan-select.ts would take (data/cache/scans/would-take.json), 60 KB from a third of the
// way in, and kept in data/scans/lang.json:
//   latin   — most letters are Latin: a European book (or a bilingual one)
//   persian — Arabic letters, but the words of Persian, Ottoman Turkish or Urdu («را», «از», «است», «ایله», «دخی», «ہے»…)
//   arabic  — otherwise
// The site types Arabic text only, so scan-select.ts leaves the first two out. Read-only on archive.org.
//   node tools/scan-lang.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };
const FOREIGN = new Set("را از است اين این ايشان ایشان ميشود می‌شود ميكند كردن كرده شده بود ايله ایله ايچون ایچون دخي دخی اولان اولور ايدر ایدر اولدی ده‌کی ہے ہیں میں کے کی".split(" "));

const COMMON = new Set("في من على الى إلى عن ان أن إن ما لا هو هي التي الذي كان قال ذلك هذا هذه ثم او أو قد وفي ومن وعلى والله الله بن ابن".split(" "));

export function sampleVerdict(text: string): { verdict: "latin" | "persian" | "arabic"; ar: number; lat: number; foreign: number; special: number; common: number } {
  const ar = (text.match(/[ء-يپچژگکی]/g) ?? []).length;
  const lat = (text.match(/[A-Za-zÀ-ɏ]/g) ?? []).length;
  const words = text.split(/[\s،.,:;!?()«»"'\-]+/).filter((w) => /[ء-ۿ]/.test(w));
  const foreign = words.length ? words.filter((w) => FOREIGN.has(w)).length / words.length : 0;
  const special = (text.match(/[پچژگہےٹڈڑ]/g) ?? []).length / Math.max(1, ar);
  // How many of the words are the commonest Arabic words («في», «من», «على»…): a few in every hundred on a well
  // read Arabic page, few on a page in Hebrew or Syriac letters.
  const common = words.length ? words.filter((w) => COMMON.has(w)).length / words.length : 0;
  // Letters alone can mislead (the OCR writes a stray «ی» or «ہ» in Arabic text), so they count only beside Persian or Urdu words.
  // (common is kept for review, not decided by: a Maghribi lithograph's poor OCR scores as low as Hebrew, ~0.01.)
  const verdict = lat > ar ? "latin" : foreign > 0.02 || (special > 0.02 && foreign > 0.005) ? "persian" : "arabic";
  return { verdict, ar, lat, foreign: Math.round(foreign * 1000) / 1000, special: Math.round(special * 1000) / 1000, common: Math.round(common * 1000) / 1000 };
}

async function sample(id: string): Promise<string | null> {
  for (let i = 0; i < 4; i++) {
    try {
      const files = await (await fetch(`https://archive.org/metadata/${id}/files`, { headers: UA, signal: AbortSignal.timeout(20_000) })).json();
      const f = (files?.result ?? []).find((x: any) => String(x.name).endsWith("_djvu.txt"));
      if (!f) return null;
      const size = Number(f.size) || 0, from = Math.floor(size / 3);
      const r = await fetch(`https://archive.org/download/${id}/${encodeURIComponent(f.name)}`, { headers: { ...UA, range: `bytes=${from}-${from + 60000}` }, signal: AbortSignal.timeout(30_000) });
      if (r.ok) return new TextDecoder().decode(new Uint8Array(await r.arrayBuffer())).slice(1);
    } catch { /* retry */ }
    await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
  }
  return null;
}

if (import.meta.main) {
  const out = "data/scans/lang.json";
  const done: Record<string, any> = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")).books : {};
  // --recheck <file of ids>: sample these again (for a measure added later, as `common`).
  const re = process.argv.indexOf("--recheck");
  const ids: string[] = re > 0 ? JSON.parse(readFileSync(process.argv[re + 1], "utf8"))
    : JSON.parse(readFileSync("data/cache/scans/would-take.json", "utf8")).filter((id: string) => !(id in done));
  console.error(`${ids.length} books to sample`);
  const save = () => writeFileSync(out, JSON.stringify({ about: "The language of each scanned book taken, from a 60 KB sample of archive.org's OCR text (tools/scan-lang.ts): latin, persian (Persian, Ottoman Turkish or Urdu in Arabic letters) or arabic; null when the book has no OCR text.", books: done }, null, 0).replace(/,"(?=[^"]+":\{)/g, ',\n"') + "\n");
  for (let i = 0; i < ids.length; i += 8) {
    await Promise.all(ids.slice(i, i + 8).map(async (id) => { const t = await sample(id); done[id] = t === null ? null : sampleVerdict(t); }));
    if (i % 40 === 0) { save(); console.error(`${i} of ${ids.length}`); }
  }
  save();
  const n: Record<string, number> = {};
  for (const id of ids) { const v = done[id]?.verdict ?? "none"; n[v] = (n[v] ?? 0) + 1; }
  console.error(n);
}
