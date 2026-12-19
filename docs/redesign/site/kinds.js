/* ---------- the library by kind: one famous line of each, then each kind in the order its own books keep ---------- */
const X = D.site, KIND_PAGES = [["quran", "القرآن الكريم"], ["hadith", "الحديث"], ["diwan", "الشعر"], ["dict", "المعاجم"], ["book", "كتب التراث"], ["proverb", "الأمثال"], ["scan", "الكتب المصوّرة"], ["tr", "كتب تُترجم"]];
const KN = Object.fromEntries(KIND_PAGES), nk = k => CAT.filter(r => KINDS[r[3]] === k).length, sumOf = (L, i) => L.reduce((a, x) => a + x[i], 0);
const DOOR = () => ({
  quran: ["١١٤ سورة", `<p class="q">﴿${D.suras[112][0].t}﴾</p>`], hadith: [count(sumOf(X.hadith, 3), "رواية", "روايتان", "روايات", "رواية"), `<p class="v">${D.hadith.matn}</p>`],
  diwan: [count(nk("diwan"), "ديوان", "ديوانان", "دواوين", "ديواناً"), `<p class="v two"><span>الخيل والليل والبيداء تعرفني</span><span>والسيف والرمح والقرطاس والقلم</span></p>`],
  dict: [count(X.dicts.length, "معجم", "معجمان", "معاجم", "معجماً"), `<p class="v"><b>صبر</b>${esc(X.sabr.find(e => e[0] === "الصحاح")[1].split(".")[0])}.</p>`],
  book: [count(nk("book"), "كتاب", "كتابان", "كتب", "كتاباً"), `<p class="v">البخلاء، والبيان والتبيين، وعيون الأخبار، والعقد الفريد</p>`],
  proverb: ["٧٬١٢٥ مثلاً", `<p class="v">إياك أعني واسمعي يا جارة</p>`], scan: [count(X.scans, "كتاب", "كتابان", "كتب", "كتاباً"), cut(55.2, .17, .63, 3.9, "سطر من كتاب مصوَّر")],
  tr: [count(X.shelfAll, "كتاب", "كتابان", "كتب", "كتاباً"), `<p lang="en" dir="ltr">${esc(D.tr.paras[1].split(",")[0])}…</p>`],
});
const doors = () => { const d = DOOR(); return `<div class="drs">${KIND_PAGES.map(([k, t]) => `<a class="dr-${k}" href="${U("kind/" + k)}"><span class="dr-t"><b>${t}</b><i>${d[k][0]}</i></span><span class="dr-x">${d[k][1].replace(/<(\/?)p/g, "<$1span")}</span>${I.go}</a>`).join("")}</div>`; };
/* the library's front: search, kinds, sciences, centuries */
const halls = () => { const n = HALLS.map((h, i) => [h[0], i, CAT.filter(r => r[4] === i).length]), m = Math.max(...n.map(x => x[2])); return `<div class="hls">${n.map(x => `<a href="${U("lib", { h: x[1] })}"><b>${x[0]}</b><i>${N(x[2])}</i><u style="--w:${(x[2] / m).toFixed(3)}"></u></a>`).join("")}</div>`; };
const cents = () => { const n = Array.from({ length: 14 }, (_, i) => CAT.filter(r => r[2] && cent(r) === i + 1).length), m = Math.max(...n); return `<div class="brs">${n.map((c, i) => `<a href="${U("lib", { c: i + 1 })}" style="--h:${(c / m).toFixed(3)}" aria-label="${centName(i + 1)}، ${N(c)}"><u>${N(c)}</u><i></i><span>${num(i + 1)}</span></a>`).join("")}</div>`; };
const libFront = () => `<div class="pg-l"><header><h1>اقرأ من تراث العربية</h1>${field("ql")}</header>${doors()}<section class="sec"><h2>بحسب العلم</h2>${halls()}</section><section class="sec"><h2>بحسب القرن الهجري</h2>${cents()}</section><a class="btn" href="${U("lib", { all: 1 })}">كل الكتب، ${N(CAT.length)}</a></div>`;

