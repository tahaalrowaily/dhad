// Prints catalogued as Arabic and another language (an Arabic text with a French introduction, or a French book with
// Arabic words) up to the public-domain year: three samples of archive.org's OCR text, at a sixth, a half and five
// sixths of the way in, and the share of the letters that is Arabic in each → data/scans/mixed.json. scan-select.ts
// takes a print whose three samples are all Arabic for the most part (MOSTLY_ARABIC). Read-only on archive.org.
//   node tools/scan-mixed.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { sampleVerdict } from "./scan-lang.ts";
import { PD_YEAR } from "./scan-harvest.ts";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" }, OUT = "data/scans/mixed.json";
export const MOSTLY_ARABIC = 0.75;
export interface Mixed { ar: number[]; persian?: boolean }
/** All of the book is Arabic for the most part: every sample, and none reads Persian, Ottoman Turkish or Urdu. */
export const mostlyArabic = (m: Mixed | null | undefined) => !!m && m.ar.length === 3 && !m.persian && m.ar.every((x) => x >= MOSTLY_ARABIC);

async function measure(id: string): Promise<Mixed | null> {
  for (let i = 0; i < 4; i++) {
    try {
      const files = await (await fetch(`https://archive.org/metadata/${id}/files`, { headers: UA, signal: AbortSignal.timeout(20_000) })).json();
      const f = (files?.result ?? []).find((x: any) => String(x.name).endsWith("_djvu.txt"));
      if (!f) return null;
      const size = Number(f.size) || 0, out: Mixed = { ar: [] };
      for (const at of [1 / 6, 1 / 2, 5 / 6]) {
        const from = Math.floor(size * at);
        const r = await fetch(`https://archive.org/download/${id}/${encodeURIComponent(f.name)}`, { headers: { ...UA, range: `bytes=${from}-${from + 24000}` }, signal: AbortSignal.timeout(30_000) });
        if (!r.ok) throw new Error(String(r.status));
        const v = sampleVerdict(new TextDecoder().decode(new Uint8Array(await r.arrayBuffer())).slice(1));
        out.ar.push(Math.round((v.ar / Math.max(1, v.ar + v.lat)) * 100) / 100);
        if (v.foreign > 0.02 || (v.special > 0.02 && v.foreign > 0.005)) out.persian = true;
      }
      return out;
    } catch { /* retry */ }
    await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
  }
  return null;
}

if (import.meta.main) {
  const done: Record<string, Mixed | null> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")).books : {};
  const ids: string[] = JSON.parse(readFileSync("data/scans/left-out.json", "utf8")).books
    .filter((b: any) => (/not wholly Arabic$/.test(b.reason) || /^its OCR reads Latin letters/.test(b.reason)) && Number(b.year) <= PD_YEAR && !done[b.id]).map((b: any) => b.id);
  console.error(`${ids.length} books to sample`);
  const save = () => writeFileSync(OUT, JSON.stringify({ about: "Prints catalogued as Arabic and another language: the share of Arabic letters in three samples of archive.org's OCR text (tools/scan-mixed.ts); null when the book has no OCR text.", books: done }).replace(/,"(?=[^"]+":(\{|null))/g, ',\n"') + "\n");
  for (let i = 0; i < ids.length; i += 8) { await Promise.all(ids.slice(i, i + 8).map(async (id) => { done[id] = await measure(id); })); if (i % 40 === 0) { save(); console.error(`${i} of ${ids.length}`); } }
  save();
  console.log(Object.values(done).filter((m) => mostlyArabic(m)).length, "mostly Arabic of", Object.keys(done).length);
}
