/* The first page: the letter and its dot, the six doors, a text with its margin, the dots people placed, and what is free to use */
const P = {}; // every page: { t: title, d: door, html(), on(main) }
const OPEN = "مشروع مفتوح المصدر لخدمة اللغة العربية وتراثها";
const searchBox = (id, v = "") => `<form class="find" data-go="search">${I.find}<label class="vh" for="${id}">ابحث في ضاد</label><input id="${id}" type="search" placeholder="بيت أو آية أو كلمة أو كتاب" value="${esc(v)}" autocomplete="off"><button>ابحث</button></form>`;

/* ---------- a text with its margin: one famous text for each door, each with the notes its own kind needs ---------- */
const FEET = { "فعولن": "u--", "فعولُ": "u-u", "مفاعيلن": "u---", "مفاعلن": "u-u-", "مستفعلن": "--u-", "فاعلن": "-u-", "فَعِلن": "uu-", "مفاعلتن": "u-uu-", "متفاعلن": "uu-u-", "فاعلاتن": "-u--", "مفعولاتُ": "---u", "مفتعلن": "-uu-", "فاعلاتُ": "-u-u", "مفاعيلُ": "u--u" };
const beat = f => `<span class="bt" title="${f}"><i>${[...FEET[f]].map(c => `<b class="${c === "u" ? "s" : "l"}"></b>`).join("")}</i><em>${f}</em></span>`, feet = s => `<span class="ft">${s.split(" ").map(beat).join("")}</span>`;
const L0 = D.poem.lines[0], S3 = D.suras[103][2];
const CASE = { "رفع": "raf", "نصب": "nasb", "خفض": "jarr", "جزم": "jazm" };
const note = (t, x, n = 2, c = "") => `<div class="nt ${c}"><b>${t}<span>${dot().repeat(n)}</span></b><div>${x}</div></div>`;
const STAGE = [
  { k: "poetry", t: "بيت", go: "poem", from: "المتنبي، يمدح سيف الدولة", m: `<div class="bayt"><p>${L0.a}</p><p>${L0.b}</p></div>`, n: [note("المعنى", `<p>${L0.m}</p>`), note("الوزن، بحر الطويل", feet(L0.fa)), note("العزائم", `<p>${L0.w[0][1]}</p>`)] },
  { k: "quran", t: "آية", go: "sura", from: "سورة العصر، الآية ٣", m: `<p class="aya">${S3.w.map((w, i) => `<span${S3.c[i] ? ` class="cs ${CASE[S3.c[i]]}"` : ""}>${w}</span>`).join(" ")}</p>`, n: [note("الإعراب", `<p class="key"><span class="nasb">نصب</span><span class="jarr">جر</span></p>`), note("الصالحات", `<p>${S3.g[4]}</p>`), note("بالصبر", "<p>الجذر: ص ب ر</p>")] },
  { k: "hadith", t: "حديث", go: "hadith", from: "صحيح البخاري، الحديث ١", m: `<p class="matn">إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى</p>`, n: [note("السند", `<ol class="mini">${["عمر بن الخطاب", "علقمة", "محمد التيمي", "يحيى الأنصاري", "سفيان بن عيينة", "الحميدي", "البخاري"].map(x => `<li>${x}</li>`).join("")}</ol>`, 2, "wide"), note("النيّات", `<p>${D.hadith.words[0][1]}</p>`)] },
  { k: "lang", t: "كلمة", go: "word", from: "في سبعة معاجم", m: `<p class="kalima"><span>ص</span><span>ب</span><span>ر</span></p>`, n: [note("المعنى", "<p>حبس النفس عن الجزع</p>"), note("في الشعر", "<p>فصبرتُ عارفةً لذلك حرّةً<br>عنترة بن شداد</p>"), note("أول معجم هنا", "<p>الصحاح للجوهري، ت ٣٩٣ هـ</p>")] },
  { k: "books", t: "صفحة", go: "scan", from: "ديوان المتنبي، طبعة برلين ١٨٦١", m: `<div class="crop" role="img" aria-label="صورة البيت كما طُبع سنة ١٨٦١"></div><p class="bayt sm"><span>عَلى قَدْرِ أَهْلِ العَزْمِ تَأْتى العَزائِمُ</span></p>`, n: [note("القراءة الأولى", "<p>العزائم</p>", 1), note("القراءة الثانية", "<p>العزائم</p>", 1), note("النتيجة", "<p>اتفقتا، فصار النص للجميع</p>")] },
  { k: "people", t: "شاعر", go: "poet", from: "أبو الطيب أحمد بن الحسين", m: `<p class="kalima nm">المتنبي</p>`, n: [note("عاش", "<p>من ٣٠٣ إلى ٣٥٤ هـ</p>"), note("ديوانه", "<p>١٣٧ قصيدة</p>"), note("صحب", "<p>سيف الدولة، أمير حلب</p>")] },
];
const stage = i => { const s = STAGE[i]; return `<div class="st-m">${s.m}<p class="st-f">${s.from}</p></div><div class="st-n">${s.n.join("")}${trust(2, "نقطتان: اتفق عليه ذكاءان من متطوّعَين")}</div>`; };

