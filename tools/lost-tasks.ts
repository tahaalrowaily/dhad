// «أبيات ضائعة» (lost): verses in the prose books that the citation map did not find in any diwan, standing right
// after a name that is a diwan's poet, rhyming on the letter of one of his poems and about as long as its lines.
// Each poem gets the verses that may have fallen from it (a verse goes to at most two poems: the closest in length).
//   node tools/lost-tasks.ts   → data/across/lost-tasks.json
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { matchKey, namesPoet, verseRuns, lineRhyme } from "../packages/core/src/index.ts";
import { windowOf } from "./link-tasks.ts";

const NOT_BOOKS = /Muwatta|Musnad|Sahih|Sunan|Jamic/;
const letters = (s: string) => matchKey(s).replace(/ /g, "").length;
// The rhyme as written: the last letter, or the last two when the last may be a vowel's letter (وخطا، الثنيات).
const rhymeOf = (ajuz: string) => { const w = matchKey(ajuz).split(" ").pop() ?? ""; return w.length > 2 && /[اويه]$/.test(w) ? w.slice(-2) : w.slice(-1); };
const most = (xs: string[]) => { const m = new Map<string, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ""; };
// Words that name no one («وقال آخر»، «قال الشاعر»).
const NO_ONE = /^(اخر|اخري|الاخر|غيره|بعضهم|الشاعر|شاعر|اعرابي|رجل|القائل|قائل)$/;
// The words that name a poet before a verse: «قال الفرزدق:»، «وقال جرير»، «ولذي الرمة»، «أنشد لأبي نواس».
const NAMING = /(?:^|\s)(?:و?قال|و?أنشد(?:ني|نا)?|و?قول|و?له|ل)\s*([^:،.\n#]{2,40}?)\s*[:،]?\s*$/;

export function lostTasks() {
  // Poems by poet, with their rhyme letter and the length of their lines.
  const poems: { id: string; title: string; poet: string; rawi: string; len: number }[] = [];
  for (const f of readdirSync("data/openiti").filter((f) => f.endsWith(".meter-tasks.json"))) {
    const by = new Map<string, any[]>();
    for (const t of JSON.parse(readFileSync("data/openiti/" + f, "utf8")).tasks) { const id = t.id.replace(/-c\d+$/, ""); if (!by.has(id)) by.set(id, []); by.get(id)!.push(t); }
    for (const [id, ts] of by) {
      const lines = ts.flatMap((t) => t.lines), poet = ts[0].poem?.poet;
      if (!poet || lines.length < 3 || /^شعراء /.test(poet)) continue; // a collection of many poets names no one poet
      const rawi = most(lines.map((l: any) => rhymeOf(l.ajuz)));
      poems.push({ id, title: `${ts[0].poem?.title ?? ""}`, poet, rawi, len: lines.reduce((s: number, l: any) => s + letters(l.sadr) + letters(l.ajuz), 0) / lines.length });
    }
  }
  const poets = [...new Set(poems.map((p) => p.poet))];
  // Every run of three words in each poet's diwan: a verse sharing one is a reading of a line he has, not a lost one.
  const runs3 = (s: string) => { const w = matchKey(s).split(" ").filter(Boolean); return w.slice(0, -2).map((_, i) => w[i] + " " + w[i + 1] + " " + w[i + 2]); };
  const held = new Map<string, Set<string>>();
  for (const f of readdirSync("data/openiti").filter((f) => f.endsWith(".meter-tasks.json"))) for (const t of JSON.parse(readFileSync("data/openiti/" + f, "utf8")).tasks) {
    const set = held.get(t.poem?.poet) ?? new Set<string>(); for (const l of t.lines) for (const r of [...runs3(l.sadr), ...runs3(l.ajuz)]) set.add(r); held.set(t.poem?.poet, set);
  }
  const byPoem = new Map<string, any[]>();
  for (const f of readdirSync("data/citation").filter((f) => f.endsWith(".citation-tasks.json") && !NOT_BOOKS.test(f))) {
    for (const t of JSON.parse(readFileSync("data/citation/" + f, "utf8")).tasks) {
      for (const run of verseRuns(t.text, (t.found ?? []).filter((q: any) => q.kind === "poem"))) {
        // Only the first verse of a run has the name before it.
        const v = run.lines[0], before = t.text.slice(Math.max(0, v.at[0] - 120), v.at[0]).replace(/PageV\d+P\d+|\bms\d+\b|~~|#/g, " ").replace(/\s+/g, " ");
        const m = NAMING.exec(before);
        if (!m) continue;
        const said = matchKey(m[1]);
        if (NO_ONE.test(said)) continue;
        // The poet's name stands whole in the naming words (not inside another word).
        const poet = poets.find((p) => { const k = matchKey(p).replace(/^ال/, ""); return (" " + said.replace(/(^| )(ل|لل|ال)/g, "$1") + " ").includes(" " + k.replace(/(^| )ال/g, "$1") + " ") && namesPoet(m[1], p); });
        if (!poet) continue;
        if ([...runs3(v.sadr), ...runs3(v.ajuz)].some((r) => held.get(poet)?.has(r))) continue;
        const rawi = rhymeOf(v.ajuz), len = letters(v.sadr) + letters(v.ajuz);
        const fits = poems.filter((p) => p.poet === poet && p.rawi === rawi && Math.abs(len - p.len) <= p.len * 0.15).sort((a, b) => Math.abs(len - a.len) - Math.abs(len - b.len)).slice(0, 2);
        for (const p of fits) {
          const l = byPoem.get(p.id) ?? [];
          if (l.length < 8) l.push({ source: { title: t.book?.title, author: t.book?.author, ref: t.id }, ...windowOf(t.text, v.at[0], v.at[1], 250, 40), sadr: v.sadr, ajuz: v.ajuz });
          byPoem.set(p.id, l);
        }
      }
    }
  }
  const tasks: any[] = [];
  const info = new Map(poems.map((p) => [p.id, p]));
  for (const [id, list] of byPoem) {
    const p = info.get(id)!;
    tasks.push({ id: "lost/" + id.replace(/^meter\//, ""), section: "lost", price: 4, unit: { id, title: p.title, poet: p.poet, rawi: p.rawi }, candidates: list.map((c, i) => ({ id: "c" + (i + 1), ...c })) });
  }
  return tasks;
}

if (import.meta.main) {
  const tasks = lostTasks();
  writeFileSync("data/across/lost-tasks.json", JSON.stringify({ program: "lost-0.1.0", made: new Date().toISOString().slice(0, 10), tasks }) + "\n");
  console.log("lost:", tasks.length, "poems,", tasks.reduce((s, t) => s + t.candidates.length, 0), "verses");
}
