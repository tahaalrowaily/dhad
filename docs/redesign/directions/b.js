/* ---------- ب  المكتب: a place to work and read for hours. Side menu, list beside its book, text beside its notes. ---------- */
const IC = { home: '<svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/></svg>', quran: '<svg viewBox="0 0 24 24"><path d="M12 6c-2-1.6-5-2-8-1.6v13.4c3-.4 6 0 8 1.6 2-1.6 5-2 8-1.6V4.4c-3-.4-6 0-8 1.6zm0 0v13.4"/></svg>', hadith: '<svg viewBox="0 0 24 24"><circle cx="17" cy="6" r="2.4"/><circle cx="7" cy="12" r="2.4"/><circle cx="17" cy="18" r="2.4"/><path d="m14.9 7.3-5.8 3.4m0 2.6 5.8 3.4"/></svg>', poem: '<svg viewBox="0 0 24 24"><path d="M14 6h6M14 12h6M14 18h6M4 6h6M4 12h6M4 18h6"/></svg>', dict: '<svg viewBox="0 0 24 24"><path d="M6 4h12v16H6zM9.5 9h5M9.5 13h5"/></svg>' };
const B = {
  recent: () => { try { return JSON.parse(store.get("recent", "[]")).filter(t => META[t]); } catch { return []; } },
  shell(inner, cls = "") {
    const n = NAV(), ic = [I.shelf, IC.quran, IC.hadith, IC.poem, IC.dict], rc = B.recent().slice(0, 4), L = (t, h, on, i) => `<a href="${h}"${on ? ' aria-current="page"' : ""}>${i}<span>${t}</span></a>`;
    return `<a class="skip" href="#main">إلى المحتوى</a><div class="b-ap ${cls}"><aside class="b-sd"><div class="b-lo">${logo()}</div><button class="b-fi" data-search>${I.find}<span>ابحث</span><kbd>/</kbd></button><nav aria-label="الأقسام">${L("الرئيسية", U("home"), S.v === "home", IC.home)}${n.map((x, i) => L(x[0], x[1], x[2], ic[i])).join("")}${L("شارك", U("give"), S.v === "give", I.give)}</nav>${rc.length ? `<div class="b-rc"><h2>آخر ما قرأت</h2>${rc.map(t => `<a href="${U("read/" + t)}"${S.t === t ? ' aria-current="page"' : ""}>${META[t].t}</a>`).join("")}</div>` : ""}<button class="b-cm" data-aa aria-expanded="false"><b>أأ</b><span>راحة القراءة</span></button></aside>
    <div class="b-mn"><header class="b-ph">${logo()}<button class="ib" data-search aria-label="ابحث">${I.find}</button><button class="ib" data-aa aria-label="راحة القراءة" aria-expanded="false">أأ</button></header><main id="main" tabindex="-1">${inner}</main></div>
    <nav class="b-tb" aria-label="الأقسام">${L("الرئيسية", U("home"), S.v === "home", IC.home)}${L("المكتبة", U("lib"), S.v === "lib" || S.v === "work", I.shelf)}${L("القرآن", U("read/quran"), S.t === "quran", IC.quran)}${L("الشعر", U("lib", { k: "diwan" }), false, IC.poem)}${L("شارك", U("give"), S.v === "give", I.give)}</nav></div>`;
  },
  home() {
    const rc = B.recent()[0], t = rc || "poem", r = CAT[bookOf[t]()], v = D.poem.lines[9] || D.poem.lines[0], list = shelf([["رحلة ابن بطوطة"], ["الحيوان", "الجاحظ"], ["ديوان أبي تمام"], ["رسالة الغفران"], ["القانون في الطب"], ["معجم البلدان"], ["الشعر والشعراء"], ["الشوقيات"]]);
    return B.shell(`<div class="b-hm"><div class="b-top"><h1>ماذا تقرأ اليوم؟</h1>${field("qm")}</div>
    <div class="b-g"><a class="b-go" href="${U("read/" + t)}">${cover(r)}<div><p>${rc ? "تابع من حيث توقفت" : "ابدأ من هنا"}</p><h2>${META[t].t}</h2><i>${metaLine(t)}</i><span class="btn pri">${rc ? "تابع القراءة" : "اقرأ"}</span></div></a>
    <section class="b-ck">${checkCard(0)}</section></div>
    <section><div class="b-hh"><h2>كتب مختارة</h2><a class="more" href="${U("lib")}">المكتبة${I.go}</a></div><div class="b-bs">${list.map(card).join("")}</div></section>
    <section><div class="b-hh"><h2>العلوم</h2></div><div class="b-hl">${HALLS.map((h, i) => `<a href="${U("lib", { h: i })}"><i style="--c:${DYE[i][0][0]};--l:${DYE[i][0][1]};--m:${motif(i % 5, DYE[i][0][1]).replace(/"/g, "&quot;")}"></i><b>${h[0]}</b><span>${N(h[1])}</span></a>`).join("")}</div></section>
    <p class="b-op">${OPEN}</p></div>`);
  },
  /* the list stays; the chosen book opens beside it */
  side(i) { const r = CAT[i]; return `<div class="b-pv">${cover(r)}<h2>${esc(r[0])}</h2><p>${by(r)}</p><div class="b-pb">${readBtn(r)}<a class="btn" href="${U("work/" + i)}">صفحة الكتاب</a></div>${proNote(r)}${factList(r)}${linesOf(r)}</div>`; },
  lib() {
    const { rows, n } = pick(S.q), per = 40, pg = slice(rows, per);
    return B.shell(`<div class="b-lb"><section class="b-li"><header><div><h1>${esc(libTitle())}</h1><p>${works(rows.length)}</p></div><div class="b-fl"><button class="btn fb" data-filter>تصفية</button>${["k", "h", "c"].map(f => selectOf(f, n)).join("")}${sortSel()}</div>${chips()}</header>${rows.length ? `<ul class="b-tl">${pg.map((i, j) => { const r = CAT[i]; return `<li><a href="${U("work/" + i)}" data-side="${i}"${j ? "" : ' aria-current="true"'}><span class="sw" style="--c:${isText(r) ? DYE[r[4] < 0 ? 9 : r[4]][0][0] : "#d9cfb6"}"></span><b>${esc(r[0])}</b><span class="au">${by(r)}</span><span class="dt">${r[2] > 1 ? num(r[2]) + " هـ" : ""}</span><span class="kd">${KIND_AR[KINDS[r[3]]]}</span></a></li>`; }).join("")}</ul>${pager(rows.length, per)}` : none()}</section><aside class="b-si" aria-label="الكتاب المختار" aria-live="polite">${pg.length ? B.side(pg[0]) : ""}</aside></div>`, "wide");
  },
  work(i) {
    const r = CAT[i], k = kin(i), ln = linesOf(r), tb = L => `<ul class="b-tl sm">${L.map(j => { const x = CAT[j]; return `<li><a href="${U("work/" + j)}"><span class="sw" style="--c:${isText(x) ? DYE[x[4] < 0 ? 9 : x[4]][0][0] : "#d9cfb6"}"></span><b>${esc(x[0])}</b><span class="dt">${x[2] > 1 ? num(x[2]) + " هـ" : ""}</span></a></li>`; }).join("")}</ul>`;
    return B.shell(`<div class="b-wk">${crumbs([["المكتبة", U("lib")], r[4] >= 0 ? [HALLS[r[4]][0], U("lib", { h: r[4] })] : 0].filter(Boolean))}<div class="b-wh">${cover(r)}<div><h1>${esc(r[0])}</h1><p>${by(r)}</p><div class="b-pb">${readBtn(r)}<button class="btn" data-copy="${esc([r[1], r[0]].filter(Boolean).join("، "))}">${I.copy}<span class="lb">انسخ المصدر</span></button></div>${proNote(r)}</div></div>
    <div class="b-w2"><section><h2>عن الكتاب</h2>${factList(r)}${copyList(i)}</section>${ln ? `<section><h2>أبيات من الديوان</h2>${ln}</section>` : ""}${k.same.length ? `<section><h2>للمؤلف نفسه</h2>${tb(k.same.slice(0, 8))}${k.same.length > 8 ? `<a class="more" href="${U("lib", { a: r[1] })}">كل أعماله، ${N(k.all)}${I.go}</a>` : ""}</section>` : ""}<section><h2>من زمنه وعلمه</h2>${tb(k.near.slice(0, 8))}</section></div></div>`);
  },
  search: q => B.shell(`<div class="b-sr">${field("qr")}${results(q)}</div>`),
  has: t => ["poem", "quran", "prose"].includes(t),
  read(t) {
    const h = B.has(t);
    return B.shell(`<div class="b-rd t-${t}${h ? " two" : ""}"><article><div class="b-rb"><i class="prg" aria-hidden="true"></i>${readCrumbs(t)}<span class="sp"></span>${tocItems(t).length ? `<button class="ib" data-toc aria-label="المحتوى">${I.shelf}</button>` : ""}<button class="ib" data-aa aria-label="راحة القراءة" aria-expanded="false">أأ</button></div><header><h1>${META[t].t}</h1><p>${metaLine(t)}</p></header><div class="rd">${t === "scan" ? T.scan("boxes") : T[t]()}</div><footer>${metaFacts(t)}${copyBtn(t)}</footer></article>${h ? `<aside class="b-nt" aria-label="الشرح" aria-live="polite">${study(t, 0)}</aside>` : ""}</div>`, "wide");
  },
  give: () => B.shell(`<div class="b-gv"><h1>شارك ولو بسطر</h1><div class="b-g3"><section>${checkCard(1)}</section><section><h2>كلّف مساعدك الذكي</h2><p>انسخ هذا السطر إليه، وسيعمل في الكتب التي تنتظر.</p>${agentBox()}</section><section><h2>اقترح كتاباً</h2><p>أي كتاب عربي قديم، أو كتاب يستحق الترجمة.</p>${srcBox()}</section></div></div>`),
  bind() {
    if (S.v === "read") { const r = [S.t, ...B.recent().filter(x => x !== S.t)].slice(0, 5); store.set("recent", JSON.stringify(r)); if (B.has(S.t)) $(`[data-u="${S.t}:0"]`)?.classList.add("on"); }
  },
  click(t, e) { const a = t.closest("[data-side]"); if (a && innerWidth >= 1180 && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); $$("[data-side][aria-current]").forEach(x => x.removeAttribute("aria-current")); a.setAttribute("aria-current", "true"); const s = $(".b-si"); s.innerHTML = B.side(+a.dataset.side); s.scrollTop = 0; return true; } },
  open(k, i) { $$(".on[data-u]").forEach(x => x.classList.remove("on")); $(`[data-u="${k}:${i}"]`)?.classList.add("on"); const n = $(".b-nt"); if (n && n.offsetParent) { n.innerHTML = study(k, i); n.scrollTop = 0; } else sheet(study(k, i)); },
};