/* ---------- each dot is one accepted piece of work, drawn from the real numbers ---------- */
const TEAM = [["jadmadi", 2282, "الإعراب", "#ff6a49"], ["tahaalrowaily", 1004, "الإعراب، وتشكيل الشعر ووزنه", "#f3cf6d"], ["root-secyrity", 261, "تشكيل الشعر ووزنه، والمدقق الإملائي", "#a5dcc3"], ["jolieojoli-sys", 9, "التعريف برواة الحديث", "#c0ebe7"], ["AhmadXDev", 3, "شرح الأمثال، والأعلام", "#f7b2a6"]], ALL = TEAM.reduce((a, x) => a + x[1], 0);
function dots(cv, who = -1) {
  const r = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; cv.width = W * r; cv.height = H * r;
  const x = cv.getContext("2d"), n = ALL + 1, s = Math.sqrt(W * H / n), C = Math.ceil(W / s), step = W / C, R = Math.ceil(n / C), sy = Math.min(step * 1.02, H / R), d = step * .36; x.scale(r, r);
  let i = 0; const at = k => [W - (k % C + .5) * step, (Math.floor(k / C) + .5) * sy], rh = ([a, b], q = d) => { x.beginPath(); x.moveTo(a - q * .1, b - q); x.lineTo(a + q, b - q * .15); x.lineTo(a + q * .12, b + q); x.lineTo(a - q, b + q * .15); x.closePath(); };
  TEAM.forEach((p, t) => { x.fillStyle = p[3]; x.globalAlpha = who < 0 || who === t ? 1 : .16; for (let j = 0; j < p[1]; j++) { rh(at(i++)); x.fill(); } });
  x.globalAlpha = 1; x.strokeStyle = "#f6f5f1"; x.lineWidth = 1.6; rh(at(i), d * 1.5); x.stroke(); return at(i);
}
const GOALS = [["إعراب القرآن الكريم", 2409, 3, 2307, "irab"], ["تشكيل ديوان المتنبي ووزنه", 153, 0, 111, "meter"], ["تشكيل ديوان أبي طالب ووزنه", 91, 0, 76, "meter"], ["التعريف برواة صحيح البخاري", 7133, 0, 28, "isnad"]];
const goals = () => `<ul class="goals">${GOALS.map(([t, all, ok, wait, k]) => `<li><a href="#give"><h3>${t}</h3><div class="g-b" aria-hidden="true"><i style="width:${Math.max(ok / all * 100, ok ? .8 : 0)}%"></i><i style="width:${Math.max(wait / all * 100, .8)}%"></i></div><p>${ok ? `<span class="k1">${count(ok, "مهمة اكتملت", "مهمتان اكتملتا", "مهام اكتملت", "مهمة اكتملت")}</span>` : ""}<span class="k2">${num(wait)} تنتظر قراءة ثانية</span><span class="k3">${num(all - ok - wait)} لم تبدأ</span></p></a></li>`).join("")}</ul>`;
const LOGOS = [["quranenc.svg", "موسوعة القرآن الكريم"], ["hadeethenc.webp", "موسوعة الأحاديث النبوية"], ["islamhouse.svg", "دار الإسلام"], ["islamiccontent.png", "جمعية خدمة المحتوى الإسلامي باللغات"], ["tanzil.svg", "مشروع تنزيل"], ["openiti.png", "OpenITI"], ["ba.svg", "مكتبة الإسكندرية"], ["ia.svg", "أرشيف الإنترنت"], ["nyu.png", "مكتبة جامعة نيويورك"], ["wikidata.svg", "ويكي بيانات"]];

