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
  // One page for a narration and its chapter: the chapter's narrations as cards, and the one asked for opened in
  // its place with everything about it (the explanation, the chain's men, the same text in the other collections).
  // A chapter's own address opens its first narration, so a narration never has two different pages.
  // What agents did on the opened narration's text, as on a poem's page: names and figures of speech tinted and
  // underlined in their label's colour (solid once three owners agree), hard words dotted with their explanation.
  var NM = { person: ["علم", 1], place: ["مكان", 2], tribe: ["قبيلة", 3], book: ["كتاب", 4], group: ["جماعة", 5], day: ["يوم من أيام العرب", 6] };
  var RH = { simile: ["تشبيه", 1], metaphor: ["استعارة", 2], metonymy: ["كناية", 3], antithesis: ["طباق", 4], contrast: ["مقابلة", 5], wordplay: ["جناس", 6] };
  var owned = function (n) { return n === 1 ? "علّمه مالك واحد" : n === 2 ? "علّمه مالكان" : "علّمه " + ar(n) + (n <= 10 ? " ملّاك" : " مالكاً"); };
  var marksOf = function (w) {
    var out = [];
    ["names", "rhetoric"].forEach(function (L) {
      ((w[L] || {}).marks || []).forEach(function (m) {
        out.push({ L: L, label: m.label, start: m.start, end: m.end, owners: m.owners });
        if (m.at) out.push({ L: L, label: m.label, start: m.at[0], end: m.at[1], owners: m.owners });
      });
    });
    return out;
  };
  var markedText = function (w) {
    var marks = marksOf(w), gl = {}, gi = 0, out = [], re = /\S+/g, m;
    ((w.gloss || {}).list || []).forEach(function (g) { gl[g.i] = g; });
    var best = function (list, L) { return list.filter(function (k) { return k.L === L; }).sort(function (a, b) { return b.owners - a.owners; })[0]; };
    while ((m = re.exec(w.text))) {
      var s0 = m.index, e0 = s0 + m[0].length, cov = marks.filter(function (k) { return k.start < e0 && k.end > s0; });
      var nm = best(cov, "names"), rh = best(cov, "rhetoric"), g = /[ء-يٱ]/.test(m[0]) ? gl[gi++] : null, cls = ["w"], st = [], a = "", tt = [];
      if (nm && NM[nm.label]) { a += ' data-nm="' + nm.label + '"'; st.push("--cn:var(--k" + NM[nm.label][1] + ")"); if (nm.owners < 3) cls.push("np"); tt.push(NM[nm.label][0] + "، " + owned(nm.owners)); }
      if (rh && RH[rh.label]) { a += ' data-rh="' + rh.label + '"'; st.push("--cr:var(--k" + RH[rh.label][1] + ")"); if (rh.owners < 3) cls.push("rp"); tt.push(RH[rh.label][0] + "، " + owned(rh.owners)); }
      if (g) { a += " data-gl"; tt.push(g.explain); }
      out.push("<span" + ' class="' + cls.join(" ") + '"' + a + (st.length ? ' style="' + st.join(";") + '"' : "") + (tt.length ? ' title="' + esc(tt.join(" | ")) + '"' : "") + ">" + esc(m[0]) + "</span>");
    }
    return out.join(" ");
  };
  var glossList = function (w) {
    var list = (w.gloss || {}).list || [];
    return list.length ? '<div class="gl-list">' + list.map(function (g) { return "<p><b>" + esc(g.word) + "</b>: " + esc(g.explain) + ' <a href="/entry.html?id=' + encodeURIComponent(g.entry) + '">(مادة ' + esc(g.root) + ")</a></p>"; }).join("") + "</div>" : "";
  };
  var nar = function (h, open) {
    var href = "/hadith.html?h=" + encodeURIComponent(h.id);
    return '<article class="nar' + (open ? " open" : "") + '" id="h-' + esc(String(h.id).split("/")[1]) + '">' +
      '<div class="top">' + (open ? '<span class="no">رقم ' + ar(h.n) + "</span>" : '<a class="no" href="' + href + '">رقم ' + ar(h.n) + "</a>") +
      (open ? "" : '<span class="marks">' + (h.explained ? '<span class="tag ex">شرح</span>' : "") + (h.links ? '<span class="tag">في الكتب الأخرى ' + ar(h.links) + "</span>" : "") + "</span>") + "</div>" +
      '<p class="isnad">' + (h.chain && h.chain.owners ? chainHtml(h.chain) : show(h.isnad)) + "</p>" + '<p class="matn">' + (open && h.work && h.work.text ? markedText(h.work) : show(h.matn)) + "</p>" + (open && h.work ? glossList(h.work) : "") +
      (h.comment ? '<p class="comment">' + show(h.comment) + "</p>" : "") +
      (open ? "" : '<a class="more" href="' + href + '">افتح الرواية: سندها ورواتها' + (h.explained ? " وشرحها" : "") + " وما يوافقها في الكتب الأخرى</a>") + "</article>";
  };
  // The same text in the other collections, shown the way a book part shows its other editions: a row of pills over
  // the text («النص في:»), this collection's first; a pill puts that collection's narration in the card, with the
  // words this one lacks marked. Many places: the first few, and the rest a click away.
  var fold = function (w) { return String(w).replace(/[ً-ْٰـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه"); };
  /** The other text with the words not in this one marked (a word-level common subsequence; long texts unmarked). */
  var differ = function (mine, other) {
    var a = String(mine || "").split(/\s+/).filter(Boolean), b = String(other || "").split(/\s+/).filter(Boolean);
    if (!a.length || !b.length || a.length * b.length > 250000) return show(other);
    var fa = a.map(fold), fb = b.map(fold), n = a.length, m = b.length, L = [];
    for (var i = 0; i <= n; i++) { L.push(new Uint16Array(m + 1)); }
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) L[i][j] = fa[i] === fb[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var keep = {}, x = 0, y = 0;
    while (x < n && y < m) { if (fa[x] === fb[y]) { keep[y] = 1; x++; y++; } else if (L[x + 1][y] >= L[x][y + 1]) x++; else y++; }
    return b.map(function (w, k) { return keep[k] ? show(w) : '<span class="dif" title="ليست في رواية هذه الصفحة">' + show(w) + "</span>"; }).join(" ");
  };
  var SHOWN = 6;
  var edsHtml = function (h, c) {
    if (!h.links.length) return '<div class="eds"><span class="muted">النص في:</span><a href="#" aria-current="true" data-i="-1">' + esc(c.title) + " <small>" + ar(h.n) + '</small></a><span class="muted">ولم يجده البرنامج في الكتب الأخرى.</span></div>';
    return '<div class="eds" role="group" aria-label="النص في الكتب الأخرى"><span class="muted">النص في:</span><a href="#" aria-current="true" data-i="-1">' + esc(c.title) + " <small>" + ar(h.n) + "</small></a>" +
      h.links.map(function (l, i) {
        var lc = byKey[l.col] || { title: l.col };
        return '<a href="/hadith.html?h=' + encodeURIComponent(l.id) + '" data-i="' + i + '"' + (h.links.length > SHOWN + 2 && i >= SHOWN ? " hidden" : "") + ' title="' + (l.label === "same" ? "النص نفسه تقريباً" : "نص قريب") + '">' + esc(lc.title) + " <small>" + ar(l.n) + "، " + ar(Math.round(l.score * 100)) + "٪</small></a>";
      }).join("") + (h.links.length > SHOWN + 2 ? '<button type="button" class="eds-more">' + (function (r) { return "و" + ar(r) + (r <= 10 ? " مواضع أخرى" : " موضعاً آخر"); })(h.links.length - SHOWN) + "</button>" : "") + "</div>";
  };
  var opened = function (h) {
    var c = byKey[h.col] || { title: h.col };
    return '<div class="opened" data-h="' + esc(h.id) + '">' + edsHtml(h, c) + '<div class="hl-layers"></div>' + nar(h, true) + '<p class="ednote" hidden></p>' + explainHtml(h.explained) + (h.chain ? menHtml(h.chain) : "") + "</div>";
  };
  /** The layers bar of the opened narration: each kind of agents' work on it, on and off, the ones not done yet dimmed. */
  var wireLayers = function (box, h) {
    var w = h.work, el = box.querySelector(".hl-layers");
    // The work on this narration, at the end of its card.
    if (window.dhadWork && !box.querySelector(".wpanel")) { var wk = document.createElement("section"); wk.id = "work"; box.appendChild(wk); dhadWork(wk, "hadith", h.id); }
    if (!el || !window.dhadLayers) return;
    var open = function (L) { return L && L.task && L.status !== "done" ? [L.task] : []; };
    var present = function (L, M) { var seen = {}; marksOf(w).forEach(function (m) { if (m.L === L) seen[m.label] = 1; }); return Object.keys(M).filter(function (k) { return seen[k]; }).map(function (k) { return { name: M[k][0], c: M[k][1] }; }); };
    var men = h.chain ? (h.chain.men || []).filter(function (m) { return m.links && m.links.length; }).length : 0;
    dhadLayers(el, [
      { k: "isnad", name: "الأسانيد", n: men, on: true, tasks: h.chain && h.chain.status !== "done" ? ["isnad/hadith/" + h.id] : [] },
      { k: "names", name: "الأعلام", n: w ? ((w.names || {}).marks || []).length : 0, on: true, agree: true, tasks: w ? open(w.names) : [], key: w ? present("names", NM) : [] },
      { k: "rhetoric", name: "البلاغة", n: w ? ((w.rhetoric || {}).marks || []).length : 0, on: true, agree: true, tasks: w ? open(w.rhetoric) : [], key: w ? present("rhetoric", RH) : [] },
      { k: "gloss", name: "شرح الغريب", n: w ? ((w.gloss || {}).list || []).length : 0, on: true, tasks: w ? open(w.gloss) : [] }
    ]);
  };
  /** The pills: put another collection's narration in the card, or this one back. */
  var wireEds = function (box, h) {
    var card = box.querySelector(".nar.open"), note = box.querySelector(".ednote"), own = { isnad: card.querySelector(".isnad").innerHTML, matn: card.querySelector(".matn").innerHTML, no: card.querySelector(".no").innerHTML };
    box.querySelector(".eds").addEventListener("click", function (e) {
      var more = e.target.closest(".eds-more");
      if (more) { box.querySelectorAll(".eds a[hidden]").forEach(function (a) { a.hidden = false; }); more.remove(); return; }
      var a = e.target.closest("a[data-i]");
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      box.querySelectorAll(".eds a").forEach(function (x) { x.removeAttribute("aria-current"); });
      a.setAttribute("aria-current", "true");
      var i = Number(a.getAttribute("data-i"));
      if (i < 0) { card.querySelector(".isnad").innerHTML = own.isnad; card.querySelector(".matn").innerHTML = own.matn; card.querySelector(".no").innerHTML = own.no; note.hidden = true; card.classList.remove("other"); return; }
      var l = h.links[i], lc = byKey[l.col] || { title: l.col };
      card.querySelector(".no").innerHTML = esc(lc.title) + "، رقم " + ar(l.n);
      card.querySelector(".isnad").innerHTML = show(l.isnad || "");
      card.querySelector(".matn").innerHTML = differ(h.matn, l.matn);
      card.classList.add("other");
      note.hidden = false;
      note.innerHTML = "هذا نص " + esc(lc.title) + "، رقم " + ar(l.n) + (l.chapter || l.book ? " (" + show(l.chapter || l.book) + ")" : "") + "، " + (l.label === "same" ? "وهو النص نفسه تقريباً" : "وهو نص قريب") + " بنسبة " + ar(Math.round(l.score * 100)) + "٪. " +
        "المظلَّل كلمات ليست في رواية هذه الصفحة. يقارن البرنامج كلمات النص وحدها، وليس في هذا حكم على الحديث. " + '<a href="/hadith.html?h=' + encodeURIComponent(l.id) + '">افتح الرواية في بابها ←</a>';
    });
  };
  var getJson = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); };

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
  // ?c=malik&n=115 (an old book part's link): narration 115 of the Muwatta.
  if (col && at && !hid) { location.replace("/hadith.html?h=" + encodeURIComponent(col + "/" + at)); return; }

  /** A chapter's page of narrations (a hundred to a page), with `focus` (the narration in full) opened in place. */
  var chapter = function (c, k, chs, x, pg, focus) {
    var from = x.first + pg * 100, to = Math.min(x.last, from + 99), i = chs.indexOf(x);
    return getJson("/api/hadith?col=" + k + "&from=" + from + "&to=" + to).then(function (r) {
      var list = r.hadiths || [];
      if (!focus) {
        // The chapter's own address: its first narration opens, and the address becomes that narration's.
        if (!list.length) { view.innerHTML = '<p class="empty">لا روايات في هذا الباب.</p>'; return; }
        return getJson("/api/hadith?id=" + encodeURIComponent(list[0].id)).then(function (h) {
          history.replaceState(null, "", "/hadith.html?h=" + encodeURIComponent(h.id));
          draw(h, true);
        });
      }
      draw(focus, false);
      function draw(h, own) {
        var prev = pg > 0 ? '<a href="/hadith.html?c=' + k + "&ch=" + x.ch + "&p=" + (pg - 1) + '">→ ما قبله من الباب</a>' : i > 0 ? '<a href="/hadith.html?c=' + k + "&ch=" + chs[i - 1].ch + '">→ الباب السابق</a>' : "<span></span>";
        var next = to < x.last ? '<a href="/hadith.html?c=' + k + "&ch=" + x.ch + "&p=" + (pg + 1) + '">تتمة الباب ←</a>' : i < chs.length - 1 ? '<a href="/hadith.html?c=' + k + "&ch=" + chs[i + 1].ch + '">الباب التالي ←</a>' : "<span></span>";
        document.title = c.title + "، رقم " + h.n + " | ضاد";
        view.innerHTML = '<div class="head">' + crumbs([["الحديث", "/hadith.html"], [c.title, "/hadith.html?c=" + k], ["رقم " + ar(h.n), ""]]) +
          (x.chapter && x.book ? '<p class="kitab" style="margin:0">' + show(x.book) + "</p>" : "") + '<h1 style="font-size:1.5rem">' + show(x.chapter || x.book || c.title) + "</h1>" +
          '<p class="muted" style="font-size:.9rem">' + esc(c.title) + (x.count > 1 ? "، في هذا الباب " + ar(x.count) + " رواية" : "") + "</p></div>" +
          list.map(function (y) { return y.id === h.id ? opened(h) : nar(y); }).join("") + (list.some(function (y) { return y.id === h.id; }) ? "" : opened(h)) +
          '<div class="pagerow">' + prev + next + "</div>";
        foldExplain(view);
        var box = view.querySelector(".opened");
        if (box) { wireEds(box, h); wireLayers(box, h); }
        if (box && list[0] && list[0].id !== h.id) box.scrollIntoView({ block: "start" });
        // The agents' panel is for the opened narration's chain; agents.js draws it itself when the address had ?h=.
        if (own) { var go = function () { if (window.dhadAgents) dhadAgents({ url: "/api/history?ids=" + encodeURIComponent(["isnad", "names", "rhetoric", "gloss"].map(function (k) { return k + "/hadith/" + h.id; }).join(",")) }); }; if (window.dhadAgents) go(); else document.addEventListener("DOMContentLoaded", go); }
      }
    });
  };

  if (hid) {
    getJson("/api/hadith?id=" + encodeURIComponent(hid)).then(function (h) {
      if (h.error) { view.innerHTML = '<p class="empty">لا حديث بهذا الرقم.</p>'; return; }
      var c = byKey[h.col] || { title: h.col };
      return getJson("/api/hadith?col=" + h.col).then(function (d) {
        var chs = d.chapters || [], x = chs.filter(function (y) { return y.ch === h.ch; })[0];
        if (!x) { view.innerHTML = '<div class="head">' + crumbs([["الحديث", "/hadith.html"], [c.title, "/hadith.html?c=" + h.col]]) + "</div>" + opened(h); foldExplain(view); wireEds(view.querySelector(".opened"), h); wireLayers(view.querySelector(".opened"), h); return; }
        return chapter(c, h.col, chs, x, Math.max(0, Math.floor((h.pos - x.first) / 100)), h);
      });
    }).catch(function (e) { if (e === 404 || e === 400) view.innerHTML = '<p class="empty">لا حديث بهذا الرقم.</p>'; else fail(e); });
    return;
  }

  var c = byKey[col];
  if (!c) { view.innerHTML = '<p class="empty">لا كتاب بهذا الاسم. <a href="/hadith.html">كتب الحديث</a></p>'; return; }
  document.title = c.title + " | ضاد";
  getJson("/api/hadith?col=" + col).then(function (d) {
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
    var x = chs.filter(function (y) { return y.ch === ch; })[0];
    if (!x) { view.innerHTML = '<p class="empty">لا باب بهذا الرقم.</p>'; return; }
    return chapter(c, col, chs, x, page, null);
  }).catch(fail);
})();
