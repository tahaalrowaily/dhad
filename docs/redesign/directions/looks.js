/* ---------- three designs of the same structure ---------- */
const topBar = inner => `<a class="skip" href="#main">إلى المحتوى</a><header class="top"><div>${logo()}<nav class="nav" aria-label="الموقع">${navLinks()}</nav><span class="sp"></span><button class="ib" data-search aria-label="ابحث">${I.find}</button><button class="ib aa-b" data-aa aria-label="راحة القراءة" aria-expanded="false">أأ</button>${giveBtn("تطوّع")}<button class="ib mb" data-menu aria-label="القائمة">${MENU}</button></div></header><main id="main" tabindex="-1">${inner}</main>${foot()}`;

/* أ  السطر: follow one line from the printed page to everyone. The highlighter touches only what is trusted. */
const A = {
  home: () => topBar(`<section class="ln-h">${says}<p class="ms-a">${ASKS}</p><div class="ln-a">${giveBtn()}<a class="btn" href="${U("lib")}">اقرأ النصوص</a></div></section>
    <section class="ln-d" data-steps data-step="4"><h2>كيف نتحقق من كل كلمة؟</h2><div class="ln-s">${strip()}<p class="ln-y">سطر من كتاب طُبع سنة ١٩٢٢</p><div class="ln-r">${READS.map((r, i) => `<p class="r${i + 1}"><b>${r[0]}</b><span>${HEAD} <em>${r[1]}</em></span></p>`).join("")}</div>
      <p class="ln-f"><span>${HEAD} الحجون</span></p><p class="ln-c">${CAP.map(c => `<span>${c}</span>`).join("")}</p></div></section>
    <section class="ln-n"><p><b>${N(LIVE.pages)}</b>صفحة مصوَّرة تنتظر متطوّعاً</p><p><b>${N(LIVE.day)}</b>مهمة أنجزها المتطوّعون في آخر يوم</p><p><b>${N(CAT.filter(isText).length)}</b>كتاباً وديواناً ومعجماً مفتوح للجميع</p></section>
    <section class="ln-w"><h2>بماذا يخدم ذكاؤك الاصطناعي العربية؟</h2>${WORK().map(w => `<article class="s${w.s}"><h3>${w.t}</h3><div class="be">${w.a}</div><div class="af">${w.b}</div><div class="do">${w.s === 2 ? `<a class="btn" href="${U(w.go)}">اقرأ</a>` : `<button type="button" class="btn" data-give="" data-wk="${w.k}">تطوّع</button>`}</div></article>`).join("")}</section>
    <section class="ln-u"><div><h2>استخدم النصوص في مشروعك</h2><p>في موقعك أو تطبيقك أو بحثك، بلا مقابل.</p>${takeBox("poem", 0)}</div>${siteView()}</section>
    <section class="ln-p"><div><h2>أكثر المتطوّعين</h2>${board()}</div><div><h2>تحقّق بنفسك</h2>${checkCard(0)}</div></section>`),
  page: (h, v) => topBar(h), get how() { return innerWidth < 700 ? "lines" : "wipe"; }, bind() { if (S.v === "home") steps($("[data-steps]"), [500, 2600, 2400, 2000]); },
  open(k, i) { on(k, i); sheet(STUDY(k, i)); },
};

