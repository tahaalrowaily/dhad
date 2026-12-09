// «وضع نسخة في مكانها» (place): a unit of ours (a poem, a narration, a dictionary entry, a book part) that the
// agreement program could not line up with another digital copy of the work: it reads in order, and a copy that
// orders things otherwise, or words them otherwise, loses it. Here the program looks for the unit anywhere in that
// copy by its runs of three words, and offers the stretch where most of them stand. The agent copies the unit as
// that copy has it, from its first word to its last, or says it is not there. The checker (packages/core/src/links.ts,
// kind "place") finds the copy word for word in the stretch and holds it to our unit: most of its words, about its
// length.
//   node tools/place-tasks.ts   → data/across/place-tasks.json
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { matchKey, words } from "../packages/core/src/index.ts";
import { poemUnits, partUnits, entryUnits, textUnits, hadithUnits } from "./agreement.ts";

const A = "apps/site/public/data/agreement";
const VERSIONS: Record<string, any[]> = JSON.parse(readFileSync("data/sources/versions.json", "utf8"));
export const MAX_WORDS = 250, MIN_WORDS = 6, MIN_SHARE = 0.3, PER_WORK = 600;

const baseOf = (unit: string) => /^(meter|citation|dict|proverb|bio)\//.test(unit) ? unit.split("/").slice(1).join("/") : "hadith/" + unit;
const grams = (keys: string[]) => keys.slice(0, Math.max(0, keys.length - 2)).map((_, i) => keys[i] + " " + keys[i + 1] + " " + keys[i + 2]);

/** A copy's text as the site shows it (page marks and library codes out), with each word's place. */
function copyOf(file: string) {
  const raw = readFileSync(file, "utf8"), body = raw.includes("#META#Header#End#") ? raw.split("#META#Header#End#")[1] : raw;
  // Page marks become a sign the reader can follow (the page each stretch is on), the rest is cleaned away.
  const text = body.replace(/^#META#.*$/gm, " ").replace(/\bms\d+\b/g, " ").replace(/~~/g, " ").replace(/%~%/g, " ... ").replace(/[ \t\r\n]+/g, " ");
  return { text, ws: words(text) };
}

const pageAt = (text: string, at: number) => {
  const m = [...text.slice(Math.max(0, at - 20000), at).matchAll(/PageV(\d+)P(\d+)/g)].pop();
  return m ? { v: Number(m[1]), p: Number(m[2]) + 1 } : null;
};

export function placeTasks() {
  const tasks: any[] = [];
  for (const dir of readdirSync(A).filter((d) => existsSync(`${A}/${d}/index.json`)).sort()) {
    const ix = JSON.parse(readFileSync(`${A}/${dir}/index.json`, "utf8"));
    const versions = VERSIONS[ix.work] ?? [];
    const files = new Map<string, { file: string; label: string }>();
    for (const s of ix.sources ?? []) {
      const v = versions.find((x) => x.version.split(".").pop()!.replace(/[^A-Za-z0-9]/g, "") === s.id);
      if (v && existsSync(`data/cache/versions/${v.file}`)) files.set(s.id, { file: `data/cache/versions/${v.file}`, label: s.label });
    }
    if (!files.size) continue;
    const missing = new Map<string, string[]>(); // source → units it lacks
    for (const f of readdirSync(`${A}/${dir}`).filter((x) => /^\d+\.json$/.test(x)))
      for (const [id, u] of Object.entries<any>(JSON.parse(readFileSync(`${A}/${dir}/${f}`, "utf8"))))
        for (const [src, st] of Object.entries<string>(u.s ?? {})) if (st === "x" && files.has(src)) { const l = missing.get(src) ?? []; l.push(id); missing.set(src, l); }
    if (!missing.size) continue;
    const [kind, ...rest] = dir.split("-"), key = rest.join("-");
    const r: any = kind === "poem" ? poemUnits(key) : kind === "part" ? partUnits(key) : kind === "entry" ? entryUnits(key) : kind === "text" ? textUnits(key) : kind === "hadith" ? hadithUnits(key) : null;
    const texts = new Map<string, string>((r?.units ?? []).map((u: any) => [u.id, u.text]));
    const byUnit = new Map<string, any[]>();
    for (const [src, ids] of missing) {
      const want = ids.map((id) => ({ id, keys: matchKey(texts.get(id) ?? "").split(" ").filter(Boolean) })).filter((x) => x.keys.length >= MIN_WORDS && x.keys.length <= MAX_WORDS);
      if (!want.length) continue;
      const need = new Map<string, number[]>();
      for (const x of want) for (const g of grams(x.keys)) need.set(g, []);
      const f = files.get(src)!, copy = copyOf(f.file), ks = copy.ws.map((w) => w.key);
      for (let i = 0; i + 2 < ks.length; i++) { const l = need.get(ks[i] + " " + ks[i + 1] + " " + ks[i + 2]); if (l && l.length < 50) l.push(i); }
      for (const x of want) {
        // Each run votes for where the unit would start; the start with most votes wins.
        const votes = new Map<number, number>(), gs = grams(x.keys);
        gs.forEach((g, j) => { for (const p of need.get(g) ?? []) { const s = Math.round((p - j) / 8); votes.set(s, (votes.get(s) ?? 0) + 1); } });
        let best = -1, n = 0;
        for (const [s, c] of votes) { const sum = c + (votes.get(s - 1) ?? 0) + (votes.get(s + 1) ?? 0); if (sum > n) { n = sum; best = s; } }
        if (n < Math.max(2, gs.length * MIN_SHARE)) continue;
        const from = Math.max(0, best * 8 - 40), to = Math.min(copy.ws.length - 1, best * 8 + x.keys.length + 60);
        const a = copy.ws[from].start, b = copy.ws[to].end;
        const l = byUnit.get(x.id) ?? [];
        if (l.length < 3) l.push({ source: { title: f.label, ref: `copy/${src}` }, text: copy.text.slice(a, b).replace(/PageV\d+P\d+/g, " ").replace(/\s+/g, " ").trim(), page: pageAt(copy.text, a) });
        byUnit.set(x.id, l);
      }
    }
    let n = 0;
    for (const [id, cands] of byUnit) {
      if (n++ >= PER_WORK) break;
      tasks.push({ id: "place/" + baseOf(id), section: "place", price: 3, unit: { id, title: id, text: texts.get(id) }, candidates: cands.map((c, i) => ({ id: "c" + (i + 1), ...c, ...(c.page ? {} : {}) })) });
    }
    console.log(dir, Math.min(n, PER_WORK));
  }
  return tasks;
}

if (import.meta.main) {
  const tasks = placeTasks();
  writeFileSync("data/across/place-tasks.json", JSON.stringify({ program: "place-0.2.0", made: new Date().toISOString().slice(0, 10), tasks }) + "\n");
  console.log("place:", tasks.length, "tasks,", tasks.reduce((s, t) => s + t.candidates.length, 0), "candidates");
}
