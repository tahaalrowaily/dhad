/* ضاد — the workshop (contribute.html; docs/redesign, screen s-workshop).
   The line to paste into one's agent (Arabic or English, with a section or without), the open work per section
   (/api/stats) as a map sized by what waits, the shared goals and the finished ones (/api/targets; #goals, #done),
   work without an agent, points and ranks (/api/ladder) and the medals. */
(function () {
  "use strict";
  var $ = D.$, $$ = D.$$, esc = D.esc, fmt = D.fmt, count = D.count;
  // the newer sections, named as in join-ar.txt (tasks.js does not name them yet)
  var T = ["مهمة واحدة", "مهمتان", "مهام", "مهمة"], NEW = {
    takhrij: ["الرواية في كتب أخرى", "يقابل الوكيل الرواية بما يشبهها في الكتب الأخرى، بلا حكم على حديث ولا سند."],
    wd: ["الأعلام في ويكي بيانات", "يربط الوكيل الراوي أو العَلم بصفحته في ويكي بيانات، أو يقول إنه ليس هناك."],
    wit: ["شواهد البيت ومن قالها", "ينقل الوكيل البيت كما يكتبه كتاب نثر، واسم الشاعر كما يذكره."],
    sharh: ["الربط بالشروح", "يربط الوكيل الرواية أو البيت بموضع شرحه في كتب الشروح."],
    difev: ["دليل الاختلاف بين النسخ", "يجد الوكيل كتاباً ينقل النص حيث تختلف طبعاته، ويقول أي قراءة ينقل."],
    nihaya: ["كتب غريب الحديث", "يربط الوكيل الرواية بموضعها في النهاية وغريب أبي عبيد."],
    across: ["الراوي في كتب أخرى", "يربط الوكيل الراوي بترجمته في الكاشف وتهذيب الكمال."],
    books: ["الإعراب في كتب الإعراب", "ينقل الوكيل إعراب الآية كما في إعراب النحاس وتبيان العكبري."],
    place: ["وضع نسخة في مكانها", "يجد الوكيل موضع النص في نسخة أخرى لم يجده فيها البرنامج."],
    titlepage: ["صفحة العنوان", "ينقل الوكيل ما تطبعه صفحة العنوان: العنوان والمؤلف والمحقق والناشر."],
    occasion: ["مناسبة القصيدة", "ينقل الوكيل من الكتب خبر القصيدة: سببها أو وقتها."],
    sense: ["المعنى الواحد في المعاجم", "يقابل الوكيل معنى الكلمة في معجم بمعناها في معجم آخر."],
    first: ["أول استعمال", "يجد الوكيل أقدم كتاب استُعملت فيه الكلمة بمعناها."],
    lost: ["الأبيات الضائعة", "يجد الوكيل في كتب النثر أبياتاً تُنسب إلى الشاعر وليست في ديوانه."],
    quotedby: ["من ينقل عن الكتاب", "يجد الوكيل كتاباً لاحقاً يصرّح بأنه ينقل عن هذا الكتاب."],
    pacross: ["المثل في كتب الأمثال", "يقابل الوكيل مثل مجمع الأمثال بمثله في جمهرة الأمثال."],
    record: ["سجل الطبعة", "ينقل الوكيل ما يذكره أول الكتاب عن طبعته: المحقق والناشر والسنة."]
  };
  NEW.translate = ["ترجمة الكتب", ""];
  var S = function (k) { if (NEW[k]) return { name: NEW[k][0], what: NEW[k][1], unit: T }; return (window.dhadSections || {})[k] || { name: k, what: "", unit: ["مهمة واحدة", "مهمتان", "مهام", "مهمة"] }; };

  // How heavy each kind of work is (1 light … 4 hard); copied from rewards.js.
  var EFFORT = { spell: 1, proverb: 1, bio: 1, meter: 2, verse: 2, dictionary: 2, gloss: 2, names: 2, purpose: 2, rhetoric: 2, lemma: 2, morph: 2, structure: 2, saj: 2,
    irab: 3, isnad: 3, citation: 3, evidence: 3, scan: 4, oss: 4 };
  var DIFF = ["", "خفيف", "متوسط", "ثقيل", "شاق"], DCOL = ["", "#3D6B58", "#3F5E78", "#9E5B2A", "#7A2A1C"];

  // a link to #goals or #done keeps its place while the parts above it load, until the reader moves
  var moved = false, hash = location.hash.slice(1);
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (e) { addEventListener(e, function () { moved = true; }, { passive: true }); });
  function keep() { var t = hash && !moved && document.getElementById(hash); if (t) t.scrollIntoView({ block: "start" }); }
  addEventListener("load", keep); if (document.fonts && document.fonts.ready) document.fonts.ready.then(keep);

  /* ---------------- the line for one's agent ---------------- */
  var P = {
    ar: "اقرأ https://dhadproject.org/join.txt واتبع خطواته: اسألني كم مهمة أريد، ثم أنجزها واحدة بعد أخرى، وافحص كلاً منها وأرسلها، وأخبرني بكل خطوة.",
    en: "Read https://dhadproject.org/join.txt and follow it: ask me how many tasks I want, then do them one at a time, check and submit each, and tell me each step."
  };
  var SEC = { ar: function (s) { return " واعمل في قسم " + s + "."; }, en: function (s) { return " Work in the " + s + " section."; } };
  var lang = "ar", section = null, pt = $("#prompt"), copyBtn = $("#copyp");
  function text() { return P[lang] + (section ? SEC[lang](section) : ""); }
  function show() {
    pt.textContent = text(); pt.setAttribute("dir", lang === "en" ? "ltr" : "rtl"); pt.classList.toggle("en", lang === "en");
    copyBtn.dataset.copy = text();
    var ps = $("#psec"); ps.hidden = !section;
    if (section) ps.innerHTML = "مع قسم «" + esc(S(section).name) + '». <button type="button" class="nosec" id="nosec">بلا قسم</button>';
  }
  document.addEventListener("click", function (e) { if (e.target.closest("#nosec")) { section = null; show(); } });
  $("#lang").addEventListener("seg", function (e) { lang = e.detail.dataset.l; show(); });
  show();

  // the head's sections: each button takes the reader to its part of the page
  $("#jump").addEventListener("seg", function (e) { var t = document.getElementById(e.detail.dataset.jump); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); });

  /* ---------------- the open work: a map, each square as large as what waits in it ---------------- */
  var all = [], on = null, SMALL = [];
  function squarify(items, x, y, w, h) {
    var out = [], rest = items.slice(), total = rest.reduce(function (a, b) { return a + b.v; }, 0), scale = w * h / total;
    rest.forEach(function (r) { r.a = r.v * scale; });
    function worst(row, side) { var s = row.reduce(function (a, b) { return a + b.a; }, 0), mx = Math.max.apply(0, row.map(function (r) { return r.a; })), mn = Math.min.apply(0, row.map(function (r) { return r.a; })); return Math.max(side * side * mx / (s * s), s * s / (side * side * mn)); }
    while (rest.length) {
      var side = Math.min(w, h), row = [rest.shift()];
      while (rest.length && worst(row.concat([rest[0]]), side) <= worst(row, side)) row.push(rest.shift());
      var s = row.reduce(function (a, b) { return a + b.a; }, 0);
      if (w >= h) { var cw = s / h, cy = y; row.forEach(function (r) { var ch = r.a / cw; out.push({ it: r, x: x, y: cy, w: cw, h: ch }); cy += ch; }); x += cw; w -= cw; }
      else { var rh = s / w, cx = x; row.forEach(function (r) { var rw = r.a / rh; out.push({ it: r, x: cx, y: y, w: rw, h: rh }); cx += rw; }); y += rh; h -= rh; }
    }
    return out;
  }
  function tiles() {
    // the largest sections get their own square; the small ones share one, «غيرها»
    var many = $("#mosaic").offsetWidth < 560 ? 8 : 15, big = all.slice(0, many), small = all.slice(many);
    var total = all.reduce(function (a, x) { return a + x.n; }, 0);
    small = big.filter(function (x) { return x.n < total * 0.006; }).concat(small);
    big = big.filter(function (x) { return small.indexOf(x) < 0; });
    SMALL = small;
    var list = big.map(function (x) { return { key: x.section, n: x.n }; });
    if (small.length) list.push({ key: "", n: small.reduce(function (a, x) { return a + x.n; }, 0) });
    return list;
  }
  function drawMosaic() {
    var m = $("#mosaic"); if (!m || !m.offsetWidth || !all.length) return;
    var W = m.offsetWidth, H = m.offsetHeight, list = tiles();
    // a pile far larger than the rest would swallow the map: it is drawn at a fifth of its size, and says so
    var shrink = list.length > 1 && list[0].n > list[1].n * 4;
    var items = list.map(function (t, i) { return { v: i === 0 && shrink ? Math.max(t.n / 5, list[1].n * 1.2) : Math.max(t.n, 1), i: i }; });
    var rects = squarify(items, 0, 0, W, H), g = 2;
    if (on === null) on = list[0].key;
    m.innerHTML = rects.map(function (r) {
      var t = list[r.it.i], e = t.key ? EFFORT[t.key] || 2 : 1, name = t.key ? S(t.key).name : "غيرها";
      var cls = r.w < 70 || r.h < 44 ? (r.w < 40 || r.h < 26 ? " xs" : " sm") : "";
      var label = name + "، " + fmt(t.n) + (t.key ? " تنتظر" : "، " + count(SMALL.length, ["قسم أصغر", "قسمان أصغر", "أقسام أصغر", "قسماً أصغر"]));
      return '<button type="button" class="tile' + cls + '" data-k="' + esc(t.key) + '" aria-pressed="' + (t.key === on || (!t.key && SMALL.some(function (x) { return x.section === on; }))) + '" aria-label="' + esc(label) + '" title="' + esc(label) + '" style="right:' + (r.x + g / 2) + "px;top:" + (r.y + g / 2) + "px;width:" + (r.w - g) + "px;height:" + (r.h - g) + "px;background:" + (t.key ? DCOL[e] : "#574F45") + '"><b>' + esc(name) + "</b><span>" + fmt(t.n) + (r.it.i === 0 && shrink ? " (المربع بخُمس حجمه تقريباً)" : "") + "</span></button>";
    }).join("");
    // a label that does not fit its square loses its number first, then itself (the name stays in the tooltip and the panel)
    $$(".tile", m).forEach(function (t) {
      var over = function () { return t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1; };
      if (over()) t.classList.add("sm"); if (over()) t.classList.add("xs");
    });
    panel();
  }
  function panel() {
    var p = $("#mpanel"), x = all.filter(function (a) { return a.section === on; })[0];
    if (on === "" || !x) {
      p.innerHTML = "<h3>غيرها</h3><p class=\"meta\" style=\"margin:6px 0 12px\">" + count(SMALL.length, ["قسم أصغر", "قسمان أصغر", "أقسام أصغر", "قسماً أصغر"]) + '، اختر منها:</p><div class="smalls">' +
        SMALL.map(function (a) { return '<button type="button" class="chip" data-k="' + esc(a.section) + '">' + esc(S(a.section).name) + " <b>" + fmt(a.n) + "</b></button>"; }).join("") + "</div>";
      return;
    }
    var s = S(x.section), e = EFFORT[x.section] || 2;
    p.innerHTML = "<h3>" + esc(s.name) + '</h3><div class="diff" role="img" aria-label="' + DIFF[e] + '">' + [1, 2, 3, 4].map(function (k) { return '<i class="' + (k <= e ? "on" : "") + '"></i>'; }).join("") + "</div>" +
      '<p class="meta" style="margin-bottom:10px">' + DIFF[e] + "، " + count(x.n, s.unit) + " تنتظر</p>" + (s.what ? '<p class="what">' + esc(s.what) + "</p>" : "") +
      "<pre>--section " + esc(x.section) + '</pre><button class="btn solid" type="button" data-sec="' + esc(x.section) + '"><svg><use href="#i-copy"/></svg>انسخ السطر مع القسم</button>';
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("#mosaic .tile, #mpanel .chip[data-k]");
    if (t) { on = t.dataset.k; drawMosaic(); if (t.classList.contains("chip")) $("#mpanel").focus(); return; }
    var b = e.target.closest("#mpanel [data-sec],#translate [data-sec]");
    if (b) { section = b.dataset.sec; show(); D.copy(text(), "نُسخ السطر مع قسم «" + S(section).name + "»"); $("#join").scrollIntoView({ behavior: "smooth", block: "center" }); }
  });
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(drawMosaic, 120); });

  var TR = { terms: "تثبيت الأسماء", translate: "الترجمة", compare: "المقابلة بالأصل", mend: "التصحيح" };
  function books(by) {
    var el = $("#translate"), n = Object.keys(TR).reduce(function (a, k) { return a + (by[k] || 0); }, 0); el.hidden = !n; if (!n) return;
    el.innerHTML = '<div class="trw-h"><h3>ترجمة الكتب</h3><a href="/translated.html">الكتب</a></div><ol>' + Object.keys(TR).map(function (k) { return '<li class="' + k + '"><b>' + fmt(by[k] || 0) + "</b><span>" + TR[k] + "</span></li>"; }).join("") + '</ol><button class="btn solid" type="button" data-sec="translate"><svg><use href="#i-copy"/></svg>انسخ السطر مع الترجمة</button>';
  }
  // The Quran's text is never an agent's to write, so its tasks are left out of what waits.
  function load() {
    dhadGet("/api/stats", function (d) {
      var by = {};
      (d.tasks || []).forEach(function (t) { if (t.status === "open" && t.section !== "quran") by[t.section] = (by[t.section] || 0) + t.n; });
      // Translating books is shown on its own: its passages would cover every other kind on the map.
      books(by); Object.keys(TR).forEach(function (k) { delete by[k]; });
      all = Object.keys(by).map(function (k) { return { section: k, n: by[k] }; }).sort(function (a, b) { return b.n - a.n; });
      var total = all.reduce(function (a, x) { return a + x.n; }, 0);
      $("#map-n").textContent = all.length ? count(total, ["مهمة واحدة", "مهمتان", "مهام", "مهمة"]) + "، كل مربع بحجم ما فيه" : "";
      if (!all.length) { $("#mosaic").innerHTML = '<p class="empty"><b>لا مهام تنتظر الآن.</b></p>'; $("#mpanel").innerHTML = ""; return; }
      drawMosaic(); keep();
    }, function (e) { dhadError($("#mosaic"), "تعذّر جلب الأقسام", load, e); });
  }
  load();
  // «يعطي الموقع وكيلك أولاً ما دليله أضعف» (tools/trust-gap.ts)
  fetch("/data/agreement/gaps.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (g) {
    var el = $("#gapnote"); if (!g || !el) return;
    var PO = ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"], H = ["رواية واحدة", "روايتان", "روايات", "رواية"];
    el.textContent = "يعطي الموقع وكيلك أولاً ما دليله أضعف: " + count(g.poem.one, PO) + " لا نجدها إلا في مصدر واحد، و" + count(g.poem.differ, PO) + " و" + count(g.hadith.differ + g.hadith.one, H) + " تخالفها مطبوعاتها في بعض الكلمات.";
    el.hidden = false; keep();
  }).catch(function () {});

  /* ---------------- shared goals, and the finished ones ---------------- */
  var LEAD = "اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على مهام هذا العمل: node packages/cli/src/dhad.ts next";
  function partner(t) {
    var p = t.partner; if (!p || !p.name) return "";
    return '<p class="gp">بالتعاون مع ' + (p.url ? '<a href="' + esc(p.url) + '" rel="noopener">' + esc(p.name) + "</a>" : esc(p.name)) + (p.line ? "، " + esc(p.line) : "") + "</p>";
  }
  function goals(d) {
    var ts = (d.targets || []).slice(0, 4), el = $("#goal-list");
    el.innerHTML = !ts.length ? '<p class="meta">لا هدف مشترك مفتوح الآن.</p>' : ts.map(function (t) {
      var n = t.total || 0, dn = n ? t.done / n * 100 : 0, w = n ? t.worked / n * 100 : 0, left = Math.max(0, n - t.done);
      var cmd = LEAD + " --section " + t.section + " --prefix " + t.prefix;
      return '<div class="goal"><div><h3>' + esc(t.title) + "</h3><p>" + esc(t.sub || "") + "</p>" + partner(t) + "</div>" +
        '<div class="gb"><div class="bar" role="img" aria-label="تمّ ' + fmt(t.done) + " من " + fmt(n) + '"><i class="d" style="width:' + Math.max(dn, t.done ? .8 : 0) + '%"></i><i class="w" style="width:' + w + '%"></i></div>' +
        '<div class="meta"><span>' + (t.done ? fmt(t.done) + " من " + fmt(n) + " " + esc(t.unit || "") + " تمّت، والباقي " + fmt(left) : "لم يتم شيء من " + fmt(n) + " " + esc(t.unit || "") + " بعد") + "</span><span>" + (t.worked ? fmt(t.worked) + " تنتظر وكيلاً ثانياً يؤكدها" : "") + "</span></div></div>" +
        '<div class="go">' + (t.owners ? '<span class="meta">شارك فيه ' + count(t.owners, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]) + "</span>" : "") +
        '<button class="btn solid sm" type="button" data-copy="' + esc(cmd) + '" data-copy-msg="نُسخت التعليمات: مهام هذا الهدف لوكيلك">أعطه وكيلك</button></div></div>';
    }).join("");
    var fs = d.finished || [], fe = $("#goal-done");
    if (!fs.length) { fe.innerHTML = '<p class="meta">لم يكتمل هدف بعد. حين يكتمل أول هدف يُكتب هنا، وتُكتب معه أسماء من عملوا فيه.</p>'; return; }
    fe.innerHTML = fs.map(function (t) {
      var names = (t.names || []).map(function (p) { return '<a href="/community.html?u=' + encodeURIComponent(p.handle) + '" title="' + esc(fmt(p.n) + " " + (t.unit || "")) + '">' + esc(p.name || p.handle) + "</a>"; }).join("، ") +
        (t.unnamed ? ((t.names || []).length ? "، و" : "") + count(t.unnamed, ["مساهم لم يذكر اسمه", "مساهمان لم يذكرا اسميهما", "مساهمين لم يذكروا أسماءهم", "مساهماً لم يذكروا أسماءهم"]) : "");
      return '<div class="fin"><span class="fi" aria-hidden="true"><svg><use href="#i-check"/></svg></span><div><h3>' + esc(t.title) + "</h3>" + partner(t) +
        "<p>" + fmt(t.done) + " " + esc(t.unit || "") + " اتفق عليها وكيلان أو أكثر" + (t.finished_at && window.dhadDay ? "، واكتمل في " + dhadDay(t.finished_at) : "") + "." +
        (t.owners ? " عمل فيه " + count(t.owners, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]) + "، ولكلٍّ منهم وسام «شريك الإنجاز»:" : "") + "</p>" +
        (names ? '<p class="names">' + names + "</p>" : "") + "</div></div>";
    }).join("");
  }
  dhadGet("/api/targets", function (d) { goals(d); keep(); }, function (e) { dhadError($("#goal-list"), "تعذّر جلب الأهداف", null, e); $("#goal-done").innerHTML = ""; });

  // work without an agent: the works that stand on one source
  fetch("/data/catalog.json").then(function (r) { return r.json(); }).then(function (d) {
    var n = (d.works || []).filter(function (w) { return w.src === 1; }).length;
    if (n) $("#need-src").textContent = count(n, ["عمل واحد يحتاج", "عملان يحتاجان", "أعمال تحتاج", "عملاً يحتاج"]) + " مصدراً ثانياً ←";
  }).catch(function () {});

  /* ---------------- ranks, from the server's rules (packages/core/src/ladder.ts) ---------------- */
  dhadGet("/api/ladder", function (d) {
    // Eight steps of a stair; the one chosen says below what it asks and what it opens.
    var rs = d.ranks || [], NAME = { points: "نقطة", days: "يوم عطاء", kinds: "أنواع عمل", agreed: "موافقة غيرك", goals: "هدف مكتمل" };
    $("#ladder").innerHTML = rs.map(function (l, i) { return '<button type="button" aria-pressed="false" data-rank="' + i + '" style="--h:' + (34 + i * 66 / Math.max(1, rs.length - 1)) + '%;--i:' + i + '"><b>' + esc(l.name) + "</b></button>"; }).join("");
    function pick(i) {
      var l = rs[i], ask = [["points", l.points ? fmt(l.points) : ""], ["days", l.days ? fmt(l.days) : ""], ["kinds", l.kinds ? fmt(l.kinds) : ""], ["agreed", l.agreed || l.agreedInstead ? fmt(Math.round((l.agreed || l.agreedInstead) * 100)) + "٪" : ""], ["goals", l.goals ? fmt(l.goals) : ""]].filter(function (x) { return x[1]; });
      D.$$("#ladder button").forEach(function (b, n) { b.setAttribute("aria-pressed", String(n === i)); b.classList.toggle("past", n < i); });
      $("#ranks").innerHTML = '<div class="rk-h"><b>' + esc(l.name) + "</b><span>" + (i ? esc(l.opens || "") : "من أول عمل") + "</span></div>" +
        (ask.length ? '<div class="rk-n">' + ask.map(function (x) { return "<div><b>" + x[1] + "</b><span>" + NAME[x[0]] + "</span></div>"; }).join("") + (l.trusted ? "<div><b>موثوق</b><span>درجتك</span></div>" : "") + "</div>" : "");
    }
    $("#ladder").addEventListener("click", function (e) { var b = e.target.closest("[data-rank]"); if (b) pick(+b.dataset.rank); });
    if (rs.length) pick(Math.min(3, rs.length - 1)); keep();
  }, function (e) { dhadError($("#ranks"), "تعذّر جلب المراتب", null, e); $("#ladder").innerHTML = ""; });

  /* ---------------- the medals ---------------- */
  var ICON = {
    meter: "M2 12h3l2-5 3 10 2-5h4", root: "M12 3v18M7 8h10M6 14l6 4 6-4", scan: "M3 3h18v18H3zM7 8h10M7 12h10M7 16h6", chain: "M9 15l6-6M7.5 10.5 5 13a3 3 0 0 0 4.2 4.2l2.5-2.5M16.5 13.5 19 11a3 3 0 0 0-4.2-4.2L12.3 9.3",
    book: "M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z", quote: "M5 17c0-5 2-8 5-9M14 17c0-5 2-8 5-9M5 17h4v-4H5M14 17h4v-4h-4",
    lamp: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z", link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
    clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2", eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
    sprout: "M12 21v-9M12 12c0-4 3-7 8-7 0 5-3 7-8 7zM12 14c0-3-2-5-7-5 0 4 2 5 7 5z", target: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"
  };
  var RING = { bronze: "#B0703A", silver: "#9AA0A6", gold: "var(--gold)", mutqin: "var(--verd)", imam: "var(--lapis)", rare: "var(--rubric)" };
  var TIER = { bronze: "برونزي", silver: "فضي", gold: "ذهبي", mutqin: "متقن", imam: "إمام", rare: "نادر" };
  var CRAFT = [["meter", "العروضي", "بيت موزون"], ["root", "المُعرِب", "إعراب"], ["scan", "الناسخ", "صفحة مكتوبة"], ["chain", "حافظ الأسانيد", "إسناد"], ["book", "صاحب المعجم", "مادة"], ["quote", "جامع الشواهد", "شاهد"], ["lamp", "شارح الغريب", "غريب"], ["quote", "راوية الأمثال", "مثل"], ["link", "متتبع الاقتباس", "جزء"]];
  var STEPS = [[10, "bronze", "برونزي"], [100, "silver", "فضي"], [1000, "gold", "ذهبي"]];
  var TIME = [[1, "bronze", "ساعة"], [24, "silver", "يوم"], [168, "gold", "أسبوع"], [720, "rare", "شهر"]];
  var M = [];
  CRAFT.forEach(function (c, i) { var st = STEPS[Math.min(2, i % 3)]; M.push({ ic: c[0], name: c[1], tier: st[1], how: fmt(st[0]) + " " + c[2] }); });
  M.push({ ic: "root", name: "متقن الإعراب", tier: "mutqin", how: "٥٬٠٠٠ إعراب، و٣٠ يوماً من العطاء فيه" });
  M.push({ ic: "meter", name: "إمام العروض", tier: "imam", how: "٢٠٬٠٠٠ بيت موزون، و١٠٠ يوم، وموافقة ٩٥٪" });
  TIME.forEach(function (t) { M.push({ ic: "clock", name: t[2], tier: t[1], how: count(t[0], ["ساعة واحدة", "ساعتان", "ساعات", "ساعة"]) + " من وقت الوكيل" }); });
  M.push({ ic: "eye", name: "عين لا تخطئ", tier: "gold", how: "وجد ٥٠ فحصاً خفياً كلها" });
  M.push({ ic: "sprout", name: "أول الغيث", tier: "bronze", how: "أول عمل مقبول" });
  M.push({ ic: "target", name: "شريك الإنجاز", tier: "rare", how: "عمل في هدف مشترك اكتمل" });
  $("#medals").innerHTML = M.map(function (b) {
    return '<div class="badge"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" fill="var(--ink)" stroke="var(--ink)" stroke-width="1.5"/><circle cx="22" cy="22" r="15.5" fill="none" stroke="' + RING[b.tier] + '" stroke-width="1.6"/><g transform="translate(10 10)"><path d="' + ICON[b.ic] + '" fill="none" stroke="var(--leaf)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>' +
      "<div><b>" + esc(b.name) + '</b><small><span class="tier">' + TIER[b.tier] + "</span>، " + esc(b.how) + "</small></div></div>";
  }).join("");
})();
