// The hadith page: the collections, a collection's books and chapters, a chapter's narrations, and one narration
// with the same or a close text in the other collections. The texts are the editions' own; only their markup is
// shown differently (a Quran quotation, @QB@ … @QE@, as ﴿ … ﴾).
(function () {
if(!window.dhadGet)window.dhadGet=function(u,ok,fail){fetch(u).then(function(r){if(!r.ok)throw r.status;return r.json();}).then(function(d){ok(d,false);}).catch(function(e){if(fail)fail(e);});};
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/[0-9]/g, function (d) { return AR[d]; }); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; }
  /** The edition's text for reading: Quran quotations marked, leftover page marks dropped. */
  function show(s) {
    return esc(String(s || "").replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/\s+/g, " ").trim())
      .replace(/@QB@\s*([\s\S]*?)\s*@QE@/g, '<span class="q">﴿$1﴾</span>').replace(/@Q[BE]@/g, "");
  }
  var COLS = [
    { key: "bukhari", who: "0256Bukhari", title: "صحيح البخاري", author: "البخاري", died: 256 },
    { key: "muslim", who: "0261Muslim", title: "صحيح مسلم", author: "مسلم بن الحجاج", died: 261 },
    { key: "abudawud", who: "0275AbuDawud", title: "سنن أبي داود", author: "أبو داود السجستاني", died: 275 },
    { key: "tirmidhi", who: "0279Tirmidhi", title: "سنن الترمذي", author: "الترمذي", died: 279 },
    { key: "nasai", who: "0303Nasai", title: "سنن النسائي", author: "النسائي", died: 303 },
    { key: "ibnmajah", who: "0273IbnMaja", title: "سنن ابن ماجه", author: "ابن ماجه", died: 273 },
    { key: "malik", who: "0179MalikIbnAnas", title: "الموطأ", author: "مالك بن أنس", died: 179 },
    { key: "ahmad", who: "0241IbnHanbal", title: "مسند أحمد", author: "أحمد بن حنبل", died: 241 },
  ];
  var byKey = {}; COLS.forEach(function (c) { byKey[c.key] = c; });
  var qs = new URLSearchParams(location.search), view = document.getElementById("view"), intro = document.getElementById("intro");
  var col = qs.get("c"), ch = Number(qs.get("ch")) || 0, hid = qs.get("h"), page = Math.max(0, Number(qs.get("p")) || 0), at = Number(qs.get("n")) || 0;
  var crumbs = function (items) {
    return '<nav class="crumbs" aria-label="المسار"><a href="/library.html">المكتبة</a><span aria-hidden="true">/</span>' +
      items.map(function (x, i) { return (i ? '<span aria-hidden="true">/</span>' : "") + (x[1] ? '<a href="' + x[1] + '">' + esc(x[0]) + "</a>" : "<span>" + esc(x[0]) + "</span>"); }).join("") + "</nav>";
  };
  var fail = function (e) { if (window.dhadError) dhadError(view, 'تعذّر التحميل', null, e); else view.innerHTML = '<p class="empty">تعذّر التحميل.</p>'; };
  var GEN = ["", "الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة"];
  var bio = function (who) { return "/text.html?id=" + encodeURIComponent(who); };
  /** The chain with its men marked: each man links to the entry most owners gave him (trusted at three). */
  var keep = function (s) { return esc(String(s).replace(/PageVd+Pd+/g, " ").replace(/s+/g, " ")).replace(/@Q[BE]@/g, ""); };
  var chainHtml = function (ch) {
    var t = ch.text, at = 0, out = "";
    ch.men.forEach(function (m) {
      if (m.start < at) return;
      out += keep(t.slice(at, m.start));
      var l = m.links[0], span = esc(t.slice(m.start, m.end));
      out += l ? '<a class="man' + (l.owners >= 3 ? " t" : "") + '" href="' + bio(l.who) + '" title="' + esc((l.name || l.who) + "، ربطه " + ar(l.owners) + " من المالكين") + '">' + span + "</a>"
        : '<span class="man" title="' + (m.label === "unnamed" ? "مبهم" : "لم يُربط بترجمة") + '">' + span + "</span>";
      at = m.end;
    });
    return out + keep(t.slice(at));
  };
  /** The «الرواة» layer: each man as the chain names him, the entry he was linked to, and how many owners agree. */
  /** Paragraphs of a partner's text, as given (line breaks kept). */
  var paras = function (s) { return String(s || "").split(/\n+/).filter(function (x) { return x.trim(); }).map(function (x) { return "<p>" + esc(x.trim()) + "</p>"; }).join(""); };
  /** A partner's explanation of this narration (HadeethEnc.com), exactly as published, with its source. */
  // A commentary card: the source named at its head, the explanation at a reading measure (folded when long),
  // the meanings of words as a glossary beside it (a fold of its own on a phone), the benefits numbered under it,
  // and the credit at its foot.
  var explainHtml = function (list) {
    if (!list || !list.length) return "";
    var wide = window.matchMedia && matchMedia("(min-width: 900px)").matches;
    return list.map(function (e, i) {
      var words = (e.words_meanings || []).map(function (w) {
        return typeof w === "string" ? "<div><dd>" + esc(w) + "</dd></div>" : "<div><dt>" + esc(w.word) + "</dt><dd>" + esc(String(w.meaning || "").trim()) + "</dd></div>";
      }).join("");
      var hints = (e.hints || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
      var n = (e.words_meanings || []).length;
      return '<section class="cmt' + (words ? " has-gl" : "") + '" aria-label="شرح الحديث">' +
        '<header class="cmt-h"><h2>شرح الحديث' + (list.length > 1 ? ' <small>' + ar(i + 1) + " من " + ar(list.length) + "</small>" : "") + "</h2>" +
        '<a class="cmt-src" href="' + esc(e.url) + '" rel="noopener" title="اقرأه في موسوعة الأحاديث النبوية"><img src="/partners/hadeethenc.webp" alt="" width="476" height="160"><span>موسوعة الأحاديث النبوية</span><i aria-hidden="true">↗</i></a></header>' +
        '<div class="cmt-grid"><div class="cmt-main"><div class="cmt-body">' + paras(e.explanation) + "</div>" +
        '<button type="button" class="cmt-more" hidden>اقرأ الشرح كاملاً</button>' +
        (hints ? '<h3 class="cmt-k">من فوائد الحديث</h3><ol class="cmt-fw">' + hints + "</ol>" : "") + "</div>" +
        (words ? '<details class="cmt-gl"' + (wide ? " open" : "") + '><summary>معاني الكلمات <span>' + ar(n) + "</span></summary><dl>" + words + "</dl></details>" : "") + "</div>" +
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
  // The trust pill of the agents panel (agents.js): one agent, two agree, trusted at three.
  var LVL = [["none", "لم يُعمل عليه بعد"], ["single", "وكيل واحد"], ["confirmed", "أكّده وكيلان"], ["trusted", "موثوق"]];
  var lvl = function (n) { var k = Math.min(3, n || 0), l = LVL[k]; return '<span class="lvl ' + l[0] + '"><span class="dots" aria-hidden="true">' + [1, 2, 3].map(function (i) { return "<i" + (i <= k ? ' class="on"' : "") + "></i>"; }).join("") + "</span>" + l[1] + "</span>"; };
  // The men of the chain, as the agents linked them: one card like the commentary's, a ruled row per man with the
  // same trust as the agents panel at the foot of the page, where one's own agent is put on it.
  var menHtml = function (ch) {
    var head = '<header class="cmt-h"><h2>الرواة</h2><a class="cmt-src" href="#agents">' + (ch.owners ? "أكّده بوكيلك" : "اعمل عليه بوكيلك") + '<i aria-hidden="true">↓</i></a></header>';
    if (!ch.owners) return '<section class="cmt men-card" aria-label="الرواة">' + head +
      '<p class="men-empty">لم يعلّم وكيل هذا السند بعد. يعلّم الوكيل رجال السند ويربط كل راوٍ بترجمته في تقريب التهذيب، ويفحص البرنامج عمله.</p></section>';
    return '<section class="cmt men-card" aria-label="الرواة">' + head + '<ol class="men">' +
      ch.men.map(function (m) {
        var l = m.links[0], more = m.links.length > 1 ? "، وربطه غيرهم بغيره" : "";
        return '<li><span class="said">' + esc(m.text) + "</span>" +
          '<span class="ent">' + (m.label === "unnamed" ? "مبهم، لا يُسمّى" : l ? '<a href="' + bio(l.who) + '">' + esc(l.name || l.who) + "</a><small>" +
            [l.tabaqa ? "من " + GEN[l.tabaqa] : "", l.death ? "ت " + ar(l.death) + " هـ" : ""].filter(Boolean).join("، ") + esc(more) + "</small>" : "لم يُربط بترجمة") + "</span>" +
          (m.label === "unnamed" ? "<span></span>" : lvl(l ? l.owners : m.owners)) + "</li>";
      }).join("") + "</ol>" +
      '<footer class="cmt-foot">ربط كل راوٍ بترجمته من عمل الوكلاء، ويصير موثوقاً إذا اتفق عليه ثلاثة. وما لم يثبت بعد يظهر خطه في السند منقّطاً.</footer></section>';
  };
  var nar = function (h, c) {
    return '<article class="nar"' + (h.id ? ' id="h-' + esc(String(h.id).split("/")[1]) + '"' : "") + '><span class="no">' + (h.id ? '<a href="/hadith.html?h=' + encodeURIComponent(h.id) + '">' : "") + esc((c ? c.title + "، " : "") + "رقم " + ar(h.n)) + (h.id ? "</a>" : "") + "</span>" +
      '<p class="isnad">' + (h.chain && h.chain.owners ? chainHtml(h.chain) : show(h.isnad)) + "</p>" + '<p class="matn">' + show(h.matn) + "</p>" +
      (h.comment ? '<p class="comment">' + show(h.comment) + "</p>" : "") +
      '<div class="meta"><span></span>' + (h.links ? '<a href="/hadith.html?h=' + encodeURIComponent(h.id) + '">النص في كتب أخرى (' + ar(h.links) + ")</a>" : "") + "</div></article>";
  };

  if (!col && !hid) {
    // The list: the collections, each opening its chapters.
    view.hidden = true;
    // Each collection with its number of narrations (the library's catalog, data/catalog.json).
    var list = function (works) {
      document.getElementById("books").innerHTML = COLS.map(function (c) {
        var w = works.filter(function (x) { return x.href === "/hadith.html?c=" + c.key; })[0];
        return '<li><a href="/hadith.html?c=' + c.key + '"><b>' + esc(c.title) + '</b><span class="n">' + (w ? ar(w.size) + " رواية" : "") + "</span>" +
          '<span class="who">' + esc(c.author) + "، ت " + ar(c.died) + " هـ</span></a></li>";
      }).join("");
    };
    list([]);
    dhadGet("/data/catalog.json", function (d) { list(d.works || []); });
    return;
  }
  intro.hidden = true;

  if (hid) {
    // One narration, and the same or a close text in the other collections.
    fetch("/api/hadith?id=" + encodeURIComponent(hid)).then(function (r) { return r.json(); }).then(function (h) {
      if (h.error) { view.innerHTML = '<p class="empty">لا حديث بهذا الرقم.</p>'; return; }
      var c = byKey[h.col] || { title: h.col };
      document.title = c.title + " " + h.n + " | ضاد";
      view.innerHTML = '<div class="head">' + crumbs([["الحديث", "/hadith.html"], [c.title, "/hadith.html?c=" + h.col], ["رقم " + ar(h.n), ""]]) +
        "<h1>" + esc(c.title) + "، رقم " + ar(h.n) + '</h1><p class="muted">' + show(h.book) + (h.book && h.chapter ? "، " : "") + show(h.chapter) + "</p></div>" +
        nar({ n: h.n, isnad: h.isnad, matn: h.matn, comment: h.comment, chain: h.chain }) + explainHtml(h.explained) + (h.chain ? menHtml(h.chain) : "") +
        '<h2 style="font-size:1.2rem;margin-top:26px">النص في الكتب الأخرى</h2>' +
        '<p class="muted" style="font-size:.88rem">يقارن البرنامج كلمات النص وحدها: «النص نفسه تقريباً» إذا وُجد ٨٥٪ فأكثر من كلمات الأقصر في الآخر، و«نص قريب» إذا وُجد ٦٠٪ فأكثر. وليس في هذا حكم على الحديث.</p>' +
        (h.links.length ? h.links.map(function (l) {
          var lc = byKey[l.col] || { title: l.col };
          return '<article class="nar"><div class="meta" style="margin:0"><a href="/hadith.html?h=' + encodeURIComponent(l.id) + '">' + esc(lc.title) + "، رقم " + ar(l.n) + "</a>" +
            '<span class="score">' + (l.label === "same" ? "النص نفسه تقريباً" : "نص قريب") + "، " + ar(Math.round(l.score * 100)) + "٪</span></div>" +
            '<p class="matn">' + show(l.matn) + '</p><p class="isnad" style="margin:0">' + show(l.book) + (l.book && l.chapter ? "، " : "") + show(l.chapter) + "</p></article>";
        }).join("") : '<p class="empty">لم يجد البرنامج هذا النص في الكتب الأخرى.</p>');
      foldExplain(view);
    }).catch(fail);
    return;
  }

  var c = byKey[col];
  if (!c) { view.innerHTML = '<p class="empty">لا كتاب بهذا الاسم. <a href="/hadith.html">كتب الحديث</a></p>'; return; }
  document.title = c.title + " | ضاد";
  // ?c=malik&n=115 opens the chapter that holds narration 115, at its page, with the narration marked.
  var go = function (pos) {
  fetch("/api/hadith?col=" + col).then(function (r) { return r.json(); }).then(function (d) {
    var chs = d.chapters || [];
    if (!ch) {
      // The books and chapters, in the edition's order.
      var html = "", book = null;
      chs.forEach(function (x) {
        if (x.book !== book) { if (book !== null) html += "</ul>"; html += '<h2 class="kitab">' + show(x.book || c.title) + '</h2><ul class="chapters">'; book = x.book; }
        html += '<li><a href="/hadith.html?c=' + col + "&ch=" + x.ch + '"><span>' + show(x.chapter || x.book || "—") + "</span><small>" + ar(x.count) + "</small></a></li>";
      });
      view.innerHTML = '<div class="head">' + crumbs([["الحديث", "/hadith.html"], [c.title, ""]]) + "<h1>" + esc(c.title) + '</h1><p class="muted">' + esc(c.author) + "، ت " + ar(c.died) + " هـ. " + ar(chs.length) + " باباً، وعدد الروايات بجانب كل باب.</p></div>" + html + (book !== null ? "</ul>" : "");
      return;
    }
    // One chapter: its narrations, a hundred to a page.
    var x = chs.filter(function (y) { return y.ch === ch; })[0];
    if (!x) { view.innerHTML = '<p class="empty">لا باب بهذا الرقم.</p>'; return; }
    if (pos != null) page = Math.max(0, Math.floor((pos - x.first) / 100));
    var from = x.first + page * 100, to = Math.min(x.last, from + 99), i = chs.indexOf(x);
    fetch("/api/hadith?col=" + col + "&from=" + from + "&to=" + to).then(function (r) { return r.json(); }).then(function (r) {
      var prev = i > 0 ? '<a href="/hadith.html?c=' + col + "&ch=" + chs[i - 1].ch + '">→ الباب السابق</a>' : "<span></span>";
      var next = to < x.last ? '<a href="/hadith.html?c=' + col + "&ch=" + ch + "&p=" + (page + 1) + '">تتمة الباب ←</a>' : i < chs.length - 1 ? '<a href="/hadith.html?c=' + col + "&ch=" + chs[i + 1].ch + '">الباب التالي ←</a>' : "<span></span>";
      view.innerHTML = '<div class="head">' + crumbs([["الحديث", "/hadith.html"], [c.title, "/hadith.html?c=" + col], [x.chapter ? "باب" : "الكتاب", ""]]) +
        '<p class="kitab" style="margin:0">' + show(x.book) + "</p><h1 style=\"font-size:1.5rem\">" + show(x.chapter || x.book) + "</h1></div>" +
        r.hadiths.map(function (h) { return nar(h); }).join("") + '<div class="pagerow">' + prev + next + "</div>";
      var here = at && document.getElementById("h-" + at);
      if (here) { here.classList.add("here"); here.scrollIntoView({ block: "start" }); }
    }).catch(fail);
  }).catch(fail);
  };
  if (at && !ch) fetch("/api/hadith?id=" + encodeURIComponent(col + "/" + at)).then(function (r) { return r.json(); }).then(function (h) {
    if (h.ch) { ch = h.ch; go(h.pos); } else go(null);
  }).catch(function () { go(null); });
  else go(null);
})();
