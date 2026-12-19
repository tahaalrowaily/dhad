/* ---------- the pages of the site, each built around the state of a text ---------- */
const MENU = `<svg viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/></svg>`;
const HINT = { poem: "اضغط على أي بيت لترى وزنه ومصادره", quran: "اضغط على أي آية لترى معناها وإعرابها", prose: "اضغط على أي فقرة لتستخدمها", lines: "اضغط على أي سطر لترى صورته في الكتاب", wipe: "اسحب الخط لتقارن النص بالصورة" };
const bookLine = i => { const r = CAT[i], s = stateOf(r); return `<div class="bl s${s}"><a href="${U("work/" + i)}" data-work="${i}">${cover(r)}<span class="bl-t"><b>${esc(r[0])}</b><i>${[by(r), size(r)].filter(Boolean).join("، ")}</i>${badge(s)}</span></a></div>`; };
const stTabs = n => `<nav class="sts" aria-label="حال النص">${[["", "الكل", n[0] + n[1] + n[2]], ["2", "مفتوح للجميع", n[2]], ["0", "ينتظر متطوّعاً", n[0] + n[1]]].filter(x => !x[0] || x[2] || S.q.w === x[0]).map(([v, t, c]) => `<a href="${U("lib", { ...S.q, all: 1, p: "", w: v })}"${(S.q.w || "") === v ? ' aria-current="page"' : ""}>${v ? dot(+v) : ""}${t}<i>${N(c)}</i></a>`).join("")}</nav>`;
/* a book as its pages: each cell is a page, or an equal share of a long book */
function cells(r) {
  const n = r[5] || 1, per = Math.ceil(n / 240), c = Math.ceil(n / per), s = stateOf(r), one = REAL(r) === "scan" ? Math.floor(547 / Math.ceil((r[5] || 1) / 240)) : -1, u = UNIT[KINDS[r[3]]];
  return `<figure class="cel"><div aria-hidden="true">${Array.from({ length: c }, (_, i) => `<i class="s${s === 2 ? 2 : i === one ? 1 : 0}"></i>`).join("")}</div><figcaption>${s === 2 ? `<span>${dot(2)}${size(r)}، كلها مفتوحة</span>` : `<span>${dot(0)}${per > 1 ? `${size(r)}، كل مربع ${count(per, ...u)}` : `${count(one >= 0 ? n - 1 : n, ...u)} تنتظر متطوّعاً`}</span>${one >= 0 ? `<span>${dot(1)}صفحة كُتبت وتنتظر التحقق</span>` : ""}`}</figcaption></figure>`;
}
const isList = () => ["q", "a", "k", "h", "c", "w", "all", "p", "s"].some(k => S.q[k]);
const kindOf = r => ({ dictionary: "dict", proverbs: "proverb", narrators: "hadith" })[KINDS[r[3]]] || KINDS[r[3]];
/* views of one text: the plain text first, then what was added to it */
const VIEWS = { poem: [["", "النص"], ["wazn", "مع الوزن"]], quran: [["", "المصحف"], ["tafsir", "مع المعنى"], ["irab", "مع الإعراب"]] };
const viewed = t => { const v = S.q.v;
  if (t === "poem" && v === "wazn") return `<ol class="pm wz">${D.poem.lines.map((l, i) => `<li class="by" data-u="poem:${i}"><button class="by-n" data-open="poem:${i}" aria-label="ما وراء البيت ${num(i + 1)}">${num(i + 1)}</button>${[0, 1].map(h => `<div><div class="hs ${h ? "j" : "s"}">${l[h]}</div><div class="wz-f">${l[2 + h].split(" ").map(x => `<span>${x}</span>`).join("")}</div></div>`).join("")}</li>`).join("")}</ol>`;
  if (t === "quran" && v) return `<div class="qv">${D.quran.map((a, i) => `<section data-u="quran:${i}"><p class="q">${a.t} <button class="ay-n" data-open="quran:${i}" aria-label="الآية ${num(a.n)}"><span>${num(a.n)}</span></button></p>${v === "tafsir" ? `<p class="st-t">${esc(a.s)}</p>` : `<dl class="irb">${a.i.map(x => { const k = x.indexOf(":"); return `<div><dt>${x.slice(0, k)}</dt><dd>${x.slice(k + 1).trim()}</dd></div>`; }).join("")}</dl>`}</section>`).join("")}${v === "tafsir" ? `<p class="st-src">المختصر في تفسير القرآن الكريم، من موسوعة القرآن الكريم</p>` : ""}</div>`;
  return T[t](); };
