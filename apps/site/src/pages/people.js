// The contributors: everyone whose AI did work that was accepted, one of them, and the certificate they can print.
import { HOST, N, copyBtn, count, crumbs, day, dot, esc, latin, letter, monthOf, more, none, num, pager, url } from "../kit.js";
import { WK, done, nameOf } from "../parts.js";
import { DOORS, lt } from "../doors.js";
import { api, often } from "../data.js";
import { latest, people as top, serve, workLink } from "../people.js";
import { TEAM } from "./home.js";
import { taskName } from "../tasks.js";

const TIER = { bronze: "برونزي", silver: "فضي", gold: "ذهبي", mutqin: "متقن", imam: "إمام" };
const DAYS = ["يوم", "يومين", "أيام", "يوماً"], WORKS = ["عمل واحد", "عملان", "أعمال", "عملاً", "عمل"], DOTS = ["نقطة واحدة", "نقطتان", "نقاط", "نقطة", "نقطة"], okName = (h) => /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(h ?? "");
/** The colour of a contributor's dots: by their place in the list, and one colour for all who come after the first few. */
const colour = (i) => TEAM[Math.min(i, TEAM.length - 1)];
/** A contributor's picture in the shape of a dot, held in their colour. */
const photo = (h, c, cls = "") => `<span class="pe-i${cls}" style="--pc:${c}" aria-hidden="true"><i>${esc(h[0].toUpperCase())}<img src="https://github.com/${encodeURIComponent(h)}.png?size=${cls ? 320 : 160}" alt="" loading="lazy" onerror="this.remove()"></i></span>`;
const cloud = (T, label, href = "") => `<${href ? `a class="cv" href="${href}"` : 'div class="cv" role="img"'} aria-label="${label}"><canvas data-dots="${esc(JSON.stringify(T))}"></canvas></${href ? "a" : "div"}>`;
const feed = (L, by) => `<ul class="rec">${L.map((x) => `<li><b>${workLink(x)}</b>${by ? nameOf(x[0]) : ""}</li>`).join("")}</ul>`;

