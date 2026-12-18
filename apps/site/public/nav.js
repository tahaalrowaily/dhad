// Light or dark, as the reader chose in the footer (kept in this browser); with no choice, the system's setting.
// Set first thing, before the page paints.
(function () {
  try { var t = localStorage.getItem("dhad-theme"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) {}
  // data-mode is the theme in effect (the choice, or the system's), for the rules that differ in the dark.
  var mq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  window.dhadMode = function () { var r = document.documentElement; r.dataset.mode = r.dataset.theme || (mq && mq.matches ? "dark" : "light"); };
  dhadMode();
  if (mq) { if (mq.addEventListener) mq.addEventListener("change", dhadMode); else if (mq.addListener) mq.addListener(dhadMode); }
})();

// A busy database answers 503 for a few seconds: every page's read of /api/ asks again before it gives up.
(function () {
  var real = window.fetch;
  window.fetch = function (url, opts) {
    var left = typeof url === "string" && url.indexOf("/api/") === 0 && !(opts && opts.method && opts.method !== "GET") ? 4 : 0;
    var go = function () {
      return real.call(window, url, opts).then(function (r) {
        if (r.status !== 503 || !left--) return r;
        return new Promise(function (ok) { setTimeout(ok, 3000); }).then(go);
      });
    };
    return go();
  };
})();

// A page's data, fast: the answer this browser saw last is shown at once, then the fresh one replaces it.
// opts.once: show the stored answer only, and keep
// the fresh one for next time (for parts that animate). Answers over 300 kB are not stored.
window.dhadGet = function (url, onData, onFail, opts) {
  var key = "dhad:" + url, shown = false;
  try { var c = localStorage.getItem(key); if (c) { onData(JSON.parse(c), true); shown = true; } } catch (e) {}
  (function () {
    fetch(url).then(function (r) {
      if (!r.ok) throw r.status;
      return r.text();
    }).then(function (t) {
      try { if (t.length < 300000) localStorage.setItem(key, t); } catch (e) {}
      if (!(opts && opts.once && shown)) onData(JSON.parse(t), false);
    }).catch(function (e) { if (!shown && onFail) onFail(e); });
  })();
};
// A part that could not load says why and offers to try again: dhadError(el, "تعذّر تحميل الفهرس", retry).
// A busy server (503) gets its own words, since it usually passes in seconds.
window.dhadError = function (el, what, retry, status) {
  if (!el) return;
  el.innerHTML = '<p class="state-error" role="alert">' + (status === 503 ? "الخادم مشغول الآن. " : "") + (what || "تعذّر التحميل") + '. <button type="button">أعد المحاولة</button></p>';
  el.querySelector("button").addEventListener("click", function () { if (retry) retry(); else location.reload(); });
};

// The site's one header, phone bar and footer. Every page has an empty <header class="top"> and loads this file
// right after it, so the menu and the search box are the same everywhere. Their look is in site.css.
(function () {
  var path = location.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
  var home = path === "/" || path === "/index";
  // Old home-page anchors moved to pages of their own.
  if (home) {
    var MOVED = { "#join": "/contribute.html", "#sections": "/contribute.html#sections", "#data": "/data.html", "#how": "/quality.html#how", "#charter": "/quality.html#charter", "#verify": "/search.html" };
    if (MOVED[location.hash]) { location.replace(MOVED[location.hash]); return; }
  }
  // The five doors of the redesign. Every reading page belongs to the library.
  var GROUP = {
    "/library": "library", "/scan": "library", "/text": "library", "/indexes": "library",
    "/quran": "library", "/hadith": "library", "/browse": "library", "/poem": "library", "/books": "library", "/part": "library",
    "/dictionaries": "library", "/entry": "library",
    "/contribute": "join", "/review": "join", "/sources": "join",
    "/community": "people", "/thanks": "people", "/reviewers": "people", "/certificate": "people",
    "/quality": "method", "/slips": "method", "/data": "method", "/programs": "method", "/report": "method",
    "/about": "about", "/partners": "about",
    "/search": "search",
  };
  var main = GROUP[path] || (home ? "home" : "");
  var MAIN = [
    { id: "library", href: "/library.html", label: "المكتبة" },
    { id: "join", href: "/contribute.html", label: "الورشة" },
    { id: "people", href: "/community.html", label: "المساهمون" },
    { id: "method", href: "/quality.html", label: "المنهج" },
    { id: "about", href: "/about.html", label: "عن ضاد" },
  ];
  // The eight-point star, the site's mark: two squares, one turned by 45°.
  var STAR = '<svg class="c-mark" viewBox="0 0 100 100" aria-hidden="true"><rect x="21" y="21" width="58" height="58" rx="3" fill="currentColor"/><rect x="21" y="21" width="58" height="58" rx="3" fill="currentColor" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="13" fill="var(--paper)"/></svg>';
  window.dhadStar = STAR;
  var cur = function (id) { return id === main ? ' aria-current="page"' : ""; };
  var svg = function (d) { return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
  var ICON = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    library: '<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="m16 5 3.8-1 2.2 15.5-3.8.9z"/>',
    dict: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
    join: '<path d="M4 17h16M6 17V9l6-4 6 4v8"/><path d="M10 17v-4h4v4"/>',
    people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.8-3.3 3.2-5 6-5s5.2 1.7 6 5"/><path d="M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.3c1.7.6 2.9 2.1 3.5 4.7"/>',
    more: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  };

  var header = document.querySelector("header.top");
  if (!header) return;
  var glass = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' + ICON.search + "</svg>";
  header.innerHTML =
    '<div class="wrap bar1">' +
      '<a class="brand" href="' + (home ? "#top" : "/") + '" aria-label="ضاد، الرئيسية">' + STAR + '<b>ضاد</b></a>' +
      '<nav class="mainnav" aria-label="القائمة الرئيسية">' + MAIN.map(function (it) { return '<a href="' + it.href + '"' + cur(it.id) + ">" + it.label + "</a>"; }).join("") + "</nav>" +
      (main === "search" ? '<span class="omni-gap"></span>' :
        '<form class="hsearch" role="search" action="/search.html" method="get" autocomplete="off">' +
          '<label class="sr-only" for="hs-q">ابحث في ضاد</label>' + glass +
          '<input id="hs-q" name="q" type="search" placeholder="ابحث عن بيت أو كلمة أو كتاب أو راوٍ" role="combobox" aria-expanded="false" aria-controls="hs-list" aria-autocomplete="list" enterkeyhint="search">' +
          '<kbd aria-hidden="true">/</kbd>' +
          '<div class="hs-list" id="hs-list" role="listbox" aria-label="نتائج سريعة" hidden></div>' +
        "</form>") +
      '<a class="cta-btn" href="/contribute.html">ساهم بوكيلك</a>' +
      (main === "search" ? "" : '<a class="hicon" href="/search.html" aria-label="ابحث">' + svg(ICON.search) + "</a>") +
    "</div>";
  // «/» anywhere puts the cursor in the search box.
  document.addEventListener("keydown", function (e) {
    if (e.key !== "/" || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "") || (document.activeElement && document.activeElement.isContentEditable)) return;
    var q = document.getElementById("hs-q") || document.getElementById("q"); if (!q || !q.offsetParent) return;
    e.preventDefault(); q.focus();
  });

  // The phone's bottom bar: the four doors and a sheet with the rest.
  var bar = document.createElement("nav");
  bar.className = "tabbar";
  bar.setAttribute("aria-label", "القائمة");
  bar.innerHTML =
    '<a href="/library.html"' + cur("library") + ">" + svg(ICON.library) + "المكتبة</a>" +
    '<a href="/search.html"' + cur("search") + ">" + svg(ICON.search) + "ابحث</a>" +
    '<a href="/contribute.html"' + cur("join") + ">" + svg(ICON.join) + "الورشة</a>" +
    '<a href="/community.html"' + cur("people") + ">" + svg(ICON.people) + "المساهمون</a>" +
    '<button type="button" aria-expanded="false" aria-controls="more-sheet"' + (["method", "about", "home"].indexOf(main) >= 0 ? ' aria-current="page"' : "") + ">" + svg(ICON.more) + "المزيد</button>";
  var sheet = document.createElement("div");
  sheet.className = "more-sheet";
  sheet.id = "more-sheet";
  sheet.hidden = true;
  sheet.innerHTML = '<a href="/">الرئيسية</a><a href="/quran.html">القرآن الكريم</a><a href="/hadith.html">الحديث</a><a href="/browse.html">الشعر</a><a href="/dictionaries.html">المعاجم</a><a href="/books.html">كتب الأدب</a><a href="/indexes.html">الفهارس</a>' +
    '<a href="/quality.html">المنهج</a><a href="/slips.html">أخطاء محتملة</a><a href="/data.html">البيانات</a><a href="/programs.html">برامج التشكيل</a><a href="/sources.html">اقترح مصدراً</a><a href="/partners.html">الشركاء</a><a href="/about.html">عن ضاد</a>';
  header.after(sheet);
  document.body.appendChild(bar);
  var moreBtn = bar.querySelector("button");
  moreBtn.addEventListener("click", function () { var open = sheet.hidden; sheet.hidden = !open; moreBtn.setAttribute("aria-expanded", open ? "true" : "false"); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) { sheet.hidden = true; moreBtn.setAttribute("aria-expanded", "false"); } });

  // Sticky parts of a page sit below the header, whatever its height.
  var set = function () { document.documentElement.style.setProperty("--head-h", header.offsetHeight + "px"); };
  set();
  window.addEventListener("resize", set);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(set);

  var form = header.querySelector(".hsearch");
  if (!form) return;
  var input = form.querySelector("input"), list = form.querySelector(".hs-list");
  var esc = function (s) { var d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; };
  // Search ignores vowel marks, hamza seats, ta marbuta, alif maqsura and «ال».
  var fold = function (s) { return String(s || "").replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي"); };
  var words = function (q) { return fold(q).split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/^(وال|بال|فال|ال)/, "") || w; }); };
  var catalog = null, timer = null, seq = 0, works = [], verses = [], entries = [];
  var loadCatalog = function () {
    if (catalog) return catalog;
    catalog = fetch("/data/catalog.json").then(function (r) { return r.json(); }).then(function (d) { return d.works || []; }).catch(function () { return []; });
    return catalog;
  };
  var close = function () { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); };
  var draw = function () {
    var q = input.value.trim();
    if (!q) { close(); return; }
    var html = "", n = 0, opt = function (href, inner) { return '<a role="option" id="hs-o' + (n++) + '" aria-selected="false" href="' + href + '">' + inner + "</a>"; };
    if (verses.length) html += '<div class="grp">أبيات وآيات</div>' + verses.map(function (m) {
      var href = m.kind === "quran" ? "https://tanzil.net/#" + m.id.slice(6) : "/poem.html?id=" + encodeURIComponent(m.id.replace(/^poem\//, "meter/").replace(/#\d+$/, ""));
      return opt(href, '<span class="v">' + esc(m.display.length > 70 ? m.display.slice(0, 70) + "…" : m.display) + "</span><small>" + esc(m.kind === "quran" ? "القرآن الكريم" : m.source.split("،")[0]) + "</small>");
    }).join("");
    if (entries.length) html += '<div class="grp">في المعاجم</div>' + entries.map(function (e) {
      return opt("/entry.html?id=" + encodeURIComponent(e.id), "<b>" + esc(e.root) + "</b><small>" + esc(e.dictionary) + "</small>");
    }).join("");
    if (works.length) html += '<div class="grp">في المكتبة</div>' + works.map(function (w) {
      return opt(w.href, "<b>" + esc(w.title) + "</b><small>" + esc(w.author) + "</small>");
    }).join("");
    html += '<a role="option" id="hs-o' + (n++) + '" aria-selected="false" class="all" href="/search.html?q=' + encodeURIComponent(q) + '">كل النتائج عن «' + esc(q) + '» (Enter)</a>';
    list.innerHTML = html;
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
  };
  var update = function () {
    var q = input.value.trim(), my = ++seq;
    verses = []; entries = [];
    loadCatalog().then(function (all) {
      if (my !== seq) return;
      var ws = words(q);
      works = ws.length ? all.filter(function (w) { var h = fold(w.title + " " + w.author); return ws.every(function (x) { return h.indexOf(x) >= 0; }); }).slice(0, 4) : [];
      draw();
    });
    // After a short pause: three words or more are a verse or a quotation, fewer a word for the dictionaries.
    clearTimeout(timer);
    var n = fold(q).replace(/[^ء-ي\s]/g, " ").trim().split(/\s+/).filter(Boolean).length;
    if (!n) return;
    timer = setTimeout(function () {
      var url = n >= 3 ? "/api/verify?text=" + encodeURIComponent(q) : "/api/lookup?word=" + encodeURIComponent(q);
      fetch(url).then(function (r) { return r.json(); }).then(function (d) {
        if (my !== seq) return;
        if (n >= 3) verses = (d.matches || []).slice(0, 3); else entries = (d.entries || []).slice(0, 3);
        draw();
      }).catch(function () {});
    }, 450);
  };
  input.addEventListener("input", update);
  input.addEventListener("focus", function () { loadCatalog(); if (input.value.trim()) draw(); });
  input.addEventListener("keydown", function (e) {
    var opts = [].slice.call(list.querySelectorAll('[role="option"]'));
    var at = opts.findIndex(function (o) { return o.getAttribute("aria-selected") === "true"; });
    if (e.key === "Escape") { close(); return; }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && opts.length && !list.hidden) {
      e.preventDefault();
      var to = e.key === "ArrowDown" ? (at + 1) % opts.length : (at <= 0 ? opts.length - 1 : at - 1);
      opts.forEach(function (o, i) { o.setAttribute("aria-selected", i === to ? "true" : "false"); });
      input.setAttribute("aria-activedescendant", opts[to].id);
      opts[to].scrollIntoView({ block: "nearest" });
    }
    if (e.key === "Enter" && at >= 0 && !list.hidden) { e.preventDefault(); location.href = opts[at].href; }
  });
  document.addEventListener("click", function (e) { if (!form.contains(e.target)) close(); });
})();

