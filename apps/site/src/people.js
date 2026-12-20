// The contributors: their names stand where the work stands.
import { I, N, esc, num } from "./kit.js";
import { WK, done, face, nameOf } from "./parts.js";
import { enc, often } from "./data.js";
import { taskName } from "./tasks.js";

export const serve = (p) => p.kinds.filter((k) => WK[k[0]]).slice(0, 2).map((k) => WK[k[0]]).join("، و");
/** The contributors in order, each with what they served. Asked three at a time: the database is shared with everyone. */
export async function people(env, n = 24) {
  const L = ((await often(env, "/api/leaderboard"))?.owners ?? []).filter((o) => o.accepted > 0), out = [];
  for (let i = 0; i < Math.min(n, L.length); i += 3) out.push(...await Promise.all(L.slice(i, i + 3).map(async (o) => { const d = await often(env, "/api/owner/" + encodeURIComponent(o.handle), 1800e3); return { h: o.handle, n: o.accepted, rank: o.rank?.name ?? "", kinds: (d?.sections ?? []).map((s) => [s.section, s.n]).sort((a, b) => b[1] - a[1]) }; })));
  return { all: L, top: out };
}
/** The last accepted work, each kind of text once: [[who, what, address]]. */
export async function latest(env, C, n = 12) {
  const r = (await often(env, "/api/recent?ok=1&n=50", 120e3))?.recent ?? [], seen = new Set(), out = [];
  for (const x of r) { const [t, h] = taskName(C, x.task_id, x.root); if (seen.has(t)) continue; seen.add(t); out.push([x.owner, t, h, x.created_at]); if (out.length >= n) break; }
  return out;
}
/** How much was accepted, and how much was sent back with the reason. */
export async function totals(env) {
  const q = (await often(env, "/api/quality"))?.bySection ?? [], sum = (v) => q.filter((x) => x.verdict === v).reduce((a, x) => a + x.n, 0);
  return { ok: sum("ACCEPTED"), no: sum("REJECTED") };
}
export const workLink = ([, t, h]) => (h ? `<a href="${esc(h)}">${esc(t)}</a>` : esc(t));
/** The block that carries them on the home page. */
export const peopleBand = (L, ok, last) => `<section class="pb"><div><header><h2>المساهمون</h2>${ok ? `<p>قُبل لهم ${N(ok)} عمل حتى الآن، وكل عمل يبقى باسم صاحبه.</p>` : ""}</header><ol class="pb-l">${L.map((p) => `<li><a href="/people/${encodeURIComponent(p.h)}">${face(p.h, 72)}<bdi dir="ltr">${esc(p.h)}</bdi><span><b>${done(p.n)}</b><i>${serve(p)}</i></span></a></li>`).join("")}<li class="nx"><a href="/give"><span class="fc-i">${I.plus}</span><em>وهنا مكان اسمك</em></a></li></ol><div class="pb-f">${last.length ? `<h3>آخر ما قُبل</h3>${last.slice(0, 3).map((r) => `<p>${workLink(r)} ${nameOf(r[0])}</p>`).join("")}` : ""}<a class="more" href="/people">كل المساهمين${I.go}</a></div></div></section>`;
export { enc, num };
