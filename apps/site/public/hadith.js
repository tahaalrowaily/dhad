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
  // The narration set as a printed hadith book sets it: the chain smaller, its words of transmission (حدثنا، عن…)
  // in gold so the men stand out between them; the matn in the reading face; the prayer on the Prophet after his
  // name kept on one line. Only marks are added: every letter stays as the edition has it.
  var TW = {}; "حدثنا حدثني حدثه حدثهم حدثناه اخبرنا اخبرني اخبره انبانا انباني ثنا نا انا سمعت سمعنا عن ان قال قالا قالوا يقول يحدث".split(" ").forEach(function (w) { TW[w] = 1; });
  var SLM = (function () {
    var hk = "[\\u064B-\\u0652\\u0670]*", word = function (w) { return w.split("").map(function (ch) { return (ch === "ى" ? "[ىي]" : ch) + hk; }).join(""); };
    return new RegExp(["صلى", "الله", "عليه", "وسلم"].map(word).join("\\s+"), "g");
  })();
  var fmtText = function (html, isn) {
    var F = window.dhadParts ? dhadParts.fold : function (x) { return x; };
    return String(html || "").split(/(<[^>]*>)/).map(function (seg, i) {
      if (i % 2) return seg;
      if (isn) seg = seg.replace(/[^\s<>]+/g, function (t) { return TW[F(t)] ? '<span class="tw">' + t + "</span>" : t; });
      return seg.replace(SLM, '<span class="slm">$&</span>');
    }).join("");
  };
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
  var WORDS = [], SAID_MARKED = false;
  var markedText = function (w) {
    var marks = marksOf(w), gl = {}, gi = 0, out = [], re = /\S+/g, m;
    WORDS = [];
    // «كلام النبي ﷺ»: the spans two or more owners marked the same, set apart as his words (the rest stays as it is).
    var said = ((w.said || {}).marks || []).filter(function (k) { return k.owners >= 2; }), inSaid = false;
    SAID_MARKED = said.length > 0;
    ((w.gloss || {}).list || []).forEach(function (g) { gl[g.i] = g; });
    var best = function (list, K) { return list.filter(function (k) { return k.L === K; }).sort(function (a, b) { return b.owners - a.owners; })[0]; };
    while ((m = re.exec(w.text))) {
      var s0 = m.index, e0 = s0 + m[0].length, cov = marks.filter(function (k) { return k.start < e0 && k.end > s0; });
      var nm = best(cov, "names"), rh = best(cov, "rhetoric"), g = /[ء-يٱ]/.test(m[0]) ? gl[gi++] : null, rows = [];
      if (nm && NM[nm.label]) rows.push(["العلَم", NM[nm.label][0] + "، " + owned(nm.owners)]);
      if (rh && RH[rh.label]) rows.push(["البلاغة", RH[rh.label][0] + "، " + owned(rh.owners)]);
      if (g) rows.push(["المعنى", g.explain, g]);
      var sk = said.filter(function (k) { return k.start < e0 && k.end > s0; })[0];
      if (!sk && inSaid) { out[out.length - 1] += "</span>"; inSaid = false; }
      var pre = sk && !inSaid ? '<span class="hn-said" title="كلام النبي ﷺ، ' + owned(sk.owners) + '">' : "";
      if (sk) inSaid = true;
      if (rows.length) {
        WORDS.push({ w: m[0], rows: rows });
        out.push(pre + '<span class="w" data-tt data-pop="pop-hw" data-wi="' + (WORDS.length - 1) + '">' + show(m[0]) + "</span>");
      } else out.push(pre + show(m[0]));
    }
    if (inSaid && out.length) out[out.length - 1] += "</span>";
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
      isn.innerHTML = fmtText(show(l.isnad || ""), true);
      mt.innerHTML = fmtText(differ(h.matn, l.matn));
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
      "<h5>" + I("copy") + " استشهد</h5>" + L.cite(cite) +
      '<p class="m-small" style="margin-top:14px"><a href="/report.html?kind=hadith&amp;id=' + encodeURIComponent(h.id) + '">عندك طبعة تروي هذا الحديث بلفظ آخر؟ أرسل صورة صفحتها</a></p>');
    if (window.dhadVersions) dhadVersions.cite(document.getElementById("ev-h"), "hadith", h.id);
  };

  /**
   * What other sources say about this narration's text (tools/agreement.ts, data/agreement/hadith-<col>/): each
   * edition lined up with ours word by word. Agreement is shown with the sources' names; a difference lists the
   * words each source has, and nothing is settled.
   */
  var agreement = function (root, h) {
    // The commentaries that quote the narration at its place (accepted «sharh» links) are witnesses to its wording.
    if (window.dhadVersions) fetch("/api/links?task=" + encodeURIComponent("sharh/" + h.id)).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (d) {
      var q = ((d && d.links) || []).map(function (l) { return { name: (l.source && (l.source.title || l.source.book)) || "شرح" }; });
      dhadVersions.unit(root.querySelector(".hagree"), "hadith", h.col, h.id, { quoted: q });
    });
    // «الرواية في كتب أخرى»: the same narration in the other collections, through the same Companion.
    if (hp) {
      var tk = document.createElement("div"); hp.parentNode.insertBefore(tk, hp.nextSibling);
      fetch("/api/links?task=" + encodeURIComponent("takhrij/" + h.id)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !d.links || !d.links.length) return;
        tk.innerHTML = '<section class="m-card rv lks" style="margin-top:14px"><h2 class="m-h2" style="margin-top:0">' + I("map") + " في كتب أخرى عن الصحابي نفسه</h2>" +
          d.links.map(function (l) { var p = String(l.ref).split("/"), c = byKey[p[0]]; return '<p class="lk-h"><a href="/hadith.html?h=' + encodeURIComponent(l.ref) + '">' + esc(c ? c.title : p[0]) + " " + ar(p[1]) + "</a>" + (l.companion ? '<span class="m-muted">، عن ' + esc(l.companion) + "</span>" : "") + '<span class="m-small m-muted">، ' + (l.owners > 1 ? "اتفق عليه " + (l.owners === 2 ? "وكيلان" : ar(l.owners) + (l.owners <= 10 ? " وكلاء" : " وكيلاً")) : "ينتظر وكيلاً ثانياً") + "</span></p>"; }).join("") +
          '<p class="m-small m-muted" style="margin:10px 0 0">وجدها البرنامج بألفاظ متنها، وأكّد الوكلاء أن سندها ينتهي إلى الصحابي نفسه. لا حكم هنا على حديث ولا على سند.</p></section>';
        if (window.dhadLook) dhadLook(tk);
      }).catch(function () {});
    }
    // The narration in copies the comparison program did not line up, as agents found it there.
    var hp = root.querySelector(".hagree");
    if (hp && window.dhadPlace) { var bx = document.createElement("div"); hp.parentNode.insertBefore(bx, hp.nextSibling); dhadPlace(bx, "hadith/" + h.id); dhadDifev(bx, "hadith/" + h.id); dhadRef(bx, "sharh", "hadith/" + h.id); dhadRef(bx, "nihaya", "hadith/" + h.id); }
  };

  /** One narration in full, in the mockup's reading layout, with its chapter's other narrations under it. */
  var drawNarration = function (h, x, list, nav) {
    var c = byKey[h.col] || { title: h.col, short: h.col, work: "" }, n = nSources(c);
    var bab = x ? plain(x.chapter || x.book || "") : "";
    var cite = c.title + "، " + (x && x.book ? plain(x.book) + "، " : "") + (x && x.chapter ? plain(x.chapter) + "، " : "") + "رقم " + ar(h.n) + "، نص OpenITI، في ضاد: dhadproject.org/hadith.html?h=" + h.id;
    document.title = c.title + "، الحديث " + String(h.n).replace(/[0-9]/g, function (d) { return AR[d]; }) + " | ضاد";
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
    // The text of the hadith set off as a printed hadith book sets it: in «» (drawn by CSS, so never part of the copied
    // text) after its chain. It is coloured as the Prophet's own words only when that is certain: the chain ends with
    // «قال رسول الله ﷺ» (or يقول) and the text carries no narrator's words (no قال، قلت، تابعه، حدثنا… inside it).
    var SAID_END = /(?:رسول الله|النبي|نبي الله)\s*صلى الله عليه وسلم\s*(?:أنه\s*)?(?:قال|يقول|فقال|وقال|كان يقول)\s*:?\s*$/;
    var NARRATOR = /(^|\s)(قال|قالت|فقال|فقالت|قلت|فقلت|قالوا|فقالوا|قلنا|سألت|فسألت|يا رسول الله|ثم قال|وقال|يعني|تعني|تابعه|حدثنا|حدثني|أخبرنا|أخبرني)(?=\s|$|[،.:])/;
    var quoted = !!(h.isnad && h.isnad.trim()), said = quoted && SAID_END.test(h.isnad.trim()) && !NARRATOR.test(h.matn || "");
    // The panel of work says the program needs no agent for this narration's «كلام النبي ﷺ».
    window.dhadSaidByProgram = said;
    if (SAID_MARKED && h.work && h.work.text) said = false;
    // Each kind of work in the form that suits it: word meanings, names and figures on their words in the text (a
    // card on hover or tap), the editions read against each other under the text, the explanation as a reading
    // page with its benefits numbered, the chain as a line of men, the other books as a map; what is still open last.
    var ex = h.explained || [], items = [];
    var cmd = function (k) { return window.dhadCmd ? dhadCmd.task(k + "/hadith/" + h.id) : ""; };
    ex.forEach(function (e) {
      (e.words_meanings || []).forEach(function (w) {
        if (!w || typeof w !== "object" || !w.word || !w.meaning) return;
        var m = String(w.meaning).trim(), f = P.fold(w.word), hit = WORDS.filter(function (x) { return P.fold(x.w) === f; })[0];
        if (hit) hit.rows.unshift(["في الشرح", m]);
        else items.push({ p: w.word, k: "gloss", h: '<div class="row"><b>المعنى</b><span>' + esc(m) + '</span></div><p class="w-src">من شرح موسوعة الأحاديث النبوية</p>' });
      });
    });
    matnHtml = P.markHtml(matnHtml, items);
    var kinds = { gloss: items.length > 0 };
    WORDS.forEach(function (x) { x.rows.forEach(function (r) { kinds[r[0] === "العلَم" ? "names" : r[0] === "البلاغة" ? "rhet" : "gloss"] = true; }); });
    var KN = [["gloss", "معنى"], ["names", "علَم"], ["rhet", "بلاغة"]].filter(function (k) { return kinds[k[0]]; });
    var wkey = KN.length ? '<p class="wkey">' + I("eye") + " <span>مرّر المؤشر على كلمة معلَّمة أو المسها لترى ما فيها:</span> " + KN.map(function (k) { return '<span class="wk k-' + k[0] + '">' + k[1] + "</span>"; }).join("") + "</p>" : "";
    var open = [];
    if (!WORDS.length) open.push(["الغريب والأعلام والبلاغة", "يعلّم الوكيل الكلمات الغريبة بموادها في المعاجم، والأعلام، وصور البلاغة، فتظهر على كلماتها في النص.", cmd("gloss")]);
    if (!ex.length) open.push(["الشرح", "لا شرح لهذه الرواية في موسوعة الأحاديث النبوية بعد. يُعرض هنا حين يكون للحديث شرح فيها.", ""]);
    var openHtml = open.length ? '<section class="m-card rv openw"><div class="m-eyebrow">' + I("agent") + " ما بقي مفتوحاً</div><ul>" + open.map(function (o) {
      return "<li><b>" + o[0] + "</b><span>" + o[1] + "</span>" + (o[2] ? P.give(o[2]) : "") + "</li>";
    }).join("") + "</ul></section>" : "";
    view.innerHTML = '<div data-cite="' + esc(cite) + '">' +
      '<header class="c-phead girih rv">' + crumbs(path) +
      '<h1>' + esc(c.title) + " <span>" + ar(h.n) + "</span></h1>" +
      '<p class="by">' + esc(c.author) + "، ت " + ar(c.died) + " هـ" + (meta ? "، " + meta : "") + "</p>" +
      '<div class="row">' + edsHtml(h, c) + L.sealLine(Math.min(5, n), Math.min(3, (h.chain && h.chain.owners) || 0), n > 1 ? "new" : "lone", "نص الطبعة كما هو", sub, "ev-h") + "</div></header>" +
      '<article class="readable rv hn cvs rd-sheet">' + (bab && x && x.chapter ? '<p class="hn-bab">' + show(x.chapter) + "</p>" + '<div class="rd-orn" aria-hidden="true"><i></i></div>' : "") + '<span class="hn-isnad">' + fmtText(h.chain && h.chain.owners ? chainHtml(h.chain) : show(h.isnad), true) + "</span> " +
      '<span class="hn-matn' + (said ? ' said" title="من كلام النبي ﷺ' : "") + '">' + (quoted ? '<span class="hn-q">' + fmtText(matnHtml) + "</span>" : fmtText(matnHtml)) + ' <span class="hno" title="رقم الرواية في ' + esc(c.title) + '">' + ar(h.n) + "</span></span>" +
      (h.comment ? '<p class="hn-cmt m-muted" style="font-size:.82em;margin:10px 0 0">' + show(h.comment) + "</p>" : "") + "</article>" +
      '<p class="ednote" hidden></p>' + wkey +
      '<section class="hagree vsrc" hidden></section>' +
      explainHtml(ex) +
      '<div class="hgrid">' + chainCard(h) + constCard(h, c) + "</div>" + openHtml +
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
    if (window.dhadWork) dhadWork(document.getElementById("work"), "hadith", h.id);
    if (!document.querySelector(".rtools")) document.body.insertAdjacentHTML("beforeend", L.rtools(false));
    if (window.dhadLook) dhadLook(document.body.lastElementChild);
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
        '<section class="hagree vsrc m-card rv" hidden></section><div class="hrec"></div>' +
        '<div class="m-gap"></div><section class="m-card rv kitabs">' + html + (book !== null ? "</div>" : "") + "</section>";
      // The collection read against its other editions (tools/agreement.ts): how many narrations agree letter for letter.
      if (window.dhadVersions) dhadVersions.work(view.querySelector(".hagree"), "hadith", c.key);
      // What each copy of the collection says of its print («سجل الطبعة»), from accepted work.
      if (window.dhadRecord && window.dhadHadithWork && dhadHadithWork(c.key)) dhadRecord(view.querySelector(".hrec"), dhadHadithWork(c.key));
      if (window.dhadLook) dhadLook(view);
      if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView({ block: "start" }); }
      return;
    }
    var x = chs.filter(function (y) { return y.ch === ch; })[0];
    if (!x) { view.innerHTML = '<p class="empty">لا باب بهذا الرقم.</p>'; return; }
    return chapter(col, chs, x, page, null);
  }).catch(fail);
})();
