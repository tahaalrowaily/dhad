// The tasks of «البحث عن مصدر» (core source.ts): poems and books that rest on one source, and poems whose sources differ.
//   node tools/export-rows.ts meter D:/Dev/dhad-tasks/meter.jsonl          the poems as the site holds them
//   node tools/source-tasks.ts D:/Dev/dhad-tasks/meter.jsonl <out.jsonl> --books <folder of OpenITI texts> --packs <cache>
//   node tools/task-files.ts <out.jsonl> --release tasks-1 …               into files
// A poem: no other print agrees with it (tools/trust-gap.ts), or its diwan was never compared with one. A book: OpenITI
// has one version of the work (its metadata table). The famous come first in nothing here: the picker is fair.
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { join } from "node:path";
import { gaps } from "./trust-gap.ts";
import { fullTask, parseRef, packName } from "../packages/core/src/texts.ts";
import { SOURCE_PRICE, type SourceTask } from "../packages/core/src/source.ts";

const SITE = "https://dhadproject.org", MAX_LINES = 60, PASSAGES = 12;
/** `n` of a list, evenly spread, the first and the last among them. */
export const spread = <T>(L: T[], n: number): T[] => (L.length <= n ? L : Array.from({ length: n }, (_, i) => L[Math.round((i * (L.length - 1)) / (n - 1))]));

