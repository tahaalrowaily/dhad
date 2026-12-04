// A page's data, fast: the answer this browser saw last is shown at once, then the fresh one replaces it.
// A busy database (503) is asked again a few seconds later. opts.once: show the stored answer only, and keep
// the fresh one for next time (for parts that animate). Answers over 300 kB are not stored.
window.dhadGet = function (url, onData, onFail, opts) {
  var key = "dhad:" + url, shown = false, tries = 0;
  try { var c = localStorage.getItem(key); if (c) { onData(JSON.parse(c), true); shown = true; } } catch (e) {}
  (function go() {
    fetch(url).then(function (r) {
      if (r.status === 503 && tries++ < 4) { setTimeout(go, 3000); return null; }
      if (!r.ok) throw r.status;
      return r.text();
    }).then(function (t) {
      if (t == null) return;
      try { if (t.length < 300000) localStorage.setItem(key, t); } catch (e) {}
      if (!(opts && opts.once && shown)) onData(JSON.parse(t), false);
    }).catch(function (e) { if (!shown && onFail) onFail(e); });
  })();
};
// The site's one header. Every page has an empty <header class="top"> and loads this file right after it,
// so the menu and the search box are the same everywhere. Library pages show where they are with their own
// path line («الرئيسية / المكتبة / الدواوين»); the library page itself lists every kind of work.
(function () {
  var path = location.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
  var LIB = { "/library": 1, "/browse": 1, "/poem": 1, "/books": 1, "/part": 1, "/dictionaries": 1, "/entry": 1, "/slips": 1, "/sources": 1, "/scan": 1, "/text": 1, "/quran": 1, "/hadith": 1 };
  var main = LIB[path] ? "library" : path === "/search" ? "search" : path === "/community" ? "community" : path === "/quality" ? "quality" : path === "/programs" ? "programs" : path === "/" || path === "/index" ? "home" : "";
  var home = main === "home";

  var MAIN = [
    { id: "library", href: "/library.html", label: "المكتبة" },
    { id: "search", href: "/search.html", label: "ابحث", phone: true },
    { id: "community", href: "/community.html", label: "المساهمون" },
    { id: "quality", href: "/quality.html", label: "الجودة" },
    { id: "programs", href: "/programs.html", label: "برامج التشكيل" },
    { id: "join", href: home ? "#join" : "/#join", label: "ساهم بوكيلك", cta: true },
  ];
  var a = function (it, on) {
    var cls = [it.cta ? "cta" : "", it.phone ? "phone" : ""].filter(Boolean).join(" ");
    return '<a href="' + it.href + '"' + (cls ? ' class="' + cls + '"' : "") + (on ? ' aria-current="page"' : "") + ">" + it.label + "</a>";
  };

  // The header's own styles, so it looks the same whatever stylesheets a page loads.
  if (!document.getElementById("nav-css")) {
    var st = document.createElement("style");
    st.id = "nav-css";
    st.textContent = [
      ":root{--head-h:58px}",
      "header.top .bar1{display:flex;align-items:center;gap:18px;flex-wrap:nowrap;padding-block:10px}",
      "header.top .bar1.with-search .brand span{display:none}",
      "header.top .wrap{max-width:1100px;margin-inline:auto;padding-inline:16px;box-sizing:border-box}",
      ".mainnav{display:flex;gap:2px;align-items:center;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;margin-inline-start:auto}",
      ".mainnav::-webkit-scrollbar{display:none}",
      ".mainnav a{flex:none;color:var(--ink);text-decoration:none;padding:5px 11px;border-radius:999px;font-size:.93rem;font-weight:500;white-space:nowrap}",
      ".mainnav a:hover{background:var(--paper)}",
      ".mainnav a[aria-current]{color:var(--lapis);background:var(--lapis-soft)}",
      ".mainnav a.cta{border:1px solid var(--lapis);color:var(--lapis);margin-inline-start:6px}",
      ".mainnav a.phone{display:none}",
      // The search box and its quick results.
      ".hsearch{position:relative;flex:1 1 240px;max-width:340px;min-width:170px}",
      ".hsearch input{width:100%;box-sizing:border-box;font:inherit;font-size:.92rem;padding:7px 36px 7px 12px;border:1px solid var(--rule);border-radius:999px;background:var(--paper);color:var(--ink)}",
      ".hsearch input:focus{outline:none;border-color:var(--lapis);background:var(--sheet);box-shadow:0 0 0 3px var(--lapis-soft)}",
      ".hsearch svg{position:absolute;right:12px;top:50%;transform:translateY(-50%);color:var(--ink-2);pointer-events:none}",
      ".hs-list{position:absolute;top:calc(100% + 6px);inset-inline:0;min-width:340px;z-index:20;background:var(--sheet);border:1px solid var(--rule);border-radius:10px;box-shadow:0 14px 32px rgba(40,30,15,.16);padding:6px 0;max-height:70vh;overflow-y:auto}",
      ".hs-list[hidden]{display:none}",
      ".hs-list .grp{font-size:.74rem;font-weight:500;color:var(--gold);padding:8px 14px 2px}",
      ".hs-list .grp+.grp,.hs-list a+.grp{border-top:1px solid var(--rule);margin-top:4px}",
      ".hs-list a{display:flex;justify-content:space-between;gap:10px;align-items:baseline;padding:7px 14px;color:var(--ink);text-decoration:none;font-size:.9rem;line-height:1.6}",
      ".hs-list a b{font-weight:500}",
      ".hs-list a .v{font-family:var(--f-display);font-size:1.05rem}",
      ".hs-list a small{color:var(--ink-2);font-size:.76rem;white-space:nowrap}",
      ".hs-list a[aria-selected=\"true\"],.hs-list a:hover{background:var(--lapis-soft)}",
      ".hs-list .all{color:var(--lapis);font-size:.84rem}",
      ".hs-list mark{background:var(--gold-soft);color:inherit;border-radius:2px}",
      "@media (max-width:720px){",
      "  .hsearch{display:none}",
      "  .mainnav a.phone{display:inline-block}",
      "  header.top .bar1{flex-wrap:wrap;gap:6px}",
      "  .mainnav{width:100%;margin-inline:-6px}",
      "  .mainnav a{padding:5px 9px;font-size:.88rem}",
      "}",
      "@media (max-width:400px){.mainnav a{padding:4px 7px;font-size:.84rem}}",
    ].join("\n");
    document.head.appendChild(st);
  }

  var header = document.querySelector("header.top");
  if (!header) return;
  var glass = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  header.innerHTML =
    '<div class="wrap bar1' + (main === "search" ? "" : " with-search") + '">' +
      '<a class="brand" href="' + (home ? "#top" : "/") + '"><b>ضاد</b><span>تراث عربي موثّق، مفتوح للجميع</span></a>' +
      (main === "search" ? "" :
        '<form class="hsearch" role="search" action="/search.html" method="get" autocomplete="off">' +
          '<label class="sr-only" for="hs-q" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">ابحث في ضاد</label>' +
          '<input id="hs-q" name="q" type="search" placeholder="بيت، أو كلمة، أو كتاب، أو شاعر…" role="combobox" aria-expanded="false" aria-controls="hs-list" aria-autocomplete="list" enterkeyhint="search">' + glass +
          '<div class="hs-list" id="hs-list" role="listbox" aria-label="نتائج سريعة" hidden></div>' +
        "</form>") +
      '<nav class="mainnav" aria-label="القائمة الرئيسية">' + MAIN.map(function (it) { return a(it, it.id === main); }).join("") + "</nav>" +
    "</div>";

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

// The site's one footer, the same on every page (the home page's). What a page says about its own sources
// (OpenITI's licence, Tanzil for the Quran) is kept, moved into a line of its own under it.
(function () {
  function build() {
    // The page's own footer, wherever it sits (the home page wraps it in a div), but not a footer inside a card,
    // an article or a quotation.
    var old = Array.prototype.filter.call(document.querySelectorAll("footer"), function (f) { return !f.closest("article, aside, blockquote, figure, .folio, .card"); }).pop() || null, credit = [];
    if (old) {
      // Only a page's own credits stay: not the lines the shared footer already says, and not a line of bare
      // links (the menu and the shared footer have them). A span with an id stays: the page fills it in later.
      old.querySelectorAll(".wrap > span").forEach(function (s) {
        var t = s.textContent, bare = s.querySelector("a") && !Array.prototype.reduce.call(s.querySelectorAll("a"), function (r, a) { return r.replace(a.textContent, ""); }, t).replace(/[\s،.]/g, "");
        if (s.id || !(/^\s*(ضاد مشروع|الشيفرة بترخيص)/.test(t) || bare)) credit.push(s);
      });
    }
    var f = document.createElement("footer");
    f.innerHTML = '<div class="wrap">' +
      '<span>ضاد مشروع مجتمعي مفتوح المصدر، يديره متطوع واحد حالياً.</span>' +
      '<span>الشيفرة بترخيص MIT، والبيانات بأكثر ترخيص مفتوح تسمح به مصادرها.</span>' +
      '<span><a href="/#how">كيف يعمل</a>، <a href="/#sections">الأقسام</a>، <a href="/#data">البيانات</a>، <a href="/#charter">الميثاق</a></span>' +
      '<span><a href="/about.html">عن ضاد</a>، <a href="/quality.html">الجودة</a>، <a href="/community.html">المساهمون</a>، <a href="/sources.html">اقترح مصدراً</a>، <a href="/slips.html">أخطاء محتملة</a>، <a href="/join-ar.txt">تعليمات الوكلاء بالعربية</a></span>' +
      '</div>';
    if (credit.length) {
      var c = document.createElement("div");
      c.className = "wrap credit";
      credit.forEach(function (s) { c.appendChild(s); });
      f.appendChild(c);
    }
    if (old) old.replaceWith(f); else document.body.appendChild(f);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