export async function peoplePage(c) {
  const { env, C, q } = c, k = Object.hasOwn(WK, q.k ?? "") ? q.k : "", [P, last, ladder, thanks, stats] = await Promise.all([top(env, 24), latest(env, C, 10), often(env, "/api/ladder", 6 * 3600e3), often(env, "/api/thanks", 3600e3), often(env, "/api/quality")]), say = new Map(P.top.map((p) => [p.h, serve(p)]));
  const all = P.all.slice().sort((a, b) => b.accepted - a.accepted), place = new Map(all.map((o, i) => [o.handle, i])), B = k ? ((await often(env, "/api/leaderboard?section=" + k))?.owners ?? []).filter((o) => o.accepted > 0).sort((a, b) => b.accepted - a.accepted) : all, per = 50, p = Math.min(Math.max(1, Math.floor(+q.page) || 1), Math.max(1, Math.ceil(B.length / per)));
  const sum = all.reduce((a, o) => a + o.accepted, 0), few = all.slice(0, TEAM.length - (all.length > TEAM.length ? 1 : 0)), rest = all.slice(few.length).reduce((a, o) => a + o.accepted, 0), T = [...few.map((o, i) => [o.accepted, colour(i)]), ...(rest ? [[rest, TEAM.at(-1)]] : [])];
  const did = new Map(); for (const x of stats?.bySection ?? []) if (x.verdict === "ACCEPTED" && WK[x.section]) did.set(x.section, (did.get(x.section) ?? 0) + x.n); const kinds = [...did].sort((a, b) => b[1] - a[1]).map((x) => x[0]).slice(0, 9); if (k && !kinds.includes(k)) kinds.push(k);
  const TH = (thanks?.kinds ?? []).filter((x) => WK[x.section] && x.names?.length);
  return {
    view: "people", path: url("/people", { k, page: p > 1 ? p : "" }), title: k ? `المساهمون في ${WK[k]}` : "المساهمون", og: "website", ttl: 300, trail: [["ضاد", "/"], ["المساهمون"]], desc: `كل من قُبل لذكائه الاصطناعي عمل في ضاد${sum ? `: ${count(sum, ...WORKS)} حتى الآن` : ""}، وكل عمل يبقى باسم صاحبه.`,
    body: `<section class="band pp"><div class="wrap"><div class="b-t"><h1>المساهمون</h1><p>${sum ? `${count(sum, ...DOTS)}، كل نقطة عمل قُبل بعد الفحص. ويبقى باسم صاحبه.` : "كل عمل يُقبل بعد الفحص يصير نقطة باسم صاحبه."}</p><a class="btn pri" href="/give" data-sheet>${dot()}ضع نقطتك الأولى</a></div>${cloud(T, "نقاط المساهمين، لكل واحد لونه")}</div></section>
<section class="wrap pe"><nav class="chips fl" aria-label="نوع العمل">${["", ...kinds].map((v) => `<a class="chip" href="${url("/people", { k: v })}" data-keep${k === v ? ' aria-current="page"' : ""}>${v ? WK[v] : "الكل"}</a>`).join("")}</nav>
<ol start="${(p - 1) * per + 1}">${B.slice((p - 1) * per, p * per).map((o) => { const i = place.get(o.handle) ?? 99; return `<li${i < few.length ? ` data-who="${i}"` : ""}><a href="/people/${encodeURIComponent(o.handle)}">${photo(o.handle, colour(i))}<div><h2 dir="ltr">${esc(o.handle)}</h2><p>${[o.rank?.name, k ? WK[k] : say.get(o.handle)].filter(Boolean).join("، ")}</p></div><b>${count(o.accepted, ...WORKS)}</b></a></li>`; }).join("")}<li class="me"><a href="/give" data-sheet><span class="pe-i">${dot(0)}</span><div><h2>وهنا مكان اسمك</h2><p>تكفي مهمة واحدة</p></div></a></li></ol>${pager(B.length, per, p, (x) => url("/people", { k, page: x > 1 ? x : "" }))}</section>
<div class="wrap sec w-g"><section id="latest"><h2>آخر ما قُبل</h2>${last.length ? feed(last, true) : '<p class="lede">لم يُقبل عمل بعد.</p>'}${more("/log", "سجل العمل كله")}</section>
${ladder?.ranks?.length ? `<section id="ranks"><h2>المراتب</h2><p class="lede">من مراتب أهل الكتاب قديماً. ترتفع بالعمل المقبول وأيام العطاء، ولا تنزل.</p><ol class="rk">${ladder.ranks.map((r, i) => `<li><i>${num(i + 1)}</i><b>${r.name}</b><span>${r.points ? count(r.points, ...DOTS.slice(0, 4)) : "من أول مهمة"}</span></li>`).join("")}</ol></section>` : ""}</div>
${TH.length ? `<section class="wrap sec" id="thanks"><header class="s-h"><h2>شكر شهر ${monthOf(thanks.month)}</h2><p class="lede">أكثر من خدم كل نوع من العمل في ذلك الشهر.</p></header><ul class="rec two">${TH.slice(0, 16).map((x) => `<li><b>${WK[x.section]}</b><span>${x.names.slice(0, 4).map((n) => nameOf(n.handle)).join("، ")}</span></li>`).join("")}</ul></section>` : ""}`,
  };
}

