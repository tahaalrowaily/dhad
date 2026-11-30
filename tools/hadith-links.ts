// The same hadith across the collections (تخريج): two narrations in different books are linked when most of the
// shorter one's text (matn) is found, run by run, in the other. Only the words are compared, after vowels and
// letter shapes are folded; nothing is judged. Runs that many hadiths share («قال رسول الله صلى الله عليه وسلم»)
// say nothing about which hadith it is, so they are left out of the count.
// Writes data/hadith/links.json: for each narration, the narrations of other books with the same text.
//   node tools/hadith-links.ts
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { matchKey } from "../packages/core/src/index.ts";

const N = 2;            // words in a run: pairs, so one changed word breaks two runs, not four
const COMMON = 40;      // a run in more than COMMON * 50 hadiths is not looked at
const MIN_WORDS = 8;    // a text shorter than this («مثله», «بنحوه») is not compared
const SAME = 0.85, NEAR = 0.6;

/** A word without the article and the attached و ف ب ل, and without ات / ة: «بالنيات» and «بالنية» meet. */
export function stem(w: string): string {
  let s = w;
  for (const p of ["وبال", "فبال", "وال", "فال", "بال", "كال", "لل", "ال", "و", "ف", "ب", "ل"]) if (s.startsWith(p) && s.length - p.length >= 3) { s = s.slice(p.length); break; }
  for (const x of ["ات", "ه", "ة"]) if (s.endsWith(x) && s.length - x.length >= 3) { s = s.slice(0, -x.length); break; }
  return s;
}

export function runsOf(text: string): string[] {
  const w = matchKey(text.replace(/@Q[BE]@/g, " ")).split(" ").filter(Boolean).map(stem);
  const out = new Set<string>();
  for (let i = 0; i + N <= w.length; i++) out.add(w.slice(i, i + N).join(" "));
  return [...out];
}

export interface Link { id: string; score: number; label: "same" | "near" }

export function linkHadiths(items: { id: string; col: string; matn: string }[]): Map<string, Link[]> {
  const runs = items.map((h) => (matchKey(h.matn).split(" ").filter(Boolean).length >= MIN_WORDS ? runsOf(h.matn) : []));
  const index = new Map<string, number[]>();
  runs.forEach((rs, i) => { for (const r of rs) { const l = index.get(r); if (l) l.push(i); else index.set(r, [i]); } });
  // Each run weighs by how rare it is: a formula found in thousands of hadiths weighs almost nothing, the words of
  // a famous hadith found in sixty narrations still weigh. A run in more than COMMON * 50 hadiths is not looked at.
  const total = items.length, weight = (r: string) => Math.log(total / (index.get(r)?.length ?? total));
  const sizes = runs.map((rs) => rs.reduce((s, r) => s + weight(r), 0));
  const links = new Map<string, Link[]>();
  for (let i = 0; i < items.length; i++) {
    if (sizes[i] < 20) continue;
    const shared = new Map<number, number>(), count = new Map<number, number>();
    for (const r of runs[i]) {
      const l = index.get(r)!;
      if (l.length > COMMON * 50) continue;
      const w = weight(r);
      for (const j of l) if (j > i && items[j].col !== items[i].col) { shared.set(j, (shared.get(j) ?? 0) + w); count.set(j, (count.get(j) ?? 0) + 1); }
    }
    for (const [j, wsum] of shared) {
      const n = count.get(j)!, score = wsum / Math.min(sizes[i], sizes[j]);
      if (n < 4 || sizes[j] < 20 || score < NEAR) continue;
      const label = score >= SAME ? "same" : "near";
      const s = Math.round(score * 100) / 100;
      (links.get(items[i].id) ?? links.set(items[i].id, []).get(items[i].id)!).push({ id: items[j].id, score: s, label });
      (links.get(items[j].id) ?? links.set(items[j].id, []).get(items[j].id)!).push({ id: items[i].id, score: s, label });
    }
  }
  for (const l of links.values()) l.sort((a, b) => b.score - a.score);
  return links;
}

if (import.meta.main) {
  const items: { id: string; col: string; matn: string }[] = [];
  for (const f of readdirSync("data/hadith").filter((f) => f.endsWith(".json") && f !== "links.json")) {
    const d = JSON.parse(readFileSync(`data/hadith/${f}`, "utf8"));
    for (const h of d.hadiths) items.push({ id: h.id, col: d.collection, matn: h.matn });
  }
  const links = linkHadiths(items);
  const pairs = [...links.values()].reduce((n, l) => n + l.length, 0) / 2;
  writeFileSync("data/hadith/links.json", JSON.stringify({ about: "The same hadith in other collections, by the words of its text (tools/hadith-links.ts); same = 80% or more of the shorter text's word runs, near = 50% or more. Nothing is judged.", links: Object.fromEntries(links) }) + "\n");
  console.error(`${items.length} narrations; ${links.size} linked to another collection, ${pairs} links (${[...links.values()].flat().filter((l) => l.label === "same").length / 2} the same text)`);
}
