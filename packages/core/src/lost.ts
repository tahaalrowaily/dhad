// «أبيات ضائعة» (lost): verses the prose books give to a poet that are not in his diwan, with the rhyme letter and
// about the length of one of his poems: the poem they may have fallen from. The program finds them (a verse the
// citation map left unmatched, rhyming as the poem rhymes, after a name). The agent confirms the book gives the
// verse to this poet, copying the naming words, and vowels the verse in its meter; the meter checker scans it.
// Nothing is added to the diwan: the verses are shown beside the poem as what the books say.

import { matchKey } from "./normalize.ts";
import { meterKey } from "./meters.ts";
import { findQuote, namesPoet } from "./across.ts";
import { checkMeterSubmission } from "./meter-check.ts";

export const LOST_CHECKER_VERSION = "lost-0.2.0";
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: LOST_CHECKER_VERSION });

export interface LostCandidate { id: string; source: { title: string; author?: string; ref?: string }; text: string; at: [number, number]; sadr: string; ajuz: string }
export interface LostTask { id: string; section: "lost"; unit: { id: string; title: string; poet: string; rawi: string }; candidates: LostCandidate[] }

export function checkLost(task: LostTask, sub: any) {
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!Array.isArray(sub.links)) return reject('Send { task, links: [{ id, yes, said?, meter?, sadr?, ajuz? }] }, one for each candidate.');
  const out: any[] = [], seen = new Set<string>();
  for (const a of sub.links) {
    const c = task.candidates.find((x) => x.id === String(a?.id));
    if (!c) return reject(`«${a?.id}» is not one of this task's candidates`);
    if (seen.has(c.id)) return reject(`${c.id} is answered twice`);
    seen.add(c.id);
    if (typeof a.yes !== "boolean") return reject(`${c.id}: say "yes": true or false`);
    if (!a.yes) { out.push({ id: c.id, yes: false }); continue; }
    // The naming words, just before the verse, name this poet.
    const said = String(a.said ?? ""), n = matchKey(said).split(" ").filter(Boolean).length;
    if (n < 1 || n > 12) return reject(`${c.id}: "said" is the words that name the poet before the verse (1 to 12), copied from the passage`);
    const q = findQuote(c.text, said, c.at[0]);
    if (!q || q.end > c.at[0] || c.at[0] - q.end > 250) return reject(`${c.id}: "said" must stand word for word just before the verse`);
    if (!namesPoet(said, task.unit.poet)) return reject(`${c.id}: «${said}» does not name ${task.unit.poet}; if the book gives the verse to someone else, say no`);
    // A verse the book prints so that no meter fits it is still the book's word that it is his.
    if (a.unscannable) {
      if (String(a.reason ?? "").trim().length < 5) return reject(`${c.id}: say in a few words why no meter fits the verse as the book has it ("reason")`);
      out.push({ id: c.id, yes: true, said: c.text.slice(q.start, q.end), unscannable: true, sadr: c.sadr, ajuz: c.ajuz, source: c.source });
      continue;
    }
    const meter = meterKey(a.meter);
    if (!meter) return reject(`${c.id}: "meter" is the meter's name (الطويل، الوافر… or tawil, wafir…); when none fits: "unscannable": true, with a "reason"`);
    // The verse vowelled in its meter, its letters as the book has them.
    const v = checkMeterSubmission({ id: task.id, lines: [{ n: 1, sadr: c.sadr, ajuz: c.ajuz }] } as any, { task: task.id, meter, lines: [{ n: 1, sadr: String(a.sadr ?? ""), ajuz: String(a.ajuz ?? "") }] } as any);
    if (v.verdict !== "ACCEPTED") return reject(`${c.id}: ${v.reason}`);
    out.push({ id: c.id, yes: true, said: c.text.slice(q.start, q.end), meter, sadr: a.sadr, ajuz: a.ajuz, source: c.source });
  }
  const missing = task.candidates.filter((c) => !seen.has(c.id)).map((c) => c.id);
  if (missing.length) return reject(`answer every candidate; missing: ${missing.join(", ")}`);
  return { verdict: "ACCEPTED" as const, checker: LOST_CHECKER_VERSION, output: { unit: task.unit.id, links: out } };
}
