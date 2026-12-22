// «شيوخه وتلاميذه» (rijal): a narrator's teachers and students as al-Mizzi's Tahdhib al-Kamal lists them, each name
// linked by the agent to its man's entry in Ibn Hajar's Taqrib (bio/taqrib/NNNN). The agent first says whether the
// Tahdhib entry is the narrator at all («same»); then links the names it is sure of. The program checks every link:
// the name's words are in the entry's name (nameInEntry, as for chains), the entry is not the narrator himself, and the
// generations fit: a teacher is not of a later generation than the narrator, a student not of an earlier one.
// Agents never judge a narrator; they say who a name is.

import { tellFaults } from "./faults.ts";
import { generationOf, nameInEntry } from "./isnad.ts";
import { readTaqrib } from "./heritage.ts";

export const RIJAL_CHECKER_VERSION = "rijal-0.2.0";
const MOST = 60;

export interface RijalTask {
  id: string;
  section: "rijal";
  unit: { id: string; title?: string; text: string };                 // the narrator's own Taqrib entry
  tahdhib: { ref: string; title: string; author: string; text: string }; // his Tahdhib al-Kamal entry (not "entry": the packer keeps that field in the row)
  teachers: string[];
  students: string[];
  from?: { teachers: number; students: number };                      // a piece of a long list: where its names start
}
export interface RijalLink { role: "teacher" | "student"; n: number; who: string }
export interface RijalSubmission { task: string; same?: boolean; links?: RijalLink[] }

const no = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: RIJAL_CHECKER_VERSION });

/** narrators: the Taqrib entries (bio/taqrib/… → text) the links name. */
export function checkRijal(task: RijalTask, sub: RijalSubmission, narrators: Map<string, string>) {
  if (sub?.task !== task.id) return no(`submission is for task ${sub?.task}, not ${task.id}`);
  if (typeof sub.same !== "boolean") return no('Say first whether the Tahdhib entry is this narrator: "same": true or false.');
  const ls = sub.links ?? [];
  if (!Array.isArray(ls)) return no('"links" is a list: [{ role, n, who }].');
  if (!sub.same) {
    if (ls.length) return no('"same": false says the entry is another man: send no links.');
    return { verdict: "ACCEPTED" as const, checker: RIJAL_CHECKER_VERSION, output: { same: false, links: [] as any[] } };
  }
  if (!ls.length) return no("Link at least one name you are sure of (or say \"same\": false).");
  if (ls.length > MOST) return no(`At most ${MOST} links in one submission.`);
  const mine = generationOf(task.unit.text), died = readTaqrib(task.unit.text).death, seen = new Set<string>(), out: any[] = [], faults: string[] = [];
  for (const [i, l] of ls.entries()) {
    const at = `link ${i + 1}`, list = l?.role === "teacher" ? task.teachers : l?.role === "student" ? task.students : null;
    if (!list) { faults.push(`${at}: "role" is teacher or student`); continue; }
    if (!Number.isInteger(l.n) || l.n < 0 || l.n >= list.length) { faults.push(`${at}: "n" is the name's place in the ${l.role}s list, from 0 to ${list.length - 1}`); continue; }
    const k = `${l.role}:${l.n}`;
    if (seen.has(k)) { faults.push(`${at}: ${l.role} ${l.n} is linked twice`); continue; }
    seen.add(k);
    if (typeof l.who !== "string" || !/^bio\/taqrib\/\d+$/.test(l.who)) { faults.push(`${at}: "who" is a Taqrib entry id, bio/taqrib/NNNN`); continue; }
    if (l.who === task.unit.id) { faults.push(`${at}: that is the narrator himself`); continue; }
    const entry = narrators.get(l.who);
    if (!entry) { faults.push(`${at}: unknown Taqrib entry ${l.who}`); continue; }
    const name = list[l.n];
    if (!nameInEntry(name, entry)) { faults.push(`${at}: «${name}» is not the name in ${l.who}`); continue; }
    const g = generationOf(entry), year = readTaqrib(entry).death, fits = year !== null && died !== null && (l.role === "teacher" ? year <= died : year >= died);
    // The print gives some men a generation their own death year denies (bio/taqrib/6114: «من الحادية عشرة», died 204): the years decide.
    if (mine !== null && g !== null && !fits) {
      if (l.role === "teacher" && g > mine) { faults.push(`${at}: ${l.who} is of generation ${g}, later than the narrator's (${mine}): he cannot be his teacher`); continue; }
      if (l.role === "student" && g < mine) { faults.push(`${at}: ${l.who} is of generation ${g}, earlier than the narrator's (${mine}): he cannot be his student`); continue; }
    }
    const base = l.role === "teacher" ? task.from?.teachers ?? 0 : task.from?.students ?? 0;
    out.push({ role: l.role, n: base + l.n, name, who: l.who });
  }
  if (faults.length) return no(tellFaults(faults));
  out.sort((a, b) => (a.role === b.role ? a.n - b.n : a.role < b.role ? -1 : 1));
  return { verdict: "ACCEPTED" as const, checker: RIJAL_CHECKER_VERSION, output: { same: true, links: out } };
}

/** What owners linked, gathered: for each name, the entry most owners gave it and how many gave it. */
export function gatherRijal(results: { owner: string; output: any }[]) {
  const by = new Map<string, Map<string, Set<string>>>(), names = new Map<string, string>();
  let other = 0;
  for (const r of results) {
    if (r.output?.same === false) { other++; continue; }
    for (const l of r.output?.links ?? []) {
      const k = `${l.role}:${l.n}`, m = by.get(k) ?? new Map<string, Set<string>>();
      const s = m.get(l.who) ?? new Set<string>(); s.add(r.owner); m.set(l.who, s); by.set(k, m); names.set(k, l.name);
    }
  }
  const links = [...by].map(([k, m]) => {
    const [who, s] = [...m].sort((a, b) => b[1].size - a[1].size)[0], [role, n] = k.split(":");
    return { role, n: Number(n), name: names.get(k), who, owners: s.size };
  });
  return { other, links };
}
