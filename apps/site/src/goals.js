// The shared goals: each a line that fills, with what stands in each state said in words beside it.
import { I, count, dot, esc, url } from "./kit.js";

const TASK = ["مهمة واحدة", "مهمتان", "مهام", "مهمة"], STATES = [[2, "اكتملت"], [1, "تنتظر التحقق"], [0, "لم تبدأ بعد"]];
/** The names of the goals as a reader who never studied hadith would say them. */
const PLAIN = { "bukhari-isnad": "التعريف برواة صحيح البخاري", "muslim-isnad": "التعريف برواة صحيح مسلم", mutanabbi: "تشكيل ديوان المتنبي ووزنه" };
const name = (g) => PLAIN[g.id] ?? String(g.title).replace(/^وزن (.+) وتشكيله$/, "تشكيل $1 ووزنه").replace(/^تقطيع أسانيد /, "التعريف برواة ");
/** One goal: its name and size, its line, and how many tasks stand in each state. A goal is reached only by agreement. */
const row = (g, fin) => {
  const n = fin ? [g.total, 0, 0] : [g.done, g.worked, Math.max(0, g.total - g.done - g.worked)], w = (x) => (x ? Math.max(0.6, (x / g.total) * 100).toFixed(2) : 0);
  const in_ = `<b>${esc(name(g))}<small>${count(g.total, ...TASK)}</small></b><span class="go-l" aria-hidden="true"><i class="s2" style="width:${w(n[0])}%"></i><i class="s1" style="width:${w(n[1])}%"></i></span><span class="go-n">${fin ? `<em>${dot(2)}اكتملت كلها</em>` : STATES.map(([s, t], i) => (n[i] ? `<em>${dot(s)}${count(n[i], ...TASK).replace(/ (?:مهمة|مهام)$/, "")} ${t}</em>` : "")).join("")}</span>`;
  return fin ? `<li><div>${in_}</div></li>` : `<li><a href="${url("/give", { k: g.section })}" data-sheet>${in_}${I.go}</a></li>`;
};
export const goalList = (L, fin) => `<ol class="go">${L.map((g) => row(g, fin)).join("")}</ol>`;
