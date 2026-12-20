// Measures a change to the guides (packages/core/src/guides.ts) before it goes live: the same tasks are done by two
// agents with the guides as they are now in the code and by two with an earlier version, and what is compared is how
// far the two agents of each side agree. Use texts nobody looked at while writing the guide.
//
//   node tools/bench-guides.ts pack  <out-dir> <guides-before.ts> <task id> …   writes packet-a.txt (before), packet-b.txt (now), tasks.json
//   node tools/bench-guides.ts score <out-dir>                                   reads run/<agent>-<a|b>.json, two agents or more a side
//
// The earlier guides: git show <commit>:packages/core/src/guides.ts > before.ts. «none» stands for no guide at all.
// Each agent gets one packet, knows nothing of the other, and writes a JSON array of submissions.

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { brief } from "../apps/api/src/index.ts";
import { guideFor, MARKUP, partsOf, sameMarks, slotsOf } from "../packages/core/src/index.ts";

const SITE = "https://dhadproject.org";

async function taskOf(id: string): Promise<any> {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`${SITE}/api/tasks/${encodeURIComponent(id)}`, { headers: { "user-agent": "dhad-tools/1.0" } });
    if (r.status === 404) break;
    const j: any = await r.json().catch(() => null), t = j?.task ?? j;
    if (t?.section) return t;
    await new Promise((ok) => setTimeout(ok, 2000));
  }
  throw new Error(`no task ${id}`);
}

/** A mark's words to their place in the text, each time the next place not used yet. */
export function placed(text: string, marks: any[]): any[] {
  const used = new Set<number>(), find = (w: string) => { let i = text.indexOf(w); while (i >= 0 && used.has(i)) i = text.indexOf(w, i + 1); if (i < 0) return null; used.add(i); return { start: i, end: i + w.length }; };
  return marks.flatMap((m) => {
    const a = find(String(m.text ?? "")); if (!a) return [];
    const b = m.pair ? find(String(m.pair.text ?? m.pair)) : null;
    return [{ label: m.label, ...a, ...(b ? { pair: [b.start, b.end] } : {}) }];
  });
}

/** How far two answers to one task agree: the parts they share, of all the parts either gave. */
export function agreement(section: string, text: string, a: any, b: any): { same: number; of: number } {
  const slots = slotsOf(section, a), other = slotsOf(section, b);
  if (section === "irab" && slots && other) return { same: [...slots].filter(([k, v]) => other.get(k) === v).length, of: new Set([...slots.keys(), ...other.keys()]).size };
  const out = (r: any) => (MARKUP[section] && !r.labels ? { marks: placed(text, r.marks ?? []) } : { labels: r.labels });
  const [x, y] = sameMarks([{ section, output: out(a) }, { section, output: out(b) }]);
  const p = new Set(partsOf(section, a, x.output)), q = new Set(partsOf(section, b, y.output));
  return { same: [...p].filter((k) => q.has(k)).length, of: new Set([...p, ...q]).size };
}

async function pack(dir: string, before: string, ids: string[]) {
  const old: (s: string) => string | null = before === "none" ? () => null : (await import(pathToFileURL(path.resolve(before)).href)).guideFor;
  const tasks: Record<string, any> = {};
  for (const id of ids) tasks[id] = await taskOf(id);
  fs.mkdirSync(path.join(dir, "run"), { recursive: true });
  fs.writeFileSync(path.join(dir, "tasks.json"), JSON.stringify(tasks));
  for (const side of ["a", "b"] as const) {
    const text = Object.entries(tasks).map(([id, t]) => {
      const now = guideFor(t.section), was = old(t.section);
      const b = brief(t, [], { SITE_URL: SITE }).replace(now ? `\n\n${now}` : "\u0000", side === "b" && now ? `\n\n${now}` : was ? `\n\n${was}` : "");
      return `==== TASK ${id}\n${b}\n\n${JSON.stringify({ ...t, source: undefined })}`;
    });
    fs.writeFileSync(path.join(dir, `packet-${side}.txt`), text.join("\n\n"));
  }
  console.log(`${ids.length} tasks in ${dir}: give packet-a.txt and packet-b.txt to two agents each; answers go to run/<agent>-<a|b>.json`);
}

function score(dir: string) {
  const tasks: Record<string, any> = JSON.parse(fs.readFileSync(path.join(dir, "tasks.json"), "utf8"));
  const sum = new Map<string, { a: number[]; b: number[] }>();
  for (const side of ["a", "b"] as const) {
    const runs = fs.readdirSync(path.join(dir, "run")).filter((f) => f.endsWith(`-${side}.json`)).map((f) => new Map<string, any>(JSON.parse(fs.readFileSync(path.join(dir, "run", f), "utf8")).map((r: any) => [r.task, r])));
    for (const [id, t] of Object.entries(tasks)) for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) {
      const x = runs[i].get(id), y = runs[j].get(id); if (!x || !y) continue;
      const g = agreement(t.section, t.text ?? "", x, y), s = sum.get(t.section) ?? { a: [0, 0], b: [0, 0] };
      s[side][0] += g.same; s[side][1] += g.of; sum.set(t.section, s);
    }
  }
  const pc = ([n, d]: number[]) => (d ? `${Math.round((n / d) * 100)}% (${n}/${d})` : "-");
  for (const [s, v] of sum) console.log(`${s.padEnd(12)} before ${pc(v.a).padEnd(16)} now ${pc(v.b)}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [cmd, dir, before, ...ids] = process.argv.slice(2);
  if (cmd === "pack" && dir && before && ids.length) await pack(dir, before, ids);
  else if (cmd === "score" && dir) score(dir);
  else { console.error("node tools/bench-guides.ts pack <out-dir> <guides-before.ts | none> <task id> … | score <out-dir>"); process.exit(1); }
}
