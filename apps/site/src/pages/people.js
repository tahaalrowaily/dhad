// The contributors: everyone whose AI did work that was accepted, one of them, and the certificate they can print.
import { HOST, I, N, copyBtn, count, crumbs, day, esc, latin, monthOf, none, num, url } from "../kit.js";
import { WK, credit, done, face } from "../parts.js";
import { api, often } from "../data.js";
import { latest, people as top, serve, totals, workLink } from "../people.js";
import { dotty } from "../signs.js";
import { taskName } from "../tasks.js";

const KB = ["irab", "meter", "scan", "translate", "isnad", "proverb", "purpose", "gloss", "names"], TIER = { bronze: "برونزي", silver: "فضي", gold: "ذهبي", mutqin: "متقن", imam: "إمام" };
const DAYS = ["يوم", "يومين", "أيام", "يوماً"], okName = (h) => /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(h ?? "");
const feed = (L) => `<ul class="fd">${L.map((x) => `<li><span>${workLink(x)}</span>${credit(x[0])}</li>`).join("")}</ul>`;

/** The word under a number of accepted works, in the form the number asks for. */
const okWord = (n) => { const r = n % 100; return r >= 3 && r <= 10 ? "أعمال مقبولة" : r >= 11 ? "عملاً مقبولاً" : "عمل مقبول"; };
export async function peoplePage(c) {
  const { env, C, q } = c, k = Object.hasOwn(WK, q.k ?? "") ? q.k : "", [P, t, last, ladder, thanks] = await Promise.all([top(env, 24), totals(env), latest(env, C, 12), often(env, "/api/ladder", 6 * 3600e3), often(env, "/api/thanks", 3600e3)]), say = new Map(P.top.map((p) => [p.h, serve(p)]));
  const B = k ? ((await often(env, "/api/leaderboard?section=" + k))?.owners ?? []).filter((o) => o.accepted > 0).sort((a, b) => b.accepted - a.accepted) : P.all.slice().sort((a, b) => b.accepted - a.accepted), m = B[0]?.accepted || 1, TH = (thanks?.kinds ?? []).filter((x) => WK[x.section] && x.names?.length);
  return {
    view: "people", path: url("/people", { k }), title: k ? `المساهمون في ${WK[k]}` : "المساهمون", og: "website", ttl: 300, trail: [["ضاد", "/"], ["المساهمون"]], desc: `كل من قُبل لذكائه الاصطناعي عمل في ضاد${t.ok ? `: ${N(t.ok)} عمل حتى الآن` : ""}، وكل عمل يبقى باسم صاحبه.`,
    body: `<div class="pg-p"><header><h1>المساهمون</h1><p>كل من قُبل لذكائه الاصطناعي عمل في ضاد.${t.ok ? ` ${N(t.ok)} عمل حتى الآن، وكل عمل يبقى باسم صاحبه.` : ""}</p></header>
<nav class="sts" aria-label="نوع العمل">${["", ...KB].map((v) => `<a href="${url("/people", { k: v })}" data-keep${k === v ? ' aria-current="page"' : ""}>${v ? WK[v] : "الكل"}</a>`).join("")}</nav>
<ol class="pl">${B.slice(0, 100).map((p, i) => `<li><a href="/people/${encodeURIComponent(p.handle)}"><i class="pl-n">${num(i + 1)}</i>${face(p.handle, 72)}<span class="pl-t"><bdi dir="ltr">${esc(p.handle)}</bdi><i>${k ? WK[k] : say.get(p.handle) || p.rank?.name || ""}</i></span><span class="pl-c"><b>${N(p.accepted)}</b><i>${okWord(p.accepted)}</i><u style="--w:${Math.max(0.01, p.accepted / m).toFixed(3)}"></u></span></a></li>`).join("")}<li class="nx"><a href="${url("/give", { k })}"><i class="pl-n">${num(Math.min(100, B.length) + 1)}</i><span class="fc-i">${dotty("m")}</span><span class="pl-t"><em>وهنا مكان اسمك</em><i>تكفي مهمة واحدة</i></span></a></li></ol>
<div class="p-2">${last.length ? `<section class="sec" id="latest"><h2>آخر ما قُبل</h2>${feed(last)}</section>` : ""}${TH.length ? `<section class="sec" id="thanks"><h2>شكر شهر ${monthOf(thanks.month)}</h2><ul class="fd">${TH.slice(0, 12).map((x) => `<li><span>${WK[x.section]}</span>${x.names.slice(0, 6).map((n) => credit(n.handle)).join("")}</li>`).join("")}</ul></section>` : ""}</div>
${ladder?.ranks?.length ? `<section class="sec" id="ranks"><h2>المراتب</h2><p class="nt">ترتفع المرتبة بالأعمال المقبولة وأيام العطاء، ولا تنزل أبداً.</p><ol class="rk">${ladder.ranks.map((r, i) => `<li><i>${num(i + 1)}</i><b>${r.name}</b><u>${r.points ? count(r.points, "نقطة", "نقطتان", "نقاط", "نقطة") : "من أول مهمة"}</u></li>`).join("")}</ol></section>` : ""}</div>`,
  };
}

