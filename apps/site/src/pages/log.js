// The record of the work: on one text, or what volunteers did lately across the whole site.
import { N, count, crumbs, day, esc, more } from "../kit.js";
import { WK, credit } from "../parts.js";
import { Busy, api, maybe } from "../data.js";
import { sheetOr } from "../texts.js";
import { taskName } from "../tasks.js";
import { trustDots } from "../signs.js";

const WORKS = ["عمل واحد", "عملان", "أعمال", "عملاً", "عمل"];
/** What was accepted lately, day by day. One person's work of one kind on one day is one line, however many pieces it has. */
async function latest({ env, C, q }) {
  const before = /^\d{1,12}$/.test(q.before ?? "") ? +q.before : 0, R = (await api(env, `/api/recent?ok=1&n=100${before ? "&before=" + before : ""}`))?.recent ?? [], D = new Map(); if (!R.length && !before) throw new Busy("/api/recent"); if (!R.length) return null;
  for (const r of R) { const d = day(r.created_at), k = String(r.task_id).split("/")[0], g = D.get(d) ?? D.set(d, new Map()).get(d), key = r.owner + "|" + k; if (!g.has(key)) g.set(key, { owner: r.owner, k, n: 0, T: new Map(), M: new Set() }); const x = g.get(key); x.n++; if (r.model && r.model !== "unknown") x.M.add(String(r.model).split("/").pop()); const [t, to] = taskName(C, r.task_id, r.root); if (to && x.T.size < 3) x.T.set(to, t); }
  const html = `<div class="wrap page-h">${crumbs([["ضاد", "/"], ["سجل العمل"]])}<h1>سجل العمل</h1><p class="lede">كل ما قُبل من عمل المتطوّعين، من أحدثه إلى أقدمه: من أرسله، وبأي ذكاء اصطناعي، وعلى أي نص.</p></div>
<div class="wrap sec lgd">${[...D].map(([d, G]) => `<section><h2>${d}</h2><ul>${[...G.values()].map((x) => `<li>${credit(x.owner)}<div><p><b>${WK[x.k] ?? "عمل على نص"}</b><span>${count(x.n, ...WORKS)}</span></p>${x.T.size ? `<p class="lgd-t">${[...x.T].map(([to, t]) => `<a href="${esc(to)}">${esc(t)}</a>`).join("")}</p>` : ""}</div>${x.M.size ? `<bdi dir="ltr">${esc([...x.M].slice(0, 2).join(", "))}</bdi>` : ""}</li>`).join("")}</ul></section>`).join("")}${R.length === 100 ? more("/log?before=" + R.at(-1).id, "الأقدم") : ""}</div>`;
  return { view: "log", path: "/log", ttl: 120, og: "website", ...(before ? { robots: "noindex,follow" } : {}), title: "سجل العمل", desc: "كل ما قُبل من عمل المتطوّعين في ضاد: من أرسله، وبأي ذكاء اصطناعي، وعلى أي نص.", trail: [["ضاد", "/"], ["سجل العمل"]], body: html };
}

/** Who did what on a text, with which AI and when, and how far it is agreed on. */
export async function log(c) {
  const { env, C, q } = c, ids = String(q.ids ?? "").split(",").filter((x) => /^[a-z]+\/[A-Za-z0-9_.\-/]{1,180}$/.test(x)).slice(0, 12), H = ids.length ? await maybe(env, "/api/history?ids=" + ids.map(encodeURIComponent).join(",")) : null, seen = new Set(), L = [];
  for (const i of H?.items ?? []) { if (seen.has(i.task)) continue; seen.add(i.task); const by = new Map(); for (const s of i.submissions) if (s.verdict === "ACCEPTED") by.set(s.owner, s); if (by.size) L.push([i, [...by.values()].sort((a, b) => (a.at < b.at ? 1 : -1))]); }
  if (!ids.length) return latest(c);
  if (!L.length) return null;
  const state = (i) => { const n = i.trust?.owners ?? 1, p = i.trust?.parts ?? {}, d = i.stand;
    if (d) { const of = d.one + d.agreed + d.settled + d.both + d.open;
      if (i.status === "done" || d.closed) return [2, "اتفق عليه ذكاءان" + (d.settled + d.both ? `، وحسم ثالث ما اختلفا فيه` : "")];
      if (d.readers > 1 && d.open && !d.one) return [1, `يتفقان في ${N(of - d.open)} من ${N(of)}، ويُسأل ثالث عن الباقي`];
      return d.readers > 1 ? [1, "قرأه ذكاءان من شركة واحدة، وينتظر ذكاءً من غيرها"] : [1, "ينتظر ذكاءً ثانياً"]; }
    return i.status === "done" ? [2, "اتفق عليه ذكاءان"] : n > 1 ? [1, p.total ? `يتفقان في ${N(p.confirmed)} من ${N(p.total)}، وينتظر ثالثاً` : "ينتظر ثالثاً"] : [1, "ينتظر ذكاءً ثانياً"]; };
  const html = `<div class="st lgw"><h2>سجل العمل</h2>${L.map(([i, W]) => { const [s, t] = state(i); return `<section><h3>${esc(taskName(C, i.task)[0])}</h3><p class="lw-s">${trustDots(Math.max(1, i.trust?.owners ?? 1), s === 1 && (i.trust?.owners ?? 1) > 1)}${t}</p><ul>${W.map((x) => `<li>${credit(x.owner)}<span>${esc(x.summary ?? "")}</span><i>${day(x.at)}${x.model && x.model !== "unknown" ? `<bdi dir="ltr">${esc(String(x.model).split("/").pop())}</bdi>` : ""}</i></li>`).join("")}</ul></section>`; }).join("")}</div>`;
  return sheetOr(c, html, { path: "/log", title: "سجل العمل", crumbs: [["ضاد", "/"], ["سجل العمل"]] });
}