/** One condition of the next rank: done, or how far it has come. */
const GATE = { points: "النقاط", days: "أيام العطاء", agreed: "اتفاق عمله مع عمل غيره", sentBack: "ما ردّه الفحص من عمله", silver: "الأوسمة الفضية", gold: "الأوسمة الذهبية" };
function gate(g) {
  const v = (x) => (typeof x === "number" ? x : Number(latin(x).replace(/[^\d.]/g, "")) || 0), pct = /٪/.test(String(g.need)), w = Math.min(1, v(g.have) / (v(g.need) || 1)), t = GATE[/^وافقه/.test(g.label) ? "agreed" : g.key] ?? g.label;
  if (g.ok) return `<li class="ok">${dot()}<span>${esc(g.label)}</span></li>`;
  if (!/\d/.test(latin(g.need))) return `<li>${dot(0)}<span>${esc(g.label)}</span></li>`;
  if (g.key === "sentBack") return `<li>${dot(0)}<span>${t}</span><b>${num(v(g.have))}٪، والمطلوب أقل من ${num(v(g.need))}٪</b></li>`;
  return `<li>${dot(0)}<span>${esc(t)}</span><b>${pct ? `${num(v(g.have))}٪، والمطلوب ${num(v(g.need))}٪` : `${N(v(g.have))} من ${N(v(g.need))}`}</b><u aria-hidden="true" style="--w:${(Math.max(0.012, w) * 100).toFixed(1)}%"></u></li>`;
}
export async function person(c, h) {
  if (!okName(h)) return null; const { env, C } = c, [o, lead] = await Promise.all([api(env, "/api/owner/" + encodeURIComponent(h)), often(env, "/api/leaderboard")]); if (!o?.handle) return null;
  const L = (lead?.owners ?? []).filter((x) => x.accepted > 0).sort((a, b) => b.accepted - a.accepted), at0 = L.findIndex((x) => x.handle === o.handle), col = colour(at0 < 0 ? 99 : at0);
  const K = (o.sections ?? []).filter((x) => WK[x.section]).sort((a, b) => b.n - a.n), days = o.stats?.days ?? 0, next = o.rank?.next, seen = new Set(), recent = [], B = (o.mastery ?? []).filter((x) => x.tier && x.title), at = "/people/" + o.handle;
  const D = DOORS.map((d) => [d, K.filter((x) => d.kinds.includes(x.section))]).map(([d, L]) => [d, L, L.reduce((a, x) => a + x.n, 0)]).filter((x) => x[2]).sort((a, b) => b[2] - a[2]);
  for (const r of o.recent ?? []) { const t = taskName(C, r.task_id, r.root); if (!seen.has(t[0])) { seen.add(t[0]); recent.push(["", ...t]); } if (recent.length > 9) break; }
  const G = next?.gates?.length ? `<section><h2>إلى مرتبة «${esc(next.name)}»</h2><ul class="gts">${[...next.gates].sort((a, b) => a.ok - b.ok).map(gate).join("")}</ul></section>` : "";
  return {
    view: "person", path: at, title: `${o.handle}، من المساهمين في ضاد`, og: "profile", ttl: 300, robots: o.accepted ? "" : "noindex", trail: [["ضاد", "/"], ["المساهمون", "/people"], [o.handle]], desc: `${o.handle}: ${done(o.accepted)} في خدمة اللغة العربية وتراثها${K.length ? "، في " + K.slice(0, 3).map((x) => WK[x.section]).join("، و") : ""}.`,
    ld: { "@context": "https://schema.org", "@type": "ProfilePage", url: HOST + at, mainEntity: { "@type": "Person", name: o.display_name || o.handle, url: HOST + at, sameAs: "https://github.com/" + o.handle } },
    body: `<section class="band pp one"><div class="wrap"><div class="b-t">${crumbs([["المساهمون", "/people"], [`<bdi dir="ltr">${esc(o.handle)}</bdi>`]])}<div class="p-h">${photo(o.handle, col, " big")}<div><h1 dir="ltr"${o.handle.length > 12 ? ' class="lg"' : ""}>${esc(o.handle)}</h1><p>${[o.display_name ? esc(o.display_name) : "", o.rank?.name ? `بمرتبة ${esc(o.rank.name)}` : ""].filter(Boolean).join("، ")}</p></div></div>
<p class="p-n">${o.accepted ? `${count(o.accepted, ...WORKS)}${days ? ` في ${count(days, ...DAYS)}` : ""}، وكل نقطة هنا عمل منها.` : "لم يُقبل عمل بعد."}</p>${o.accepted ? `<a class="btn" href="/certificate?u=${encodeURIComponent(o.handle)}">شهادة المساهمة</a>` : ""}</div>${o.accepted ? cloud([[o.accepted, col]], count(o.accepted, ...DOTS)) : ""}</div></section>
${B.length ? `<section class="wrap sec"><header class="s-h"><h2>الأوسمة</h2></header><ul class="mds">${B.map((b) => `<li class="md ${esc(b.tier)}">${dot({ bronze: 1, silver: 2, gold: 3 }[b.tier] ?? 3)}<b>${esc(b.title)}</b><span>${TIER[b.tier] ?? ""}</span></li>`).join("")}</ul></section>` : ""}
${D.length ? `<section class="wrap sec"><header class="s-h"><h2>العمل في كل باب</h2></header><ul class="srv">${D.map(([d, L, n]) => `<li>${lt(d.k)}<div><h3>${d.t}</h3><p>${L.map((x) => `<span>${WK[x.section]} ${N(x.n)}</span>`).join("، ")}</p></div><b>${count(n, ...WORKS)}</b></li>`).join("")}</ul></section>` : ""}
<div class="wrap sec w-g">${recent.length ? `<section><h2>آخر ما قُبل</h2>${feed(recent)}</section>` : ""}${G}</div>`,
  };
}

