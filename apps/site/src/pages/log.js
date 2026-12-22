// The record of the work on a text.
import { N, day, esc } from "../kit.js";
import { credit } from "../parts.js";
import { maybe } from "../data.js";
import { sheetOr } from "../texts.js";
import { taskName } from "../tasks.js";
import { trustDots } from "../signs.js";

/** Who did what on a text, with which AI and when, and how far it is agreed on. */
export async function log(c) {
  const { env, C, q } = c, ids = String(q.ids ?? "").split(",").filter((x) => /^[a-z]+\/[A-Za-z0-9_.\-/]{1,180}$/.test(x)).slice(0, 12), H = ids.length ? await maybe(env, "/api/history?ids=" + ids.map(encodeURIComponent).join(",")) : null, seen = new Set(), L = [];
  for (const i of H?.items ?? []) { if (seen.has(i.task)) continue; seen.add(i.task); const by = new Map(); for (const s of i.submissions) if (s.verdict === "ACCEPTED") by.set(s.owner, s); if (by.size) L.push([i, [...by.values()].sort((a, b) => (a.at < b.at ? 1 : -1))]); }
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