/** A few passages of a book, from all over it: whole runs of 10 to 14 words, no verse of the Quran, no heading, no number. */
export function passages(text: string, n = PASSAGES): string[] {
  const body = (text.includes("#META#Header#End#") ? text.split("#META#Header#End#")[1] : text).replace(/\r/g, "");
  const paras = body.split(/\n(?=#)/).filter((p) => /^# /.test(p) && !/%~%|﴿|﴾|قال تعالى|قال الله|قوله تعالى|عز وجل|@QUR|\[[^\]]*:\s*\d/.test(p))
    .map((p) => p.replace(/^# /, "").replace(/\n~~/g, " ").replace(/PageV\w+|ms\d+|\bPage\S*/g, " ").replace(/[^ء-ي\u064b-\u0652\u0670\s،.؛:]/g, " ").replace(/\s+/g, " ").trim());
  const runs = paras.flatMap((p) => p.split(/[.؛:،]/).map((s) => s.trim()).filter((s) => { const w = s.split(" "); return w.length >= 8 && w.length <= 16 && w.every((x) => x.length < 14); }));
  const seen = new Set<string>(), out = runs.filter((r) => !seen.has(r) && seen.add(r));
  return out.length < 6 ? [] : spread(out, n);
}
const meta = (text: string, k: string) => { const m = new RegExp(`${k}\\s*::\\s*(.+)`).exec(text.slice(0, 6000)); const v = m?.[1].trim(); return v && !/^(NODATA|NOCODE|-)$/.test(v) ? v : ""; };
/** What an OpenITI file says of its print: editor, press, place, year. */
/** The website a text of ours was taken from, when it has one (OpenITI names the library in the text's address). */
export const hostOf = (id: string) => (/WikisourceAr$/.test(id) ? "wikisource.org" : /HindawiCC$/.test(id) ? "hindawi.org" : /\.Sham(ela|AY|19Y|30K|\d)/.test(id) ? "shamela.ws" : undefined);
export const editionOf = (text: string) => [meta(text, "EdEDITOR"), meta(text, "EdPUBLISHER"), meta(text, "EdPLACE"), meta(text, "EdYEAR"), meta(text, "EdALL")].filter(Boolean).slice(0, 4).join("، ").slice(0, 200);

if (import.meta.main) {
  const [src, out] = process.argv.slice(2), opt = (k: string, d = "") => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const packDir = opt("--packs", "D:/Dev/dhad-tasks/packs"), bookDir = opt("--books"), diwanDir = opt("--diwans"); mkdirSync(packDir, { recursive: true });
  const works = JSON.parse(readFileSync("apps/site/public/data/catalog.json", "utf8")).works as any[], byId = new Map(works.map((w) => [w.id, w]));
  const slug = new Map((JSON.parse(readFileSync("apps/site/public/data/site/works.json", "utf8")).rows as any[]).map((r) => [r[0], r[1] || r[0]]));
  const compared = new Set(readdirSync("apps/site/public/data/agreement").filter((d) => d.startsWith("poem-")).map((d) => d.slice(5))), gap = gaps();
  // Poems, their parts together.
  const poems = new Map<string, any[]>();
  for await (const line of createInterface({ input: createReadStream(src) })) {
    if (!line) continue; const r = JSON.parse(line), id = (r.id as string).replace(/-c\d+$/, ""), col = id.split("/")[1];
    if (r.status === "unresolved" || !byId.has(col) || (compared.has(col) && !gap.has(id))) continue;
    (poems.get(id) ?? poems.set(id, []).get(id)!).push(JSON.parse(r.payload));
  }
  // The texts they point at, from the published packs.
  const need = new Set<number>(); for (const P of poems.values()) for (const p of P) for (const s of Object.values(p._body ?? {}) as string[]) need.add(parseRef(s)!.pack);
  const urls = JSON.parse(opt("--urls") ? readFileSync(opt("--urls"), "utf8") : "{}") as Record<string, string>;
  console.log(`${poems.size} poems, ${need.size} packs`);
  const todo = [...need].filter((p) => !existsSync(join(packDir, packName(p))));
  const take = async () => { for (let p = todo.pop(); p !== undefined; p = todo.pop()) { const r = await fetch(urls[p], { headers: { "user-agent": "dhad-tools/1.0" } }); if (!r.ok) throw new Error(`pack ${p}: ${r.status}`); writeFileSync(join(packDir, packName(p)), Buffer.from(await r.arrayBuffer())); } };
  await Promise.all([take(), take(), take(), take()]);
  const mem = new Map<number, Buffer>(), get = async (r: { pack: number; start: number; length: number }) => { if (!mem.has(r.pack)) mem.set(r.pack, readFileSync(join(packDir, packName(r.pack)))); return mem.get(r.pack)!.subarray(r.start, r.start + r.length).toString("utf8"); };
  const heads = new Map<string, string>(), edition = (dir: string, id: string) => { if (!dir) return ""; if (!heads.has(id)) { const f = readdirSync(dir).find((x) => x.startsWith(id + "-")); heads.set(id, f ? editionOf(readFileSync(join(dir, f), "utf8")) : ""); } return heads.get(id)!; };
  const tasks: SourceTask[] = [], n = { poemOne: 0, poemDiffer: 0, poemNever: 0, book: 0, short: 0, noText: 0 };
  for (const [id, parts] of poems) {
    const col = id.split("/")[1], w = byId.get(col), lines: string[] = [];
    for (const p of parts) for (const l of (await fullTask(p, get)).lines ?? []) lines.push(`${l.sadr} ${l.ajuz}`.replace(/\s+/g, " ").trim());
    if (lines.join(" ").split(" ").length < 14) { n.short++; continue; } // one line is found everywhere, and proves little
    if (compared.has(col)) gap.get(id) === 2 ? n.poemOne++ : n.poemDiffer++; else n.poemNever++;
    const no = Number(/p0*(\d+)$/.exec(id)![1]), name = /WikisourceAr$/.test(col) ? "ويكي مصدر العربية" : /HindawiCC$/.test(col) ? "مؤسسة هنداوي" : edition(diwanDir, col) || "نسخة رقمية من مكتبة OpenITI";
    tasks.push({ id: "source/" + id.slice(6), section: "source", of: id, what: "poem", title: `${w.title}، القصيدة ${no}`, author: w.author, ...(w.died ? { died: w.died } : {}), ours: { name, url: `${SITE}/poetry/${slug.get(col)}/${no}`, ...(hostOf(col) ? { host: hostOf(col) } : {}) }, lines: spread(lines, MAX_LINES), price: SOURCE_PRICE });
  }
  if (bookDir) {
    const T = readFileSync(opt("--table"), "utf8").split("\n"), vi = T[0].split("\t").findIndex((h) => /version_uri/i.test(h)), versions = new Map<string, Set<string>>();
    for (const l of T.slice(1)) { const p = (l.split("\t")[vi] || "").replace(/-ara\d+$/, "").split("."); if (p.length > 2) { const k = p.slice(0, 2).join("."); (versions.get(k) ?? versions.set(k, new Set()).get(k)!).add(p.slice(2).join(".")); } }
    const files = new Map(readdirSync(bookDir).map((f) => [f.replace(/-ara\d+.*$/, ""), f]));
    for (const w of works.filter((x) => x.kind === "book" && x.id.startsWith("citation/"))) {
      const id = w.id.slice(9), v = versions.get(id.split(".").slice(0, 2).join("."))?.size, f = files.get(id);
      if (v !== 1) continue; if (!f) { n.noText++; continue; }
      const text = readFileSync(join(bookDir, f), "utf8"), lines = passages(text); if (!lines.length) { n.short++; continue; }
      n.book++; tasks.push({ id: "source/" + id, section: "source", of: w.id, what: "book", title: w.title, author: w.author, ...(w.died ? { died: w.died } : {}), ours: { name: editionOf(text) || "نسخة رقمية من مكتبة OpenITI", url: `${SITE}/books/${slug.get(w.id)}`, ...(hostOf(id) ? { host: hostOf(id) } : {}) }, lines, price: SOURCE_PRICE });
    }
  }
  writeFileSync(out, tasks.map((t) => JSON.stringify(t)).join("\n") + "\n"); console.log(n, tasks.length, "tasks");
}
