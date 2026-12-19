/* ---------- أ  الرف: a modern library front. Covers lead, the menu stays on top. ---------- */
const A = {
  shell: inner => `<a class="skip" href="#main">إلى المحتوى</a><header class="hd-r"><div class="hd-i">${logo()}<nav class="nav" aria-label="الأقسام">${navLinks()}</nav>${S.v === "home" ? `<span class="sp"></span>` : field("qh")}<button class="ib hs-b" data-search aria-label="ابحث">${I.find}</button><a class="btn gv-b" href="${U("give")}">شارك</a><button class="ib" data-aa aria-label="راحة القراءة" aria-expanded="false">أأ</button><button class="ib mb" data-menu aria-label="القائمة"><svg viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/></svg></button></div></header><main id="main" tabindex="-1">${inner}</main>${foot()}`,
  row: (t, list, more) => `<section class="a-sh"><div class="a-hh"><h2>${t}</h2>${more ? `<a class="more" href="${more}">الكل${I.go}</a>` : ""}<div class="ar"><button data-sl="1" aria-label="السابق">${I.back}</button><button data-sl="-1" aria-label="التالي">${I.go}</button></div></div><div class="a-rl">${list.map(card).join("")}</div></section>`,
  home() {
    const hero = shelf([["رحلة ابن بطوطة"], ["ديوان المتنبي"], ["كتاب سيبويه"], ["البخلاء", "الجاحظ"], ["القانون في الطب"], ["ديوان عنترة بن شداد"], ["إحياء علوم الدين"], ["معجم البلدان"], ["الشوقيات"]]).concat(CAT.map((r, i) => PIC(r) && !isText(r) ? i : -1).filter(i => i >= 0 && KINDS[CAT[i][3]] === "scan").slice(0, 2)); const c = hero.splice(-2); hero.splice(2, 0, c[0]); if (c[1] != null) hero.splice(6, 0, c[1]);
    const ready = shelf([["ديوان أبي تمام"], ["الحيوان", "الجاحظ"], ["أدب الكاتب (أو) أدب الكتاب"], ["رسالة الغفران"], ["صحيح البخاري"], ["الشعر والشعراء"], ["الرسالة", "الشافعي"], ["القاموس المحيط"], ["معجم الأدباء"], ["ديوان امرؤ القيس"], ["آثار البلاد وأخبار العباد"], ["البيان والتبيين"]]);
    const tr = CAT.map((r, i) => KINDS[r[3]] === "tr" ? i : -1).filter(i => i >= 0), scans = CAT.map((r, i) => [i, r]).filter(([, r]) => KINDS[r[3]] === "scan" && PIC(r)).map(x => x[0]);
    const v = D.poem.lines[0];
    return A.shell(`<section class="a-he"><div class="a-ht"><h1>كتب العرب، مفتوحة لكل قارئ</h1><p>${OPEN}</p>${field("qm")}</div><div class="a-st">${hero.map((i, n) => `<a href="${U("work/" + i)}" data-work="${i}" style="--i:${n};--ar:${[.66, .7, .64, .72, .68][n % 5]}" aria-label="${esc(CAT[i][0])}، ${esc(first(CAT[i][1]))}">${cover(CAT[i])}</a>`).join("")}</div></section>
    <nav class="a-kd" aria-label="أنواع الكتب">${[["القرآن الكريم", U("read/quran"), "١١٤ سورة"], ["الحديث", U("lib", { h: 1 }), works(HALLS[1][1])], ["الشعر", U("lib", { h: 3 }), works(HALLS[3][1])], ["اللغة والمعاجم", U("lib", { h: 5 }), works(HALLS[5][1])], ["التاريخ والتراجم", U("lib", { h: 6 }), works(HALLS[6][1])], ["العلوم والطب", U("lib", { h: 8 }), works(HALLS[8][1])]].map(x => `<a href="${x[1]}"><b>${x[0]}</b><i>${x[2]}</i></a>`).join("")}</nav>
    ${A.row("ابدأ بواحد من هذه", ready, U("lib"))}
    <section class="a-vs"><a href="${U("read/poem")}"><p><span>${v[0]}</span><span>${v[1]}</span></p><i>المتنبي، على قدر أهل العزم</i><em>اقرأ القصيدة${I.go}</em></a></section>
    <section class="a-ce"><div class="a-hh"><h2>أربعة عشر قرناً</h2><p>كل عمود عدد كتب القرن الهجري</p></div>${bars()}</section>
    ${A.row("مصوَّرة، وتنتظر من يكتب نصها", [...scans, ...tr], U("lib", { k: "scan" }))}
    <section class="a-gv"><div><h2>سطر واحد منك يصحّح كتاباً</h2><p>قارن الصورة بالنص. لا تحتاج إلى حساب.</p><a class="more" href="${U("give")}">طرق أخرى للمشاركة${I.go}</a></div>${checkCard(0)}</section>`);
  },
  lib() {
    const { rows, n } = pick(S.q), per = 30;
    return A.shell(`<div class="wr"><header class="a-lh"><h1>${esc(libTitle())}</h1><p>${works(rows.length)}</p></header><div class="a-fl"><button class="btn fb" data-filter>تصفية</button>${["k", "h", "c"].map(f => selectOf(f, n)).join("")}${sortSel()}</div>${chips()}${rows.length ? `<div class="a-gr">${slice(rows, per).map(card).join("")}</div>${pager(rows.length, per)}` : none()}</div>`);
  },
  work(i) {
    const r = CAT[i], k = kin(i), ln = linesOf(r), set = DYE[r[4] < 0 ? 9 : r[4]], c = isText(r) ? set[seed(r[0] + r[1]) % set.length][0] : "#e9e2d0";
    return A.shell(`<div class="a-wk" style="--c:${c}"><div class="a-wc">${cover(r)}</div><div class="a-wt">${crumbs([["المكتبة", U("lib")], r[4] >= 0 ? [HALLS[r[4]][0], U("lib", { h: r[4] })] : 0].filter(Boolean))}<h1>${esc(r[0])}</h1><p class="a-wa">${by(r)}</p><div class="a-wb">${readBtn(r)}<button class="btn" data-copy="${esc([r[1], r[0]].filter(Boolean).join("، "))}">${I.copy}<span class="lb">انسخ المصدر</span></button></div>${proNote(r)}${factList(r)}${copyList(i)}</div></div>
    ${ln ? `<section class="a-ln"><h2>أبيات من الديوان</h2>${ln}</section>` : ""}${k.same.length ? A.row("للمؤلف نفسه", k.same.slice(0, 14), U("lib", { a: r[1] })) : ""}${A.row("من زمنه وعلمه", k.near, r[4] >= 0 ? U("lib", { h: r[4] }) : U("lib"))}`);
  },
  search: q => A.shell(`<div class="wr a-sr"><h1>${esc(q)}</h1>${results(q)}</div>`),
  read(t) {
    return A.shell(`<article class="a-rd t-${t}"><header>${readCrumbs(t)}<h1>${META[t].t}</h1><p>${metaLine(t)}</p></header><div class="a-tb"><i class="prg" aria-hidden="true"></i><div>${tocItems(t).length ? `<button data-toc>${I.shelf}<span>المحتوى</span></button>` : ""}<button data-aa aria-expanded="false"><b>أأ</b><span>راحة القراءة</span></button><button data-copy="${esc(META[t].cite)}">${I.copy}<span class="lb">انسخ المصدر</span></button></div></div><div class="rd">${t === "scan" ? T.scan("wipe") : T[t]()}</div><footer>${metaFacts(t)}</footer></article>`);
  },
  give: () => A.shell(`<div class="wr a-gp"><h1>شارك ولو بسطر</h1><div class="a-g3"><section class="w"><h2>راجع سطراً</h2>${checkCard(1)}</section><section><h2>كلّف مساعدك الذكي</h2><p>انسخ هذا السطر إليه، وسيعمل في الكتب التي تنتظر.</p>${agentBox()}</section><section><h2>اقترح كتاباً</h2><p>أي كتاب عربي قديم، أو كتاب يستحق الترجمة.</p>${srcBox()}</section></div></div>`),
  open(k, i) { $$(".on[data-u]").forEach(x => x.classList.remove("on")); $(`[data-u="${k}:${i}"]`)?.classList.add("on"); sheet(study(k, i)); },
};