export async function certificate(c) {
  const { env, q } = c, code = /^[A-Z0-9]{6,16}$/i.test((q.code ?? "").trim()) ? q.code.trim().toUpperCase() : "", h = okName(q.u) ? q.u : "", d = code || h ? await api(env, "/api/certificate?" + (code ? "code=" + code : "u=" + encodeURIComponent(h))) : null, base = { view: "person", path: "/certificate", robots: "noindex,follow", title: "شهادة المساهمة", desc: "شهادة بما قُبل للمساهم من عمل في ضاد، ولكل شهادة رمز يُتحقق به من صحتها.", ttl: 120 };
  const check = `<section class="wrap sec np"><header class="s-h"><h2>تحقق من شهادة</h2></header><form class="wdf cd-f" action="/certificate"><input name="code" aria-label="رمز الشهادة" autocomplete="off" dir="ltr" placeholder="رمز الشهادة" value="${esc(q.code ?? "")}" required><button class="btn pri">تحقق</button></form></section>`, cr = crumbs([["المساهمون", "/people"], ["شهادة المساهمة"]]);
  if (!d?.handle) return { ...base, status: q.code || q.u ? 404 : 200, body: `<div class="wrap page-h">${cr}${q.code ? none("لا شهادة بهذا الرمز", "تأكد من الرمز كما كُتب أسفل الشهادة.") : q.u ? none("لا شهادة بهذا الاسم", "تصدر الشهادة لمن قُبل له عمل واحد على الأقل.", '<a class="btn" href="/people">كل المساهمين</a>') : '<h1>شهادة المساهمة</h1><p class="lede">لكل مساهم شهادة بما قُبل من عمله، تُطبع من صفحته.</p>'}</div>${check}` };
  const at = `/certificate?code=${d.code}`, K = (d.kinds ?? []).filter((x) => WK[x.section]);
  return { ...base, path: at, title: `شهادة المساهمة، ${d.handle}`, body: `<div class="wrap page-h np">${cr}</div><div class="wrap crt-p"><h1 class="vh">شهادة المساهمة، ${esc(d.handle)}</h1><article class="crt"><div class="crt-d">${cloud([[d.accepted, "#d6361b"]], count(d.accepted, ...DOTS))}</div><div class="crt-t"><span class="logo" role="img" aria-label="ضاد">${letter("name")}</span><p>يشهد مشروع ضاد أن</p>${d.name ? `<b>${esc(d.name)}</b>` : ""}<b dir="ltr">${esc(d.handle)}</b><p>قُبل له ${done(d.accepted)} في خدمة اللغة العربية وتراثها${d.days ? `، في ${count(d.days, ...DAYS)}` : ""}${K.length ? `، منها: ${K.slice(0, 5).map((x) => WK[x.section]).join("، و")}` : ""}.</p>${d.crafts?.length ? `<p>ألقاب الصنعة: ${d.crafts.map(esc).join("، ")}</p>` : ""}${d.goals?.length ? `<p>أهداف أتمّها مع غيره: ${d.goals.map((g) => `«${esc(g)}»`).join("، ")}</p>` : ""}<i>${day(d.issued_on)}</i><small>رمز التحقق <bdi dir="ltr">${esc(d.code)}</bdi><br><bdi dir="ltr">dhadproject.org${esc(at)}</bdi></small></div></article>
<div class="acts np"><button type="button" class="btn pri" data-print>اطبعها</button>${copyBtn(HOST + at, "انسخ رابطها")}<a class="btn" href="/people/${encodeURIComponent(d.handle)}">صفحة المساهم</a></div></div>${check}` };
}
