// The hadith page, in the mockups' layout: the collections as spines on a shelf, a collection's books and chapters,
// and one narration with its chain, the same text in the other collections, a partner's explanation, and the work
// on it. The texts are the editions' own; only their markup is shown differently (a Quran quotation, @QB@ … @QE@,
// as ﴿ … ﴾). No grading of any hadith anywhere.
(function () {
  if (!window.dhadGet) window.dhadGet = function (u, ok, fail) { fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) { ok(d, false); }).catch(function (e) { if (fail) fail(e); }); };
  var L = window.dhadL, I = function (n, c) { return window.dhadIcon ? dhadIcon(n, c) : ""; };
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/[0-9]/g, function (d) { return AR[d]; }); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; }
  /** The edition's text for reading: Quran quotations marked, leftover page marks dropped. */
  function show(s) {
    return esc(String(s || "").replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/\s+/g, " ").trim())
      .replace(/@QB@\s*([\s\S]*?)\s*@QE@/g, '<span class="q">﴿$1﴾</span>').replace(/@Q[BE]@/g, "");
  }
  var plain = function (s) { return String(s || "").replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/@Q[BE]@/g, "").replace(/\s+/g, " ").trim(); };
  var COLS = [
    { key: "bukhari", work: "0256Bukhari.Sahih.JK000110", title: "صحيح البخاري", short: "البخاري", author: "البخاري", died: 256 },
    { key: "muslim", work: "0261Muslim.Sahih.JK000109", title: "صحيح مسلم", short: "مسلم", author: "مسلم بن الحجاج", died: 261 },
    { key: "abudawud", work: "0275AbuDawudSijistani.Sunan.JK000142", title: "سنن أبي داود", short: "أبو داود", author: "أبو داود السجستاني", died: 275 },
    { key: "tirmidhi", work: "0279Tirmidhi.Sunan.JK000140", title: "سنن الترمذي", short: "الترمذي", author: "الترمذي", died: 279 },
    { key: "nasai", work: "0303Nasai.SunanSughra.JK000130", title: "سنن النسائي", short: "النسائي", author: "النسائي", died: 303 },
    { key: "ibnmajah", work: "0273IbnMaja.Sunan.JK000141", title: "سنن ابن ماجه", short: "ابن ماجه", author: "ابن ماجه", died: 273 },
    { key: "malik", work: "0179MalikIbnAnas.Muwatta.JK000466", title: "الموطأ", short: "الموطأ", author: "مالك بن أنس", died: 179 },
    { key: "ahmad", work: "0241IbnHanbal.Musnad.JK000145", title: "مسند أحمد", short: "أحمد", author: "أحمد بن حنبل", died: 241 },
  ];
  var byKey = {}; COLS.forEach(function (c) { byKey[c.key] = c; });
  var qs = new URLSearchParams(location.search), view = document.getElementById("view"), intro = document.getElementById("intro");
  var col = qs.get("c"), ch = Number(qs.get("ch")) || 0, hid = qs.get("h"), page = Math.max(0, Number(qs.get("p")) || 0), at = Number(qs.get("n")) || 0;
  /** The mockups' path line: links joined with ›. */
  var crumbs = function (items) {
    return '<nav class="m-muted m-small hcrumbs" aria-label="المسار">' + [["المكتبة", "/library.html"]].concat(items).map(function (x) {
      return x[1] ? '<a href="' + x[1] + '">' + x[0] + "</a>" : "<span>" + x[0] + "</span>";
    }).join('<span aria-hidden="true">›</span>') + "</nav>";
  };
  var fail = function (e) { if (window.dhadError) dhadError(view, "تعذّر التحميل", null, e); else view.innerHTML = '<p class="empty">تعذّر التحميل.</p>'; };
  var GEN = ["", "الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة"];
  var bio = function (who) { return "/text.html?id=" + encodeURIComponent(who); };
  var count = function (n, f) { return window.dhadCount ? dhadCount(n, f) : ar(n) + " " + f[3]; };
  var nSources = function (c) { var e = (window.dhadSources || {})[c.work] || {}; return 1 + (e.o || []).length + (e.s || []).length; };

  /** The chain as the edition gives it, each man marked and linked to the entry most owners gave him. */
  var keep = function (s) { return esc(String(s).replace(/PageV\d+P\d+/g, " ").replace(/\s+/g, " ")).replace(/@Q[BE]@/g, ""); };
  var chainHtml = function (c) {
    var t = c.text, at = 0, out = "";
    c.men.forEach(function (m) {
      if (m.start < at) return;
      out += keep(t.slice(at, m.start));
      var l = m.links[0], span = esc(t.slice(m.start, m.end));
      out += l ? '<a class="man' + (l.owners >= 3 ? " t" : "") + '" href="' + bio(l.who) + '" title="' + esc((l.name || l.who) + "، ربطه " + ar(l.owners) + " من المالكين") + '">' + span + "</a>"
        : '<span class="man" title="' + (m.label === "unnamed" ? "مبهم" : "لم يُربط بترجمة") + '">' + span + "</span>";
      at = m.end;
    });
    return out + keep(t.slice(at));
  };
  /** The chain card: a node per man in the chain's order, his entry and generation; or what is still to do. */
  var chainCard = function (h) {
    var c = h.chain, head = '<div class="m-eyebrow">' + I("chain") + " السند</div>";
    if (!c || !c.owners || !(c.men || []).length) {
      var cmd = window.dhadCmd ? dhadCmd.task("isnad/hadith/" + h.id) : "";
      return '<div class="m-card rv">' + head + '<p class="chain-empty">لم يقطّع وكيل هذا السند بعد. يعلّم الوكيل رجاله بالترتيب، ويربط كل راوٍ بترجمته في تقريب التهذيب، ويفحص البرنامج أن كل راوٍ وشيخه من طبقتين متتاليتين.</p>' +
        (cmd ? '<button type="button" class="give hn-give" data-cmd="' + esc(cmd) + '" style="margin-top:10px">' + I("agent") + " أعطها وكيلك</button>" : "") + "</div>";
    }
    var nodes = c.men.map(function (m) {
      var l = m.links[0];
      if (m.label === "unnamed") return '<div class="nd"><b>' + esc(m.text) + "</b><span>مبهم، لا يُسمّى في السند</span></div>";
      if (!l) return '<div class="nd"><b>' + esc(m.text) + "</b><span>لم يُربط بترجمة بعد</span></div>";
      var era = l.tabaqa ? '<div class="era" title="الطبقة ' + esc(GEN[l.tabaqa] || "") + '">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (i) { return '<i class="' + (i === l.tabaqa ? "on" : "") + '"></i>'; }).join("") + "</div>" : "";
      var sub = [l.name && l.name !== m.text ? l.name : "", l.tabaqa ? "من " + GEN[l.tabaqa] : "", l.death ? "ت " + ar(l.death) + " هـ" : ""].filter(Boolean).join("، ");
      var trust = l.owners >= 3 ? "اتفق عليه ثلاثة" : l.owners === 2 ? "ربطه وكيلان" : "ربطه وكيل واحد";
      return '<div class="nd"><a href="' + bio(l.who) + '"><b>' + esc(m.text) + "</b><span>" + esc(sub) + '</span><span class="lv">' + trust + (m.links.length > 1 ? "، وربطه غيرهم بغيره" : "") + "</span>" + era + "</a></div>";
    }).join("");
    return '<div class="m-card rv">' + head + '<div class="chain" style="margin-top:10px">' + nodes + "</div>" +
      '<p class="m-muted m-small" style="margin-top:6px">من تقريب التهذيب لابن حجر. الشريط: الطبقة. يصير الربط موثوقاً إذا اتفق عليه ثلاثة.</p></div>';
  };
  /** The other collections as a constellation: a dot per narration found, larger the closer its words. */
  var constCard = function (h, c) {
    var head = '<div class="m-eyebrow">' + I("map") + " في الكتب الأخرى</div>";
    if (!h.links.length) return '<div class="m-card rv d2">' + head + '<p class="m-muted m-small" style="margin-top:10px;line-height:1.9">لم يجد البرنامج هذا النص في الكتب السبعة الأخرى. يقارن البرنامج ألفاظ المتون وحدها.</p></div>';
    var nodes = h.links.slice(0, 9).map(function (l) {
      var lc = byKey[l.col] || { short: l.col };
      return { t: lc.short + " " + ar(l.n), w: Math.round(l.score * 6), href: "/hadith.html?h=" + encodeURIComponent(l.id) };
    });
    return '<div class="m-card rv d2">' + head + "<div data-c='" + JSON.stringify({ hub: ar(h.n), nodes: nodes }).replace(/'/g, "&#39;") + "'></div>" +
      '<p class="m-muted m-small">' + (h.links.length > 9 ? "أقرب ٩ من " + ar(h.links.length) + " رواية قريبة. " : "روايات قريبة وجدها البرنامج. ") + "كبر النقطة: قوة التشابه، وليس في هذا حكم على حديث.</p></div>";
  };

  /** Paragraphs of a partner's text, as given (line breaks kept). */
  var paras = function (s) { return String(s || "").split(/\n+/).filter(function (x) { return x.trim(); }).map(function (x) { return "<p>" + esc(x.trim()) + "</p>"; }).join(""); };
  // A partner's explanation (HadeethEnc.com), exactly as published: the source at its head, the explanation at a
  // reading measure (folded when long), the meanings of words beside it, the benefits numbered under it.
  var explainHtml = function (list) {
    if (!list || !list.length) return "";
    var wide = window.matchMedia && matchMedia("(min-width: 900px)").matches;
    return list.map(function (e, i) {
      var words = (e.words_meanings || []).map(function (w) {
        return typeof w === "string" ? "<div><dd>" + esc(w) + "</dd></div>" : "<div><dt>" + esc(w.word) + "</dt><dd>" + esc(String(w.meaning || "").trim()) + "</dd></div>";
      }).join("");
      var hints = (e.hints || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
      var n = (e.words_meanings || []).length;
      return '<section class="cmt rv' + (words ? " has-gl" : "") + '" aria-label="شرح الحديث">' +
        '<header class="cmt-h"><h2>شرح الحديث' + (list.length > 1 ? " <small>" + ar(i + 1) + " من " + ar(list.length) + "</small>" : "") + "</h2>" +
        '<a class="cmt-src" href="' + esc(e.url) + '" rel="noopener" title="اقرأه في موسوعة الأحاديث النبوية"><img src="/partners/hadeethenc.webp" alt="" width="476" height="160"><span>موسوعة الأحاديث النبوية</span><i aria-hidden="true">↗</i></a></header>' +
        '<div class="cmt-grid"><div class="cmt-main"><div class="cmt-body">' + paras(e.explanation) + "</div>" +
        '<button type="button" class="cmt-more" hidden>اقرأ الشرح كاملاً</button>' +
        (hints ? '<h3 class="cmt-k">من فوائد الحديث</h3><ol class="cmt-fw">' + hints + "</ol>" : "") + "</div>" +
        (words ? '<details class="cmt-gl"' + (wide ? " open" : "") + "><summary>معاني الكلمات <span>" + ar(n) + "</span></summary><dl>" + words + "</dl></details>" : "") + "</div>" +
        '<footer class="cmt-foot">من <a href="' + esc(e.url) + '" rel="noopener">موسوعة الأحاديث النبوية (HadeethEnc.com)</a> لجمعية خدمة المحتوى الإسلامي باللغات، شريك ضاد، نقلناه بنصه' +
        (e.fetched ? " في " + new Date(e.fetched + "T12:00:00Z").toLocaleDateString("ar-u-ca-gregory-nu-arab", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) + "م" : "") +
        ". ربطه البرنامج بهذه الرواية لأن " + ar(Math.round(e.score * 100)) + "٪ من لفظ الحديث فيها.</footer></section>";
    }).join("");
  };
  /** A long explanation is folded to a few paragraphs, with a button that opens it in place. */
  var foldExplain = function (root) {
    root.querySelectorAll(".cmt").forEach(function (c) {
      var body = c.querySelector(".cmt-body"), btn = c.querySelector(".cmt-more");
      if (!body || body.scrollHeight < 620) return;
      body.classList.add("folded");
      btn.hidden = false;
      btn.addEventListener("click", function () { body.classList.remove("folded"); btn.hidden = true; });
    });
  };

  // What agents did on the matn: names, figures of speech and hard words; each word with any of them opens a popover.
  var NM = { person: ["علم", 1], place: ["مكان", 2], tribe: ["قبيلة", 3], book: ["كتاب", 4], group: ["جماعة", 5], day: ["يوم من أيام العرب", 6] };
  var RH = { simile: ["تشبيه", 1], metaphor: ["استعارة", 2], metonymy: ["كناية", 3], antithesis: ["طباق", 4], contrast: ["مقابلة", 5], wordplay: ["جناس", 6] };
  var owned = function (n) { return n === 1 ? "علّمه وكيل واحد" : n === 2 ? "علّمه وكيلان" : "اتفق عليه " + ar(n) + (n <= 10 ? " وكلاء" : " وكيلاً"); };
  var marksOf = function (w) {
    var out = [];
    ["names", "rhetoric"].forEach(function (K) {
      ((w[K] || {}).marks || []).forEach(function (m) {
        out.push({ L: K, label: m.label, start: m.start, end: m.end, owners: m.owners });
        if (m.at) out.push({ L: K, label: m.label, start: m.at[0], end: m.at[1], owners: m.owners });
      });
    });
    return out;
  };
  var WORDS = [];
  var markedText = function (w) {
    var marks = marksOf(w), gl = {}, gi = 0, out = [], re = /\S+/g, m;
    WORDS = [];
    ((w.gloss || {}).list || []).forEach(function (g) { gl[g.i] = g; });
    var best = function (list, K) { return list.filter(function (k) { return k.L === K; }).sort(function (a, b) { return b.owners - a.owners; })[0]; };
    while ((m = re.exec(w.text))) {
      var s0 = m.index, e0 = s0 + m[0].length, cov = marks.filter(function (k) { return k.start < e0 && k.end > s0; });
      var nm = best(cov, "names"), rh = best(cov, "rhetoric"), g = /[ء-يٱ]/.test(m[0]) ? gl[gi++] : null, rows = [];
      if (nm && NM[nm.label]) rows.push(["العلَم", NM[nm.label][0] + "، " + owned(nm.owners)]);
      if (rh && RH[rh.label]) rows.push(["البلاغة", RH[rh.label][0] + "، " + owned(rh.owners)]);
      if (g) rows.push(["المعنى", g.explain, g]);
      if (rows.length) {
        WORDS.push({ w: m[0], rows: rows });
        out.push('<span class="w" data-tt data-pop="pop-hw" data-wi="' + (WORDS.length - 1) + '">' + show(m[0]) + "</span>");
      } else out.push(show(m[0]));
    }
    return out.join(" ");
  };
  var wordPop = function () {
    var p = L.pop("pop-hw");
    p._fill = function (t) {
      var x = WORDS[+t.dataset.wi]; if (!x) return;
      p.innerHTML = '<p class="w-h">' + esc(x.w) + "</p>" + x.rows.map(function (r) {
        return '<div class="row"><b>' + r[0] + "</b><span>" + esc(r[1]) + (r[2] && r[2].entry ? ' <a href="/entry.html?id=' + encodeURIComponent(r[2].entry) + '">مادة «' + esc(r[2].root) + "»</a>" : "") + "</span></div>";
      }).join("") + '<div class="acts"><a href="#work">العمل على هذه الرواية</a><a href="/search.html?q=' + encodeURIComponent(x.w.replace(/[ً-ْٰـ]/g, "")) + '">الكلمة في المعاجم</a></div>';
    };
  };

  // The same text in the other collections, as chips under the title, this collection's first and on; a chip puts
  // that collection's narration in the reading place, with the words this one lacks marked.
  var fold = function (w) { return String(w).replace(/[ً-ْٰـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه"); };
  /** The other text with the words not in this one marked (a word-level common subsequence; long texts unmarked). */
  var differ = function (mine, other) {
    var a = String(mine || "").split(/\s+/).filter(Boolean), b = String(other || "").split(/\s+/).filter(Boolean);
    if (!a.length || !b.length || a.length * b.length > 250000) return show(other);
    var fa = a.map(fold), fb = b.map(fold), n = a.length, m = b.length, T = [];
    for (var i = 0; i <= n; i++) { T.push(new Uint16Array(m + 1)); }
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) T[i][j] = fa[i] === fb[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    var kept = {}, x = 0, y = 0;
    while (x < n && y < m) { if (fa[x] === fb[y]) { kept[y] = 1; x++; y++; } else if (T[x + 1][y] >= T[x][y + 1]) x++; else y++; }
    return b.map(function (w, k) { return kept[k] ? show(w) : '<mark class="dif" title="ليست في رواية هذه الصفحة">' + show(w) + "</mark>"; }).join(" ");
  };
  var SHOWN = 5;
  var edsHtml = function (h, c) {
    var many = h.links.length > SHOWN + 1;
    return '<div class="m-row edchips" role="group" aria-label="النص في الكتب الأخرى"><span class="m-muted m-small">النص في:</span>' +
      '<a class="chip on" href="#" aria-current="true" data-i="-1">' + I("print") + " " + esc(c.title) + ' <span class="n">' + ar(h.n) + "</span></a>" +
      h.links.map(function (l, i) {
        var lc = byKey[l.col] || { title: l.col };
        return '<a class="chip" href="/hadith.html?h=' + encodeURIComponent(l.id) + '" data-i="' + i + '"' + (many && i >= SHOWN ? " hidden" : "") + ' title="' + (l.label === "same" ? "النص نفسه تقريباً" : "نص قريب") + '">' + esc(lc.title) + ' <span class="n">' + ar(l.n) + "، " + ar(Math.round(l.score * 100)) + "٪</span></a>";
      }).join("") + (many ? '<button type="button" class="chip eds-more">' + I("plus") + " " + count(h.links.length - SHOWN, ["موضع آخر", "موضعان آخران", "مواضع أخرى", "موضعاً آخر"]) + "</button>" : "") +
      (h.links.length ? "" : '<span class="m-muted m-small">ولم يجده البرنامج في الكتب الأخرى.</span>') + "</div>";
  };
  var wireEds = function (root, h) {
    var art = root.querySelector(".hn"), isn = art.querySelector(".hn-isnad"), mt = art.querySelector(".hn-matn"), note = root.querySelector(".ednote"), own = { isnad: isn.innerHTML, matn: mt.innerHTML };
    var row = root.querySelector(".edchips");
    row.addEventListener("click", function (e) {
      var more = e.target.closest(".eds-more");
      if (more) { row.querySelectorAll("a[hidden]").forEach(function (a) { a.hidden = false; }); more.remove(); return; }
      var a = e.target.closest("a[data-i]");
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      row.querySelectorAll("a[data-i]").forEach(function (x) { x.classList.remove("on"); x.removeAttribute("aria-current"); });
      a.classList.add("on"); a.setAttribute("aria-current", "true");
      var i = Number(a.getAttribute("data-i"));
      if (i < 0) { isn.innerHTML = own.isnad; mt.innerHTML = own.matn; note.hidden = true; art.classList.remove("other"); return; }
      var l = h.links[i], lc = byKey[l.col] || { title: l.col };
      isn.innerHTML = show(l.isnad || "");
      mt.innerHTML = differ(h.matn, l.matn);
      art.classList.add("other");
      note.hidden = false;
      note.innerHTML = "هذا نص " + esc(lc.title) + "، رقم " + ar(l.n) + (l.chapter || l.book ? " (" + show(l.chapter || l.book) + ")" : "") + "، " + (l.label === "same" ? "وهو النص نفسه تقريباً" : "وهو نص قريب") + " بنسبة " + ar(Math.round(l.score * 100)) + "٪. " +
        "المعلَّم كلمات ليست في رواية هذه الصفحة. يقارن البرنامج كلمات النص وحدها، وليس في هذا حكم على الحديث. " + '<a href="/hadith.html?h=' + encodeURIComponent(l.id) + '">افتح الرواية في بابها ←</a>';
    });
  };
  /** The narration's evidence drawer: where the text is from, what was checked, how to cite it. */
  var drawer = function (h, c, cite) {
    var n = nSources(c), srcs = L.sources(c.work, ["digital", c.title + " في OpenITI", "النص المعروض هنا، كما في هذا الإصدار"]);
    L.drawer("ev-h", "دليل الرواية", L.seal(Math.min(5, n), Math.min(3, (h.chain && h.chain.owners) || 0), n > 1 ? "new" : "lone", 52),
      "<h5>" + I("print") + ' المصادر</h5><div class="srcs">' + srcs.map(function (s, i) { return L.src(s[0], s[1], s[2], i ? "" : "المعروض", "", s[3] || ""); }).join("") + "</div>" +
      "<h5>" + I("agent") + " الفحص</h5>" + L.checks([[1, "حروف الرواية منقولة من الطبعة كما هي، لا يكتب وكيل منها حرفاً"], [1, "لا حكم على حديث في الموقع، ولا درجة إلا ما نصّ عليه الكتاب نفسه"],
        [!!(h.chain && h.chain.owners), h.chain && h.chain.owners ? "رجال السند علّمهم " + count(h.chain.owners, ["وكيل واحد", "وكيلان", "وكلاء", "وكيلاً"]) + "، وفحص البرنامج الطبقات" : "لم يقطّع وكيل السند بعد"]].concat(n > 1 ? [[0, "في المكتبة نسخ أخرى من الكتاب لم يُقابَل النص بها بعد"]] : [[0, "في المكتبة نسخة واحدة من الكتاب حتى الآن"]])) +
      "<h5>" + I("copy") + " استشهد</h5>" + L.cite(cite));
  };

  /**
   * What other sources say about this narration's text (tools/agreement.ts, data/agreement/hadith-<col>/): each
   * edition lined up with ours word by word. Agreement is shown with the sources' names; a difference lists the
   * words each source has, and nothing is settled.
   */
  var AGREE = {};
  var agreement = function (root, h) {
    var box = root.querySelector(".hagree"), k = Math.floor(Number(String(h.id).split("/").pop()) / 250);
    if (!box) return;
    var base = "/data/agreement/hadith-" + h.col + "/";
    var idx = AGREE[h.col] || (AGREE[h.col] = getJson(base + "index.json").catch(function () { return null; }));
    idx.then(function (I0) {
      if (!I0 || !I0.sources || !I0.sources.length) return;
      return getJson(base + k + ".json").then(function (part) {
        var u = part[h.id];
        if (!u) return;
        var rows = I0.sources.map(function (s) {
          var st = u.s[s.id], at = u.at && u.at[s.id], where = at && at.v ? " (الجزء " + ar(at.v) + "، الصفحة " + ar(at.p) + ")" : "";
          // Words at the start or end that the edition cuts elsewhere (often a chapter heading) were not compared.
          var e = u.e && u.e[s.id], edge = e ? " وفي طرف الرواية هنا " + count(e, ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"]) + " لم يجدها البرنامج في روايتها هناك، ولعلها من ترجمة الباب، فلم تُقابَل." : "";
          if (st === "a") return '<p class="ha ok">' + I("check") + "<span>يتفق نصّها حرفاً بحرف مع <b>" + esc(s.label) + "</b>" + where + "." + edge + "</span></p>";
          if (st === "x") return '<p class="ha no">' + I("search") + "<span>لم يجدها البرنامج في <b>" + esc(s.label) + "</b>، وقد تكون فيها في موضع قطعه آخر.</span></p>";
          var d = (u.d && u.d[s.id]) || [];
          return '<div class="ha dif">' + I("fork") + "<span>في <b>" + esc(s.label) + "</b>" + where + " النص نفسه، ويختلفان في " + count(d.length, ["موضع واحد", "موضعين", "مواضع", "موضعاً"]) + "." + edge + '</span><ul class="hd">' +
            d.map(function (x) {
              return "<li>" + (x[1] === null ? '<span class="h0">«' + esc(x[0]) + "» هنا، وليست فيها</span>"
                : !x[0] ? '<span class="h0">فيها زيادة: «' + esc(x[1]) + "»</span>"
                : '<span class="hh">هنا «' + esc(x[0]) + '»</span><span class="hy">وفيها «' + esc(x[1]) + "»</span>") + "</li>";
            }).join("") + "</ul></div>";
        });
        box.innerHTML = '<div class="m-eyebrow">' + I("print") + " النص في الطبعات</div>" + rows.join("") +
          '<p class="m-muted m-small" style="margin:6px 0 0">قابل البرنامج الكلمات وحدها بعد توحيد ما تختلف فيه المطابع (الهمزات، ابن وبن، الألف في السماوات). الاختلاف يُعرض كما هو ولا يُرجَّح فيه.</p>';
        box.hidden = false;
        if (window.dhadLook) dhadLook(box);
      });
    }).catch(function () {});
  };

  /** One narration in full, in the mockup's reading layout, with its chapter's other narrations under it. */
  var drawNarration = function (h, x, list, nav) {
    var c = byKey[h.col] || { title: h.col, short: h.col, work: "" }, n = nSources(c);
    var bab = x ? plain(x.chapter || x.book || "") : "";
    var cite = c.title + "، " + (x && x.book ? plain(x.book) + "، " : "") + (x && x.chapter ? plain(x.chapter) + "، " : "") + "رقم " + ar(h.n) + "، نص OpenITI، في ضاد: dhadproject.org/hadith.html?h=" + h.id;
    document.title = c.title + "، رقم " + h.n + " | ضاد";
    var path = [["الحديث", "/hadith.html"], [esc(c.title), "/hadith.html?c=" + h.col]];
    if (x && x.book && x.chapter) path.push([show(x.book), "/hadith.html?c=" + h.col + "#k" + x.ch]);
    if (bab) path.push([show(x.chapter || x.book), ""]);
    var meta = (x && x.chapter && x.book ? show(x.book) : "") + (x && x.count > 1 ? (x.chapter && x.book ? "، " : "") + "في الباب " + count(x.count, ["رواية واحدة", "روايتان", "روايات", "رواية"]) : "");
    var others = (list || []).filter(function (y) { return y.id !== h.id; });
    var chList = others.length ? '<div class="m-gap"></div><section class="m-card rv"><div class="m-eyebrow">' + I("book") + " روايات الباب</div>" +
      '<div class="ch-list" style="margin-top:10px">' + list.map(function (y) {
        var cur = y.id === h.id;
        return '<a href="/hadith.html?h=' + encodeURIComponent(y.id) + '"' + (cur ? ' class="cur" aria-current="page"' : "") + '><span class="no">رقم ' + ar(y.n) + "</span>" +
          '<span class="tg">' + (y.explained ? '<span class="tag gold">شرح</span>' : "") + (y.links ? '<span class="tag lap">في الكتب الأخرى ' + ar(y.links) + "</span>" : "") + "</span>" +
          '<span class="mt">' + show(y.matn) + "</span></a>";
      }).join("") + "</div></section>" : "";
    var sub = h.chain && h.chain.owners ? "رجال السند مربوطون بتراجمهم" : n > 1 ? "في المكتبة " + count(n, ["نسخة واحدة", "نسختان", "نسخ", "نسخة"]) + " من الكتاب" : "نسخة واحدة في المكتبة";
    var P = window.dhadParts;
    var matnHtml = h.work && h.work.text ? markedText(h.work) : show(h.matn);
    // Every part of the work on this narration, a tab each: what the data holds, or the open task.
    var ex = h.explained || [];
    var credit = function (e) {
      return '<div class="credit"><img src="/partners/hadeethenc.webp" alt="" width="476" height="160"><span>من <a href="' + esc(e.url) + '" rel="noopener">موسوعة الأحاديث النبوية (HadeethEnc.com)</a>، شريك ضاد، منقول بنصه' +
        (e.fetched ? " في " + new Date(e.fetched + "T12:00:00Z").toLocaleDateString("ar-u-ca-gregory-nu-arab", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) + "م" : "") +
        ". ربطه البرنامج بهذه الرواية لأن " + ar(Math.round(e.score * 100)) + "٪ من لفظ الحديث فيها.</span></div>";
    };
    var nWords = 0, nHints = 0;
    ex.forEach(function (e) { nWords += (e.words_meanings || []).length; nHints += (e.hints || []).length; });
    var exNone = "لا شرح لهذه الرواية بعد. يُعرض هنا شرح موسوعة الأحاديث النبوية حين يكون للحديث شرح فيها.";
    var marksList = WORDS.length ? '<div class="wm">' + WORDS.map(function (x) {
      return "<div><b>" + esc(x.w) + "</b><span>" + x.rows.map(function (r) { return '<span class="m-muted m-small">' + r[0] + ":</span> " + esc(r[1]) + (r[2] && r[2].entry ? ' <a href="/entry.html?id=' + encodeURIComponent(r[2].entry) + '">مادة «' + esc(r[2].root) + "»</a>" : ""); }).join("<br>") + "</span></div>";
    }).join("") + '</div><p class="an-src">الغريب والأعلام والبلاغة من عمل الوكلاء على المتن، ويُعرف كل منها بمن اتفق عليه.</p>' : "";
    var cmd = function (k) { return window.dhadCmd ? dhadCmd.task(k + "/hadith/" + h.id) : ""; };
    var parts = [
      { k: "sharh", name: "الشرح", count: ex.length || null, html: ex.length ? ex.map(function (e, i) { return (ex.length > 1 ? "<h4>الشرح " + ar(i + 1) + " من " + ar(ex.length) + "</h4>" : "") + '<div class="cmt-body">' + paras(e.explanation) + "</div>" + credit(e); }).join("") : "", empty: exNone },
      { k: "gloss", name: "معاني الكلمات", count: nWords || null, html: nWords ? ex.map(function (e) { return '<div class="wm">' + (e.words_meanings || []).map(function (w) { return typeof w === "string" ? "<div><span>" + esc(w) + "</span></div>" : "<div><b>" + esc(w.word) + "</b><span>" + esc(String(w.meaning || "").trim()) + "</span></div>"; }).join("") + "</div>" + credit(e); }).join("") : "", empty: "لا معاني كلمات لهذه الرواية في الشرح بعد." },
      { k: "root", name: "الفوائد", count: nHints || null, html: nHints ? ex.map(function (e) { return '<ol class="hints">' + (e.hints || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" + credit(e); }).join("") : "", empty: "لا فوائد لهذه الرواية في الشرح بعد." },
      { k: "chain", name: "السند", html: chainCard(h), state: h.chain && h.chain.owners ? "done" : "open" },
      { k: "rhet", name: "الغريب والأعلام والبلاغة", count: WORDS.length || null, html: marksList, give: cmd("gloss"), empty: "لم يُقبل عمل على ألفاظ هذا المتن بعد: الغريب، والأعلام، والبلاغة. حين يعمل عليه وكيل ويُقبل تظهر هنا كل كلمة بما فيها، وتُعلَّم في النص." },
      { k: "edition", name: "الطبعات", tag: "", html: '<section class="hagree" hidden></section><p class="hagree-none m-muted">لم تُقابَل هذه الرواية بطبعة أخرى بعد، أو لم يجدها البرنامج في الطبعات المقابَلة. حين تُقابَل يظهر هنا ما يتفق وما يختلف، كلمةً بكلمة، بلا ترجيح.</p>' },
      { k: "quote", name: "في الكتب الأخرى", count: h.links.length || null, html: constCard(h, c) }
    ];
    view.innerHTML = '<div data-cite="' + esc(cite) + '">' +
      '<header class="c-phead girih rv">' + crumbs(path) +
      '<h1>' + esc(c.title) + " <span>" + ar(h.n) + "</span></h1>" +
      '<p class="by">' + esc(c.author) + "، ت " + ar(c.died) + " هـ" + (meta ? "، " + meta : "") + "</p>" +
      '<div class="row">' + edsHtml(h, c) + L.sealLine(Math.min(5, n), Math.min(3, (h.chain && h.chain.owners) || 0), n > 1 ? "new" : "lone", "نص الطبعة كما هو", sub, "ev-h") + "</div></header>" +
      '<article class="readable rv hn cvs"><span class="hn-isnad">' + (h.chain && h.chain.owners ? chainHtml(h.chain) : show(h.isnad)) + "</span> " +
      '<span class="hn-matn">' + matnHtml + "</span>" +
      (h.comment ? '<p class="hn-cmt m-muted" style="font-size:.82em;margin:10px 0 0">' + show(h.comment) + "</p>" : "") + "</article>" +
      '<p class="ednote" hidden></p>' +
      '<h2 class="m-h2 parts-h">كل ما عُمل على هذه الرواية</h2>' + P.board(parts) +
      chList +
      (nav ? '<div class="m-row pagerow" style="justify-content:space-between;margin-top:18px">' + nav + "</div>" : "") +
      '</div><div class="m-gap"></div><section id="work"></section>';
    foldExplain(view);
    wireEds(view, h);
    agreement(view, h);
    wordPop();
    drawer(h, c, cite);
    view.addEventListener("click", function (e) { var b = e.target.closest(".hn-give[data-cmd]"); if (b && window.dhadCopy) dhadCopy(b.getAttribute("data-cmd"), "نُسخت التعليمات لوكيلك"); });
    if (window.dhadLook) dhadLook(view);
    if (window.dhadWork) dhadWork(document.getElementById("work"), "hadith", h.id, { onData: function (W, rows) { L.rail(document.getElementById("main"), rows); } });
    if (!document.querySelector(".rtools")) document.body.insertAdjacentHTML("beforeend", L.rtools(false));
    if (window.dhadLook) dhadLook(document.body.lastElementChild);
    var go = function () { if (window.dhadAgents) dhadAgents({ url: "/api/history?ids=" + encodeURIComponent(["isnad", "names", "rhetoric", "gloss"].map(function (k) { return k + "/hadith/" + h.id; }).join(",")) }); };
    if (window.dhadAgents) go(); else document.addEventListener("DOMContentLoaded", go);
  };
  var getJson = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); };
  var srcP = L.loadSources();

  if (!col && !hid) {
    // The shelf: each collection a spine, its height its number of narrations (data/catalog.json).
    view.hidden = true;
    var list = function (works) {
      var size = function (c) { var w = works.filter(function (x) { return x.href === "/hadith.html?c=" + c.key; })[0]; return w ? w.size : 0; };
      var max = Math.max.apply(null, COLS.map(size).concat([1]));
      document.getElementById("books").innerHTML = COLS.map(function (c, i) {
        var s = size(c), hgt = s ? Math.round(80 + 50 * Math.sqrt(s / max)) : 100, n = nSources(c);
        return '<a class="m-card rv spine-card d' + ((i % 4) + 1) + '" href="/hadith.html?c=' + c.key + '"><span class="spine k-hadith" style="width:' + (n > 1 ? 40 : 26) + "px;height:" + hgt + 'px" aria-hidden="true">' + esc(c.title) + "</span>" +
          '<span style="flex:1;min-width:0"><b>' + esc(c.title) + '</b><span class="m-muted m-small" style="display:block">' + (s ? ar(s) + " رواية" : "&nbsp;") + "</span>" +
          '<span class="m-muted m-small" style="display:block">' + esc(c.author) + "، ت " + ar(c.died) + " هـ</span>" +
          '<span class="m-row" style="gap:4px;margin-top:6px">' + (n > 1 ? '<span class="tag gold">' + count(n, ["نسخة واحدة", "نسختان", "نسخ", "نسخة"]) + "</span>" : '<span class="tag">نسخة واحدة</span>') + "</span></span></a>";
      }).join("");
      if (window.dhadLook) dhadLook(document.getElementById("books"));
    };
    var works = [];
    list(works);
    dhadGet("/data/catalog.json", function (d) { works = d.works || []; list(works); });
    srcP.then(function () { list(works); });
    if (window.dhadGoals) dhadGoals(document.getElementById("goal"), { max: 1, filter: function (t) { return /hadith|isnad|bukhari|muslim/.test((t.id || "") + " " + (t.section || "") + " " + (t.prefix || "")); } });
    return;
  }
  intro.hidden = true;
  // ?c=malik&n=115 (an old book part's link): narration 115 of the Muwatta.
  if (col && at && !hid) { location.replace("/hadith.html?h=" + encodeURIComponent(col + "/" + at)); return; }

  /** A chapter's narrations (a hundred to a page), with `focus` (the narration in full) as the page's subject. */
  var chapter = function (k, chs, x, pg, focus) {
    var from = x.first + pg * 100, to = Math.min(x.last, from + 99), i = chs.indexOf(x);
    return getJson("/api/hadith?col=" + k + "&from=" + from + "&to=" + to).then(function (r) {
      var lst = r.hadiths || [];
      var prev = pg > 0 ? '<a class="chip" href="/hadith.html?c=' + k + "&ch=" + x.ch + "&p=" + (pg - 1) + '">→ ما قبله من الباب</a>' : i > 0 ? '<a class="chip" href="/hadith.html?c=' + k + "&ch=" + chs[i - 1].ch + '">→ الباب السابق</a>' : "<span></span>";
      var next = to < x.last ? '<a class="chip" href="/hadith.html?c=' + k + "&ch=" + x.ch + "&p=" + (pg + 1) + '">تتمة الباب ←</a>' : i < chs.length - 1 ? '<a class="chip" href="/hadith.html?c=' + k + "&ch=" + chs[i + 1].ch + '">الباب التالي ←</a>' : "<span></span>";
      if (focus) return srcP.then(function () { drawNarration(focus, x, lst, prev + next); });
      // The chapter's own address: its first narration opens, and the address becomes that narration's.
      if (!lst.length) { view.innerHTML = '<p class="empty">لا روايات في هذا الباب.</p>'; return; }
      return getJson("/api/hadith?id=" + encodeURIComponent(lst[0].id)).then(function (h) {
        history.replaceState(null, "", "/hadith.html?h=" + encodeURIComponent(h.id));
        return srcP.then(function () { drawNarration(h, x, lst, prev + next); });
      });
    });
  };

  if (hid) {
    getJson("/api/hadith?id=" + encodeURIComponent(hid)).then(function (h) {
      if (h.error) { view.innerHTML = '<p class="empty">لا حديث بهذا الرقم.</p>'; return; }
      return getJson("/api/hadith?col=" + h.col).then(function (d) {
        var chs = d.chapters || [], x = chs.filter(function (y) { return y.ch === h.ch; })[0];
        if (!x) return srcP.then(function () { drawNarration(h, null, [], ""); });
        return chapter(h.col, chs, x, Math.max(0, Math.floor((h.pos - x.first) / 100)), h);
      });
    }).catch(function (e) { if (e === 404 || e === 400) view.innerHTML = '<p class="empty">لا حديث بهذا الرقم.</p>'; else fail(e); });
    return;
  }

  var c = byKey[col];
  if (!c) { view.innerHTML = '<p class="empty">لا كتاب بهذا الاسم. <a href="/hadith.html">كتب الحديث</a></p>'; return; }
  document.title = c.title + " | ضاد";
  Promise.all([getJson("/api/hadith?col=" + col), srcP]).then(function (res) {
    var chs = res[0].chapters || [];
    if (!ch) {
      // The books and chapters, in the edition's order: a heading per book, a ruled row per chapter.
      var html = "", book = null, nb = 0, total = 0;
      chs.forEach(function (x) {
        total += x.count || 0;
        if (x.book !== book) { if (book !== null) html += "</div>"; nb++; html += '<h2 id="k' + x.ch + '">' + show(x.book || c.title) + '</h2><div class="lst">'; book = x.book; }
        html += '<a class="it" href="/hadith.html?c=' + col + "&ch=" + x.ch + '"><span>' + show(x.chapter || x.book || "—") + '</span><span class="m-muted m-small">' + count(x.count, ["رواية واحدة", "روايتان", "روايات", "رواية"]) + "</span></a>";
      });
      var n = nSources(c);
      L.drawer("ev-c", "دليل الكتاب", L.seal(Math.min(5, n), 0, n > 1 ? "new" : "lone", 52),
        "<h5>" + I("print") + ' المصادر</h5><div class="srcs">' + L.sources(c.work, ["digital", c.title + " في OpenITI", "النص المعروض هنا"]).map(function (s, i) { return L.src(s[0], s[1], s[2], i ? "" : "المعروض", "", s[3] || ""); }).join("") + "</div>" +
        "<h5>" + I("agent") + " الفحص</h5>" + L.checks([[1, "النص منقول من الطبعة كما هو"], [1, "لا حكم على حديث في الموقع"]].concat(n > 1 ? [[0, "نسخ الكتاب الأخرى لم يُقابَل النص بها بعد"]] : [])));
      view.innerHTML = '<div class="m-chrome-dim rv">' + crumbs([["الحديث", "/hadith.html"], [esc(c.title), ""]]) +
        '<div class="m-row" style="justify-content:space-between;margin-top:6px"><h1 class="m-h" style="margin:0">' + esc(c.title) + "</h1>" +
        L.sealLine(Math.min(5, n), 0, n > 1 ? "new" : "lone", n > 1 ? "في المكتبة " + count(n, ["نسخة واحدة", "نسختان", "نسخ", "نسخة"]) : "نسخة واحدة في المكتبة", "النص كما في طبعته", "ev-c") + "</div>" +
        '<div class="m-row" style="margin-top:10px"><span class="tag gold">' + esc(c.author) + "، ت " + ar(c.died) + ' هـ</span><span class="tag lap">' + count(chs.length, ["باب واحد", "بابان", "أبواب", "باباً"]) + "</span>" + (total ? '<span class="tag">' + ar(total) + " رواية</span>" : "") + "</div></div>" +
        '<section class="hagree m-card rv" hidden></section>' +
        '<div class="m-gap"></div><section class="m-card rv kitabs">' + html + (book !== null ? "</div>" : "") + "</section>";
      // The collection read against its other editions (tools/agreement.ts): how many narrations agree letter for letter.
      (AGREE[c.key] || (AGREE[c.key] = getJson("/data/agreement/hadith-" + c.key + "/index.json").catch(function () { return null; }))).then(function (A) {
        var box = view.querySelector(".hagree");
        if (!A || !A.sources || !box) return;
        var t = A.counts, all = t.units || 1, pc = function (v) { return Math.round(v / all * 1000) / 10; };
        var RW = ["رواية واحدة", "روايتان", "روايات", "رواية"];
        box.innerHTML = '<div class="m-eyebrow">' + I("print") + " النص في الطبعات</div>" +
          '<p style="margin:8px 0">قابل البرنامج نص الكتاب كله ب' + A.sources.map(function (s) { return "<b>" + esc(s.label) + "</b> (" + esc(s.lineage) + ")"; }).join(" و") + "، كلمة بكلمة:</p>" +
          L.bar([["o", pc(t.agree)], ["g", pc(t.differs)], ["r", pc(t.absent)]], 10) +
          '<div class="m-row m-small" style="gap:6px 18px;margin-top:8px;flex-wrap:wrap"><span><i class="dot o"></i>تتفق ' + count(t.agree, RW) + " حرفاً بحرف</span><span><i class=\"dot g\"></i>" + count(t.differs, RW) + " فيها اختلاف تراه في صفحتها</span>" + (t.absent ? '<span><i class="dot r"></i>' + count(t.absent, RW) + " لم يجدها البرنامج</span>" : "") + "</div>";
        box.hidden = false;
        if (window.dhadLook) dhadLook(box);
      });
      if (window.dhadLook) dhadLook(view);
      if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView({ block: "start" }); }
      return;
    }
    var x = chs.filter(function (y) { return y.ch === ch; })[0];
    if (!x) { view.innerHTML = '<p class="empty">لا باب بهذا الرقم.</p>'; return; }
    return chapter(col, chs, x, page, null);
  }).catch(fail);
})();
