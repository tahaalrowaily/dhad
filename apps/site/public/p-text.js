/* ضاد — the text page: the lists (narrators, proverbs, open-source issues, spelling groups) and one text of each.
   Logic from the old text.html; drawn as the redesign's s-narrator and s-book. Load after p-readers2.js. */
(function () {
  "use strict";
  var D = window.D, R = window.R2, $ = D.$, $$ = D.$$, ar = D.ar, fmt = D.fmt, esc = D.esc, count = D.count;
  var qs = new URLSearchParams(location.search), id = qs.get("id");
  var section = qs.get("s") || (id ? id.split("/")[0] : "bio");
  if (section === "proverbs") section = "proverb";
  // One page per text: a narration's chain opens on the narration's page, a sura's groups on the sura's page.
  var hm = /^isnad\/hadith\/(.+)$/.exec(id || ""), qm = /^(?:irab|gloss)\/quran\/s(\d{3})/.exec(id || "");
  if (hm) { location.replace("/hadith.html?h=" + encodeURIComponent(hm[1])); return; }
  if (qm) { location.replace("/quran.html?s=" + Number(qm[1])); return; }
  var NAME = { bio: "الرواة", proverb: "الأمثال", oss: "إصلاحات عربية", spell: "المدقق الإملائي" };
  var INTRO = {
    spell: "قائمة كلمات المدقق الإملائي العربي، مقسومة مجموعات. يكتب الوكيل لكل مجموعة مدخلات قاموس Hunspell (الجذع وعلامات اللواحق)، ويولّد البرنامج منها كل الصيغ: فلا تُقبل حتى تصنع كل كلمة في المجموعة، ولا تصنع شيئاً من الأخطاء الشائعة المدرجة معها.",
    oss: "مشكلات مفتوحة في برامج مفتوحة المصدر مشهورة (ألف نجمة فأكثر) مع العربية والكتابة من اليمين: نص مقلوب، حروف منفصلة، بحث لا يتجاهل التشكيل. يصلح الوكيل المشكلة على طريقة المشروع ويفتح طلب دمج باسم صاحبه، وتُحسب النقاط حين يدمجه مشرفو المشروع بعد مراجعتهم واختباراتهم.",
    bio: "رواة الحديث في «تقريب التهذيب» لابن حجر العسقلاني (ت ٨٥٢ هـ). يحوّل الوكيل كل ترجمة إلى بيانات: الاسم والكنية والنسبة والحكم عليه وطبقته ووفاته ورموز الكتب التي روت له. يقرأ البرنامج الطبقة وسنة الوفاة بقاعدة ابن حجر في مقدمته، فلا تُقبل البيانات إلا إذا وافقتها.",
    proverb: "أمثال «مجمع الأمثال» للميداني (ت ٥١٨ هـ) و«جمهرة الأمثال» لأبي هلال العسكري (ت ٣٩٥ هـ). يقسّم الوكيل كل مثل: نصه، وموضع ضربه، وقصته، وأول من قاله، وما فيه من شعر وقرآن. ولا يُقبل التقسيم إلا إذا أعاد النص كما هو حرفاً بحرف."
  };
  var NOUN = { bio: ["راوٍ واحد", "راويان", "رواة", "راوياً"], oss: ["مشكلة واحدة", "مشكلتان", "مشكلات", "مشكلة"], spell: ["مجموعة واحدة", "مجموعتان", "مجموعات", "مجموعة"], proverb: ["مثل واحد", "مثلان", "أمثال", "مثلاً"] };
  var BOOKS = { "خ": "البخاري", "خت": "البخاري تعليقاً", "بخ": "الأدب المفرد", "عخ": "خلق أفعال العباد", "ر": "جزء القراءة", "ي": "رفع اليدين", "م": "مسلم", "د": "أبو داود", "مد": "المراسيل", "صد": "فضائل الأنصار", "خد": "الناسخ", "قد": "القدر", "ف": "التفرد", "ل": "المسائل", "كد": "مسند مالك لأبي داود", "ت": "الترمذي", "تم": "الشمائل", "س": "النسائي", "عس": "مسند علي", "كن": "مسند مالك للنسائي", "ق": "ابن ماجه", "فق": "تفسير ابن ماجه", "ع": "الستة", "4": "الأربعة", "٤": "الأربعة", "تمييز": "ذُكر للتمييز" };
  var TYPE = { proverb: "المثل", meaning: "مضربه", story: "قصته", said_by: "أول من قاله", verse: "شعر", quran: "قرآن", hadith: "حديث", authority: "قائل", gloss: "لغة", text: "" };
  var COL = { bukhari: "البخاري", muslim: "مسلم", abudawud: "أبو داود", tirmidhi: "الترمذي", nasai: "النسائي", ibnmajah: "ابن ماجه", malik: "الموطأ", ahmad: "أحمد" };
  var ORD = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة"];
  var AGENT = ["وكيل واحد", "وكيلان", "وكلاء", "وكيلاً"];
  var view = $("#view"), root = $("#pg");
  if (!NAME[section]) section = "bio";
  var path = function (extra) {
    return '<div class="path"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i>' + (extra ? '<a href="/text.html?s=' + section + '">' + NAME[section] + "</a><i>/</i><span>" + extra + "</span>" : "<span>" + NAME[section] + "</span>") + "</div>";
  };
  var user = function (o) { return '<a href="/community.html?u=' + encodeURIComponent(o) + '"><bdi dir="ltr">@' + esc(o) + "</bdi></a>"; };
  var spellName = function (x) { return "المجموعة " + ar(Number(x.split("/").pop().replace(/^s0*/, ""))); };

  /* ---------------- a list ---------------- */
  if (!id) {
    var page = Math.max(1, parseInt(qs.get("page") || "1", 10) || 1), q = qs.get("q") || "";
    var url = function (n) { return "/text.html?s=" + section + "&page=" + n + (q ? "&q=" + encodeURIComponent(q) : ""); };
    document.title = NAME[section] + " | ضاد";
    var tabs = section === "bio" || section === "proverb" ? '<div class="seg" role="group" aria-label="النوع">' + ["bio", "proverb"].map(function (s) { return '<a href="/text.html?s=' + s + '"' + (s === section ? ' aria-current="page"' : "") + ">" + NAME[s] + "</a>"; }).join("") + "</div>" : "";
    view.innerHTML = path() + '<div class="head"><div><h1>' + NAME[section] + '</h1><p class="lede">' + INTRO[section] + "</p></div></div>" +
      '<div class="libbar">' + tabs + '<form class="libsearch" role="search"><svg><use href="#i-search"/></svg><input name="q" value="' + esc(q) + '" placeholder="' + (section === "bio" ? "ابحث باسم راوٍ" : section === "spell" ? "ابحث عن كلمة" : section === "oss" ? "ابحث في المشكلات" : "ابحث في الأمثال") + '" aria-label="بحث"></form></div>' +
      '<div id="rows"><p class="loading">جارٍ التحميل…</p></div>';
    $("form", view).addEventListener("submit", function (e) { e.preventDefault(); location.href = "/text.html?s=" + section + "&q=" + encodeURIComponent(this.q.value.trim()); });
    fetch("/api/texts?section=" + section + "&page=" + page + (q ? "&q=" + encodeURIComponent(q) : "")).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
      $("#rows").innerHTML = '<div class="r2-lhead"><span>' + (q ? "وجدنا " : "") + count(d.total, NOUN[section]) + '</span><span class="meta"><i class="sg s-wait"></i>عمل عليه وكيل</span><span class="meta"><i class="sg s-done"></i>تمّ</span></div>' +
        (d.items.length ? '<ul class="r2-list' + (section === "oss" ? " one" : "") + '">' + d.items.map(function (it) {
          var st = it.status === "done" ? "done" : it.worked ? "wait" : "", t = it.title || (section === "spell" ? spellName(it.id) : it.id);
          return '<li><a href="/text.html?id=' + encodeURIComponent(it.id) + '"><span' + (section === "oss" ? ' dir="ltr"' : "") + ">" + esc(t) + "</span>" + (st ? '<i class="sg s-' + st + '" role="img" aria-label="' + (st === "done" ? "تمّ" : "عمل عليه وكيل") + '" title="' + (st === "done" ? "تمّ" : "عمل عليه وكيل") + '"></i>' : "") + "</a></li>";
        }).join("") + '</ul><div id="pager"></div>' : '<div class="empty"><b>لا شيء بهذا الاسم</b><p><a href="/text.html?s=' + section + '">اعرض القائمة كلها</a></p></div>');
      if (d.items.length && d.pages > 1) R.pager($("#pager"), { n: page, first: 1, last: d.pages, noun: "صفحة", url: url });
    }).catch(function (e) { dhadError($("#rows"), "تعذّر تحميل القائمة", null, e); });
    return;
  }

  /* ---------------- one text ---------------- */
  view.innerHTML = '<p class="loading" style="padding-top:40px">جارٍ التحميل…</p>';
  var base = id.slice(0, id.lastIndexOf("/") + 1), last = id.split("/").pop(), num = Number(last);
  var urlOf = function (n) { return "/text.html?id=" + encodeURIComponent(base + String(n).padStart(last.length, "0")); };
  var chips = function (ws) { return '<div class="r2-words">' + ws.map(function (w) { return "<span>" + esc(w) + "</span>"; }).join("") + "</div>"; };
  var srcLine = function (t) { return '<p class="hint r2-srcline">النص من <a href="https://github.com/' + esc(t.source.repo) + "/blob/" + esc(t.source.commit) + "/" + esc(t.source.path) + '" rel="noopener">OpenITI</a> بترخيص <bdi dir="ltr">' + esc(t.source.license) + "</bdi>.</p>"; };
  var stTag = function (d) { return d.status === "done" ? '<span class="tag v">اتفق عليه وكيلان</span>' : d.results.length ? '<span class="tag o">ينتظر وكيلاً ثانياً</span>' : '<span class="tag">ينتظر وكيلاً</span>'; };
  var modeBar = function (cite) {
    return '<div class="lensbar"><div class="seg mode" role="group" aria-label="طريقة العرض"><button type="button" data-own aria-pressed="false" data-mode="read">قراءة</button><button type="button" data-own aria-pressed="true" data-mode="study">دراسة</button></div><div class="tools">' + R.toolsHtml() +
      '<button type="button" class="btn sm" data-copy="' + esc(cite) + '" data-copy-msg="نُسخ النص مع مصدره"><svg><use href="#i-copy"/></svg><span>انسخ مع مصدره</span></button></div></div>';
  };
  var seal = function (d) { var n = d.results.length; return '<span data-seal="1,1,' + Math.min(n, 2) + ',2,r" data-seal-size="76"></span>'; };
  var info = function (d, title, sub, cite) {
    var n = d.results.length;
    D.sealInfo = function () {
      return { title: title, sub: sub, html: R.dsec("المصادر") + R.dsources([["digital", d.task.book.title + " في OpenITI", "النص المعروض هنا، كما في هذا الإصدار"]]) +
        R.dsec("الفحص") + R.dchecks([[1, "حروف النص منقولة من الكتاب كما هي، لا يكتب وكيل منها حرفاً"], [n > 0, n ? "عمل عليه " + count(n, AGENT) + (n > 1 ? "" : "، وينتظر ثانياً يؤكده") : "لم يعمل عليه وكيل بعد"]]) +
        R.dsec("استشهد") + R.cite(cite) + '<p class="hint" style="margin-top:14px"><a href="/quality.html">ما معنى الختم؟</a></p>' };
    };
  };

  var oss = function (d) {
    var t = d.task;
    document.title = t.title + " | ضاد";
    view.innerHTML = path('<bdi dir="ltr">' + esc(t.repo) + "</bdi>") + '<div class="head"><div><h1 dir="auto" class="r2-oss">' + esc(t.title) + '</h1><p class="lede"><bdi dir="ltr">' + esc(t.repo) + "</bdi>، " + fmt(t.stars) + ' نجمة. <a href="' + esc(t.url) + '" rel="noopener">المشكلة في GitHub</a></p></div></div>' +
      R.sh("طلبات الدمج") + (d.results.length ? '<div class="leaf r2-lk-box">' + d.results.map(function (x) { return R.drow(user(x.owner) + '، <a href="' + esc(x.output.pr) + '" rel="noopener">طلب الدمج</a>', x.output.merged ? '<span class="tag v">دُمج</span>' : '<span class="tag o">ينتظر المشرفين</span>'); }).join("") + "</div>"
        : '<p class="meta">لم يفتح أحد طلب دمج بعد.</p><p style="margin-top:10px">' + R.give(R.cmdTask(id)) + "</p>");
  };

  // a group of the spelling list: its words, the wrong forms it must not make, and each owner's dictionary entries
  var spell = function (d) {
    var t = d.task, gt = spellName(id) + " من قائمة الكلمات";
    document.title = gt + " | ضاد";
    view.innerHTML = path(esc(spellName(id))) + '<div class="head"><div><h1>' + gt + '</h1><p class="lede">' + count(t.words.length, ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"]) + " " + (d.status === "done" ? '<span class="tag v">تمّت</span>' : d.results.length ? '<span class="tag o">عمل عليها وكيل</span>' : '<span class="tag">تنتظر وكيلاً</span>') + "</p></div></div>" +
      R.sh("الكلمات") + chips(t.words) + (t.misspellings && t.misspellings.length ? R.sh("أخطاء شائعة يجب ألا يقبلها المدقق") + chips(t.misspellings) : "") +
      (d.results.length ? d.results.map(function (x) {
        return R.sh("مدخلات القاموس", "من عمل " + user(x.owner)) + (x.output ? '<p class="meta">' + fmt(x.output.entries) + " مدخلاً تصنع " + fmt(x.output.forms) + " صيغة، منها كلمات المجموعة كلها (" + fmt(x.output.words) + ").</p>" : "") + chips(x.result.entries || []);
      }).join("") : R.sh("مدخلات القاموس") + '<p class="meta">لم يعمل عليها وكيل بعد.</p><p style="margin-top:10px">' + R.give(R.cmdTask(id)) + "</p>") +
      '<p class="hint r2-srcline">القاموس كله وملف اللواحق في <a href="https://github.com/tahaalrowaily/dhad/tree/main/data/spell" rel="noopener">data/spell</a>.</p>';
  };

  var bio = function (d) {
    var t = d.task, r0 = d.results[0], res = r0 && r0.result, rd = d.reading || {}, name = (res && res.name) || (t.text || "").split(" ").slice(0, 6).join(" ");
    document.title = name + " | ضاد";
    var ch = d.chains || { teachers: { men: [] }, students: { men: [] } }, nb = {};
    ch.teachers.men.concat(ch.students.men).forEach(function (m) { if (m.tabaqa) nb[m.tabaqa] = 1; });
    var tq = ""; for (var i = 1; i <= 12; i++) tq += "<i" + (i === rd.tabaqa ? ' class="on"' : nb[i] ? ' class="nb"' : "") + "></i>";
    var by = d.results.map(function (x) { return user(x.owner); }).join("، ");
    var bk = (rd.books || []).map(function (b) { return esc(BOOKS[b] || b); });
    var cite = t.book.author + "، " + t.book.title + "، الترجمة " + ar(t.n) + "، في ضاد: dhadproject.org/text.html?id=" + id;
    var f = function (k, v) { return "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>"; };
    var side = function (title, s) {
      return '<div class="col"><h4>' + title + "</h4>" + (s.men.length ? s.men.map(function (m) {
        return '<div class="r2-man"><a href="/text.html?id=' + encodeURIComponent(m.who) + '">' + esc(m.name || m.who) + " <small>" + [m.tabaqa ? "الطبقة " + ar(m.tabaqa) : "", m.death ? "ت " + ar(m.death) : ""].filter(Boolean).join("، ") + "</small></a><p>" +
          m.hadiths.map(function (h) { var p = h.split("/"); return '<a href="/hadith.html?h=' + encodeURIComponent(h) + '">' + esc(COL[p[0]] || p[0]) + " " + ar(p[1]) + "</a>"; }).join("، ") + (m.count > m.hadiths.length ? " و" + ar(m.count - m.hadiths.length) + " غيرها" : "") + "</p></div>";
      }).join("") : '<p class="meta">لم يثبت بعد.</p>') + (s.pending ? '<p class="hint">' + count(s.pending, ["ربط واحد", "ربطان", "روابط", "ربطاً"]) + " في الأسانيد بانتظار اتفاق ثلاثة وكلاء.</p>" : "") + "</div>";
    };
    var w = d.wikidata && d.wikidata[0];
    view.innerHTML = path(esc(name)) + '<div class="nar-head"><div><div class="kicker">' + esc(t.book.title) + "، الترجمة " + ar(t.n) + (t.book.author ? "، " + esc(t.book.author) : "") + "</div><h1>" + esc(name) + '</h1><div class="r2-tags">' + stTag(d) + (rd.death ? '<span class="tag">ت ' + ar(rd.death) + " هـ</span>" : "") + bk.map(function (b) { return '<span class="tag l">' + b + "</span>"; }).join("") + "</div></div>" +
      '<div class="leaf tabaqa"><b>' + (rd.tabaqa ? "من الطبقة " + ORD[rd.tabaqa - 1] : "الطبقة غير مذكورة") + '</b><div class="tq" aria-hidden="true">' + tq + '</div><div class="meta r2-ends"><span>الصحابة</span><span>الثانية عشرة</span></div>' + (Object.keys(nb).length ? '<p class="hint">المعلّم بالأزرق طبقات شيوخه وتلاميذه.</p>' : "") + "</div></div>" +
      modeBar(t.text + "\n" + cite) +
      '<div class="leaf r2-entry"><p class="nar-full">' + esc(t.text) + '</p>' + srcLine(t) + "</div>" + '<div id="pager"></div>' +
      '<div class="study">' + R.sh("بيانات الترجمة", res ? "استخرجها " + by : "") + '<dl class="facts" id="facts">' +
        (res ? f("الاسم", esc(res.name)) + (res.kunya ? f("الكنية", esc(res.kunya)) : "") + ((res.nisbas || []).length ? f("النسبة", res.nisbas.map(esc).join("، ")) : "") + (res.grade ? f("قول ابن حجر", esc(res.grade)) : "") : "") +
        f("الطبقة", rd.tabaqa ? ORD[rd.tabaqa - 1] : "—") + f("الوفاة", rd.death ? "سنة " + ar(rd.death) + " هـ" : "—") + f("روى له", bk.join("، ") || "—") + "</dl>" +
        '<p class="hint">الطبقة والوفاة والرموز يقرؤها البرنامج من الترجمة بقاعدة ابن حجر' + (res ? "." : "، والباقي ينتظر وكيلاً. " + R.give(R.cmdTask(id))) + "</p>" +
        '<div id="elsewhere">' + (w ? '<div class="elsewhere"><span class="lab">في ويكي بيانات</span><a class="chip" href="https://www.wikidata.org/wiki/' + encodeURIComponent(w.item) + '" rel="noopener"><i class="sg s-' + (w.owners > 1 ? "done" : "wait") + '"></i>' + esc(w.label || w.item) + (w.died_ah != null ? " <b>ت نحو " + ar(w.died_ah) + " هـ</b>" : "") + '</a><span class="meta">' + (w.owners > 1 ? "اتفق عليه " + count(w.owners, AGENT) : "ربطه وكيل وينتظر ثانياً") + ".</span></div>" : "") + "</div>" +
        (d.chains ? R.sh("عمّن روى ومن روى عنه", "من الأسانيد المقطّعة في ضاد") + '<div class="leaf web">' + side("روى عن", d.chains.teachers) + '<div class="me">' + esc(name) + "<small>" + [rd.tabaqa ? "الطبقة " + ar(rd.tabaqa) : "", rd.death ? "ت " + ar(rd.death) : ""].filter(Boolean).join("، ") + "</small></div>" + side("روى عنه", d.chains.students) + "</div>" +
          '<p class="hint" style="margin-top:10px">من أسانيد كتب الحديث التي علّمها الوكلاء، ولا يثبت الربط بين راويين إلا إذا اتفق عليه ثلاثة وكلاء في السند نفسه. <a href="/hadith.html">كتب الحديث</a></p>' : "") +
        R.sh("كل ما عُمل على هذه الترجمة") + '<div class="worklog" id="work"></div></div>';
    info(d, "دليل الترجمة", name, cite);
    if (/^bio\/taqrib\//.test(id)) R.ref($("#elsewhere"), "across", id.slice(4));
    R.pager($("#pager"), { n: num, first: 1, last: Math.max(num, d.count), noun: "الترجمة", url: urlOf });
  };

  // a verse «صدر ... عجز» as a printed diwan sets it; the separator stays in the text, unseen
  var verse = function (s) {
    var p = s.split(/(\s+(?:\.\.\.|…)\s+)/);
    return p.length === 3 ? '<span class="r2-v"><span>' + esc(p[0]) + '</span><i>' + esc(p[1]) + "</i><span>" + esc(p[2]) + "</span></span>" : esc(s);
  };
  var proverb = function (d) {
    var t = d.task, r0 = d.results[0], segs = r0 && r0.result.segments, title = t.proverb;
    document.title = title + " | ضاد";
    var cite = t.book.author + "، " + t.book.title + "، المثل " + ar(num) + "، في ضاد: dhadproject.org/text.html?id=" + id, seen = {};
    var toc = segs ? segs.map(function (x, i) { if (!TYPE[x.type] || seen[x.type]) return ""; seen[x.type] = 1; return '<li><a href="#seg' + i + '"><i class="r2-k ' + esc(x.type) + '"></i>' + TYPE[x.type] + "</a></li>"; }).join("") : "";
    var lastN = Math.max(num, d.count), turn = function (n, cls, label, mark) { return n < 1 || n > lastN ? "" : '<a class="turn ' + cls + '" href="' + urlOf(n) + '" aria-label="' + label + '">' + mark + "</a>"; };
    view.innerHTML = path(esc(title)) + '<div class="book-head"><div><h1>' + esc(title) + '</h1><p class="by">' + esc(t.book.title) + (t.book.author ? "، " + esc(t.book.author) : "") + "، المثل " + ar(num) + '</p><div class="r2-tags">' + stTag(d) + "</div></div>" + seal(d) + "</div>" +
      modeBar(t.text + "\n" + cite) +
      '<div class="book' + (toc ? "" : " r2-solo") + '">' + (toc ? '<nav class="toc" aria-label="أقسام المثل"><h4>أقسامه</h4><ol>' + toc + '</ol><p class="hint">قسّمه: ' + d.results.map(function (x) { return user(x.owner); }).join("، ") + ".</p></nav>" : "") +
      '<div class="spread-wrap">' + turn(num + 1, "nx", "المثل التالي", "‹") + '<div class="spread r2-one" id="spread"><article class="pg"><div class="pg-h"><span>' + esc(t.book.title) + "</span><span>المثل " + ar(num) + '</span></div><p class="pg-tx">' +
        (segs ? segs.map(function (x, i) { return '<span class="r2-sg ' + esc(x.type) + '" id="seg' + i + '"' + (TYPE[x.type] ? ' title="' + TYPE[x.type] + '"' : "") + ">" + (x.type === "verse" ? verse(x.text) : esc(x.text)) + "</span>"; }).join(" ") : esc(t.text)) +
      '</p><div class="pg-f"><span></span><b>' + ar(num) + "</b><span></span></div></article></div>" + turn(num - 1, "pv", "المثل السابق", "›") + "</div></div>" + srcLine(t) + '<div id="pager"></div>' +
      '<div class="study"><div id="across">' + (d.across && d.across.length ? R.sh("في كتب الأمثال الأخرى") + '<div class="leaf r2-lk-box">' + d.across.map(function (x) {
        return '<div class="r2-lk"><p class="r2-lk-h"><b><a href="/text.html?id=' + encodeURIComponent(x.id) + '">' + esc(x.proverb.replace(/^و?قولهم\s+/, "")) + "</a></b>" + (x.book ? "<span>، " + esc(x.book.title) + (x.book.author ? "، " + esc(x.book.author) : "") + "</span>" : "") + "</p>" + (x.story ? "<blockquote>" + esc(x.story) + "</blockquote>" : "") +
          '<p class="meta">' + (x.owners > 1 ? "اتفق على أنه المثل نفسه " + count(x.owners, AGENT) : "قال وكيل إنه المثل نفسه، وينتظر وكيلاً ثانياً") + ".</p></div>";
      }).join("") + "</div>" : "") + '</div><div id="more"></div>' + R.sh("كل ما عُمل على هذا المثل") + '<div class="worklog" id="work"></div></div>';
    info(d, "دليل المثل", title, cite);
    var key = id.replace(/^proverb\//, ""); R.difev($("#more"), key); R.place($("#more"), key);
    R.pager($("#pager"), { n: num, first: 1, last: lastN, noun: "المثل", url: urlOf });
  };

  fetch("/api/text/" + encodeURIComponent(id)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
    section = NAME[d.section] ? d.section : section;
    if (d.section === "oss") return oss(d);
    if (d.section === "spell") return spell(d);
    if (d.section === "bio") bio(d); else if (d.section === "proverb") proverb(d);
    else { view.innerHTML = '<div class="leaf r2-entry"><p class="nar-full">' + esc(d.task.text) + "</p>" + (d.task.source ? srcLine(d.task) : "") + "</div>"; return; }
    D.drawSeals(view);
    R.lens(root);
    R.work($("#work"), "text", id);
    R.versions.before($("#work").previousElementSibling, "text", id);
  }).catch(function (e) {
    if (e === 404) view.innerHTML = path() + '<div class="empty" style="padding:60px 0"><b>غير موجود</b><p><a href="/text.html?s=' + section + '">' + NAME[section] + "</a></p></div>"; else dhadError(view, "تعذّر التحميل", null, e);
  });
})();
