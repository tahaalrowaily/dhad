// The shared goals: each a line that fills, in the site's own colours for the state of a text (waits, done once, agreed).
import { I, N, dot, esc, url } from "./kit.js";

const STATES = [[2, "اتفق ذكاءان"], [1, "تنتظر الاتفاق"], [0, "باقية"]];
/** One goal: its name, its line, and how many tasks stand in each state. A goal is reached only by agreement. */
const row = (g, fin) => {
  const n = fin ? [g.total, 0, 0] : [g.done, g.worked, Math.max(0, g.total - g.done - g.worked)], w = (x) => (x ? Math.max(0.6, (x / g.total) * 100).toFixed(2) : 0);
  const say = STATES.map(([, t], i) => `${t}: ${N(n[i])}`).join("، "), in_ = `<b>${esc(g.title)}</b><span class="go-l" aria-hidden="true"><i class="s2" style="width:${w(n[0])}%"></i><i class="s1" style="width:${w(n[1])}%"></i></span><span class="vh">${say}</span><span class="go-n" aria-hidden="true">${fin ? `<em>${dot(2)}${N(n[0])}</em>` : STATES.map(([s], i) => (n[i] ? `<em>${dot(s)}${N(n[i])}</em>` : "<em></em>")).join("")}</span>`;
  return fin ? `<li><div>${in_}</div></li>` : `<li><a href="${url("/give", { k: g.section })}" data-sheet>${in_}${I.go}</a></li>`;
};
export const goalKey = () => `<p class="go-k" aria-hidden="true">${STATES.map(([s, t]) => `<span>${dot(s)}${t}</span>`).join("")}</p>`;
export const goalList = (L, fin) => `<ol class="go">${L.map((g) => row(g, fin)).join("")}</ol>`;
