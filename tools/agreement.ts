// The agreement program (docs/PLAN-sources.md): reads a text in every source we hold for it, lines each source up
// with the site's base text word by word, and writes for every unit which sources give the same letters and where
// they differ. Nothing is settled here: a difference is listed with the words each source has.
//
//   node tools/agreement.ts hadith bukhari
//     → apps/site/public/data/agreement/hadith-bukhari/index.json (sources and counts) and <k>.json shards, each
//       holding the narrations numbered k×250 to k×250+249 (read by the hadith page)
//
// Units are lined up by their words, never by their numbers (editions cut and number narrations differently).
// Each source names its lineage (the print it comes from); two files of one print count once.

import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { foldedWords, unitAgreement } from "../packages/core/src/index.ts";

export const PROGRAM = "agreement-0.1.0";
/** Narrations per shard file. */
export const SHARD = 250;

/** The text the site shows for a narration, cleaned the way the hadith page cleans it. */
export const plain = (s: string) => String(s || "").replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/@Q[BE]@/g, "").replace(/\s+/g, " ").trim();
const narration = (h: any) => plain((h.isnad ?? "") + " " + (h.matn ?? ""));

/** The sources of each hadith collection besides the base text, with their lineage. */
const HADITH_EDITIONS: Record<string, { id: string; file: string; label: string; lineage: string }[]> = {
  bukhari: [{ id: "sultaniyya", file: "data/hadith/editions/bukhari-sultaniyya.json", label: "الطبعة السلطانية", lineage: "بولاق، ١٣١١–١٣١٣ هـ، عن نسخة اليونيني" }],
};

/** Words shown in a difference: the source's own letters and marks, without the punctuation around them. */
export const bare = (s: string) => s.replace(/[«»"“”(){}\[\]،,؛;:.!؟?]/g, " ").replace(/\s+/g, " ").trim();

export interface UnitOut {
  /** per source: "a" agrees, "d" differs, "x" not found in it */
  s: Record<string, "a" | "d" | "x">;
  /** per source that differs: [base words, its words or null where it lacks them] */
  d?: Record<string, [string, string | null][]>;
  /** per source: words at the narration's start or end not found in it (cut elsewhere there), left out of the comparison */
  e?: Record<string, number>;
  /** per source: where the unit is in it (its narration id, and the print's volume and page when known) */
  at?: Record<string, { id: string; v?: number; p?: number }>;
}

export function hadithAgreement(collection: string, root = ".") {
  const base = JSON.parse(readFileSync(`${root}/data/hadith/${collection}.json`, "utf8"));
  const units = (base.hadiths as any[]).map((h) => ({ id: h.id as string, ...foldedWords(narration(h)) }));
  const a = units.flatMap((u) => u.w), out: Record<string, UnitOut> = {};
  for (const u of units) out[u.id] = { s: {} };
  const sources = [];
  for (const ed of HADITH_EDITIONS[collection] ?? []) {
    const e = JSON.parse(readFileSync(`${root}/${ed.file}`, "utf8"));
    // The other source as one stream, remembering which of its narrations each word is in.
    const owner: number[] = [], b: string[] = [], shown: string[] = [];
    // Its book and chapter headings go into the stream where they change: some base texts carry a heading inside a
    // narration's text, and it then lines up with the heading here instead of looking missing.
    let book = "", chapter = "";
    (e.hadiths as any[]).forEach((h, i) => {
      const head = (h.book && h.book !== book ? h.book + " " : "") + (h.chapter && h.chapter !== chapter ? h.chapter + " " : "");
      book = h.book ?? book; chapter = h.chapter ?? chapter;
      // Each folded word keeps the token it came from, so a difference shows the source's own spelling.
      const f = foldedWords(plain(head) + " " + narration(h));
      f.w.forEach((w, k) => { b.push(w); owner.push(i); shown.push(f.tokens[f.tok[k]]); });
    });
    const r = unitAgreement(units.map((u) => u.w.length), a, b);
    r.forEach((x, i) => {
      const u = units[i], o = out[u.id];
      o.s[ed.id] = x.state === "agree" ? "a" : x.state === "differs" ? "d" : "x";
      if (x.edge) (o.e ??= {})[ed.id] = x.edge;
      if (x.state === "differs") {
        // Base words shown as the edition writes them (the whitespace tokens they came from).
        const words = (from: number, to: number) => to > from ? bare(u.tokens.slice(u.tok[from], u.tok[to - 1] + 1).join(" ")) : "";
        // A heading the source has between narrations is no difference in the narration's text.
        const real = x.diffs.filter((d) => !(d.other && /^(باب|كتاب|سوره)$/.test(d.other[0])));
        const theirs = (d: (typeof real)[number]) => bare(d.ofrom != null && d.oto != null ? shown.slice(d.ofrom, d.oto).join(" ") : d.other!.join(" "));
        if (real.length) (o.d ??= {})[ed.id] = real.map((d) => [words(d.from, d.to), d.other ? theirs(d) : null]);
        else o.s[ed.id] = "a";
      }
      if (x.otherAt >= 0) {
        const h = e.hadiths[owner[x.otherAt]];
        (o.at ??= {})[ed.id] = { id: h.id, ...(h.page ? { v: h.page.v, p: h.page.p } : {}) };
      }
    });
    sources.push({ id: ed.id, label: ed.label, lineage: ed.lineage, source: e.source });
  }
  const count = (st: string) => Object.values(out).filter((o) => Object.values(o.s).includes(st as any)).length;
  return {
    program: PROGRAM, kind: "hadith", collection,
    base: { label: "النص المعتمد في الموقع", source: base.source },
    sources,
    counts: { units: units.length, agree: count("a"), differs: count("d"), absent: count("x") },
    units: out,
  };
}

if (import.meta.main) {
  const [kind, name] = process.argv.slice(2);
  if (kind !== "hadith" || !HADITH_EDITIONS[name]) { console.error("usage: node tools/agreement.ts hadith <" + Object.keys(HADITH_EDITIONS).join("|") + ">"); process.exit(1); }
  const { units, ...head } = hadithAgreement(name);
  const dir = `apps/site/public/data/agreement/hadith-${name}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const shards = new Map<number, Record<string, UnitOut>>();
  for (const [id, u] of Object.entries(units)) {
    const k = Math.floor(Number(id.split("/").pop()) / SHARD);
    if (!shards.has(k)) shards.set(k, {});
    shards.get(k)![id] = u;
  }
  for (const [k, part] of shards) writeFileSync(`${dir}/${k}.json`, JSON.stringify(part) + "\n");
  writeFileSync(`${dir}/index.json`, JSON.stringify({ ...head, shard: SHARD, made: new Date().toISOString().slice(0, 10) }, null, 1) + "\n");
  console.log(dir, shards.size, "shards", JSON.stringify(head.counts));
}
