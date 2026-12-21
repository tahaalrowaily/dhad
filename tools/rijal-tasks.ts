// «شيوخه وتلاميذه» (rijal): each narrator's teachers and students as al-Mizzi's Tahdhib al-Kamal lists them («روى عن:»
// and «روى عنه:»), for agents to link each name to its man's entry in Ibn Hajar's Taqrib, so the narrator's page can
// show them as links. The program cuts the lists from the entry the «across» tasks offered for the narrator (one
// Tahdhib entry, found by name); the agent first says whether it is the same man, then links the names it is sure of.
// The checker (packages/core/src/rijal.ts) holds each link to the name (nameInEntry) and to the generations: a
// teacher is not of a later generation than the narrator, a student not of an earlier one.
//
//   node tools/rijal-tasks.ts [--cache <books dir>] [--across <across-tasks.json>]   → data/across/rijal-tasks.json
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

export const PROGRAM = "rijal-0.1.0";
const PER = 50;
const FILE = "0742Mizzi.TahdhibKamal.Shamela0003722-ara1.mARkdown";

/** The book's entries by number: «### $ 294 - …» opens one; page, library and line marks out. */
export function entries(raw: string): Map<number, string> {
  const body = raw.includes("#META#Header#End#") ? raw.split("#META#Header#End#")[1] : raw, out = new Map<number, string>();
  let n = 0, cur: string[] = [];
  const close = () => { if (n) out.set(n, cur.join(" ").replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/\s+/g, " ").trim()); };
  for (const line of body.replace(/\r/g, "").split("\n")) {
    const m = /^### \$+ (\d+) - (.*)$/.exec(line);
    if (m) { close(); n = Number(m[1]); cur = [m[2]]; continue; }
    if (n) cur.push(line.replace(/^(#+|~~)\s*/, ""));
  }
  close();
  return out;
}

/** A list as the book gives it, cut at «،»: each name as written, without the book codes «(خ س)», note marks «(1)»,
 *  and, after the first, the «و» that joins it to the one before. */
export function listOf(s: string): string[] {
  return s.split("،").map((x, i) => {
    let t = x.replace(/\([^)]*\)/g, " ").replace(/[.:]+\s*$/, "").replace(/\s+/g, " ").trim();
    if (i > 0) t = t.replace(/^و/, "");
    return t;
  }).filter((t) => t && t.split(" ").length <= 12);
}

/** The teachers («روى عن:» up to «روى عنه:») and the students («روى عنه:» up to the first full stop). */
export function listsOf(entry: string): { teachers: string[]; students: string[] } {
  const a = entry.indexOf("روى عن:"), b = entry.indexOf("روى عنه:");
  const teachers = a >= 0 ? listOf(entry.slice(a + 7, b > a ? b : undefined).split(/\.\s/)[0]) : [];
  const students = b >= 0 ? listOf(entry.slice(b + 8).split(/\.\s/)[0]) : [];
  return { teachers, students };
}

if (import.meta.main) {
  const opt = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const E = entries(readFileSync(`${opt("--cache", "data/cache/books")}/${FILE}`, "utf8"));
  const across = JSON.parse(readFileSync(opt("--across", "data/across/across-tasks.json"), "utf8")).tasks as any[];
  const tasks: any[] = [];
  let ambiguous = 0, empty = 0;
  for (const t of across) {
    const c = t.candidates.filter((c: any) => /^ref\/tahdhib\/\d+$/.test(c.source?.ref ?? ""));
    if (c.length !== 1) { if (c.length > 1) ambiguous++; continue; }
    const num = Number(c[0].source.ref.split("/").pop()), entry = E.get(num);
    if (!entry) continue;
    const { teachers, students } = listsOf(entry);
    if (teachers.length + students.length < 2) { empty++; continue; }
    // At most PER names a task: a long list goes in pieces (<id>, <id>-c2…), each with where its names start in the lists.
    const all = [...teachers.map((x, i) => ["t", i, x] as const), ...students.map((x, i) => ["s", i, x] as const)];
    for (let k = 0; k * PER < all.length; k++) {
      const part = all.slice(k * PER, (k + 1) * PER), T = part.filter((x) => x[0] === "t"), S = part.filter((x) => x[0] === "s");
      tasks.push({
        id: t.id.replace(/^across\//, "rijal/") + (k ? `-c${k + 1}` : ""), section: "rijal", price: Math.min(15, 2 + Math.ceil(part.length / 5)),
        unit: t.unit, tahdhib: { ref: `ref/tahdhib/${num}`, title: "تهذيب الكمال", author: "المزي", text: entry },
        teachers: T.map((x) => x[2]), students: S.map((x) => x[2]), from: { teachers: T[0]?.[1] ?? 0, students: S[0]?.[1] ?? 0 },
      });
    }
  }
  mkdirSync("data/across", { recursive: true });
  writeFileSync("data/across/rijal-tasks.json", JSON.stringify({ program: PROGRAM, data_version: "rijal-1", made: new Date().toISOString().slice(0, 10), tasks }) + "\n");
  const names = tasks.reduce((n, t) => n + t.teachers.length + t.students.length, 0);
  console.log(`${E.size} entries; ${tasks.length} tasks, ${names} names; ${ambiguous} narrators with two Tahdhib candidates and ${empty} without lists left out`);
}