/* ---------- one page for each kind ---------- */
const head = (t, p, up = [["اقرأ", U("lib")]]) => `${crumbs([...up, [t]])}<header><h1>${t}</h1>${p ? `<p>${p}</p>` : ""}</header>`;
const seg = (f, L) => `<nav class="seg" aria-label="طريقة العرض">${L.map(([v, t]) => `<a href="${U(S.v + (S.t ? "/" + S.t : ""), { ...S.q, at: "", [f]: v })}"${(S.q[f] || "") === v ? ' aria-current="true"' : ""}>${t}</a>`).join("")}</nav>`;
const ERAS = [["الجاهلية", 0, 1], ["صدر الإسلام والعصر الأموي", 2, 132], ["العصر العباسي", 133, 656], ["بعد العباسيين", 657, 1213], ["العصر الحديث", 1214, 9999]];
const KP = {
  quran() {
    const s = X.suras.map((x, i) => [i + 1, ...x]); if (S.q.o === "len") s.sort((a, b) => b[2] - a[2]);
    return `${head("القرآن الكريم", "النص من مشروع تنزيل كما هو، حرفاً بحرف. وتحت كل آية تفسيرها وإعرابها.")}${seg("o", [["", "ترتيب المصحف"], ["len", "الأطول أولاً"]])}<div class="srs">${s.map(([n, t, v]) => `<${D.suras[n] ? `a href="${U("read/quran", { s: n })}"` : `button type="button" data-note="سورة ${t} على الموقع كاملة. في هذا النموذج ثماني سور تُقرأ: الفاتحة، والعصر، وقريش، والكوثر، والنصر، والإخلاص، والفلق، والناس."`}${D.suras[n] ? ' class="on"' : ""}><i>${num(n)}</i><b>${t}</b><u>${count(v, "آية", "آيتان", "آيات", "آية")}</u></${D.suras[n] ? "a" : "button"}>`).join("")}</div>`;
  },
  hadith() {
    const m = Math.max(...X.tabaqat);
    return `${head("الحديث", "كل رواية بسندها ورواتها، وما يوافقها في الكتب الأخرى.")}<div class="hbs">${X.hadith.map(b => { const i = CAT.findIndex(r => r[0] === b[0] && KINDS[r[3]] === "hadith"); return `<a href="${U("work/" + i)}" data-work="${i}">${cover(CAT[i])}<b>${b[0]}</b><i>${N(b[3])} رواية</i></a>`; }).join("")}</div>
    <section class="sec"><h2>أشهر الأحاديث</h2><a class="one-h" href="${U("read/hadith")}"><span class="v">${D.hadith.matn}</span><i>صحيح البخاري، ١</i></a></section>
    <section class="sec"><h2>كتب صحيح البخاري</h2><div class="ktb">${X.kutub.slice(0, S.q.more ? 999 : 24).map(([t, n]) => `<span><b>${esc(t.replace(/^كتاب /, ""))}</b><i>${N(n)}</i></span>`).join("")}</div>${S.q.more ? "" : `<a class="more" href="${U("kind/hadith", { more: 1 })}" data-keep>بقية الكتب، ${N(X.kutub.length - 24)}${I.go}</a>`}</section>
    <section class="sec"><h2>الرواة بحسب طبقاتهم</h2><p class="nt">٨٬٨٢٤ راوياً في «تقريب التهذيب»، من الصحابة إلى شيوخ أصحاب الكتب.</p><div class="brs tb">${X.tabaqat.map((n, i) => `<span style="--h:${(n / m).toFixed(3)}"><u>${N(n)}</u><i></i><span>${num(i + 1)}</span></span>`).join("")}</div>${S.full ? `<p class="mns"><span>رواة «إنما الأعمال بالنيات»</span>${D.hadith.men.map((m, i) => `<a href="${U("read/man", { n: H6[i] })}">${m[0].replace(" رضي الله عنه", "").replace(" عبد الله بن الزبير", "")}</a>`).join("")}</p>` : ""}</section>
    <section class="sec vow"><p><b>لا يُكتب حديث ولا يُغيَّر</b>نصه من طبعته كما هو.</p><p><b>لا حكم من عندنا</b>لا تُعرض درجة إلا إذا نصّ عليها الكتاب نفسه.</p><p><b>من الكتب المعتمدة</b>الكتب الستة والموطأ ومسند أحمد.</p></section>`;
  },
  diwan() {
    const L = CAT.map((r, i) => [r, i]).filter(x => KINDS[x[0][3]] === "diwan"), many = r => L.filter(x => x[0][1] === r[1]).length > 1;
    return `${head("الشعر", `${N(L.length)} ديواناً، فيها ${N(X.verses)} بيت، من الجاهلية إلى عصر النهضة.`)}<a class="one-h" href="${U("read/poem")}"><span class="v">على قدر أهل العزم تأتي العزائم</span><i>المتنبي، ${S.full ? "مشروحة ومُعربة" : "مشكولة وموزونة"}</i></a>${ERAS.map(([t, a, b]) => { const G = L.filter(([r]) => (r[2] || 9999) >= a && (r[2] || 9999) <= b).sort((x, y) => (x[0][2] || 9999) - (y[0][2] || 9999)); return G.length ? `<section class="sec"><h2>${t}<i>${N(G.length)}</i></h2><div class="dws">${G.map(([r, i]) => `<a href="${U("work/" + i)}">${many(r) ? `<b>${esc(r[0].replace(/^ديوان /, ""))}<small>${esc(first(r[1]))}</small></b>` : `<b>${esc(first(r[1]) || r[0].replace(/^ديوان /, ""))}</b>`}<i>${size(r)}</i></a>`).join("")}</div></section>` : ""; }).join("")}`;
  },
  dict() {
    const m = Math.max(...X.dicts.map(x => x[3])), D2 = X.dicts.slice().sort((a, b) => a[2] - b[2]);
    return `${head("المعاجم", "ابحث بكلمة واحدة في المعاجم كلها، من أقدمها إلى أحدثها.")}<form class="wdf" data-word><input aria-label="كلمة" value="صبر"><button class="btn pri">ابحث</button></form>
    <section class="sec"><ol class="tml">${D2.map(x => { const i = CAT.findIndex(r => r[0] === x[0] && KINDS[r[3]] === "dictionary"); return `<li><span class="tm-y">${num(x[2])} هـ</span><i style="--r:${(Math.sqrt(x[3] / m) * 46).toFixed(0)}px"></i><a href="${i >= 0 ? U("work/" + i) : U("lib", { k: "dictionary" })}"><b>${x[0]}</b><u>${x[1]}، ${count(x[3], ...UNIT.dictionary)}</u></a></li>`; }).join("")}</ol></section>`;
  },
  book() {
    const m = X.cites[0][1] + X.cites[0][2];
    return `${head("كتب التراث", "كتب مكتوبة كاملة، في الأدب والتاريخ واللغة والفقه وسائر العلوم.")}<a class="one-h" href="${U("read/prose")}"><span class="v">البخلاء، نوادر أهل خراسان</span><i>الجاحظ${S.full ? "، بحواشيه" : ""}</i></a><a class="one-h" href="${U("read/maqama")}"><span class="v">المقامة الأزاذية</span><i>بديع الزمان الهمذاني</i></a><section class="sec">${hallsOf("book")}</section><section class="sec"><h2>ما في الكتب من آيات وأبيات</h2><p class="nt">${N(X.quotes)} موضعاً تنقل فيه الكتب آية أو بيتاً. وهذه من أكثر الكتب نقلاً:</p><div class="qt">${X.cites.map(([t, a, b]) => `<p><b>${esc(t)}</b><span class="qt-b"><i class="a" style="--w:${(a / m).toFixed(3)}"></i><i class="b" style="--w:${(b / m).toFixed(3)}"></i></span><u>${num(a)} آية، ${num(b)} بيتاً</u></p>`).join("")}</div></section><a class="btn" href="${U("lib", { k: "book" })}">كل الكتب، ${N(nk("book"))}</a>`;
  },
  proverb: () => `${head("الأمثال", "من «مجمع الأمثال» للميداني و«جمهرة الأمثال» لأبي هلال العسكري.")}${famousProverbs()}<section class="sec"><h2>ومن «جمهرة الأمثال»</h2><ul class="prv">${X.proverbs.filter(p => !/^إياك أعني/.test(p)).slice(0, 36).map(p => `<li>${esc(p)}</li>`).join("")}</ul></section>`,
  scan() {
    const by = {}; for (const r of CAT) if (KINDS[r[3]] === "scan" && r[6] > 1500) { const y = Math.max(1820, Math.floor(r[6] / 10) * 10); by[y] = (by[y] || 0) + 1; } const L = Object.entries(by).map(([y, n]) => [+y, n]).sort((a, b) => a[0] - b[0]).filter(x => x[0] <= 1950), m = Math.max(...L.map(x => x[1])), W2 = CAT.map((r, i) => i).filter(i => KINDS[CAT[i][3]] === "scan" && FAMOUS.test(CAT[i][1]) && CAT[i][0].length < 30).sort((a, b) => weight[b] - weight[a]).slice(0, 8);
    return `${head("الكتب المصوّرة", "كتب طُبعت قديماً، صورها في مكتبات العالم، ونصها يكتبه المتطوّعون صفحةً صفحة.")}<a class="one-s" href="${U("read/scan")}">${cut(55.2, .1, .78, 10.5, "سطور من ديوان المتنبي، طبعة ١٨٦١")}<span><b>ديوان أبي الطيب المتنبي</b><i>طُبع سنة ١٨٦١، الصفحة ٥٤٨ والنص إلى جانبها</i></span></a>
    <section class="sec"><h2>بحسب سنة الطبع</h2><div class="brs pr-y" style="--n:${L.length}">${L.map(([y, n]) => `<span style="--h:${(n / m).toFixed(3)}"><u>${N(n)}</u><i></i><span>${num(y)}</span></span>`).join("")}</div></section><section class="sec"><h2>من هذه الكتب</h2><div class="bls">${W2.map(bookLine).join("")}</div></section><a class="btn" href="${U("lib", { k: "scan" })}">كل الكتب المصوّرة</a>`;
  },
  tr() {
    const sub = { stories: "القصص", children: "للأطفال", drama: "المسرح", poetry: "الشعر", philosophy: "الفلسفة", economics: "الاقتصاد", society: "المجتمع", education: "التعليم", law: "القانون", science: "العلوم", technology: "التقنية", medicine: "الطب", math: "الرياضيات", history: "التاريخ", travel: "الرحلات", biography: "السير", arabs: "العرب بأقلام الغرب", language: "اللغة", myths: "الأساطير", arts: "الفنون", essays: "المقالات", general: "متنوّعات", home: "البيت والطعام", nature: "الطبيعة" };
    return `${head("كتب تُترجم إلى العربية", "كتب من لغات العالم انتهت حقوق نشرها، تنتظر من يترجمها. تُعرض كل ترجمة بجانب أصلها.")}${S.full ? `<a class="one-h" href="${U("read/tr")}"><span class="v">${Z.alice[1].split(".")[0]}…</span><i>مغامرات أليس في بلاد العجائب، بالعربية</i></a>` : ""}<div class="cvs">${X.shelf.filter(b => b[6]).slice(0, 16).map(b => { const i = CAT.findIndex(r => r[0] === b[0] && KINDS[r[3]] === "tr"); return `<a href="${U("work/" + i)}" data-work="${i}">${cover(CAT[i])}<b>${esc(b[0])}</b><i>${esc(b[1])}</i></a>`; }).join("")}</div>
    <section class="sec"><h2>بحسب الموضوع</h2><div class="ktb">${X.subj.map(([k, n]) => `<span><b>${sub[k] || k}</b><i>${N(n)}</i></span>`).join("")}</div></section><a class="btn" href="${U("lib", { k: "tr" })}">من هذه الكتب</a>`;
  },
};
const hallsOf = k => { const n = HALLS.map((h, i) => [h[0], i, CAT.filter(r => r[4] === i && KINDS[r[3]] === k).length]).filter(x => x[2]), m = Math.max(...n.map(x => x[2])); return `<div class="hls">${n.map(x => `<a href="${U("lib", { k, h: x[1] })}"><b>${x[0]}</b><i>${N(x[2])}</i><u style="--w:${(x[2] / m).toFixed(3)}"></u></a>`).join("")}</div>`; };
const kindPage = k => `<div class="pg-k k-p-${k}">${KP[k]()}</div>`;
addEventListener("submit", e => { if (e.target.matches("[data-word]")) { e.preventDefault(); const w = bare($("input", e.target).value); w === "صبر" ? go(U("read/dict", { w: "sabr" })) : w === "حب" || w === "حبب" ? go(U("read/dict")) : go(U("search", { q: $("input", e.target).value })); } });
addEventListener("click", e => { const n = e.target.closest("[data-note]"); if (n) sheet(`<div class="lend"><h2>${$("b", n)?.textContent || "في النموذج"}</h2><p>${n.dataset.note}</p></div>`); });
