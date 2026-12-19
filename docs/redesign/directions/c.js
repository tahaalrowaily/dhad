/* ---------- ج  السؤال: search comes first. One large field, then each kind of text shown as itself. ---------- */
const C = {
  shell: (inner, cls = "") => `<a class="skip" href="#main">إلى المحتوى</a><header class="c-hd ${cls}"><div>${logo()}<nav class="nav" aria-label="الأقسام">${navLinks()}</nav>${S.v === "home" ? `<span class="sp"></span>` : field("qh")}<button class="ib hs-b" data-search aria-label="ابحث">${I.find}</button><a class="gv-b" href="${U("give")}">شارك</a><button class="ib" data-aa aria-label="راحة القراءة" aria-expanded="false">أأ</button><button class="ib mb" data-menu aria-label="القائمة"><svg viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/></svg></button></div></header><main id="main" tabindex="-1">${inner}</main>${foot()}`,
  /* the best-known writers of each century, counted from the catalogue */
  people() { const by = Array.from({ length: 14 }, () => new Map()); CAT.forEach(r => { const c = cent(r); if (c < 15 && r[1] && !/مجهول|مؤلف|جماعة|متعدد|^ال[^ ]+، *$|[a-z]/i.test(r[1]) && isText(r) && first(r[1]).length < 23) { const o = by[c - 1].get(r[1]) || [r[1], 0]; o[1] += 1 + (FAMOUS.test(r[1]) ? 60 : 0); by[c - 1].set(r[1], o); } }); return by.map(m => [...m.values()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0])); },
  home() {
    const v = D.poem.lines, q = D.quran, h = D.hadith, men = h.men.slice().reverse(), b = D.pics.covers.find(x => x[3] === "tr"), dict = D.dict.find(x => x[0] === "مقاييس اللغة") || D.dict[0], P = C.people();
    return C.shell(`<section class="c-he"><h1>اسأل تراث العربية</h1>${field("qm", "كلمة، أو بيت، أو كتاب، أو مؤلف")}<div class="c-ex"><span>جرّب</span>${["العزم", "الجاحظ", "لسان العرب", "رحلة"].map(x => `<a href="${U("search", { q: x })}">${x}</a>`).join("")}</div><p>${OPEN}</p></section>
    <section class="c-bn"><a class="t-poem" href="${U("read/poem")}"><h2>الشعر</h2><div class="p"><p><span>${v[0][0]}</span><span>${v[0][1]}</span></p><p><span>${v[1][0]}</span><span>${v[1][1]}</span></p></div><i>المتنبي</i></a>
    <a class="t-quran" href="${U("read/quran")}"><h2>القرآن الكريم</h2><p class="q">${q[1].t}</p><i>المعنى والإعراب لكل آية</i></a>
    <a class="t-hadith" href="${U("read/hadith")}"><h2>الحديث</h2><ol>${men.slice(-4).map(m => `<li>${m[0].replace(" رضي الله عنه", "")}</li>`).join("")}<li>البخاري</li></ol><i>من رواه، ومن أين وصل</i></a>
    <a class="t-dict" href="${U("read/dict")}"><h2>المعاجم</h2><div class="rt"><span>ح</span><span>ب</span><span>ب</span></div><i>الكلمة في سبعة معاجم معاً</i></a>
    <a class="t-scan" href="${U("read/scan")}"><h2>الكتب المصوَّرة</h2><span class="im"><img src="${D.pics.scan}" alt=""></span><i>الصورة ونصها</i></a>
    <a class="t-tr" href="${U("read/tr")}"><h2>كتب تُترجم</h2><span class="im"><img src="${b[2]}" alt=""></span><i>من لغات العالم إلى العربية</i></a>
    <a class="t-prose" href="${U("read/prose")}"><h2>كتب الأدب والعلم</h2><p>${esc(String(D.prose.paras[1].find(x => typeof x === "string")).slice(0, 190).replace(/\s\S*$/, ""))}…</p><i>البخلاء، الجاحظ</i></a></section>
    <section class="c-ix"><h2>تصفّح بالعلم</h2><div>${HALLS.map((x, i) => `<a href="${U("lib", { h: i })}"><b>${x[0]}</b><i>${N(x[1])}</i></a>`).join("")}</div></section>
    <section class="c-pl"><h2>أو بالمؤلف، قرناً بعد قرن</h2><ol>${P.map((L, i) => `<li><a class="n" href="${U("lib", { c: i + 1, s: "old" })}" aria-label="${centName(i + 1)}">${num(i + 1)}</a><div>${L.map(a => `<a href="${U("lib", { a })}">${esc(first(a))}</a>`).join("")}</div></li>`).join("")}</ol></section>
    <section class="c-gv"><div><h2>هل المكتوب مثل المطبوع؟</h2><p>جواب واحد منك يكفي لتصحيح سطر.</p><a class="btn" href="${U("give")}">طرق أخرى للمشاركة</a></div>${checkCard(0)}</section>`, "dk");
  },
  lib() {
    const { rows, n } = pick(S.q), per = 24;
    return C.shell(`<div class="c-lb"><aside class="c-fc" aria-label="تصفية">${facets(n)}</aside><section><header><div><h1>${esc(libTitle())}</h1><p>${works(rows.length)}</p></div><button class="btn fb" data-filter>تصفية</button>${sortSel()}</header>${chips()}${rows.length ? `<div class="c-ls">${slice(rows, per).map(bookRow).join("")}</div>${pager(rows.length, per)}` : none()}</section></div>`);
  },
  work(i) {
    const r = CAT[i], k = kin(i), ln = linesOf(r);
    return C.shell(`<div class="c-wk"><aside>${cover(r)}<div class="c-wb">${readBtn(r)}<button class="btn" data-copy="${esc([r[1], r[0]].filter(Boolean).join("، "))}">${I.copy}<span class="lb">انسخ المصدر</span></button></div>${proNote(r)}</aside><div>${crumbs([["المكتبة", U("lib")], r[4] >= 0 ? [HALLS[r[4]][0], U("lib", { h: r[4] })] : 0].filter(Boolean))}<h1>${esc(r[0])}</h1><p class="c-wa">${by(r)}</p>${factList(r)}${copyList(i)}${ln ? `<section><h2>أبيات من الديوان</h2>${ln}</section>` : ""}${k.same.length ? `<section><h2>للمؤلف نفسه</h2><div class="c-ls two">${k.same.slice(0, 6).map(bookRow).join("")}</div>${k.same.length > 6 ? `<a class="more" href="${U("lib", { a: r[1] })}">كل أعماله، ${N(k.all)}${I.go}</a>` : ""}</section>` : ""}<section><h2>من زمنه وعلمه</h2><div class="c-ls two">${k.near.slice(0, 6).map(bookRow).join("")}</div></section></div></div>`);
  },
  search: q => C.shell(`<div class="c-sr"><h1><span>نتائج</span> ${esc(q)}</h1>${results(q)}</div>`),
  read(t) {
    const L = tocItems(t).length;
    return C.shell(`<div class="c-rd t-${t}${L ? " two" : ""}">${L ? `<aside><h2>المحتوى</h2>${toc(t)}</aside>` : ""}<article><header>${readCrumbs(t)}<h1>${META[t].t}</h1><p>${metaLine(t)}</p><div class="c-ra">${L ? `<button class="btn tcb" data-toc>${I.shelf}المحتوى</button>` : ""}<button class="btn" data-aa aria-expanded="false">راحة القراءة</button>${copyBtn(t)}</div></header><div class="rd">${t === "scan" ? T.scan("lines") : T[t]()}</div><footer>${metaFacts(t)}</footer></article></div>`);
  },
  give: () => C.shell(`<div class="c-gp"><h1>شارك ولو بسطر</h1><section class="w"><h2>راجع سطراً</h2>${checkCard(1)}</section><section><h2>كلّف مساعدك الذكي</h2><p>انسخ هذا السطر إليه، وسيعمل في الكتب التي تنتظر.</p>${agentBox()}</section><section><h2>اقترح كتاباً</h2><p>أي كتاب عربي قديم، أو كتاب يستحق الترجمة.</p>${srcBox()}</section></div>`),
  /* the notes open under the line itself */
  open(k, i) {
    const u = $(`[data-u="${k}:${i}"]`), had = u?.classList.contains("on"); $$(".c-in").forEach(x => x.remove()); $$(".on[data-u]").forEach(x => x.classList.remove("on")); if (!u || had) return;
    u.classList.add("on"); const b = document.createElement(k === "poem" ? "li" : "div"); b.className = "c-in"; b.innerHTML = study(k, i); (k === "quran" ? $(".mus") : u).after(b);
    requestAnimationFrame(() => { const r = b.getBoundingClientRect(); if (r.bottom > innerHeight) scrollBy({ top: Math.min(r.bottom - innerHeight + 24, r.top - 220), behavior: calm ? "auto" : "smooth" }); });
  },
};