P.home = { t: "", html: () => `
<section class="hero"><div class="wrap">
  <div class="h-t"><h1>مشروع مفتوح المصدر لخدمة اللغة العربية وتراثها</h1><p class="lede">نحفظ لغة الضاد، ونتحقق من كل بيت، آية، حديث، كلمة، اقتباس.</p>
  ${searchBox("q-home")}<div class="chips"><a class="chip" href="#word">الصبر</a><a class="chip" href="#poem">على قدر أهل العزم</a><a class="chip" href="#hadith">إنما الأعمال بالنيات</a><a class="chip" href="#poet">المتنبي</a></div>
  <a class="btn" href="#give">${dot()}تطوّع بذكائك الاصطناعي</a></div>
  <div class="h-l">${letter("dad", "big")}<p>الصاد لا تصير ضاداً إلا بنقطة.<br>وكل ذكاء اصطناعي يعمل معنا يضع نقطة.</p></div>
</div></section>
<section class="doors" aria-label="أبواب العربية">${DOORS.map(d => `<a class="dr d-${d.k}" href="#door-${d.k}"><h2>${d.t}</h2><p>${d.s}</p><span class="dr-b">${d.B.filter(b => b[1]).slice(0, 4).map(b => `<span>${b[0]}</span>`).join("")}</span>${letter(d.k)}</a>`).join("")}</section>
<section class="wrap page"><header class="s-h"><h2>النص في الوسط، وما نعرفه عنه في الحاشية</h2><p class="lede">هكذا كُتبت كتب العرب. وكل ملاحظة هنا يكتبها ذكاء اصطناعي، ثم يراجعها ذكاء ثانٍ من متطوّع آخر.</p></header>
  <div class="stage" id="stage"><div class="st-t" role="tablist" aria-label="نوع النص">${STAGE.map((s, i) => `<button role="tab" aria-selected="${!i}" data-st="${i}" class="d-${s.k}">${lt(s.k)}<span>${s.t}</span></button>`).join("")}</div><div class="st" id="st" role="tabpanel">${stage(0)}</div><a class="go" id="st-go" href="#poem">افتح هذا النص</a></div></section>
<section class="band"><div class="wrap"><div class="b-t"><h2>${num(ALL)} نقطة وضعها المساهمون</h2><p>كل نقطة هنا عمل قُبل بعد الفحص، وبلون صاحبها.</p>
  <ul class="tm">${TEAM.map((p, i) => `<li><a href="#people" data-who="${i}"><i class="dt" style="background:${p[3]}"></i><b dir="ltr">${p[0]}</b><span>${count(p[1], "عمل واحد", "عملان", "أعمال", "عملاً", "عمل")}</span></a></li>`).join("")}<li><a href="#give">${dot("o")}<b>وهنا نقطتك الأولى</b></a></li></ul></div>
  <a class="cv" href="#people" aria-label="كل المساهمين"><canvas id="dots"></canvas></a></div></section>
<section class="wrap page"><header class="s-h"><h2>أهداف نبلغها معاً</h2><a class="go" href="#give">كل العمل المتاح، ${num(18331918)} مهمة</a></header>${goals()}</section>
<section class="wrap page use-h"><div><h2>ما اتُّفق عليه للجميع</h2><p class="lede">ضع بيتاً أو آية أو حديثاً في موقعك أو تطبيقك أو بحثك، بمصدره، بلا مقابل ولا تسجيل.</p><a class="go" href="#use">استخدم النصوص</a></div>
  <figure class="site"><div class="s-b" aria-hidden="true"><i></i><i></i><i></i><span dir="ltr">your-site.com</span></div><blockquote><div class="bayt"><p>${L0.a}</p><p>${L0.b}</p></div><cite>المتنبي، عن ضاد</cite></blockquote></figure></section>
<section class="wrap page srcs"><header class="s-h"><h2>الشركاء والمصادر</h2><a class="go" href="#sources">٣٧ مصدراً</a></header><ul>${LOGOS.map(l => `<li><img src="img/${l[0]}" alt="${l[1]}" loading="lazy"></li>`).join("")}</ul></section>`,
  on(m) {
    let i = 0, tm; const st = $("#st", m), show = (n, by) => { i = n; $$("[data-st]", m).forEach((b, j) => b.setAttribute("aria-selected", j === n)); st.innerHTML = stage(n); fit(st); st.classList.remove("in"); void st.offsetWidth; st.classList.add("in"); $("#st-go", m).href = "#" + STAGE[n].go; if (by) clearInterval(tm); };
    $$("[data-st]", m).forEach(b => b.onclick = () => show(+b.dataset.st, 1)); st.classList.add("in");
    if (!matchMedia("(prefers-reduced-motion:reduce)").matches) { tm = setInterval(() => { if (!st.isConnected) return clearInterval(tm); const r = st.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0 && !st.matches(":hover")) show((i + 1) % STAGE.length); }, 7000); }
    const cv = $("#dots", m), ro = new ResizeObserver(() => dots(cv)); ro.observe(cv);
    $$("[data-who]", m).forEach(a => { a.onmouseenter = a.onfocus = () => dots(cv, +a.dataset.who); a.onmouseleave = a.onblur = () => dots(cv); });
  } };