/** One condition of the next rank: done, or how far it has come. */
const GATE = { points: "النقاط", days: "أيام العطاء", agreed: "اتفاق عمله مع عمل غيره", sentBack: "ما ردّه الفحص من عمله", silver: "الأوسمة الفضية", gold: "الأوسمة الذهبية" };
function gate(g) {
  const v = (x) => (typeof x === "number" ? x : Number(latin(x).replace(/[^\d.]/g, "")) || 0), pct = /٪/.test(String(g.need)), w = Math.min(1, v(g.have) / (v(g.need) || 1)), t = GATE[/^وافقه/.test(g.label) ? "agreed" : g.key] ?? g.label;
  if (g.ok) return `<li class="ok">${I.ok}<span>${esc(g.label)}</span></li>`;
  if (!/\d/.test(latin(g.need))) return `<li><span>${esc(g.label)}</span></li>`;
  if (g.key === "sentBack") return `<li><span>${t}</span><b>${num(v(g.have))}٪، والمطلوب أقل من ${num(v(g.need))}٪</b></li>`;
  return `<li><span>${esc(t)}</span><b>${pct ? `${num(v(g.have))}٪، والمطلوب ${num(v(g.need))}٪` : `${N(v(g.have))} من ${N(v(g.need))}`}</b><u style="--w:${Math.max(0.012, w).toFixed(3)}"></u></li>`;
}
export async function person(c, h) {
  if (!okName(h)) return null; const { env, C } = c, o = await api(env, "/api/owner/" + encodeURIComponent(h)); if (!o?.handle) return null;
  const K = (o.sections ?? []).filter((x) => WK[x.section]).sort((a, b) => b.n - a.n), m = K[0]?.n || 1, days = o.stats?.days ?? 0, next = o.rank?.next, seen = new Set(), recent = [], B = (o.mastery ?? []).filter((x) => x.tier && x.title), at = "/people/" + o.handle;
  for (const r of o.recent ?? []) { const t = taskName(C, r.task_id, r.root); if (!seen.has(t[0])) { seen.add(t[0]); recent.push(t); } if (recent.length > 9) break; }
  return {
    view: "person", path: at, title: `${o.handle}، من المساهمين في ضاد`, og: "profile", ttl: 300, robots: o.accepted ? "" : "noindex", trail: [["ضاد", "/"], ["المساهمون", "/people"], [o.handle]], desc: `${o.handle}: ${done(o.accepted)} في خدمة اللغة العربية وتراثها${K.length ? "، في " + K.slice(0, 3).map((x) => WK[x.section]).join("، و") : ""}.`,
    ld: { "@context": "https://schema.org", "@type": "ProfilePage", url: HOST + at, mainEntity: { "@type": "Person", name: o.display_name || o.handle, url: HOST + at, sameAs: "https://github.com/" + o.handle } },
    body: `<div class="pg-p one">${crumbs([["المساهمون", "/people"], [`<bdi dir="ltr">${esc(o.handle)}</bdi>`]])}<header class="ph-h">${face(o.handle, 148)}<div><h1 dir="ltr">${esc(o.handle)}</h1><p>${[o.display_name ? esc(o.display_name) : "", o.rank?.name ?? ""].filter(Boolean).join("، ")}${o.accepted ? `، ${done(o.accepted)}${days ? ` في ${count(days, ...DAYS)}` : ""}` : ""}</p></div>${o.accepted ? `<a class="btn" href="/certificate?u=${encodeURIComponent(o.handle)}">شهادة المساهمة</a>` : ""}</header>
${B.length ? `<div class="mds">${B.map((b) => `<span class="md ${esc(b.tier)}"><i></i><b>${esc(b.title)}</b><u>${TIER[b.tier] ?? ""}</u></span>`).join("")}</div>` : ""}
<div class="p-2"><section class="sec"><h2>ما خدمه</h2>${K.length ? `<ul class="kb-l">${K.slice(0, 10).map((x) => `<li><span>${WK[x.section]}</span><b>${N(x.n)}</b><u style="--w:${Math.max(0.012, x.n / m).toFixed(3)}"></u></li>`).join("")}</ul>` : '<p class="nt">لم يُقبل له عمل بعد.</p>'}</section>${recent.length ? `<section class="sec"><h2>آخر أعماله</h2><ul class="fd">${recent.map(([t, l]) => `<li><span>${l ? `<a href="${esc(l)}">${esc(t)}</a>` : esc(t)}</span></li>`).join("")}</ul></section>` : ""}</div>
${next?.gates?.length ? `<section class="sec"><h2>إلى مرتبة «${esc(next.name)}»</h2><ul class="kb-l gts">${[...next.gates].sort((a, b) => a.ok - b.ok).map(gate).join("")}</ul></section>` : ""}</div>`,
  };
}

