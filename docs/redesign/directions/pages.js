/* ---------- the pages that all three designs share, each built around the state of a text ---------- */
const MENU = `<svg viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/></svg>`;
const HINT = { poem: "اضغط على أي بيت لترى وزنه ومصادره", quran: "اضغط على أي آية لترى معناها وإعرابها", prose: "اضغط على أي فقرة لتستخدمها", lines: "اضغط على أي سطر لترى صورته في الكتاب", wipe: "اسحب الخط لتقارن النص بالصورة" };
const bookLine = i => { const r = CAT[i], s = stateOf(r); return `<div class="bl s${s}"><a href="${U("work/" + i)}" data-work="${i}">${cover(r)}<span class="bl-t"><b>${esc(r[0])}</b><i>${[by(r), size(r)].filter(Boolean).join("، ")}</i>${badge(s)}</span></a>${s < 2 ? `<button type="button" class="btn" data-give="${esc(r[0])}">تطوّع له</button>` : `<a class="btn" href="${U(REAL(r) ? "read/" + REAL(r) : "work/" + i)}">اقرأ</a>`}</div>`; };
const stTabs = n => `<nav class="sts" aria-label="حال النص">${[["", "الكل", n[0] + n[1] + n[2]], ["2", "مفتوح للجميع", n[2]], ["0", "ينتظر متطوّعاً", n[0] + n[1]]].map(([v, t, c]) => `<a href="${U("lib", { ...S.q, p: "", w: v })}"${(S.q.w || "") === v ? ' aria-current="page"' : ""}>${v ? dot(+v) : ""}${t}<i>${N(c)}</i></a>`).join("")}</nav>`;
/* a book as its pages: each cell is a page, or an equal share of a long book */
function cells(r) {
  const n = r[5] || 1, per = Math.ceil(n / 240), c = Math.ceil(n / per), s = stateOf(r), one = REAL(r) === "scan" ? 31 : -1, u = UNIT[KINDS[r[3]]];
  return `<figure class="cel"><div aria-hidden="true">${Array.from({ length: c }, (_, i) => `<i class="s${s === 2 ? 2 : i === one ? 1 : 0}"></i>`).join("")}</div><figcaption>${s === 2 ? `<span>${dot(2)}${size(r)}، كلها مفتوحة</span>` : `<span>${dot(0)}${per > 1 ? `${size(r)}، كل مربع ${count(per, ...u)}` : `${count(one >= 0 ? n - 1 : n, ...u)} تنتظر متطوّعاً`}</span>${one >= 0 ? `<span>${dot(1)}صفحة كُتبت وتنتظر التحقق</span>` : ""}`}</figcaption></figure>`;
}
const P = {
  lib() {
    const { rows, n, st } = pick(S.q), per = 24, flt = ["k", "h", "c"].filter(f => S.q[f]).length;
    return `<div class="pg-l"><header><h1>الكتب والنصوص</h1>${field("ql")}</header>${stTabs(st)}<div class="fl-r"><button class="btn fb" data-filter>تصفية${flt ? ` (${num(flt)})` : ""}</button>${["k", "h", "c"].map(f => selectOf(f, n)).join("")}${sortSel()}</div>${chips()}${rows.length ? `<p class="cnt">${works(rows.length)}</p><div class="bls">${slice(rows, per).map(bookLine).join("")}</div>${pager(rows.length, per)}` : none()}</div>`;
  },
  search: q => `<div class="pg-l"><header><h1>الكتب والنصوص</h1>${field("ql")}</header>${results(q)}</div>`,
  work(i) {
    const r = CAT[i], s = stateOf(r), k = kin(i), ln = linesOf(r), t = REAL(r), kind = TYPE_OF[KINDS[r[3]]];
    return `<div class="pg-w s${s}"><header>${cover(r)}<div>${badge(s)}<h1>${esc(r[0])}</h1><p class="by-l">${by(r)}</p><div class="acts">${s < 2 ? giveBtn(KINDS[r[3]] === "tr" ? "تطوّع لترجمته" : t === "scan" ? "تطوّع للتحقق منه" : "تطوّع لكتابته", r[0]) : ""}${t ? `<a class="btn${s === 2 ? " pri" : ""}" href="${U("read/" + t)}">${t === "scan" ? "اقرأ الصفحة ٣٠" : "اقرأ"}</a>` : `<a class="btn${s === 2 ? " pri" : ""}" href="${U("read/" + kind)}">مثال: ${TYPES.find(x => x[0] === kind)[1]}</a>`}${s === 2 ? `<a class="btn" href="${U("use")}">استخدمه</a>` : ""}</div>${t ? "" : `<p class="pn">نص هذا العمل ليس في النموذج.</p>`}</div></header>
    <section class="w-c"><h2>${s === 2 ? "النص كامل ومفتوح للجميع" : "ما كُتب منه وما بقي"}</h2>${cells(r)}</section>
    <div class="w-2"><section><h2>عن الكتاب</h2>${factList(r)}${copyList(i)}</section>${ln ? `<section><h2>من أبياته</h2>${ln}</section>` : ""}</div>
    ${k.same.length ? `<section><h2>للمؤلف نفسه</h2><div class="bls">${k.same.slice(0, 4).map(bookLine).join("")}</div>${k.same.length > 4 ? `<a class="more" href="${U("lib", { a: r[1] })}">كل أعماله، ${N(k.all)}${I.go}</a>` : ""}</section>` : ""}</div>`;
  },
  /* reading: the text first; what stands behind it is one quiet line and one button */
  read(t, how, aside = "") {
    const s = TSTATE[t], L = tocItems(t).length, act = s < 2 ? giveBtn(t === "tr" ? "تطوّع لترجمتها" : "تطوّع للتحقق منها", CAT[bookOf[t]()][0]) : TAKE[t] ? useBtn(t) : copyBtn(t);
    return `<div class="pg-r t-${t}${aside ? " two" : ""}"><article><header>${readCrumbs(t)}<h1>${META[t].t}</h1><p>${metaLine(t)}</p></header><div class="r-bar s${s}"><i class="prg" aria-hidden="true"></i><p>${dot(s)}<b>${ST[s]}</b><span>${WHY[t]}</span></p><div>${L ? `<button class="ib" data-toc aria-label="المحتوى">${I.shelf}</button>` : ""}<button class="ib" data-aa aria-label="راحة القراءة" aria-expanded="false">أأ</button>${act}</div></div>${HINT[t === "scan" ? how : t] ? `<p class="hnt">${HINT[t === "scan" ? how : t]}</p>` : ""}<div class="rd">${t === "scan" ? T.scan(how) : T[t]()}</div><footer>${metaFacts(t)}${copyBtn(t)}</footer></article>${aside}</div>`;
  },
  give: () => `<div class="pg-g"><header><h1>تطوّع بذكائك الاصطناعي</h1><p>ملايين الصفحات من تراث العربية صورٌ لا يصل إليها البحث. نطلب من الذكاء الاصطناعي الذي تستخدمه مهمة صغيرة منها، ولو مرة واحدة.</p></header>
    <section class="g-1"><h2><i>١</i>في ماذا يساعد؟</h2>${kindPick()}</section><section class="g-2"><h2><i>٢</i>انسخ هذه الجملة والصقها فيه</h2>${askBox()}<p class="nt">تُحسب المهام من اشتراكك أنت في Claude أو Codex. وتحتاج إلى Node وgit على حاسوبك، وحساب GitHub ليُنسب العمل إليك.</p></section><section class="g-4"><h2><i>٣</i>ماذا يحدث بعد ذلك؟</h2><ol><li><b>ينجز المهمة</b>يقرأ ذكاؤك الاصطناعي الصفحة ويكتب ما فيها.</li><li><b>يُتحقق منها</b>يقرأ ذكاء متطوّع آخر الصفحة نفسها وحده، ونقارن بينهما.</li><li><b>تصير للجميع</b>إن اتفقا فُتح النص، وإن اختلفا سألنا ثالثاً.</li></ol></section>
    <div class="g-3"><section><h2>أكثر المتطوّعين</h2>${board()}</section><section><h2>أو تحقّق بنفسك</h2>${checkCard(1)}</section><section><h2>اقترح كتاباً</h2>${srcBox()}</section></div></div>`,
  use: () => `<div class="pg-u"><header><h1>استخدم النصوص في مشروعك</h1><p>النصوص مفتوحة للجميع. ضعها في موقعك أو تطبيقك أو بحثك، بلا مقابل ولا تسجيل.</p></header>
    <section class="u-1"><div><h2>ضع بيتاً في موقعك</h2>${takeBox("poem", 0)}</div>${siteView()}</section><section class="u-2">${tryBox()}</section>
    <section class="u-3"><h2>للمبرمجين</h2><div>${API.map(a => copyRow(a[0], HOST + a[0], a[1])).join("")}</div></section>
    <div class="u-4"><section><h2>للذكاء الاصطناعي الذي تستخدمه</h2><p>يتحقق من البيت أو الحديث قبل أن يذكره لك.</p>${copyRow("dhadproject.org/mcp", HOST + "/mcp")}</section><section><h2>البيانات كاملة</h2><p>كل النصوص ونتائج التحقق منها.</p>${copyRow("github.com/tahaalrowaily/dhad", "https://github.com/tahaalrowaily/dhad")}</section></div><p class="nt">اذكر المصدر. لبعض المصادر شروط، ومنها ما لا يسمح بالاستخدام التجاري.</p></div>`,
};
const STUDY = (k, i) => study(k, i).replace(/<div class="st-a">[\s\S]*?<\/div><\/div>$/, `<h3>استخدمه</h3>${takeBox(k, i, "text")}</div>`);
const menu = () => sheet(`<nav class="mn" aria-label="القائمة"><a href="${U("home")}">الرئيسية</a>${NAV().map(([t, h, on, d]) => `<a href="${h}"${on ? ' aria-current="page"' : ""}><b>${t}</b><i>${d}</i></a>`).join("")}</nav>`);
