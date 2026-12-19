/* ضاد — the shell of every page in the 2026-12 redesign (docs/redesign, approved 2026-12-19).
   Each page is <body><div class="app" id="app"><main>…</main></div> with r.css; this file, loaded right after
   <div class="app">, adds the header, the colophon, the phone bar, the search palette, the seal's drawer and the
   toast, and gives the pages their helpers on window.D. */

// Light or dark, as the reader chose in the footer (kept in this browser); with no choice, the system's.
(function () {
  try { var t = localStorage.getItem("dhad-theme"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) {}
  var mq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  window.dhadMode = function () { var r = document.documentElement; r.dataset.mode = r.dataset.theme || (mq && mq.matches ? "dark" : "light"); };
  dhadMode();
  if (mq) { if (mq.addEventListener) mq.addEventListener("change", dhadMode); else if (mq.addListener) mq.addListener(dhadMode); }
})();

// A busy database answers 503 for a few seconds: every read of /api/ asks again before it gives up.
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
window.dhadGet = function (url, onData, onFail, opts) {
  var key = "dhad:" + url, shown = false;
  try { var c = localStorage.getItem(key); if (c) { onData(JSON.parse(c), true); shown = true; } } catch (e) {}
  fetch(url).then(function (r) { if (!r.ok) throw r.status; return r.text(); }).then(function (t) {
    try { if (t.length < 300000) localStorage.setItem(key, t); } catch (e) {}
    if (!(opts && opts.once && shown)) onData(JSON.parse(t), false);
  }).catch(function (e) { if (!shown && onFail) onFail(e); });
};
window.dhadError = function (el, what, retry, status) {
  if (!el) return;
  el.innerHTML = '<div class="empty" role="alert"><b>' + (status === 503 ? "الخادم مشغول الآن" : (what || "تعذّر التحميل")) + '</b><p><button class="btn sm" type="button">أعد المحاولة</button></p></div>';
  el.querySelector("button").addEventListener("click", function () { if (retry) retry(); else location.reload(); });
};

(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var AR = "٠١٢٣٤٥٦٧٨٩";
  var ar = function (n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); };
  var fmt = function (n) { return ar(Math.round(+n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "٬")); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  // the noun follows the number as Arabic counts: 1, 2, 3 to 10, and 0 or 11 and up
  var nf = function (n, f) { return n === 1 ? f[0] : n === 2 ? f[1] : (n % 100 >= 3 && n % 100 <= 10) ? f[2] : f[3]; };
  var count = function (n, f) { return n === 1 ? f[0] : n === 2 ? f[1] : fmt(n) + " " + nf(n, f); };
  var ago = function (t) {
    var m = Math.max(0, Math.round((Date.now() - Date.parse(String(t).replace(" ", "T") + (/Z|[+-]\d\d:?\d\d$/.test(t) ? "" : "Z"))) / 60000));
    return m < 1 ? "الآن" : m < 60 ? "قبل " + count(m, ["دقيقة", "دقيقتين", "دقائق", "دقيقة"]) : m < 1440 ? "قبل " + count(Math.round(m / 60), ["ساعة", "ساعتين", "ساعات", "ساعة"]) : m < 2880 ? "أمس" : "قبل " + count(Math.round(m / 1440), ["يوم", "يومين", "أيام", "يوماً"]);
  };
  var fold = function (s) { return String(s || "").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي"); };

  var path = location.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
  var home = path === "/" || path === "/index";
  var DOOR = {
    "/library": "library", "/scan": "library", "/text": "library", "/indexes": "library", "/quran": "library", "/hadith": "library",
    "/browse": "library", "/poem": "library", "/books": "library", "/part": "library", "/dictionaries": "library", "/entry": "library", "/book": "library",
    "/contribute": "workshop", "/review": "workshop", "/sources": "workshop",
    "/community": "people", "/thanks": "people", "/reviewers": "people", "/certificate": "people",
    "/quality": "method", "/slips": "method", "/data": "method", "/programs": "method", "/report": "method",
    "/about": "about", "/partners": "about", "/search": "search"
  };
  var door = DOOR[path] || (home ? "home" : "");
  var cur = function (d) { return d === door ? ' aria-current="page"' : ""; };

  /* ---------------- the icons ---------------- */
  var SPRITE = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<symbol id="star" viewBox="0 0 100 100"><rect x="21" y="21" width="58" height="58" rx="2" fill="currentColor"/><rect x="21" y="21" width="58" height="58" rx="2" fill="currentColor" transform="rotate(45 50 50)"/></symbol>' +
    '<symbol id="brand" viewBox="0 0 100 100"><rect x="21" y="21" width="58" height="58" rx="3" fill="currentColor"/><rect x="21" y="21" width="58" height="58" rx="3" fill="currentColor" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="13" fill="var(--paper)"/></symbol>' +
    '<symbol id="i-search" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></g></symbol>' +
    '<symbol id="i-copy" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></g></symbol>' +
    '<symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>' +
    '<symbol id="i-lib" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="m16 5 3.8-1 2.2 15.5-3.8.9z"/></g></symbol>' +
    '<symbol id="i-work" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17h16M6 17V9l6-4 6 4v8"/><path d="M10 17v-4h4v4"/></g></symbol>' +
    '<symbol id="i-people" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c.8-3.3 3.2-5 6-5s5.2 1.7 6 5"/><path d="M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.3c1.7.6 2.9 2.1 3.5 4.7"/></g></symbol>' +
    '<symbol id="i-more" viewBox="0 0 24 24"><g fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></g></symbol>' +
    '<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="i-share" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></g></symbol>' +
    '<symbol id="i-text" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 7V5h14v2M12 5v14M9 19h6"/></g></symbol>' +
    '<symbol id="ayah" viewBox="0 0 40 40"><g fill="none" stroke="currentColor" stroke-width="1.6"><rect x="9" y="9" width="22" height="22" rx="1"/><rect x="9" y="9" width="22" height="22" rx="1" transform="rotate(45 20 20)"/><circle cx="20" cy="20" r="10.5" fill="var(--leaf)"/></g></symbol>' +
    "</defs></svg>";
  document.body.insertAdjacentHTML("afterbegin", SPRITE);

  /* ---------------- header, colophon, phone bar ---------------- */
  var app = $("#app");
  var top = '<header class="top"><div class="wrap">' +
    '<a class="brand" href="/" aria-label="ضاد، الرئيسية"><svg><use href="#brand"/></svg><b>ضاد</b></a>' +
    '<nav class="nav" aria-label="القائمة الرئيسية">' +
      '<a href="/library.html"' + cur("library") + ">المكتبة</a>" +
      '<a href="/contribute.html"' + cur("workshop") + ">الورشة</a>" +
      '<a href="/community.html"' + cur("people") + ">المساهمون</a>" +
      '<a href="/quality.html"' + cur("method") + ">المنهج</a>" +
      '<a href="/about.html"' + cur("about") + ">عن ضاد</a></nav>" +
    '<button class="omni" type="button" data-palette><svg><use href="#i-search"/></svg><span>ابحث عن بيت أو كلمة أو كتاب أو راوٍ</span><kbd>/</kbd></button>' +
    '<a class="cta" href="/contribute.html">ساهم بوكيلك</a>' +
    '<button class="icon-btn" type="button" data-palette aria-label="ابحث"><svg><use href="#i-search"/></svg></button>' +
    "</div></header>";
  app.insertAdjacentHTML("afterbegin", top);
  // credits a page lists for its sources (#credit) stay, under the colophon's fine print; the colophon is added once the page is read
  function colophon() {
  var credit = $("#credit");
  var foot = '<footer class="colophon"><div class="wrap">' +
    '<div><a class="brand" href="/" style="margin-bottom:14px"><svg><use href="#brand"/></svg><b>ضاد</b></a>' +
    '<p class="ded">نصوص التراث العربي كما وردت في مصادرها، <b>يقابلها</b> وكلاء المتطوعين، ويشهد لكل نص ختمه.</p></div>' +
    '<div><h4>اقرأ</h4><a href="/library.html">المكتبة</a><a href="/quran.html">القرآن الكريم</a><a href="/hadith.html">الحديث</a><a href="/browse.html">الدواوين</a><a href="/dictionaries.html">المعاجم</a><a href="/library.html?k=scan">المطبوعات المصوّرة</a></div>' +
    '<div><h4>ساهم</h4><a href="/contribute.html">ساهم بوكيلك</a><a href="/slips.html">راجع موضعاً</a><a href="/sources.html">اقترح مصدراً</a><a href="/community.html">المساهمون</a><a href="/thanks.html">شكر الشهر</a></div>' +
    '<div><h4>المنهج</h4><a href="/quality.html">كيف نتحقق</a><a href="/slips.html">أخطاء محتملة</a><a href="/data.html">البيانات والواجهة</a><a href="/programs.html">برامج التشكيل</a></div>' +
    '<div><h4>المشروع</h4><a href="/about.html">عن ضاد</a><a href="/partners.html">الشركاء</a><a href="/reviewers.html">المراجعون</a><a href="/indexes.html">الفهارس</a></div>' +
    '<div class="fine"><span>ضاد مشروع مجتمعي مفتوح المصدر، يديره متطوع واحد حالياً. الشيفرة بترخيص MIT، والبيانات بأكثر ترخيص مفتوح تسمح به مصادرها.' + (credit ? " " + credit.innerHTML : "") + "</span>" +
    '<span style="display:flex;gap:10px;align-items:center">المظهر <span class="theme-sw" role="group" aria-label="المظهر"><button type="button" data-theme-set="light">نهار</button><button type="button" data-theme-set="dark">ليل</button><button type="button" data-theme-set="auto">كجهازك</button></span></span></div>' +
    "</div></footer>";
  if (credit) credit.remove();
  app.insertAdjacentHTML("beforeend", foot);
  markTheme(); $$("[data-theme-set]").forEach(bindTheme);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", colophon); else colophon();
  var more = ["method", "about"].indexOf(door) >= 0;
  document.body.insertAdjacentHTML("beforeend",
    '<nav class="tabbar" aria-label="القائمة">' +
      '<a href="/library.html"' + cur("library") + '><svg><use href="#i-lib"/></svg>المكتبة</a>' +
      '<a href="/search.html"' + cur("search") + '><svg><use href="#i-search"/></svg>ابحث</a>' +
      '<a href="/contribute.html"' + cur("workshop") + '><svg><use href="#i-work"/></svg>الورشة</a>' +
      '<a href="/community.html"' + cur("people") + '><svg><use href="#i-people"/></svg>المساهمون</a>' +
      '<button type="button" id="more-btn" aria-expanded="false" aria-controls="more-sheet"' + (more ? ' aria-current="page"' : "") + '><svg><use href="#i-more"/></svg>المزيد</button></nav>' +
    '<div class="more-sheet" id="more-sheet" hidden><a href="/">الرئيسية</a><a href="/quran.html">القرآن الكريم</a><a href="/hadith.html">الحديث</a><a href="/browse.html">الدواوين</a><a href="/dictionaries.html">المعاجم</a><a href="/books.html">كتب الأدب</a><a href="/indexes.html">الفهارس</a><a href="/quality.html">المنهج</a><a href="/slips.html">أخطاء محتملة</a><a href="/data.html">البيانات</a><a href="/programs.html">برامج التشكيل</a><a href="/partners.html">الشركاء</a><a href="/about.html">عن ضاد</a></div>' +
    '<div class="scrim" id="scrim"></div>' +
    '<aside class="drawer" id="drawer" aria-hidden="true" aria-labelledby="dr-t"><div class="dh"><span id="dr-seal"></span><div><h3 id="dr-t">دليل النص</h3><div class="meta" id="dr-s"></div></div><button class="x" type="button" data-close aria-label="أغلق"><svg width="16" height="16"><use href="#i-x"/></svg></button></div><div class="db" id="dr-b"></div></aside>' +
    '<div class="palette" id="palette" role="dialog" aria-label="ابحث في ضاد"><div class="box"><input id="pal-q" placeholder="اكتب بيتاً، أو كلمة، أو اسم كتاب أو راوٍ" autocomplete="off" enterkeyhint="search"><div class="res" id="pal-r" role="listbox"></div>' +
    '<div class="foot"><span><kbd>↵</kbd> افتح</span><span><kbd>↑</kbd><kbd>↓</kbd> تنقّل</span><span><kbd>Esc</kbd> أغلق</span><span style="margin-inline-start:auto">يتجاهل البحث التشكيل والهمزات والتاء المربوطة</span></div></div></div>' +
    '<div class="toast" id="toast" role="status"><svg><use href="#i-check"/></svg><span></span></div>');
  var moreBtn = $("#more-btn"), sheet = $("#more-sheet");
  moreBtn.addEventListener("click", function () { var open = sheet.hidden; sheet.hidden = !open; moreBtn.setAttribute("aria-expanded", String(open)); });

  /* ---------------- theme ---------------- */
  function markTheme() { var t = document.documentElement.dataset.theme || "auto"; $$("[data-theme-set]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.themeSet === t)); }); }
  function bindTheme(b) {
    b.addEventListener("click", function () {
      var t = b.dataset.themeSet, root = document.documentElement;
      if (t === "auto") { delete root.dataset.theme; try { localStorage.removeItem("dhad-theme"); } catch (e) {} }
      else { root.dataset.theme = t; try { localStorage.setItem("dhad-theme", t); } catch (e) {} }
      dhadMode(); markTheme(); document.dispatchEvent(new Event("dhad:theme"));
    });
  }
  addEventListener("storage", function (e) { if (e.key === "dhad-theme") { var r = document.documentElement; if (e.newValue) r.dataset.theme = e.newValue; else delete r.dataset.theme; dhadMode(); markTheme(); } });

  /* ---------------- the seal ----------------
     spec "S,A,N,G,st": sources found, sources agreeing, agents needed, agents agreed,
     status (v verified, o differs, r one source, w waiting, q the Quran) */
  function seal(spec, size, big, extra) {
    var p = String(spec).split(","), S = +p[0], A = +p[1], N = +p[2], G = +p[3], st = p[4];
    var r1 = 44, r2 = 33, c = 50, svg = "";
    var arc = function (r, a0, a1) {
      var x0 = c + r * Math.sin(a0), y0 = c - r * Math.cos(a0), x1 = c + r * Math.sin(a1), y1 = c - r * Math.cos(a1);
      return "M" + x0.toFixed(2) + " " + y0.toFixed(2) + "A" + r + " " + r + " 0 " + (a1 - a0 > Math.PI ? 1 : 0) + " 1 " + x1.toFixed(2) + " " + y1.toFixed(2);
    };
    var ring = function (r, n, filled, colFill, colOther, w, dashedEmpty) {
      if (!n) return '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="var(--hair)" stroke-width="1.4" stroke-dasharray="2.5 3.2"/>';
      var gap = n > 1 ? 0.16 : 0, out = "", stp = 2 * Math.PI / Math.min(n, 12);
      n = Math.min(n, 12); filled = Math.min(filled, n);
      for (var i = 0; i < n; i++) {
        if (n === 1) { out += '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="' + colFill + '" stroke-width="' + w + '"/>'; break; }
        var col = i < filled ? colFill : colOther;
        out += '<path d="' + arc(r, i * stp + gap / 2, (i + 1) * stp - gap / 2) + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"' + (i >= filled && dashedEmpty ? ' stroke-dasharray="1.5 3"' : "") + "/>";
      }
      return out;
    };
    if (st === "q") {
      svg += '<circle cx="50" cy="50" r="44" fill="none" stroke="var(--lapis)" stroke-width="5"/><circle cx="50" cy="50" r="35" fill="none" stroke="var(--lapis)" stroke-width="1.2"/>';
      svg += '<use href="#star" x="31" y="31" width="38" height="38" style="color:var(--lapis)"/><circle cx="50" cy="50" r="7" fill="var(--leaf)"/>';
    } else {
      svg += ring(r1, S, A, st === "r" ? "var(--rubric)" : st === "w" ? "var(--ink-3)" : "var(--verd)", st === "w" ? "var(--hair)" : "var(--ochre)", big ? 4.2 : 6, false);
      svg += ring(r2, N, G, "var(--ink)", "var(--hair)", big ? 2.4 : 3.6, true);
      var col = st === "r" ? "var(--rubric)" : st === "o" ? "var(--ochre)" : st === "w" ? "var(--ink-3)" : "var(--ink)";
      svg += '<text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-size="' + (S > 9 ? 22 : 28) + '" fill="' + col + '">' + (S ? ar(S) : "—") + "</text>";
    }
    var label = st === "q" ? "النص المعتمد" : (S ? count(S, ["مصدر واحد", "مصدران", "مصادر", "مصدراً"]) + "، " : "لا مصدر بعد، ") + (N ? fmt(G) + " من " + fmt(N) + " وكلاء اتفقوا" : "لم يعمل عليه وكيل");
    return '<button type="button" class="seal" data-spec="' + spec + '"' + (extra || "") + ' aria-label="الختم: ' + label + '" title="' + label + '"><svg width="' + size + '" height="' + size + '" viewBox="0 0 100 100">' + svg + "</svg></button>";
  }
  function drawSeals(root) { $$("[data-seal]", root).forEach(function (el) { el.outerHTML = seal(el.dataset.seal, +el.dataset.sealSize || 48, el.hasAttribute("data-seal-big")); }); }

  /* ---------------- the drawer: what stands behind a seal. A page sets D.sealInfo(spec, button) to fill it. ---------------- */
  var drawer = $("#drawer"), scrim = $("#scrim");
  function openDrawer(title, sub, html, spec) {
    $("#dr-seal").innerHTML = spec ? seal(spec, 54) : "";
    $("#dr-t").textContent = title; $("#dr-s").textContent = sub || ""; $("#dr-b").innerHTML = html;
    drawer.classList.add("on"); scrim.classList.add("on"); drawer.setAttribute("aria-hidden", "false");
    $(".x", drawer).focus();
  }
  function closeAll() { drawer.classList.remove("on"); scrim.classList.remove("on"); drawer.setAttribute("aria-hidden", "true"); $("#palette").classList.remove("on"); sheet.hidden = true; moreBtn.setAttribute("aria-expanded", "false"); }
  function defaultInfo(spec) {
    var p = spec.split(","), S = +p[0], A = +p[1], N = +p[2], G = +p[3], st = p[4];
    var title = { v: "موثّق", o: "تختلف المصادر", r: "مصدر واحد", w: "لم يُفحص بعد", q: "النص المعتمد" }[st] || "دليل النص";
    var h = st === "q" ? '<p style="color:var(--ink-2)">نص القرآن الكريم من مشروع تنزيل، منقول كما هو حرفاً بحرف. لا يعمل وكيل على حرف منه ولا يُقارَن بغيره، فليس له حلقات.</p>' :
      '<dl class="kv"><dt>المصادر</dt><dd>' + (S ? count(S, ["مصدر واحد", "مصدران", "مصادر", "مصدراً"]) + (S > 1 ? "، يتفق منها " + fmt(A) : "") : "لم نجد له مصدراً ثانياً بعد") + "</dd>" +
      "<dt>الوكلاء</dt><dd>" + (N ? fmt(G) + " من " + fmt(N) + " اتفقوا" : "لم يعمل عليه وكيل بعد") + "</dd></dl>";
    return { title: title, sub: st === "q" ? "القرآن الكريم من مشروع تنزيل" : "", html: h + '<p class="hint" style="margin-top:18px"><a href="/quality.html">ما معنى الختم؟</a></p>' };
  }
  document.addEventListener("click", function (e) {
    var s = e.target.closest(".seal");
    if (s && s.dataset.spec && !s.closest("[data-no-drawer]")) {
      e.preventDefault();
      var info = (D.sealInfo && D.sealInfo(s.dataset.spec, s)) || defaultInfo(s.dataset.spec);
      openDrawer(info.title, info.sub, info.html, s.dataset.spec); return;
    }
    if (e.target.closest("[data-close]") || e.target === scrim) closeAll();
  });

  /* ---------------- toast and copy ---------------- */
  var tt;
  function toast(msg) { var t = $("#toast"); $("span", t).textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 1900); }
  function copy(text, msg) {
    var done = function () { toast(msg || "نُسخ"); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { window.prompt("انسخ", text); });
    else window.prompt("انسخ", text);
  }
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-copy]"); if (c) { e.preventDefault(); copy(c.dataset.copy, c.dataset.copyMsg); }
  });
  /* segmented controls: one pressed at a time (a page listens to "change" on the group) */
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".seg button"); if (!b || b.hasAttribute("data-own")) return;
    var g = b.closest(".seg");
    $$("button", g).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    g.dispatchEvent(new CustomEvent("seg", { detail: b }));
  });

  /* ---------------- the search palette: the catalog, verses and quotations, dictionary words ---------------- */
  var pal = $("#palette"), palQ = $("#pal-q"), palR = $("#pal-r"), palSel = 0, seq = 0, timer = null, catalog = null, found = { works: [], verses: [], entries: [] };
  var words = function (q) { return fold(q).split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/^(وال|بال|فال|ال)/, "") || w; }); };
  var loadCatalog = function () {
    if (!catalog) catalog = fetch("/data/catalog.json").then(function (r) { return r.json(); }).then(function (d) { return d.works || []; }).catch(function () { return []; });
    return catalog;
  };
  var KIND = { diwan: "ديوان", book: "كتاب", dictionary: "معجم", hadith: "كتاب حديث", scan: "مطبوع مصوّر", narrators: "تراجم", quran: "القرآن الكريم", proverbs: "أمثال" };
  function drawPal() {
    var q = palQ.value.trim(), html = "", n = 0;
    var it = function (href, t, s, mark) { var x = '<a class="it" role="option" href="' + href + '" aria-selected="' + (n === palSel) + '">' + (mark || '<span style="width:26px;flex:none"></span>') + '<span class="t">' + t + "</span><small>" + s + "</small></a>"; n++; return x; };
    if (!q) {
      html += '<div class="grp">ابدأ من</div>' + it("/quran.html", "القرآن الكريم", "") + it("/browse.html", "الدواوين", "") + it("/hadith.html", "الحديث", "") + it("/dictionaries.html", "المعاجم", "") + it("/library.html?k=scan", "المطبوعات المصوّرة", "");
    } else {
      if (found.verses.length) html += '<div class="grp">أبيات وآيات</div>' + found.verses.map(function (m) {
        var href = m.kind === "quran" ? "/quran.html?s=" + (+String(m.id).replace(/^quran\//, "").split(":")[0] || 1) : "/poem.html?id=" + encodeURIComponent(String(m.id).replace(/^poem\//, "meter/").replace(/#\d+$/, ""));
        return it(href, esc(m.display.length > 70 ? m.display.slice(0, 70) + "…" : m.display), esc(m.kind === "quran" ? "القرآن الكريم" : String(m.source).split("،")[0]), m.kind === "quran" ? seal("0,0,0,0,q", 26) : seal((m.sources || 1) + "," + (m.sources || 1) + ",0,0," + ((m.sources || 1) > 1 ? "v" : "r"), 26));
      }).join("");
      if (found.entries.length) html += '<div class="grp">في المعاجم</div>' + found.entries.map(function (e) { return it("/entry.html?id=" + encodeURIComponent(e.id), esc(e.root), esc(e.dictionary)); }).join("");
      if (found.works.length) html += '<div class="grp">في المكتبة</div>' + found.works.map(function (w) { return it(w.href, esc(w.title), esc((w.author || "") + (KIND[w.kind] ? "، " + KIND[w.kind] : ""))); }).join("");
      html += '<div class="grp">كل شيء</div>' + it("/search.html?q=" + encodeURIComponent(q), "كل النتائج عن «" + esc(q) + "»", "");
    }
    palR.innerHTML = html;
  }
  function updatePal() {
    var q = palQ.value.trim(), my = ++seq; palSel = 0; found.verses = []; found.entries = [];
    loadCatalog().then(function (all) {
      if (my !== seq) return;
      var ws = words(q);
      found.works = ws.length ? all.filter(function (w) { var h = fold(w.title + " " + w.author); return ws.every(function (x) { return h.indexOf(x) >= 0; }); }).slice(0, 5) : [];
      drawPal();
    });
    clearTimeout(timer);
    var n = fold(q).replace(/[^ء-ي\s]/g, " ").trim().split(/\s+/).filter(Boolean).length;
    if (!n) return;
    timer = setTimeout(function () {
      var url = n >= 3 ? "/api/verify?text=" + encodeURIComponent(q) : "/api/lookup?word=" + encodeURIComponent(q);
      fetch(url).then(function (r) { return r.json(); }).then(function (d) {
        if (my !== seq) return;
        if (n >= 3) found.verses = (d.matches || []).slice(0, 4); else found.entries = (d.entries || []).slice(0, 4);
        drawPal();
      }).catch(function () {});
    }, 380);
  }
  function openPalette(q) {
    if (path === "/search" && $("#q")) { $("#q").focus(); return; }
    pal.classList.add("on"); palQ.value = q || ""; found = { works: [], verses: [], entries: [] }; updatePal(); drawPal();
    setTimeout(function () { palQ.focus(); }, 10);
  }
  palQ.addEventListener("input", updatePal);
  palQ.addEventListener("keydown", function (e) {
    var its = $$(".it", palR);
    if (e.key === "ArrowDown") { palSel = Math.min(its.length - 1, palSel + 1); e.preventDefault(); its.forEach(function (x, i) { x.setAttribute("aria-selected", String(i === palSel)); }); if (its[palSel]) its[palSel].scrollIntoView({ block: "nearest" }); }
    if (e.key === "ArrowUp") { palSel = Math.max(0, palSel - 1); e.preventDefault(); its.forEach(function (x, i) { x.setAttribute("aria-selected", String(i === palSel)); }); if (its[palSel]) its[palSel].scrollIntoView({ block: "nearest" }); }
    if (e.key === "Enter") { e.preventDefault(); var q = palQ.value.trim(); if (its[palSel] && (palSel > 0 || !q || its.length === 1)) location.href = its[palSel].href; else if (q) location.href = "/search.html?q=" + encodeURIComponent(q); }
  });
  pal.addEventListener("click", function (e) { if (e.target === pal) closeAll(); });
  document.addEventListener("click", function (e) {
    var p = e.target.closest("[data-palette]"); if (p) { e.preventDefault(); openPalette(p.dataset.q || ""); }
  });
  document.addEventListener("keydown", function (e) {
    var a = document.activeElement || {}, typing = /INPUT|TEXTAREA|SELECT/.test(a.tagName || "") || a.isContentEditable;
    if (e.key === "Escape") { closeAll(); return; }
    if (!typing && (e.key === "/" || (e.key === "k" && (e.metaKey || e.ctrlKey)))) { e.preventDefault(); openPalette(); }
  });

  /* ---------------- reveal on scroll is not used: nothing on a page moves after it is drawn ---------------- */

  window.D = {
    $: $, $$: $$, ar: ar, fmt: fmt, esc: esc, nf: nf, count: count, ago: ago, fold: fold,
    seal: seal, drawSeals: drawSeals, openDrawer: openDrawer, closeAll: closeAll, toast: toast, copy: copy,
    sealInfo: null, path: path, door: door,
    qs: function (k) { return new URLSearchParams(location.search).get(k); },
    avatar: function (h, size) {
      var C = ["#1F3D6E", "#8A580C", "#2B6852", "#A3301C", "#5B3F6E", "#155E52"], s = String(h || ""), n = 0;
      for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 997;
      return '<span class="av" style="background:' + C[n % C.length] + (size ? ";width:" + size + "px;height:" + size + "px" : "") + '" aria-hidden="true">' + esc((s || "?")[0].toUpperCase()) +
        '<img src="https://github.com/' + encodeURIComponent(s) + '.png?size=80" alt="" loading="lazy" onerror="this.remove()"></span>';
    }
  };
})();