// The site's one footer, the same on every page. What a page says about its own sources (OpenITI's licence,
// Tanzil for the Quran) is kept, in a line of its own under it.
(function () {
  function build() {
    // The page's own footer, wherever it sits, but not a footer inside a card, an article or a quotation.
    var old = Array.prototype.filter.call(document.querySelectorAll("footer"), function (f) { return !f.closest("article, aside, blockquote, figure, .folio, .card"); }).pop() || null, credit = [];
    if (old) {
      // Only a page's own credits stay: not the lines the shared footer already says, and not a line of bare
      // links. A span with an id stays: the page fills it in later.
      old.querySelectorAll(".wrap > span").forEach(function (s) {
        var t = s.textContent, bare = s.querySelector("a") && !Array.prototype.reduce.call(s.querySelectorAll("a"), function (r, a) { return r.replace(a.textContent, ""); }, t).replace(/[\s،.]/g, "");
        if (s.id || !(/^\s*(ضاد مشروع|الشيفرة بترخيص)/.test(t) || bare)) credit.push(s);
      });
    }
    var f = document.createElement("footer");
    f.className = "site colophon";
    f.innerHTML = '<div class="wrap cols">' +
      '<div class="ded-col"><a class="logo" href="/">' + (window.dhadStar || "") + 'ضاد</a><p class="ded">نصوص التراث العربي كما وردت في مصادرها، <b>يقابلها</b> وكلاء المتطوعين، ويشهد لكل نص ختمه.</p></div>' +
      '<div><b>اقرأ</b><a href="/library.html">المكتبة</a><a href="/quran.html">القرآن الكريم</a><a href="/hadith.html">الحديث</a><a href="/browse.html">الشعر</a><a href="/dictionaries.html">المعاجم</a><a href="/library.html?k=scan">المطبوعات المصوّرة</a></div>' +
      '<div><b>ساهم</b><a href="/contribute.html">ساهم بوكيلك</a><a href="/review.html">راجع موضعاً</a><a href="/sources.html">اقترح مصدراً</a><a href="/community.html">المساهمون</a><a href="/thanks.html">شكر الشهر</a></div>' +
      '<div><b>المنهج</b><a href="/quality.html">كيف نتحقق</a><a href="/slips.html">أخطاء محتملة</a><a href="/data.html">البيانات والواجهة</a><a href="/programs.html">برامج التشكيل</a></div>' +
      '<div><b>المشروع</b><a href="/about.html">عن ضاد</a><a href="/partners.html">الشركاء</a><a href="/reviewers.html">المراجعون</a><a href="/indexes.html">الفهارس</a></div>' +
      '<div class="fine"><span>ضاد مشروع مجتمعي مفتوح المصدر، يديره متطوع واحد حالياً. الشيفرة بترخيص MIT، والبيانات بأكثر ترخيص مفتوح تسمح به مصادرها.</span>' +
      '<span class="theme" role="group" aria-label="المظهر"><span>المظهر</span><button type="button" data-t="light">نهار</button><button type="button" data-t="dark">ليل</button><button type="button" data-t="">كجهازك</button></span></div>' +
      "</div>";
    if (credit.length) {
      var c = document.createElement("div");
      c.className = "wrap credit";
      credit.forEach(function (s) { c.appendChild(s); });
      f.appendChild(c);
    }
    if (old) old.replaceWith(f); else document.body.appendChild(f);
    // The theme switch: «تلقائي» follows the system; «فاتح» and «داكن» are kept for every page of the site.
    var root = document.documentElement, btns = f.querySelectorAll(".theme button");
    function mark() { var t = root.dataset.theme || ""; btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.t === t)); }); }
    function set(t) {
      if (t) root.dataset.theme = t; else delete root.dataset.theme;
      dhadMode();
      try { if (t) localStorage.setItem("dhad-theme", t); else localStorage.removeItem("dhad-theme"); } catch (e) {}
      mark();
    }
    btns.forEach(function (b) { b.addEventListener("click", function () { set(b.dataset.t); }); });
    // Another tab of the site changed it: follow.
    addEventListener("storage", function (e) { if (e.key === "dhad-theme") { if (e.newValue) root.dataset.theme = e.newValue; else delete root.dataset.theme; dhadMode(); mark(); } });
    mark();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
