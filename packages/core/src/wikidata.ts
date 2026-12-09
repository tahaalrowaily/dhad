// «ويكي بيانات» (wd): a name in our texts linked to its Wikidata item. The program offers the people whose Arabic
// name fits (tools/wikidata-narrators.ts); the agent picks the one the entry is about, or none. The checker holds
// the pick to the candidates and the dates to the text: when the entry states a death year and Wikidata gives one,
// they are at most three years apart (the Hijri year is reckoned from the Gregorian, which loses a year or two).

export const WD_CHECKER_VERSION = "wd-0.1.0";
export const WD_YEARS = 3;
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: WD_CHECKER_VERSION });

export interface WdCandidate { id: string; label: string; description?: string; died_ce?: number; died_ah?: number; born_ce?: number }
export interface WdTask { id: string; section: "wd"; unit: { id: string; name: string; text: string; died_ah?: number; at?: [number, number] }; candidates: WdCandidate[] }

export function checkWd(task: WdTask, sub: any) {
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!("item" in (sub ?? {}))) return reject('Send { task, item: "Q…" } with the candidate the entry is about, or { task, item: null } when it is none of them.');
  if (sub.item === null) return { verdict: "ACCEPTED" as const, checker: WD_CHECKER_VERSION, output: { unit: task.unit.id, name: task.unit.name, item: null } };
  const c = task.candidates.find((x) => x.id === String(sub.item));
  if (!c) return reject(`${sub.item} is not one of this task's candidates`);
  const t = task.unit.died_ah, w = c.died_ah;
  if (t != null && w != null && Math.abs(t - w) > WD_YEARS) return reject(`the entry says he died in ${t} AH; ${c.id} died in ${w} AH (${c.died_ce} CE): the dates do not fit, so it is another man`);
  return { verdict: "ACCEPTED" as const, checker: WD_CHECKER_VERSION, output: { unit: task.unit.id, name: task.unit.name, item: c.id, label: c.label, ...(c.died_ce != null ? { died_ce: c.died_ce, died_ah: c.died_ah } : {}) } };
}