export async function certificate(c) {
  const { env, q } = c, code = /^[A-Z0-9]{6,16}$/i.test((q.code ?? "").trim()) ? q.code.trim().toUpperCase() : "", h = okName(q.u) ? q.u : "", d = code || h ? await api(env, "/api/certificate?" + (code ? "code=" + code : "u=" + encodeURIComponent(h))) : null, base = { view: "person", path: "/certificate", robots: "noindex,follow", title: "شهادة المساهمة", desc: "شهادة بما قُبل للمساهم من عمل في ضاد، ولكل شهادة رمز يُتحقق به من صحتها.", ttl: 120 };
  const check = `<section class="sec np"><h2>تحقق من شهادة</h2><form class="fl-r in" action="/certificate"><label class="sq"><span class="vh">رمز الشهادة</span><input name="code" autocomplete="off" dir="ltr" placeholder="رمز الشهادة" value="${esc(q.code ?? "")}" required></label><button class="btn">تحقق</button></form></section>`, cr = crumbs([["المساهمون", "/people"], ["شهادة المساهمة"]]);
  if (!d?.handle) return { ...base, status: q.code || q.u ? 404 : 200, body: `<div class="pg-p">${cr}${q.code ? none("لا شهادة بهذا الرمز", "تأكد من الرمز كما كُتب أسفل الشهادة.") : q.u ? none("لا شهادة بهذا الاسم", "تصدر الشهادة لمن قُبل له عمل واحد على الأقل.", '<a class="btn" href="/people">كل المساهمين</a>') : "<header><h1>شهادة المساهمة</h1><p>لكل مساهم شهادة بما قُبل من عمله، تُطبع من صفحته.</p></header>"}${check}</div>` };
  const at = `/certificate?code=${d.code}`, K = (d.kinds ?? []).filter((x) => WK[x.section]);
  return { ...base, path: at, title: `شهادة المساهمة، ${d.handle}`, body: `<div class="pg-p crt-p">${cr}<h1 class="vh">شهادة المساهمة، ${esc(d.handle)}</h1><article class="crt lg"><span class="logo">ضاد</span><p>يشهد مشروع ضاد أن</p>${d.name ? `<b>${esc(d.name)}</b>` : ""}<b dir="ltr">${esc(d.handle)}</b><p>قُبل له ${done(d.accepted)} في خدمة اللغة العربية وتراثها${d.days ? `، في ${count(d.days, ...DAYS)}` : ""}${K.length ? `، منها: ${K.slice(0, 5).map((x) => WK[x.section]).join("، و")}` : ""}.</p>${d.crafts?.length ? `<p>ألقاب الصنعة: ${d.crafts.map(esc).join("، ")}</p>` : ""}${d.goals?.length ? `<p>أهداف أتمّها مع غيره: ${d.goals.map((g) => `«${esc(g)}»`).join("، ")}</p>` : ""}<i>${day(d.issued_on)}</i><small>رمز التحقق <bdi dir="ltr">${esc(d.code)}</bdi><br><bdi dir="ltr">dhadproject.org${esc(at)}</bdi></small></article>
<div class="acts np"><button type="button" class="btn pri" data-print>اطبعها</button>${copyBtn(HOST + at, "انسخ رابطها")}<a class="btn" href="/people/${encodeURIComponent(d.handle)}">صفحة المساهم</a></div>${check}</div>` };
}
