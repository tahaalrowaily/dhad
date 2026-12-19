/* ---------- the contributors: their names stand where the work stands ---------- */
const TOTAL = X.ok, who = h => X.people.find(p => p.h === h), face = (p, s = 64) => `<img class="fc-i" src="${p.av}" width="${s}" height="${s}" alt="">`;
const done = n => count(n, "عمل", "عملان", "أعمال", "عملاً"), serve = p => p.kinds.slice(0, 2).map(k => WK[k[0]]).join("، و");
const nameOf = h => `<a class="nm" href="${U("person/" + h)}"><bdi dir="ltr">${h}</bdi></a>`;
const credit = h => { const p = who(h); return p ? `<a class="crd" href="${U("person/" + h)}">${face(p, 30)}<bdi dir="ltr">${h}</bdi></a>` : ""; };
/* the block that carries them on the home page: names as large as titles, then the place of the next one */
const peopleBand = () => `<section class="pb"><div><header><h2>المساهمون</h2><p>قُبل لهم ${N(TOTAL)} عمل حتى الآن، وكل عمل يبقى باسم صاحبه.</p></header><ol class="pb-l">${X.people.map(p => `<li><a href="${U("person/" + p.h)}">${face(p, 72)}<bdi dir="ltr">${p.h}</bdi><span><b>${done(p.n)}</b><i>${serve(p)}</i></span></a></li>`).join("")}<li class="nx"><a href="${U("give")}"><span class="fc-i">${I.plus}</span><em>وهنا مكان اسمك</em></a></li></ol><div class="pb-f"><h3>آخر ما قُبل</h3>${X.recent.slice(0, 3).map(r => `<p>${r[1]}${nameOf(r[0])}</p>`).join("")}<a class="more" href="${U("people")}">كل المساهمين${I.go}</a></div></div></section>`;
const KB = ["irab", "meter", "scan", "isnad", "proverb", "purpose", "gloss", "names"];
function peoplePage() {
  const k = S.q.k || "", L = X.people.map(p => [p, k ? (p.kinds.find(x => x[0] === k) || [0, 0])[1] : p.n]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), m = L[0]?.[1] || 1;
  return `<div class="pg-p"><header><h1>المساهمون</h1><p>كل من قُبل لذكائه الاصطناعي عمل في ضاد. ${N(TOTAL)} عمل حتى الآن، و${N(X.day)} منها في آخر يوم.</p></header>
  <nav class="sts" aria-label="نوع العمل">${[["", "الكل"], ...KB.map(x => [x, WK[x]])].map(([v, t]) => `<a href="${U("people", { k: v })}" data-keep${k === v ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
  <ol class="pl">${L.map(([p, n], i) => `<li><a href="${U("person/" + p.h)}"><i class="pl-n">${num(i + 1)}</i>${face(p, 72)}<span class="pl-t"><bdi dir="ltr">${p.h}</bdi><i>${k ? WK[k] : serve(p)}</i></span><span class="pl-c"><b>${N(n)}</b><u style="--w:${Math.max(.01, n / m).toFixed(3)}"></u></span></a></li>`).join("")}<li class="nx"><a href="${U("give")}"><i class="pl-n">${num(L.length + 1)}</i><span class="fc-i">${I.plus}</span><span class="pl-t"><em>وهنا مكان اسمك</em><i>تكفي مهمة واحدة</i></span></a></li></ol>
  <div class="p-2"><section class="sec"><h2>آخر ما قُبل</h2><ul class="fd">${X.recent.map(r => `<li><span>${r[1]}</span>${credit(r[0])}</li>`).join("")}</ul></section>
  <section class="sec"><h2>شكر شهر نوفمبر</h2><ul class="fd">${X.thanks.filter(t => WK[t[0]]).slice(0, 8).map(t => `<li><span>${WK[t[0]]}</span>${t[1].map(credit).join("")}</li>`).join("")}</ul></section></div>
  <section class="sec" id="ranks"><h2>المراتب</h2><p class="nt">ترتفع المرتبة بالأعمال المقبولة وأيام العطاء، ولا تنزل أبداً.</p><ol class="rk">${X.ranks.map((r, i) => `<li><i>${num(i + 1)}</i><b>${r[0]}</b><u>${r[1] ? count(r[1], "نقطة", "نقطتان", "نقاط", "نقطة") : "من أول مهمة"}</u></li>`).join("")}</ol></section>
  <section class="sec"><h2>المراجعون من أهل العلم</h2><p class="nt">عالم أو محقق يقابل النص بطبعة أو مخطوطة، ويوقّع باسمه. لم ينضم أحد بعد.</p><a class="btn" href="${U("hand", { at: "review" })}">تقدّم مراجعاً</a></section></div>`;
}
const medal = (t, tier) => `<span class="md ${tier}"><i></i><b>${t}</b><u>${{ bronze: "برونزي", silver: "فضي", gold: "ذهبي", mutqin: "متقن", imam: "إمام" }[tier] || ""}</u></span>`;
function personPage(h) {
  const p = who(h) || X.people[0], m = p.kinds[0][1], g = p.next;
  return `<div class="pg-p one">${crumbs([["المساهمون", U("people")], [`<bdi dir="ltr">${p.h}</bdi>`]])}<header class="ph-h">${face(p, 148)}<div><h1 dir="ltr">${p.h}</h1><p>${p.rank}، ${done(p.n)} في ${count(p.days, "يوم", "يومين", "أيام", "يوماً")}</p></div><button type="button" class="btn" data-cert="${p.h}">شهادة المساهمة</button></header>
  ${p.badges.length ? `<div class="mds">${p.badges.map(b => medal(b[0], b[1])).join("")}</div>` : ""}
  <div class="p-2"><section class="sec"><h2>ما خدمه</h2><ul class="kb-l">${p.kinds.filter(k => WK[k[0]]).slice(0, 8).map(k => `<li><span>${WK[k[0]]}</span><b>${N(k[1])}</b><u style="--w:${Math.max(.012, k[1] / m).toFixed(3)}"></u></li>`).join("")}</ul></section>
  <section class="sec"><h2>آخر أعماله</h2><ul class="fd">${p.recent.map(r => `<li><span>${r}</span></li>`).join("")}</ul></section></div>
  ${g ? `<section class="sec"><h2>إلى مرتبة «${g.name}»</h2><ul class="gt">${g.gates.map(x => `<li class="${x[1] ? "ok" : ""}">${x[1] ? I.ok : `<i class="dot"></i>`}<span>${x[0]}</span></li>`).join("")}</ul></section>` : ""}</div>`;
}
addEventListener("click", e => { const c = e.target.closest("[data-cert]"); if (!c) return; const p = who(c.dataset.cert); sheet(`<div class="lend"><h2>شهادة المساهمة</h2><div class="crt"><span class="logo">ضاد</span><p>يشهد مشروع ضاد أن</p><b dir="ltr">${p.h}</b><p>قُبل له ${done(p.n)} في خدمة اللغة العربية وتراثها، منها: ${p.kinds.slice(0, 3).map(k => WK[k[0]]).join("، و")}.</p><i>١٩ ديسمبر ٢٠٢٦</i></div><p class="nt">على الموقع تُطبع، ولكل شهادة رمز يُتحقق به من صحتها.</p></div>`); });