/* whose work this text is, and what still waits in it */
const BY = { poem: [["تشكيل القصيدة ووزنها", "tahaalrowaily"]] };
const LEFT = { poem: ["gloss", "names", "irab"], quran: ["gloss", "lemma", "names"], hadith: ["gloss", "names", "rhetoric"], scan: ["scan"], tr: ["translate"] };
const LW = { gloss: "شرح الكلمات الصعبة", names: "التعريف بالأعلام", irab: "الإعراب", lemma: "جذور الكلمات", rhetoric: "البلاغة", scan: "قراءة ثانية للصفحة", translate: "الترجمة" };
const leftOf = t => LEFT[t] ? `<div class="lf"><h3>ما ينتظر متطوّعاً في هذا النص</h3><p>${LEFT[t].map(k => `<a href="${U("give", { k })}">${dot(0)}${LW[k]}</a>`).join("")}</p></div>` : "";
const surasOn = Object.keys(D.suras).map(Number);
const nextOf = t => { if (t !== "quran") return ""; const i = surasOn.indexOf(SURA), a = surasOn[i - 1], b = surasOn[i + 1], l = (n, c, w) => n ? `<a class="${c}" href="${U("read/quran", { s: n, v: S.q.v })}"><i>${w}</i><b>سورة ${suraName(n)}</b></a>` : "<span></span>"; return `<nav class="nx-s" aria-label="السور">${l(a, "", "السابقة في النموذج")}${l(b, "to", "التالية في النموذج")}</nav>`; };
const goalsBox = () => `<div class="gls">${X.goals.map(g => `<article><h3>${g[0]}</h3><p>${g[1]}</p><span class="br"><i style="width:${pct(g)}%"></i></span><p class="gl-n"><b>${N(g[2])}</b> من ${N(g[3])}</p><button type="button" class="lkb" data-give="" data-wk="${g[4]}">أساعد في هذا</button></article>`).join("")}</div>`;
const VOW = [["شطر من الشعر", "يقرأ برنامجك أشطراً بلا تشكيل، ويعيدها مشكولة بالترتيب نفسه."], ["لم يره من قبل", "نقيسه على أشطر قُبل تشكيلها بعد تسجيله."], ["والأقل خطأً أولاً", "يدخل البرنامج الترتيب بعد خمسين شطراً."]];
const P = {
  lib() {
    if (!isList()) return libFront();
    const { rows, n, st } = pick(S.q), per = 24, flt = ["k", "h", "c"].filter(f => S.q[f]).length;
    return `<div class="pg-l">${crumbs([["اقرأ", U("lib")], ["كل الكتب"]])}<header><h1>كل الكتب</h1>${field("ql")}</header>${stTabs(st)}<div class="fl-r"><button class="btn fb" data-filter>تصفية${flt ? ` (${num(flt)})` : ""}</button>${["k", "h", "c"].map(f => selectOf(f, n)).join("")}${sortSel()}</div>${chips()}${rows.length ? `<p class="cnt">${works(rows.length)}</p><div class="bls">${slice(rows, per).map(bookLine).join("")}</div>${pager(rows.length, per)}` : none()}</div>`;
  },
  kind: kindPage, people: peoplePage, person: personPage, hand: handPage, about: () => aboutPage("about"), trust: () => aboutPage("trust"), sources: () => aboutPage("sources"),
  search: () => `<div class="pg-l">${crumbs([["اقرأ", U("lib")], ["البحث"]])}<header><h1>البحث</h1>${field("ql")}</header>${results(S.q.q || "")}</div>`,
  work(n) {
    const i = +n, r = CAT[i], s = stateOf(r), k = kin(i), ln = linesOf(r), t = REAL(r), kind = TYPE_OF[KINDS[r[3]]], kp = kindOf(r);
    return `<div class="pg-w s${s}">${crumbs([["اقرأ", U("lib")], [KN[kp], U("kind/" + kp)], [esc(r[0].length > 30 ? r[0].slice(0, 28).replace(/\s\S*$/, "") + "…" : r[0])]])}<header>${cover(r)}<div>${badge(s)}<h1>${esc(r[0])}</h1><p class="by-l">${by(r)}</p><div class="acts">${s < 2 ? giveBtn(KINDS[r[3]] === "tr" ? "تطوّع لترجمته" : t === "scan" ? "تطوّع للتحقق منه" : "تطوّع لكتابته", r[0]) : ""}${t ? `<a class="btn${s === 2 ? " pri" : ""}" href="${U("read/" + t)}">${t === "scan" ? "اقرأ الصفحة ٥٤٨" : t === "tr" ? "اقرأ الأصل" : "اقرأ"}</a>` : `<a class="btn${s === 2 ? " pri" : ""}" href="${U("read/" + kind)}">مثال: ${TYPES.find(x => x[0] === kind)[1]}</a>`}</div>${t ? "" : `<p class="pn">نص هذا العمل ليس في النموذج.</p>`}</div></header>
    <section class="w-c"><h2>${s === 2 ? "النص كامل ومفتوح للجميع" : KINDS[r[3]] === "tr" ? "ما تُرجم منه وما بقي" : "ما كُتب منه وما بقي"}</h2>${cells(r)}</section>
    <div class="w-2"><section><h2>عن الكتاب</h2>${factList(r)}${copyList(i)}</section>${ln ? `<section><h2>من أبياته</h2>${ln}</section>` : ""}</div>
    ${k.same.length ? `<section><h2>للمؤلف نفسه</h2><div class="bls">${k.same.slice(0, 4).map(bookLine).join("")}</div>${k.same.length > 4 ? `<a class="more" href="${U("lib", { a: r[1] })}">كل أعماله، ${N(k.all)}${I.go}</a>` : ""}</section>` : ""}</div>`;
  },
  /* reading: the text first; what stands behind it is one quiet line and one button */
  read(t) {
    const how = innerWidth < 700 ? "lines" : "wipe", s = TSTATE[t], L = tocItems(t).length, hint = HINT[t === "scan" ? how : t], act = s < 2 ? giveBtn(t === "tr" ? "تطوّع لترجمتها" : "تطوّع للتحقق منها", CAT[bookOf[t]()][0]) : TAKE[t] ? useBtn(t) : copyBtn(t);
    return `<div class="pg-r t-${t}"><article><header>${readCrumbs(t)}<h1>${META[t].t}</h1><p>${metaLine(t)}</p></header><div class="r-bar s${s}"><i class="prg" aria-hidden="true"></i><p>${dot(s)}<b>${ST[s]}</b><span>${WHY[t]}</span></p><div>${L ? `<button class="ib" data-toc aria-label="المحتوى">${I.shelf}</button>` : ""}<button class="ib" data-aa aria-label="راحة القراءة" aria-expanded="false">أأ</button>${act}</div></div>${VIEWS[t] ? seg("v", VIEWS[t]) : ""}${hint && !S.q.v ? `<p class="hnt">${hint}</p>` : ""}<div class="rd">${t === "scan" ? T.scan(how) : viewed(t)}</div>${nextOf(t)}
    <footer>${BY[t] ? `<div class="cr"><h3>من عمل على هذا النص</h3>${BY[t].map(x => `<p><span>${x[0]}</span>${credit(x[1])}</p>`).join("")}</div>` : ""}${leftOf(t)}${metaFacts(t)}<div class="acts">${copyBtn(t)}<button type="button" class="btn" data-err="${esc(META[t].t)}">وجدت خطأ؟</button></div></footer></article></div>`;
  },
  give: () => `<div class="pg-g"><header><h1>تطوّع بذكائك الاصطناعي</h1><p>اختر ما تحب أن يساعد فيه، وابدأ بمهمة واحدة، متى شئت.</p></header>
    <section class="g-1"><h2><i>١</i>في ماذا يساعد؟</h2>${kindPick()}</section><section class="g-2"><h2><i>٢</i>انسخ هذه الجملة والصقها فيه</h2>${askBox()}<p class="nt">تُحسب المهام من اشتراكك أنت في Claude أو Codex. وتحتاج إلى Node وgit على حاسوبك، وحساب GitHub ليُنسب العمل إليك.</p></section><section class="g-4"><h2><i>٣</i>ماذا يحدث بعد ذلك؟</h2><ol><li><b>ينجز المهمة</b>يقرأ ذكاؤك الاصطناعي الصفحة ويكتب ما فيها.</li><li><b>يُتحقق منها</b>يقرأ ذكاء متطوّع آخر الصفحة نفسها وحده، ونقارن بينهما.</li><li><b>تصير للجميع</b>إن اتفقا فُتح النص، وإن اختلفا سألنا ثالثاً. ويبقى اسمك عليها.</li></ol></section>
    <section id="goals"><h2>أهداف نبلغها معاً</h2>${goalsBox()}</section>
    <section class="g-5"><div><h2>تفضّل أن تساعد بنفسك؟</h2><p class="nt">قارن سطراً بصورته، أو أرسل ما في طبعتك، أو اقترح كتاباً.</p></div><a class="btn" href="${U("hand")}">ساعد بنفسك</a></section></div>`,
  use: () => `<div class="pg-u"><header><h1>استخدم النصوص في مشروعك</h1><p>النصوص مفتوحة للجميع. ضعها في موقعك أو تطبيقك أو بحثك، بلا مقابل ولا تسجيل.</p></header>
    <section class="u-1"><div><h2>ضع بيتاً في موقعك</h2>${takeBox("poem", 0)}</div>${siteView()}</section><section class="u-2">${tryBox()}</section>
    <section class="u-3" id="api"><h2>للمبرمجين</h2><div>${API.map(a => copyRow(a[0], HOST + a[0], a[1])).join("")}</div></section>
    <div class="u-4"><section><h2>للذكاء الاصطناعي الذي تستخدمه</h2><p>يتحقق من البيت أو الحديث قبل أن يذكره لك.</p>${copyRow("dhadproject.org/mcp", HOST + "/mcp")}</section><section id="data"><h2>تنزيل البيانات</h2><div class="dls">${[["كل النصوص والنتائج", GH], ["النتائج المقبولة، ملف لكل قسم", GH + "/tree/main/data/results"], ["فهرس المكتبة", HOST + "/data/catalog.json"], ["ما اتفق من الطبعات وما اختلف", GH + "/tree/main/apps/site/public/data/agreement"]].map(x => out(x[1], x[0])).join("")}</div></section></div>
    <section id="vowels"><h2>عندك برنامج يضع التشكيل؟</h2><ol class="vw">${VOW.map(x => `<li><b>${x[0]}</b>${x[1]}</li>`).join("")}</ol>${out(HOST + "/programs.html", "كيف أُدخل برنامجي؟")}</section>
    <div class="u-4"><section><h2>كيف تذكر المصدر</h2><p>اذكر صاحب النص ثم ضاد. وكل صفحة قراءة فيها زر ينسخ المصدر جاهزاً.</p>${copyRow("dhadproject.org", "ضاد، مشروع مفتوح المصدر لخدمة اللغة العربية وتراثها، dhadproject.org")}</section><section><h2>التراخيص</h2><p>لبعض المصادر شروط، ومنها ما لا يسمح بالاستخدام التجاري.</p><a class="more" href="${U("sources")}">ترخيص كل مصدر${I.go}</a></section></div></div>`,
};
const STUDY = (k, i) => study(k, i).replace(/<div class="st-a">[\s\S]*?<\/div><\/div>$/, `${LEFT[k] ? leftOf(k).replace("هذا النص", k === "quran" ? "هذه الآية" : "هذا البيت") : ""}<h3>استخدمه</h3>${takeBox(k, i, "text")}</div>`);
addEventListener("click", e => { const b = e.target.closest("[data-err]"); if (b) sheet(`<div class="lend"><h2>وجدت خطأ؟</h2><p>${b.dataset.err}. اكتب موضعه، وما الصواب، ومن أين عرفته.</p>${formOf("x", [["الخطأ وصوابه", "في البيت الثالث…", 1], ["المصدر", "طبعة أو كتاب"]], "أرسل البلاغ")}</div>`); });
const menu = () => sheet(`<nav class="mn" aria-label="القائمة"><a href="${U("home")}">الرئيسية</a>${NAV().map(([t, h, on, d]) => `<a href="${h}"${on ? ' aria-current="page"' : ""}><b>${t}</b><i>${d}</i></a>`).join("")}</nav>`);