/* ب  الورشة: the work itself on a table. Three columns are the three states; a card moves as it is agreed. */
const card3 = (w, mv = "") => `<article class="kc${mv}"><h3>${w.t}</h3><div>${w.s === 0 ? w.a : w.b}</div>${w.s === 2 ? useOr(w) : `<button type="button" class="btn" data-give="" data-wk="${w.k}">${w.s ? "تطوّع للتحقق منه" : "تطوّع لترجمته"}</button>`}</article>`;
const useOr = w => `<div class="kc-a"><a class="btn" href="${U(w.go)}">اقرأ</a>${w.k === "meter" ? useBtn("poem", 0, "استخدمه", "btn") : w.k === "irab" ? useBtn("quran", 1, "استخدمه", "btn") : ""}</div>`;
const IC = { home: '<svg viewBox="0 0 24 24"><path d="M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v11h-4z"/></svg>', give: '<svg viewBox="0 0 24 24"><path d="M12 19V6m-5 5 5-5 5 5"/></svg>', read: I.home, use: '<svg viewBox="0 0 24 24"><path d="m8 8-4 4 4 4m8-8 4 4-4 4"/></svg>' };
const B = {
  shell(inner) {
    const n = NAV(), L = (t, h, o, i) => `<a href="${h}"${o ? ' aria-current="page"' : ""}>${i}<span>${t}</span></a>`, all = L("الورشة", U("home"), S.v === "home", IC.home) + n.map((x, i) => L(x[0], x[1], x[2], [IC.give, IC.read, IC.use][i])).join("");
    return `<a class="skip" href="#main">إلى المحتوى</a><div class="fr"><aside class="sd">${logo()}<nav aria-label="الموقع">${all}</nav><div class="sd-f"><button data-search>${I.find}<span>ابحث</span></button><button data-aa aria-expanded="false"><b>أأ</b><span>راحة القراءة</span></button></div></aside><div class="mn-c"><header class="ph">${logo()}<span class="sp"></span><button class="ib" data-search aria-label="ابحث">${I.find}</button><button class="ib" data-aa aria-label="راحة القراءة" aria-expanded="false">أأ</button></header><main id="main" tabindex="-1">${inner}</main></div><nav class="tb" aria-label="الموقع">${all}</nav></div>`;
  },
  home() {
    const w = WORK(), g = s => w.filter(x => x.s === s), waitB = waiting(3);
    return B.shell(`<div class="ws"><header><div>${says}</div><div class="ws-a"><h2>تطوّع بذكائك الاصطناعي</h2><p>${ASKS}</p>${askBox()}</div></header>
      <div class="kb" data-steps data-step="3"><section class="s0"><h2>${dot(0)}${ST[0]}</h2><article class="kc mv m0"><h3>سطر من كتاب طُبع سنة ١٩٢٢</h3><div>${strip()}</div></article>${waitB.map(i => `<a class="kb-b" href="${U("work/" + i)}" data-work="${i}">${cover(CAT[i])}<span><b>${esc(CAT[i][0])}</b><i>${size(CAT[i])}</i></span></a>`).join("")}${g(0).map(x => card3(x)).join("")}<a class="more" href="${U("lib", { w: 0 })}">كل ما ينتظر متطوّعاً${I.go}</a></section>
      <section class="s1"><h2>${dot(1)}${ST[1]}</h2><article class="kc mv m1"><h3>قرأه متطوّعان بذكائهما الاصطناعي</h3><div class="two-r"><p class="v">${HEAD} <em>الحجون</em></p><p class="v x">${HEAD} <em>الجبون</em></p><p class="v y">${HEAD} <em>الحجون</em></p></div><p class="nt"><span>اختلفا في كلمة، فنسأل ثالثاً</span></p></article>${g(1).map(x => card3(x)).join("")}</section>
      <section class="s2"><h2>${dot(2)}${ST[2]}</h2><article class="kc mv m2"><h3>اتفق اثنان</h3><div><p class="v">${HEAD} الحجون</p></div></article>${g(2).map(x => card3(x)).join("")}<a class="more" href="${U("lib", { w: 2 })}">كل النصوص المفتوحة${I.go}</a></section></div>
      <div class="ws-2"><section><h2>تحقّق بنفسك</h2>${checkCard(0)}</section><section><h2>أكثر المتطوّعين</h2>${board()}</section></div></div>`);
  },
  page: h => B.shell(h), how: "boxes", has: t => ["poem", "quran", "prose"].includes(t),
  aside: t => B.has(t) ? `<aside class="nts" aria-label="عن السطر المختار" aria-live="polite">${STUDY(t, 0)}</aside>` : "",
  bind() { if (S.v === "home") steps($("[data-steps]"), [700, 2800, 2800]); if (S.v === "read" && B.has(S.t)) on(S.t, 0); },
  open(k, i) { on(k, i); const n = $(".nts"); if (n?.offsetParent) { n.innerHTML = STUDY(k, i); n.scrollTop = 0; } else sheet(STUDY(k, i)); },
};

