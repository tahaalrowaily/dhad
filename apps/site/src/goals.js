// The shared goals: each a line that fills, with what stands in each state said in words beside it.
import { count, esc, trust, url } from "./kit.js";

const TASK = ["مهمة واحدة", "مهمتان", "مهام", "مهمة"], bare = (n) => count(n, ...TASK).replace(/ (?:مهمة|مهام)$/, "");
/** The names of the goals as a reader who never studied hadith would say them. */
const PLAIN = { "bukhari-isnad": "التعريف برواة صحيح البخاري", "muslim-isnad": "التعريف برواة صحيح مسلم", mutanabbi: "تشكيل ديوان المتنبي ووزنه" };
const name = (g) => PLAIN[g.id] ?? String(g.title).replace(/^وزن (.+) وتشكيله$/, "تشكيل $1 ووزنه").replace(/^تقطيع أسانيد /, "التعريف برواة ");
/** One goal: its name and size, its line, and how many tasks stand in each state. A goal is reached only by agreement. */
const row = (g, fin) => {
  const [ok, wait] = fin ? [g.total, 0] : [g.done, g.worked], rest = Math.max(0, g.total - ok - wait), w = (x) => (x ? Math.max(0.8, (x / g.total) * 100).toFixed(2) : 0);
  const in_ = `<h3>${esc(name(g))}</h3><div class="g-b" aria-hidden="true"><i style="width:${w(ok)}%"></i><i style="width:${w(wait)}%"></i></div><p>${fin ? trust(2, `اكتملت كلها، ${count(g.total, ...TASK)}`) : `${ok ? `<span class="k1">${bare(ok)} اكتملت</span>` : ""}${wait ? `<span class="k2">${bare(wait)} تنتظر قراءة ثانية</span>` : ""}${rest ? `<span class="k3">${bare(rest)} لم تبدأ</span>` : ""}`}</p>`;
  return `<li>${fin ? in_ : `<a href="${url("/give", { k: g.section })}" data-sheet>${in_}</a>`}</li>`;
};
export const goalList = (L, fin) => `<ul class="goals${fin ? " fin" : ""}">${L.map((g) => row(g, fin)).join("")}</ul>`;