/* ج  البابان: the page is two halves. What people give is on the right; what everyone takes is on the left. */
const C = {
  home: () => topBar(`<section class="dr"><div class="gv">${says}<p>${ASKS}</p>${askBox()}</div><div class="tkn"><h2>والنصوص مفتوحة للجميع</h2><p>اقرأها، أو استخدمها في موقعك وبحثك وتطبيقك، بلا مقابل.</p>${field("qm", "ابحث عن بيت أو كتاب أو مؤلف")}<div class="dr-l"><a href="${U("lib", { w: 2 })}">تصفّح النصوص</a><a href="${U("use")}">استخدمها في مشروعك</a></div></div></section>
    <section class="mt" data-steps data-step="3"><div class="gv"><h2>كيف نتحقق من كل كلمة؟</h2>${strip()}<div class="mt-r">${READS.map((r, i) => `<p class="r${i + 1}"><b>${r[0]}</b><span>${HEAD} <em>${r[1]}</em></span></p>`).join("")}</div></div><div class="tkn"><p class="big">${HEAD} الحجون</p><p class="mt-c">${[CAP[1], CAP[2], CAP[3]].map(c => `<span>${c}</span>`).join("")}</p></div></section>
    <section class="pr-s"><article class="hd"><div class="gv"><h2>ما يفعله ذكاؤك الاصطناعي</h2></div><div class="tkn"><h2>ما يصل إلى الجميع</h2></div></article>${WORK().map(w => `<article class="s${w.s}"><div class="gv"><h3>${w.t}</h3><div class="be">${w.a}</div><p class="wt">${w.k === "translate" ? "١٢٧ مهمة تنتظر متطوّعاً" : `${N(LIVE.kinds.find(k => k[0] === w.k)[2])} مهمة تنتظر متطوّعاً`}</p></div><div class="tkn"><div class="af">${w.b}</div>${w.s === 2 ? `<a class="btn" href="${U(w.go)}">اقرأ</a>` : `<button type="button" class="btn" data-give="" data-wk="${w.k}">تطوّع</button>`}</div></article>`).join("")}</section>
    <section class="dr e"><div class="gv"><h2>أكثر المتطوّعين</h2>${board()}<a class="btn" href="${U("give")}">تطوّع معهم</a></div><div class="tkn"><h2>ضع بيتاً في موقعك</h2>${siteView()}<a class="btn" href="${U("use")}">انسخه</a></div></section>`),
  page: h => topBar(h), how: "lines", bind() { if (S.v === "home") steps($("[data-steps]"), [600, 2800, 2600]); },
  open(k, i) {
    const u = $(`[data-u="${k}:${i}"]`), had = u?.classList.contains("on"); $$(".in-l").forEach(x => x.remove()); $$(".on[data-u]").forEach(x => x.classList.remove("on")); if (!u || had) return;
    u.classList.add("on"); const b = document.createElement(k === "poem" ? "li" : "div"); b.className = "in-l"; b.innerHTML = STUDY(k, i); (k === "quran" ? $(".mus") : u).after(b);
    requestAnimationFrame(() => { const r = b.getBoundingClientRect(); if (r.bottom > innerHeight) scrollBy({ top: Math.min(r.bottom - innerHeight + 24, r.top - 320), behavior: calm ? "auto" : "smooth" }); });
  },
};
const on = (k, i) => { $$(".on[data-u]").forEach(x => x.classList.remove("on")); $(`[data-u="${k}:${i}"]`)?.classList.add("on"); };
for (const X of [A, B, C]) Object.assign(X, { lib: () => X.page(P.lib()), search: q => X.page(P.search(q)), work: i => X.page(P.work(i)), give: () => X.page(P.give()), use: () => X.page(P.use()), read: t => X.page(P.read(t, X.how, X.aside?.(t) || "")) });
addEventListener("click", e => { const w = e.target.closest("[data-wk]"); if (w) { want.kind = w.dataset.wk; $$(".ask:not([data-ask]), .ask[data-ask='']").forEach(a => { $("code", a).textContent = order(""); }); $$("[data-kind]").forEach(x => x.setAttribute("aria-pressed", x.dataset.kind === want.kind)); } }, true);
