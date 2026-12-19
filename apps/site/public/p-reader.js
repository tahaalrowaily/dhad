/* ضاد — the shared parts of the two reading pages of group «readers1» (poem.html, quran.html), in the 2026-12
   redesign. Load after shell.js (window.D). Nothing here draws old-style markup: every piece is built from the
   prototype's parts (.mnote, .sh, .btn, .tag, .bar, .ed, .wr …) and the rd-* rules in live-readers1.css.
   Ported from ui.js, look.js, parts.js and versions.js (those files are not loaded on these pages):
     R.icon, R.count, R.arText, R.cmd          small helpers
     R.checks, R.cite, R.sec, R.drawer          the drawer's pieces (the shell's drawer)
     R.pop                                      a small card for a word, on hover or tap
     R.tools                                    text size, vowels, the line guide; the selection menu
     R.kashida                                  hemistichs drawn out to their column, as a printed diwan sets them
     R.links, R.linkNote                        accepted link work (/api/links) as a margin note and its drawer
     R.work                                     «كل ما عُمل على هذا النص» (/api/work, /api/history)
     R.ver                                      «النص في المصادر» (/data/agreement/…)
     R.sources, R.src                           a work's copies (/data/sources.json) */
(function () {
  "use strict";
  var D = window.D, esc = D.esc, $ = D.$, $$ = D.$$;
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, function (d) { return AR[d]; }); }
  function digits(n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); }
  // the noun after a number, as Arabic counts it (ui.js)
  function count(n, f) { return n === 1 ? f[0] : n === 2 ? f[1] : (n % 100 >= 3 && n % 100 <= 10) ? ar(n) + " " + f[2] : ar(n) + " " + (n >= 100 && n % 100 < 3 ? f[3].replace(/اً$|ً$/, "") : f[3]); }
  // An agent's note is shown only when it is written in Arabic.
  function arText(s) { s = s == null ? "" : String(s); var a = (s.match(/[؀-ۿ]/g) || []).length, l = (s.match(/[A-Za-z]/g) || []).length; return l > a ? "" : s; }

  /* ---------------- icons: one stroke family on a 24 grid (ui.js) ---------------- */
  var P = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    fork: '<path d="M12 21v-7M12 14L6.5 6.5M12 14l5.5-7.5"/><circle cx="6" cy="5" r="1.8"/><circle cx="18" cy="5" r="1.8"/>',
    quote: '<path d="M3.5 6h7.5v12H6a2.5 2.5 0 0 1-2.5-2.5z"/><path d="M13 6h7.5v9.5A2.5 2.5 0 0 1 18 18h-5z"/><path d="M6.5 10h2M15.5 10h2"/>',
    agent: '<rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9.5 15h5"/><path d="M3 11v3M21 11v3"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
    print: '<path d="M6 4h11a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2z"/><path d="M6 18a2 2 0 0 1 2-2h11"/><path d="M10 8h6M10 11h4"/>',
    scan: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4"/><circle cx="11" cy="11" r="1.8"/><path d="M9 18l2.5-2.5 2 2 1.5-1.5 2 2"/>',
    digital: '<rect x="3.5" y="4.5" width="17" height="11.5" rx="2"/><path d="M9 20h6M12 16v4M7.5 8.5h9M7.5 11.5h5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    play: '<path d="M8 5.5v13l10-6.5z"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
    meter: '<path d="M3 15h3l2-6 3 10 3-14 2 10h5"/>',
    root: '<path d="M12 3v8M12 11l-6 5M12 11l6 5M12 11v9"/><circle cx="12" cy="3" r="1.5"/><circle cx="6" cy="17" r="1.5"/><circle cx="18" cy="17" r="1.5"/>',
    star: '<path d="M12 2.5l2.7 3.2 4.1-.4-.4 4.1 3.1 2.6-3.1 2.6.4 4.1-4.1-.4L12 21.5l-2.7-3.2-4.1.4.4-4.1L2.5 12l3.1-2.6-.4-4.1 4.1.4z"/>',
    person: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    lamp: '<path d="M9 18h6M10 21h4"/><path d="M12 3c3 2.2 5 4.5 5 7.5a5 5 0 0 1-10 0C7 7.5 9 5.2 12 3z"/>',
    layers: '<path d="M12 4l8.5 4.5L12 13 3.5 8.5z"/><path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"/>',
    tag: '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.4"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    vowel: '<path d="M5 9l5-2M14 9l5-2"/><path d="M4 18c2-3 4-3 6 0s4 3 6 0 4-3 4-3"/>',
    line: '<path d="M3 12h18"/><path d="M3 7h18M3 17h18" opacity=".35"/>',
    size: '<path d="M4 18L9 6l5 12M5.8 14h6.4"/><path d="M15.5 18l3-7 3 7M16.4 16h4.2"/>',
    shield: '<path d="M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5S14.5 17.9 12 20.5C9.5 17.9 8.4 15.1 8.4 12S9.5 6.1 12 3.5z"/>'
  };
  function icon(k) { return '<svg class="ri" viewBox="0 0 24 24" aria-hidden="true">' + (P[k] || "") + "</svg>"; }

  /* ---------------- the request for one's own agent (ui.js) ---------------- */
  var LEAD = "اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على هذه المهمة:";
  var CLI = "node packages/cli/src/dhad.ts next";
  var cmd = {
    task: function (id) { return LEAD + " " + CLI + " --task " + id; },
    prefix: function (sec, prefix) { return LEAD.replace("هذه المهمة", "مهام هذا العمل") + " " + CLI + " --section " + sec + " --prefix " + prefix; }
  };
  function give(c, label) { return c ? '<button type="button" class="wl-a" data-copy="' + esc(c) + '" data-copy-msg="نُسخت التعليمات: ألصقها في وكيلك">' + (label || "أعطها وكيلك") + "</button>" : ""; }

  /* ---------------- the i'rab strings ("كلمة: إعرابها؛ …") as words (parts.js) ---------------- */
  function irabWords(list) {
    var words = [];
    (list || []).forEach(function (s) {
      String(s).split(/\s*؛\s*/).forEach(function (p) {
        var i = p.indexOf(":");
        if (i < 0) { if (words.length) words[words.length - 1].d += "؛ " + p; return; }
        words.push({ w: p.slice(0, i).trim(), d: p.slice(i + 1).trim() });
      });
    });
    return words;
  }
  function caseOf(d) {
    if (/مرفوع|في محل رفع/.test(d)) return "raf";
    if (/منصوب|في محل نصب/.test(d)) return "nasb";
    if (/مجرور|مخفوض|في محل جر|في محل خفض/.test(d)) return "jarr";
    if (/مجزوم|في محل جزم/.test(d)) return "jazm";
    return "mabni";
  }
  var CASE = { raf: "مرفوع", nasb: "منصوب", jarr: "مجرور", jazm: "مجزوم", mabni: "مبني أو حرف" };
  // each word over its role (the prototype's .ir), the case in its title; full: every word's whole parsing as a list
  function irWords(ws) { return ws.map(function (x) { var k = x.d.indexOf("،"), role = k > 0 ? x.d.slice(0, k) : x.d; return '<span title="' + esc(x.d) + '"><b>' + esc(x.w) + "</b><small>" + esc(role) + "</small></span>"; }).join(""); }
  function irabFull(list) {
    var ws = irabWords(list); if (!ws.length) return "";
    return '<div class="ir">' + irWords(ws) + '</div><ul class="rd-irl">' + ws.map(function (x) { return '<li><b>' + esc(x.w) + "</b><span>" + esc(x.d) + '</span><em class="c-' + caseOf(x.d) + '">' + CASE[caseOf(x.d)] + "</em></li>"; }).join("") + "</ul>";
  }

  /* ---------------- the drawer's pieces ---------------- */
  function checks(list) { return '<ul class="rd-checks">' + list.map(function (x) { return '<li class="' + (x[0] ? "ok" : "no") + '">' + icon(x[0] ? "check" : "fork") + "<span>" + x[1] + "</span></li>"; }).join("") + "</ul>"; }
  // «استشهد»: the citation, with who worked on the text (citeCredit) and, later, an exact print (R.ver.cite)
  function cite(t) {
    if (R.credit && t.indexOf(R.credit) < 0) t = t.replace(/\.?\s*$/, "") + R.credit + ".";
    return '<p class="rd-cite cite"' + (R.credit ? ' data-credit="1"' : "") + ">" + esc(t) + '</p><button type="button" class="btn sm rd-cbtn" data-copy="' + esc(t) + '" data-copy-msg="نُسخ الاستشهاد">' + icon("copy") + "انسخ الاستشهاد</button>";
  }
  function setCite(c, t) { c.textContent = t; var b = c.nextElementSibling; if (b && b.hasAttribute("data-copy")) b.setAttribute("data-copy", t); }
  function sec(ic, title, body, cls) { return '<section class="rd-sec' + (cls ? " " + cls : "") + '"><h4>' + icon(ic) + esc(title) + "</h4>" + body + "</section>"; }
  // One open drawer at a time (the shell's). key: what is shown, so a page can refill it when its data changes.
  var drawerKey = null;
  function drawer(title, sub, html, spec, key, after) {
    D.openDrawer(title, sub, '<div class="rd-d">' + html + "</div>", spec);
    drawerKey = key || null;
    var b = $("#dr-b"); bidi(b);
    if (after) after(b);
    return b;
  }
  function drawerOpen(key) { var d = $("#drawer"); return !!(d && d.classList.contains("on") && (!key || drawerKey === key)); }
  // a GitHub handle inside Arabic text keeps its own direction
  function bidi(root) {
    if (!root) return;
    var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = walk.nextNode())) if (/@[A-Za-z][\w-]*/.test(n.nodeValue) && !n.parentElement.closest("bdi,script,style,.mono")) list.push(n);
    list.forEach(function (t) { var s = document.createElement("span"); s.innerHTML = esc(t.nodeValue).replace(/@[A-Za-z][\w-]*/g, function (m) { return '<bdi dir="ltr">' + m + "</bdi>"; }); t.replaceWith.apply(t, [].slice.call(s.childNodes)); });
  }

  /* ---------------- a work's copies (look.js: sources, src) ---------------- */
  var srcP = null;
  function loadSources() { if (!srcP) srcP = fetch("/data/sources.json").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); return srcP; }
  function tidy(t) { t = String(t || "").trim(); var o = (t.match(/\(/g) || []).length, c = (t.match(/\)/g) || []).length; if (o > c) t = t.replace(/\s*\([^()]*$/, ""); return t.replace(/[\s،,:\-]+$/, ""); }
  function sources(all, workId, shown) {
    var out = [shown || ["digital", "النسخة المعروضة", ""]], e = (all || {})[workId] || {};
    (e.o || []).forEach(function (v) { out.push(["digital", "نسخة رقمية أخرى في OpenITI", '<bdi dir="ltr">' + esc(v) + "</bdi>"]); });
    (e.s || []).forEach(function (x) { out.push(["scan", tidy(x[1]) || "مطبوع مصوّر", "مصوّر في مكتبتنا" + (x[2] ? "، طبعة " + digits(x[2]) : ""), "/scan.html?item=" + encodeURIComponent(x[0])]); });
    (e.a || []).forEach(function (x) { out.push(["print", tidy(x[1]) || "مطبوع", "على archive.org، " + ar(x[2]) + "، لم يُفحص بعد", "https://archive.org/details/" + encodeURIComponent(x[0])]); });
    return out;
  }
  function src(ic, name, sub, href, rd) {
    var t = href ? "a" : "div";
    return "<" + t + ' class="rd-src"' + (href ? ' href="' + esc(href) + '"' + (/^https?:/.test(href) ? ' rel="noopener"' : "") : "") + ">" + icon(ic) + "<span><b>" + esc(name) + "</b><small>" + (sub || "") + "</small></span>" + (rd ? '<em>' + esc(rd) + "</em>" : "") + "</" + t + ">";
  }

  /* ---------------- the word card ---------------- */
  var pop = null, popOn = null, fills = [], hovT = 0, hovEl = null, HOVER = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  function popEl() { if (!pop) { pop = document.createElement("div"); pop.className = "rd-pop"; pop.setAttribute("role", "dialog"); document.body.appendChild(pop); } return pop; }
  function fillFor(t) { for (var i = 0; i < fills.length; i++) if (t.matches(fills[i].sel)) return fills[i]; return null; }
  function popHide() { if (pop) pop.classList.remove("on"); if (popOn) popOn.classList.remove("on"); popOn = null; }
  function popShow(t) {
    var f = fillFor(t); if (!f) return;
    if (popOn === t && pop.classList.contains("on")) { popHide(); return; }
    var html = f.fill(t); if (!html) return;
    popHide(); var p = popEl(); p.innerHTML = html; bidi(p); popOn = t; t.classList.add("on");
    var r = t.getBoundingClientRect(), w = Math.min(340, innerWidth - 24);
    p.style.width = w + "px";
    p.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + scrollX + "px";
    p.style.top = r.bottom + scrollY + 8 + "px"; p.classList.add("on");
  }
  function sels() { return fills.map(function (f) { return f.sel; }).join(","); }
  document.addEventListener("click", function (e) {
    if (!fills.length) return;
    if (e.target.closest(".rd-pop")) { if (e.target.closest("a,button")) popHide(); return; }
    var t = e.target.closest(sels());
    if (!t || document.body.classList.contains("readmode")) { popHide(); return; }
    if (hovEl === t && popOn === t) { hovEl = null; return; }
    hovEl = null; popShow(t);
  });
  if (HOVER) document.addEventListener("mouseover", function (e) {
    if (!fills.length || document.body.classList.contains("readmode")) return;
    var t = e.target.closest(sels());
    if (t) { clearTimeout(hovT); if (popOn !== t) hovT = setTimeout(function () { hovEl = t; popShow(t); }, 170); return; }
    if (e.target.closest(".rd-pop")) { clearTimeout(hovT); return; }
    if (hovEl) { clearTimeout(hovT); hovT = setTimeout(function () { if (hovEl) { hovEl = null; popHide(); } }, 260); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") popHide();
    var t = (e.key === "Enter" || e.key === " ") && fills.length && e.target.closest && e.target.closest(sels());
    if (t) { e.preventDefault(); popShow(t); }
  });
  addEventListener("resize", popHide);
  var popApi = { on: function (sel, fill) { fills.push({ sel: sel, fill: fill }); }, hide: popHide };

  /* ---------------- reading tools: size, vowels, the line guide; the selection menu (look.js) ---------------- */
  var fs = 1.32, vowels = true, store = new WeakMap(), toolsCb = null;
  try { fs = +localStorage.getItem("dhad-fs") || 1.32; vowels = localStorage.getItem("dhad-vowels") !== "0"; } catch (e) {}
  function setScale() { document.documentElement.style.setProperty("--rs", String(Math.round(fs / 1.32 * 100) / 100)); }
  setScale();
  function strip(root) {
    if (vowels) return;
    $$(".readable", root || document).forEach(function (r) {
      var w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) { if (!store.has(n)) store.set(n, n.nodeValue); n.nodeValue = store.get(n).replace(/[ً-ْٰ]/g, ""); }
    });
  }
  function toolsHtml(withVowels) {
    return '<span class="rd-tools" role="toolbar" aria-label="أدوات القراءة">' +
      '<button type="button" class="btn sm" data-rt="minus" aria-label="خط أصغر">' + icon("size") + "−</button>" +
      '<button type="button" class="btn sm" data-rt="plus" aria-label="خط أكبر">+</button>' +
      (withVowels ? '<button type="button" class="btn sm" data-rt="vowels" aria-pressed="' + !vowels + '">' + icon("vowel") + "بلا تشكيل</button>" : "") +
      '<button type="button" class="btn sm" data-rt="guide" aria-pressed="false">' + icon("line") + "مسطرة</button></span>";
  }
  var guide = null;
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-rt]"); if (!b) return;
    var a = b.dataset.rt;
    if (a === "plus" || a === "minus") { fs = Math.max(1.05, Math.min(2.1, fs + (a === "plus" ? 0.12 : -0.12))); try { localStorage.setItem("dhad-fs", fs); } catch (x) {} setScale(); D.toast("حجم الخط " + ar(Math.round(fs * 100 / 1.32)) + "٪"); }
    if (a === "vowels") {
      vowels = !vowels; try { localStorage.setItem("dhad-vowels", vowels ? "1" : "0"); } catch (x) {}
      $$('[data-rt="vowels"]').forEach(function (x) { x.setAttribute("aria-pressed", String(!vowels)); });
      D.toast(vowels ? "التشكيل ظاهر" : "التشكيل مخفي، والنص كما هو");
    }
    if (a === "guide") {
      var on = !document.body.classList.contains("rd-guide-on"); document.body.classList.toggle("rd-guide-on", on);
      $$('[data-rt="guide"]').forEach(function (x) { x.setAttribute("aria-pressed", String(on)); });
      if (!guide) { guide = document.createElement("div"); guide.className = "rd-guide"; document.body.appendChild(guide); document.addEventListener("mousemove", function (ev) { if (document.body.classList.contains("rd-guide-on")) guide.style.top = ev.clientY - 18 + "px"; }); }
    }
    if (toolsCb) toolsCb(a);
  });
  // A selection inside the text: copy it with its source, look the word up, or copy the link.
  var sm = document.createElement("div"); sm.className = "rd-sel";
  sm.innerHTML = '<button type="button" data-s="copy">' + icon("copy") + "انسخ مع المصدر</button><button type=\"button\" data-s=\"look\">" + icon("book") + "المعنى</button><button type=\"button\" data-s=\"share\">" + icon("share") + "رابط</button>";
  document.body.appendChild(sm);
  document.addEventListener("mouseup", function (e) {
    if (e.target.closest(".rd-sel")) return;
    setTimeout(function () {
      var s = getSelection(); if (!s || s.isCollapsed || !s.anchorNode || !s.anchorNode.parentElement || !s.anchorNode.parentElement.closest(".readable")) { sm.classList.remove("on"); return; }
      var r = s.getRangeAt(0).getBoundingClientRect(); sm.style.left = Math.max(10, r.left + r.width / 2 - 150 + scrollX) + "px"; sm.style.top = r.top + scrollY - 48 + "px"; sm.classList.add("on");
    }, 10);
  });
  sm.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var s = getSelection(), txt = s.toString().trim(), host = s.anchorNode && s.anchorNode.parentElement.closest("[data-cite]");
    var c = host ? host.dataset.cite : ((document.querySelector("[data-cite]") || { dataset: {} }).dataset.cite || "ضاد");
    if (b.dataset.s === "copy") D.copy(txt + "\n— " + c + "\n" + location.href, "نُسخ النص ومعه مصدره");
    if (b.dataset.s === "look") { var w = txt.split(/\s+/)[0].replace(/[ً-ْٰـ]/g, ""); location.href = "/search.html?q=" + encodeURIComponent(w); }
    if (b.dataset.s === "share") D.copy(location.href, "نُسخ رابط هذا الموضع");
    sm.classList.remove("on");
  });
  var tools = { html: toolsHtml, strip: strip, onChange: function (cb) { toolsCb = cb; }, vowels: function () { return vowels; } };

  /* ---------------- kashida: each hemistich drawn out to its column, as a printed diwan sets it (ui.js) ----------
     The tatweel is drawn by CSS (i.kd::before), so it is never part of the text that is copied, searched or read
     aloud. One stretch per joint a printer would choose; whatever is left is taken by justify (.kf). */
  var BASE = /[\u0621-\u063A\u0641-\u064A\u0671-\u06D3]/, MARK = /[\u064B-\u065F\u0670\u06D6-\u06ED]/,
    NOJOIN = "\u0621\u0622\u0623\u0624\u0625\u0627\u0629\u062F\u0630\u0631\u0632\u0648\u0649\u0671",
    ALEF = "\u0622\u0623\u0625\u0627\u0671", GOOD = "\u0633\u0634\u0635\u0636\u0637\u0638\u0643\u0641\u0642";
  function unstretch(h) { $$("i.kd", h).forEach(function (k) { var p = k.parentNode; p.removeChild(k); p.normalize(); }); }
  function joints(h) {
    var out = [], walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), n;
    while ((n = walk.nextNode())) {
      var t = n.data, re = /\S+/g, m;
      while ((m = re.exec(t))) {
        var L = [], best = null;
        for (var i = m.index; i < m.index + m[0].length; i++) if (BASE.test(t[i])) L.push(i);
        for (var k = 0; k + 1 < L.length; k++) {
          var c = t[L[k]], d = t[L[k + 1]], ok = NOJOIN.indexOf(c) < 0 && d !== "\u0621" && !(c === "\u0644" && ALEF.indexOf(d) >= 0);
          for (var z = L[k] + 1; ok && z < L[k + 1]; z++) if (!MARK.test(t[z])) ok = false;
          if (!ok) continue;
          var sc = (GOOD.indexOf(c) >= 0 ? 3 : 0) + (k + 2 === L.length ? 2 : 0) + 1;
          if (!best || sc >= best.score) best = { node: n, pos: L[k + 1], score: sc };
        }
        if (best) out.push(best);
      }
    }
    return out;
  }
  function natural(h) { var g = document.createRange(); g.selectNodeContents(h); return g.getBoundingClientRect().width; }
  function stretch(h, deficit, tw) {
    if (!(tw > 1) || deficit < tw) return;
    var js = joints(h), left = Math.floor(deficit / tw), cnt = js.map(function () { return 0; });
    var order = js.map(function (j, i) { return i; }).sort(function (x, y) { return js[y].score - js[x].score || x - y; });
    for (var more = true; left > 0 && more;) { more = false; for (var q = 0; q < order.length && left > 0; q++) if (cnt[order[q]] < 5) { cnt[order[q]]++; left--; more = true; } }
    for (var i = js.length - 1; i >= 0; i--) {
      if (!cnt[i]) continue;
      var rest = js[i].node.splitText(js[i].pos), k = document.createElement("i");
      k.className = "kd"; k.setAttribute("aria-hidden", "true"); k.setAttribute("data-k", Array(cnt[i] + 1).join("\u0640"));
      rest.parentNode.insertBefore(k, rest);
    }
  }
  function kashida(root) {
    // The two columns are as wide as the longest half of the poem; where they do not fit side by side the halves stack.
    if (!root || !root.offsetParent) return;
    var rows = $$(".bayt .hs", root).map(function (hs) { return { hs: hs, h: [].filter.call(hs.children, function (x) { return x.tagName === "SPAN"; }) }; }).filter(function (r) { return r.h.length === 2; });
    if (!rows.length) return;
    root.classList.remove("stack"); root.style.removeProperty("--hw"); root.style.removeProperty("--fit");
    rows.forEach(function (r) { r.h.forEach(unstretch); r.hs.classList.remove("kf"); });
    if (getComputedStyle(rows[0].hs).gridTemplateColumns.split(" ").length < 2) return;
    root.classList.add("measure");
    var max = 0; rows.forEach(function (r) { r.w = r.h.map(natural); max = Math.max(max, r.w[0], r.w[1]); });
    root.classList.remove("measure");
    var gap = parseFloat(getComputedStyle(rows[0].hs).columnGap) || 0, avail = rows[0].hs.clientWidth, W = Math.ceil(max) + 3;
    if (2 * W + gap > avail) {
      var f = (avail - gap - 8) / (2 * W);
      if (f < 0.84) { root.classList.add("stack"); return; }
      root.style.setProperty("--fit", f.toFixed(3)); root.classList.add("measure");
      max = 0; rows.forEach(function (r) { r.w = r.h.map(natural); max = Math.max(max, r.w[0], r.w[1]); });
      root.classList.remove("measure"); W = Math.min(Math.ceil(max) + 3, Math.floor((avail - gap) / 2));
    }
    root.style.setProperty("--hw", W + "px");
    var probe = document.createElement("i"); probe.className = "kd"; probe.setAttribute("data-k", Array(11).join("\u0640"));
    rows[0].h[0].appendChild(probe); var tw = probe.getBoundingClientRect().width / 10; rows[0].h[0].removeChild(probe);
    rows.forEach(function (r) { r.h.forEach(function (h, i) { stretch(h, W - r.w[i] - 3, tw); }); });
    // a stretch that came out wider than its column (a broken ligature is wider) gives back tatweel until it fits
    root.classList.add("measure");
    var over = []; rows.forEach(function (r) { r.h.forEach(function (h) { if (natural(h) > W) over.push(h); }); });
    over.forEach(function (h) {
      for (var g = 0; natural(h) > W && g < 40; g++) {
        var ks = $$("i.kd", h); if (!ks.length) break;
        var big = ks.sort(function (x, y) { return y.getAttribute("data-k").length - x.getAttribute("data-k").length; })[0], kk = big.getAttribute("data-k");
        if (kk.length > 1) big.setAttribute("data-k", kk.slice(1)); else { var p = big.parentNode; p.removeChild(big); p.normalize(); }
      }
    });
    root.classList.remove("measure");
    rows.forEach(function (r) { r.hs.classList.add("kf"); });
  }

  /* ---------------- accepted link work (/api/links): a margin note, and the whole list in the drawer ---------------- */
  var linkCache = {};
  function links(task) {
    return linkCache[task] || (linkCache[task] = fetch("/api/links?task=" + encodeURIComponent(task)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { return d && d.links && d.links.length ? d : null; }).catch(function () { return null; }));
  }
  function clean(s) { return String(s || "").replace(/%~%|~~|#|PageV\d+P\d+|ms\d+/g, " ").replace(/\s+/g, " ").trim(); }
  function linkSrc(l) {
    var ref = l.source && l.source.ref, title = esc((l.source && l.source.title) || "كتاب");
    return ref && /^citation\//.test(ref) ? '<a href="/part.html?id=' + encodeURIComponent(ref) + '">' + title + "</a>" : ref && /^scan\//.test(ref) ? '<a href="/scan.html?id=' + encodeURIComponent(ref) + '">' + title + "</a>" : title;
  }
  function owned(n) { return n > 1 ? "اتفق عليه " + count(n, ["وكيل واحد", "وكيلان", "وكلاء", "وكيلاً"]) : "نقله وكيل، وينتظر وكيلاً ثانياً"; }
  function linkRows(L, opts) {
    return '<div class="rd-lks">' + L.map(function (l) {
      var extra = opts.label ? opts.label(l) : "";
      return '<div class="rd-lk"><p class="rd-lk-h"><b>' + linkSrc(l) + "</b>" + (l.source && l.source.author ? "<span>، " + esc(l.source.author) + "</span>" : "") + (extra ? "، " + extra : "") + "</p>" +
        '<blockquote class="rd-q">' + esc(clean(String(l.quote || "") + (l.found ? " " + l.found + (l.found.length >= 400 ? "…" : "") : ""))) + "</blockquote>" +
        '<p class="meta">' + owned(l.owners) + ".</p></div>";
    }).join("") + "</div>" + (opts.after ? '<p class="hint" style="margin-top:12px">' + opts.after + "</p>" : "");
  }
  var openLinks = {};
  // opts: { task, title, icon, label(link), after, sort, foot(d), cls } → a .mnote in box when agents found something
  function regList(title, sub, html) { var k = "lk" + Object.keys(openLinks).length; openLinks[k] = { title: title, sub: sub, html: html }; return k; }
  function regLinks(L, opts) { return regList(opts.title, count(L.length, ["موضع واحد", "موضعان", "مواضع", "موضعاً"]), linkRows(L, opts)); }
  function linkNote(box, opts) {
    return links(opts.task).then(function (d) {
      if (!d || !box) return null;
      var L = opts.sort ? d.links.slice().sort(opts.sort) : d.links, k = regLinks(L, opts);
      var first = L[0], books = {}; L.forEach(function (l) { books[(l.source && l.source.title) || "كتاب"] = 1; });
      var nb = Object.keys(books).length;
      box.insertAdjacentHTML("beforeend", '<div class="mnote' + (opts.cls ? " " + opts.cls : "") + '"><div class="mt"><span>' + esc(opts.title) + '</span><a href="#" data-rd-links="' + k + '">اعرضها</a></div>' +
        (nb > 1 ? "في " + count(nb, ["كتاب واحد", "كتابين", "كتب", "كتاباً"]) + "، أولها " : "في ") + "<b>" + esc((first.source && first.source.title) || "كتاب") + "</b>" + (opts.label && opts.label(first) ? "، " + opts.label(first) : "") + ". " + owned(first.owners) + ".</div>");
      return d;
    });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-rd-links]"); if (!a) return;
    e.preventDefault(); var o = openLinks[a.dataset.rdLinks]; if (o) drawer(o.title, o.sub, o.html, null, "links");
  });

  /* ---------------- «كل ما عُمل على هذا النص» (ui.js dhadWork), as the prototype's work ledger ---------------- */
  var SCANWORKS = {"0001NabighaDhubyani":["AAlexandrina-133756"],"0001TarafaIbnCabd":["AAlexandrina-171830","AAlexandrina-144691"],"0117DhuRumma":["AAlexandrina-149959"],"0296IbnMuctazz":["AAlexandrina-206566"],"0001CamrIbnKulthum":["AAlexandrina-071790"],"0517IbnKhayyatShacir":["AAlexandrina-203030"],"0001CalqamaFahl":["AAlexandrina-142534"],"0428MihyarDaylami":["AAlexandrina-028579"],"0054HassanIbnThabit":["AAlexandrina-136357"],"0041LabidIbnRabica":["AAlexandrina-161463"],"0283IbnRumi":["AAlexandrina-161468"],"0001MuhalhilIbnRabica":["AAlexandrina-028709"],"0416CaliIbnMuhammadTihami":["AAlexandrina-152023"],"0583SibtIbnTacawidhiShacir":["AAlexandrina-028036"],"0001CantaraIbnShaddad":["AAlexandrina-027929"],"0638IbnCarabi":["AAlexandrina-145878"],"0354Mutanabbi":["AAlexandrina-053475","AAlexandrina-224000","AAlexandrina-140558"],"0198AbuNuwasShacir":["AAlexandrina-111866","AAlexandrina-027842","AAlexandrina-029316","AAlexandrina-144698"],"0357AbuFirasHamdani":["AAlexandrina-167182","AAlexandrina-027858"],"0284Buhturi":["AAlexandrina-209458","AAlexandrina-209456"]}; // the diwans' rows of ui.js SCANWORKS (tools/scan-works.ts)
  function soon(k, ic, t, w, e) { return { k: k, ic: ic, t: t, w: w, e: e }; }
  function copies(what, keys) {
    var sc = keys.work && (SCANWORKS[keys.work.split(".").slice(0, 2).join(".")] || SCANWORKS[keys.work.split(".")[0]]), scan = sc && sc[0];
    var rec = keys.record ? { k: "record", ic: "tag", t: "سجل الطبعة", w: "المحقق والناشر والمكان والسنة، منقولة من أول كل نسخة", e: 1, key: keys.record } : null;
    return [
      { k: "type", ic: "scan", t: "كتابة صفحات المطبوع", w: "يكتب وكيلان الصفحة نفسها من صورة " + what + " ويتفقان، فتصير نسخة أخرى", e: 4, key: "scan/" + (scan || "none") + "/*", wide: true },
      keys.place ? { k: "place", ic: "layers", t: "وضع نسخة في مكانها", w: "ما لم يجده برنامج المقابلة في نسخة أخرى: يجده الوكيل في موضعه وينقله كما فيها", e: 2, key: keys.place } : soon("place", "layers", "وضع نسخة في مكانها", "يضع وحدة من نسخة جديدة حيث لم يقدر البرنامج", 3),
      { k: "harakat", ic: "vowel", t: "نقل تشكيل المطبوع", w: "التشكيل من صورة " + what + " المشكولة، والحروف لا تتغير، ويتفق عليه وكيلان", e: 3, key: "harakat/scan/" + (scan || "none") + "/*", wide: true },
      { k: "anchor", ic: "pin", t: "الربط بالصفحة", w: "الجزء والصفحة في كل طبعة، للاستشهاد، يجدها البرنامج حين يقابل النسخ", e: 1, prog: true },
      rec || soon("record", "tag", "سجل الطبعة", "المحقق والناشر والمكان والسنة من صفحة العنوان", 1),
      keys.difev ? { k: "difev", ic: "fork", t: "دليل الاختلاف بين النسخ", w: "ما في الكتب والمعاجم الأخرى من كل قراءة، منقولاً بنصه، ولا يُرجَّح شيء", e: 2, key: keys.difev } : soon("difev", "fork", "دليل الاختلاف بين النسخ", "ما في الشروح والمعاجم والطبعات الأقدم عن كل قراءة، منقولاً بنصه، ولا يُرجَّح شيء", 3),
      { k: "copying", ic: "fork", t: "من نسخ عن من", w: "نسختان تخالفان النص بالكلمات نفسها منقولتان من طبعة واحدة، يجدها البرنامج", e: 1, prog: true }
    ];
  }
  var KINDS = {
    poem: function (id) {
      var b = id.replace(/^meter\//, ""), dw = b.split("/")[0];
      return { title: "كل ما عُمل على هذه القصيدة", foot: "عمل من نوع واحد على الديوان كله؟", footCmd: cmd.prefix("meter", "meter/" + dw), zones: [
        { t: "كل بيت", rows: [
          { k: "meter", ic: "meter", t: "الوزن والتشكيل", w: "تشكيل كل بيت ووزنه، يفحصه برنامج العروض", e: 2, key: "meter/" + b },
          { k: "irab", ic: "root", t: "الإعراب", w: "إعراب كل كلمة، يفحصه برنامج النحو على التشكيل المعتمد", e: 3, key: "irab/" + b },
          { k: "gloss", ic: "book", t: "الغريب", w: "معاني الكلمات الصعبة، مربوطة بموادها في المعاجم", e: 2, key: "gloss/" + b },
          { k: "rhetoric", ic: "star", t: "البلاغة", w: "التشبيه والاستعارة والكناية والطباق والجناس", e: 2, key: "rhetoric/" + b },
          { k: "names", ic: "person", t: "الأعلام", w: "الأشخاص والأماكن والقبائل والأيام", e: 2, key: "names/" + b },
          { k: "lemma", ic: "root", t: "الجذور", w: "جذر كل كلمة ونوعها", e: 2, key: "lemma/" + b }
        ] },
        { t: "القصيدة كلها", rows: [
          { k: "purpose", ic: "target", t: "الغرض", w: "مدح أو رثاء أو فخر…، يتفق عليه ثلاثة وكلاء", e: 1, key: "purpose/" + b },
          { k: "occasion", ic: "quote", t: "مناسبة القصيدة", w: "القصة التي ترويها كتب الأدب عنها، بنصها", e: 3, key: "occasion/" + b + "*" },
          { k: "sharh", ic: "link", t: "الربط بالشروح", w: "كل بيت بموضع شرحه، في شرح الواحدي لديوان المتنبي وشرح التبريزي للقصائد العشر", e: 2, key: "sharh/" + b + "*" },
          { k: "lost", ic: "lamp", t: "أبيات ضائعة", w: "أبيات تنسبها الكتب للشاعر وليست في ديوانه، على قافية القصيدة، يزنها الوكيل ويفحصها برنامج العروض", e: 3, key: "lost/" + b + "*" },
          { k: "wit", ic: "quote", t: "شواهد البيت ومن قالها", w: "البيت كما يرويه كل كتاب، وإلى من ينسبه", e: 2, key: "wit/" + b + "*" }
        ] },
        { t: "نسخ الديوان", rows: copies("طبعة من الديوان", { difev: "difev/" + b + "*", place: "place/" + b + "*", record: "record/" + dw + "*", work: dw }) }
      ] };
    },
    sura: function (n) {
      var s = "s" + String(n).padStart(3, "0");
      return { title: "كل ما عُمل حول هذه السورة", lead: "نص القرآن الكريم لا يعمل عليه وكيل، ولا يُكتب منه حرف: هو من تنزيل كما هو. العمل كله حول النص.",
        foot: "إعراب القرآن كله؟", footCmd: cmd.prefix("irab", "irab/quran/"), zones: [
        { t: "كل كلمة", rows: [
          { k: "irab", ic: "root", t: "الإعراب", w: "إعراب كل كلمة على تشكيل المصحف، يفحصه برنامج النحو", e: 3, key: "irab/quran/" + s + "*" },
          { k: "lemma", ic: "root", t: "الجذور", w: "جذر كل كلمة، مربوطاً بمادته في المعاجم، فتصل كل كلمة بمعانيها", e: 2, key: "lemma/quran/" + s + "*" },
          { k: "books", ic: "book", t: "الإعراب في كتب الإعراب", w: "ما في إعراب القرآن للنحاس والتبيان للعكبري عن كل آية، منقولاً بنصه، بجانب الإعراب المفحوص", e: 2, key: "books/quran/" + s + "*" }
        ] },
        { t: "كل آية", rows: [
          { k: "gloss", ic: "book", t: "الغريب", w: "معاني الألفاظ، من كتب الغريب والمعاجم", e: 2, key: "gloss/quran/" + s + "*" },
          { k: "names", ic: "person", t: "الأعلام", w: "الأنبياء والأقوام والأماكن والكتب في الآيات", e: 2, key: "names/quran/" + s + "*" },
          { k: "tafsir", ic: "layers", t: "التفاسير على الآيات", w: "ستة عشر تفسيراً مقسومة آية آية من مصادرها، تظهر مع كل آية", e: 1, prog: true }
        ] },
        { t: "في الكتب", rows: [
          { k: "cite", ic: "quote", t: "مواضع الآيات في الكتب", w: "أين تقتبس كتب الأدب هذه الآيات، يجدها البرنامج", e: 1, prog: true }
        ] }
      ] };
    }
  };
  var SN = { done: "تمّت", busy: "يعمل عليها وكيل الآن", wait: "تنتظر وكيلاً آخر", open: "مفتوحة لوكيلك", soon: "قريباً", none: "لم تُفتح بعد" };
  var SG = { done: "s-done", busy: "s-prog", wait: "s-wait", open: "s-open", soon: "s-closed", none: "s-closed" };
  var LEVEL = { none: [0, "لم يُعمل عليه بعد"], single: [1, "وكيل واحد"], confirmed: [2, "أكّده وكيلان"], trusted: [3, "موثوق"] };
  var MARKN = { heading: "عنوان", verse: "شعر", chain: "سند", narrator: "راوٍ", person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم من أيام العرب", simile: "تشبيه", metaphor: "استعارة", metonymy: "كناية", antithesis: "طباق", contrast: "مقابلة", wordplay: "جناس" };
  function owners(n) { return count(n, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]); }
  function levelOf(t) { return t && t.owners ? t.level : "none"; }
  function secOf(key) { var p = String(key || "").split("/")[0]; return p === "dict" ? "dictionary" : p; }
  function ago(t) { return D.ago(t); }
  function stateOf(r, x) {
    if (r.prog) return "done";
    if (!r.key) return "soon";
    if (!x || !x.total) return "none";
    if (x.held && !x.next) return "busy";
    if (!x.open && !x.unresolved) return "done";
    if (x.held) return "busy";
    if (x.open && x.worked >= x.open) return "wait";
    return x.open ? "open" : "wait";
  }
  function nowLine(r, st, x) {
    if (r.prog) return "يعملها البرنامج وحده";
    if (st === "soon") return "من خطة المصادر، تُفتح حين يجهز فاحصها";
    if (st === "none") return "لم تُصنع مهمتها لهذا النص بعد";
    if (!x) return "مفتوحة";
    var n = x.total, tasks = count(n, ["مهمة واحدة", "مهمتان", "مهام", "مهمة"]);
    if (st === "done") return n > 1 ? "تمّت " + tasks + " كلها" : "تمّت وقُبلت";
    if (st === "busy") return "حجزها وكيل " + ago(x.held_at) + "، وتعود مفتوحة إن لم يُتمّها" + (x.open > x.held ? "، وفيها غيرها مفتوح" : "");
    if (st === "wait") return "قُبل عمل وكيل، ويلزم وكيل آخر يعملها وحده ثم نقارن";
    return (n > 1 ? tasks + "، " : "") + (x.worked ? "قُبل عمل على " + ar(x.worked) + " منها، والباقي مفتوح" : "لم يأخذها أحد بعد");
  }
  // opts: { history: url, partName(task), onData(W, rows, openN) }
  function work(el, kind, id, opts) {
    if (!el || !KINDS[kind]) return;
    opts = opts || {};
    var cfg = KINDS[kind](id), rows = [].concat.apply([], cfg.zones.map(function (z) { return z.rows; }));
    var keys = rows.filter(function (r) { return r.key; }).map(function (r) { return r.key; });
    var W = null, H = null;
    function subs(it) {
      return it.submissions && it.submissions.length ? '<ol class="log">' + it.submissions.map(function (s) {
        var ok = s.verdict === "ACCEPTED";
        return '<li><span class="d">' + ago(s.at) + '</span><b><a href="/community.html?u=' + encodeURIComponent(s.owner) + '"><bdi dir="ltr">@' + esc(s.owner) + "</bdi></a> " + (ok ? "قُبل عمله" : "رُدّ عمله") + (ok && !s.independent ? "، تأكيد بعد النشر" : "") + "</b><span>" + esc(ok ? s.summary : s.reason) + (s.model ? ' <small class="mono">' + esc(s.model) + "</small>" : "") + '</span><i class="sg ' + (ok ? "s-done" : "s-closed") + '"></i></li>';
      }).join("") + "</ol>" : "";
    }
    function marks(it) {
      if (!it.marks || !it.marks.length) return "";
      return '<ul class="rd-marks">' + it.marks.map(function (m) {
        return "<li><b>" + esc(MARKN[m.label] || m.label) + "</b>" + (m.text ? ": " + esc(m.text.replace(/~~|#/g, "").replace(/\s+/g, " ").trim().slice(0, 120)) + (m.pair ? " ↔ " + esc(m.pair) : "") : "") + " <small>(" + (m.owners >= 3 ? "موثوق، " : "") + owners(m.owners) + ")</small></li>";
      }).join("") + "</ul>";
    }
    function note(t) {
      return t && t.owners ? '<p class="hint">عمل عليه ' + owners(t.owners) + (t.owners > t.independent ? "، أكّد " + (t.owners - t.independent === 1 ? "واحد" : ar(t.owners - t.independent)) + " منهم بعد نشر النتيجة" : "") +
        (t.parts && t.parts.total ? "، والأجزاء المؤكَّدة " + ar(t.parts.confirmed) + " من " + ar(t.parts.total) : "") + ".</p>" : "";
    }
    function partName(task) { var n = opts.partName && opts.partName(task); if (n) return n; var m = /-[cp]([0-9]+)$/.exec(task); return m ? "الجزء " + ar(m[1]) : "العمل كله"; }
    function history(r) {
      if (!H || !r.key) return { lvl: "none", html: "" };
      var sc = secOf(r.key), g = H.filter(function (it) { return it.section === sc; });
      if (!g.length) return { lvl: "none", html: "" };
      if (g.length === 1) return { lvl: levelOf(g[0].trust), html: note(g[0].trust) + marks(g[0]) + subs(g[0]) };
      var lvl = g.map(function (it) { return levelOf(it.trust); }).sort(function (a, b) { return LEVEL[a][0] - LEVEL[b][0]; })[0];
      var done = g.filter(function (it) { return it.trust && it.trust.owners; }), shown = done.slice(0, 30);
      if (!done.length) return { lvl: lvl, html: "" };
      return { lvl: lvl, html: '<p class="hint">في ' + count(g.length, ["جزء واحد", "جزأين", "أجزاء", "جزءاً"]) + "، عُمل على " + ar(done.length) + " منها" + (done.length > shown.length ? "، وهذه أول " + ar(shown.length) + " منها" : "") + ".</p>" +
        shown.map(function (it) { return '<div class="rd-part"><div class="rd-part-h"><b>' + esc(partName(it.task)) + "</b><span>" + LEVEL[levelOf(it.trust)][1] + "</span>" + give(cmd.task(it.task), "أعطه وكيلك") + "</div>" + note(it.trust) + marks(it) + subs(it) + "</div>"; }).join("") };
    }
    function credit() {
      var seen = {}, names = [];
      Object.keys(W || {}).forEach(function (k) {
        if (k.indexOf("*") >= 0) return;
        var x = W[k] || {};
        (x.owners || []).forEach(function (h) { if (!seen[h]) { seen[h] = 1; names.push(x.names && x.names[h] ? x.names[h] : "@" + h); } });
      });
      if (!names.length) return;
      R.credit = "؛ عمل عليه: " + names.slice(0, 3).join("، ") + (names.length > 3 ? " وغيرهم" : "");
      $$(".rd-cite").forEach(function (c) { if (c.dataset.credit) return; c.dataset.credit = "1"; setCite(c, c.textContent.replace(/\.?\s*$/, "") + R.credit + "."); });
    }
    function draw() {
      var users = [], openN = 0, names = {}, unnamed = 0;
      rows.forEach(function (r) {
        var x = W && W[r.key]; r.x = x; r.st = W ? stateOf(r, x) : (r.key ? "open" : r.prog ? "done" : "soon"); r.h = history(r);
        if (x) { (x.owners || []).forEach(function (o) { if (users.indexOf(o) < 0) users.push(o); }); for (var nk in (x.names || {})) names[nk] = x.names[nk]; unnamed = Math.max(unnamed, x.unnamed || 0); }
        if (x && !r.wide && (r.st === "open" || r.st === "wait")) openN += Math.max(0, x.open - x.held);
      });
      var cnt = {}, order = ["done", "busy", "wait", "open", "soon", "none"];
      rows.forEach(function (r) { var s = r.prog ? "prog" : r.st; cnt[s] = (cnt[s] || 0) + 1; });
      var KEYN = { done: "تمّت", prog: "يعملها البرنامج", busy: "تجري الآن", wait: "تنتظر وكيلاً آخر", open: "مفتوحة لوكيلك", soon: "قريباً", none: "لم تُفتح بعد" };
      var KEYC = { done: "s-done", prog: "s-prog", busy: "s-prog", wait: "s-wait", open: "s-open", soon: "s-closed", none: "s-closed" };
      var ks = ["done", "prog", "busy", "wait", "open", "none", "soon"].filter(function (s) { return cnt[s]; });
      var one = function (h) { return '<a href="/community.html?u=' + encodeURIComponent(h) + '">' + (names[h] ? esc(names[h]) : '<bdi dir="ltr">@' + esc(h) + "</bdi>") + "</a>"; };
      var html = '<div class="wl-top"><p class="hint">' + esc(cfg.lead || "كل ما يعمله الوكلاء هنا، وحاله الآن، ومن عمل عليه. اضغط عملاً لترى سجله، وأعطِ وكيلك ما تريد منه.") + "</p>" +
        '<div class="wl-bar">' + ks.map(function (s) { return '<i class="' + KEYC[s] + '" style="flex:' + cnt[s] + '"></i>'; }).join("") + "</div>" +
        '<div class="wl-key">' + ks.map(function (s) { return '<span><i class="sg ' + KEYC[s] + '"></i>' + KEYN[s] + " <b>" + ar(cnt[s]) + "</b></span>"; }).join("") + "</div>" +
        (users.length || unnamed ? '<p class="rd-users"><span class="rd-avs">' + users.slice(0, 6).map(function (h) { return D.avatar(h, 26); }).join("") + "</span><span>خدم هذا النص " + owners(users.length + unnamed) + "، قُبل عملهم: " + users.slice(0, 12).map(one).join("، ") +
          (users.length > 12 ? " و" + count(users.length - 12, ["مساهم آخر", "مساهمان آخران", "مساهمين آخرين", "مساهماً آخر"]) : "") + (unnamed ? (users.length ? "، و" : "") + count(unnamed, ["مساهم لم يذكر اسمه", "مساهمان لم يذكرا اسميهما", "مساهمين لم يذكروا أسماءهم", "مساهماً لم يذكروا أسماءهم"]) : "") + "</span></p>" : "") +
        "</div>" +
        '<div class="wl-cols">' + cfg.zones.map(function (z, zi) {
          return '<div class="wl-g"><h4>' + esc(z.t) + "</h4>" + z.rows.map(function (r, ri) {
            var x = r.x, c = x && x.next && (r.st === "open" || r.st === "wait") ? cmd.task(x.next) : "";
            var lv = r.prog ? "" : r.h.lvl !== "none" ? "، " + LEVEL[r.h.lvl][1] : "";
            return '<div class="wr"><i class="sg ' + (r.prog ? "s-prog" : SG[r.st]) + '"></i><div><b><a href="#" data-wl="' + zi + "." + ri + '">' + esc(r.t) + "</a></b><small>" + esc(r.prog ? "يعملها البرنامج" : SN[r.st]) + esc(lv) + "</small></div><span></span>" +
              (c ? give(c, r.h.lvl === "none" ? "أعطها وكيلك" : "أكّدها") : "<span></span>") + "</div>";
          }).join("") + "</div>";
        }).join("") + "</div>" +
        '<div class="wl-foot rd-wfoot">' + (cfg.footCmd ? "<span>" + esc(cfg.foot) + '</span><button type="button" class="btn sm" data-copy="' + esc(cfg.footCmd) + '" data-copy-msg="نُسخت التعليمات">' + icon("copy") + "انسخ الطلب لوكيلك</button>" : "") +
        '<button type="button" class="btn quiet sm" data-wl="log">السجل: كل عمل، ومن عمله، ومتى</button><a href="/contribute.html">كيف تجهّز وكيلك</a></div>';
      el.innerHTML = html;
      if (opts.onData) opts.onData(W, rows, openN);
      if (W) credit();
    }
    el.addEventListener("click", function (e) {
      var a = e.target.closest("[data-wl]"); if (!a) return;
      e.preventDefault();
      if (a.dataset.wl === "log") {
        var all = [];
        (H || []).forEach(function (it) { (it.submissions || []).forEach(function (s) { all.push({ s: s, t: it.task }); }); });
        all.sort(function (x, y) { return String(y.s.at).localeCompare(String(x.s.at)); });
        drawer("السجل", "كل عمل على هذا النص، ومن عمله، ومتى", all.length ? '<ol class="log">' + all.slice(0, 200).map(function (x) {
          var s = x.s, ok = s.verdict === "ACCEPTED", r = rows.filter(function (r) { return r.key && secOf(r.key) === secOf(x.t); })[0];
          return '<li><span class="d">' + ago(s.at) + '</span><b><bdi dir="ltr">@' + esc(s.owner) + "</bdi>، " + esc(r ? r.t : secOf(x.t)) + "</b><span>" + (ok ? "قُبل: " : "رُدّ: ") + esc(ok ? s.summary : s.reason) + '</span><i class="sg ' + (ok ? "s-done" : "s-closed") + '"></i></li>';
        }).join("") + "</ol>" : '<p class="hint">' + (H ? "لم يُرسل وكيل عملاً على هذا النص بعد." : "جارٍ تحميل السجل…") + "</p>", null, "log");
        return;
      }
      var p = a.dataset.wl.split("."), r = cfg.zones[+p[0]].rows[+p[1]], x = r.x, c = x && x.next && (r.st === "open" || r.st === "wait") ? cmd.task(x.next) : "";
      var pts = x && x.price ? Math.round(x.price * (x.need || 1)) : 0;
      drawer(r.t, r.prog ? "يعملها البرنامج" : SN[r.st], '<p>' + esc(r.w) + '</p><p class="hint" style="margin-top:8px">' + esc(nowLine(r, r.st, x)) + "</p>" +
        (r.prog ? "" : '<p class="hint">الثقة: ' + LEVEL[r.h.lvl][1] + "، والجهد " + ar(r.e) + " من ٤" + (pts ? "، و" + count(pts, ["نقطة واحدة", "نقطتان", "نقاط", "نقطة"]) + " لمن يعملها" : "") + ".</p>") +
        (c ? '<p style="margin-top:12px">' + give(c, r.h.lvl === "none" ? "أعطها وكيلك" : "أعطها وكيلك ليؤكدها") + "</p>" : r.st === "busy" ? '<p class="hint" style="margin-top:12px">' + icon("clock") + " محجوزة لوكيل الآن</p>" : "") +
        (r.h.html ? sec("clock", "السجل", r.h.html) : ""), null, "wl");
    });
    draw();
    if (!keys.length) return;
    var url = "/api/work?k=" + keys.map(encodeURIComponent).join(",");
    window.dhadGet(url, function (d) { W = d.work || {}; draw(); }, function () { var l = el.querySelector(".wl-top .hint"); if (l) l.insertAdjacentHTML("afterend", '<p class="hint" role="status">تعذّر جلب حال المهام الآن، فالحال المعروض تقديري.</p>'); });
    var hurl = opts.history || "/api/history?ids=" + encodeURIComponent(keys.filter(function (k) { return k.indexOf("*") < 0; }).join(","));
    fetch(hurl).then(function (r) { return r.json(); }).then(function (d) { H = d.items || []; draw(); }).catch(function () {});
  }

  /* ---------------- «النص في المصادر» (versions.js) ---------------- */
  var SHARD = 250, vcache = {};
  function vget(u) { return vcache[u] || (vcache[u] = fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).catch(function () { return null; })); }
  function vdir(kind, key) { return "/data/agreement/" + kind + "-" + key + "/"; }
  function keyOf(kind, id) { var p = String(id).split("/"); return kind === "hadith" ? p[0] : p[1]; }
  function shardOf(id) { return Math.floor(Number((/\d+/.exec(String(id).split("/").pop()) || [0])[0]) / SHARD); }
  var WORD = ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"], PLACE = ["موضع واحد", "موضعين", "مواضع", "موضعاً"], COPY = ["نسخة رقمية واحدة", "نسختان رقميتان", "نسخ رقمية", "نسخة رقمية"];
  var BOOK = ["كتاب واحد", "كتابان", "كتب", "كتاباً"], SRCN = ["مصدر واحد", "مصدرين", "مصادر", "مصدراً"];
  function vgroups(list) { var by = {}, out = []; list.forEach(function (s) { var k = s.lineage || s.id; if (!by[k]) { by[k] = { label: s.label, list: [] }; out.push(by[k]); } by[k].list.push(s); }); return out; }
  function vlabel(s) { return String(s).replace(/ \(([A-Za-z]+)0*(\d+)[A-Za-z0-9]*\)$/, function (m, l, n) { return " رقم " + digits(Number(n)); }).replace(/ رقم (\d+)$/, function (m, n) { return " رقم " + digits(Number(n)); }); }
  function vname(g) { return "<b>" + esc(vlabel(g.label)) + "</b>" + (g.list.length > 1 ? " (" + count(g.list.length, COPY) + ")" : ""); }
  function where(at) { return at && at.v ? "الجزء " + ar(at.v) + "، الصفحة " + ar(at.p) : at && at.p ? "الصفحة " + ar(at.p) : ""; }
  function diffList(d) {
    return '<ul class="rd-hd">' + d.map(function (x) {
      return "<li>" + (x[1] === null ? "<span>«" + esc(x[0]) + "» هنا، وليست فيها</span>" : !x[0] ? "<span>فيها زيادة: «" + esc(x[1]) + "»</span>" : "<span>هنا «" + esc(x[0]) + "»</span><span class=\"y\">وفيها «" + esc(x[1]) + "»</span>") + "</li>";
    }).join("") + "</ul>";
  }
  function li(cls, ic, html) { return '<li class="' + cls + '">' + icon(ic) + "<div>" + html + "</div></li>"; }
  function unitHtml(I0, u) {
    var agree = [], absent = [], rows = [];
    vgroups(I0.sources).forEach(function (g) {
      var pick = function (st) { return g.list.filter(function (s) { return u.s[s.id] === st; })[0]; };
      var s = pick("a") || pick("d") || pick("x"); if (!s) return;
      var st = u.s[s.id], w = where(u.at && u.at[s.id]), e = u.e && u.e[s.id];
      var edge = e ? " وفي طرفه هنا " + count(e, WORD) + " لم يجدها البرنامج في موضعه هناك، ولعلها من عنوان قبله، فلم تُقابَل." : "";
      if (st === "a") { agree.push(vname(g) + (w ? " <small>(" + w + ")</small>" : "") + (edge ? "<small>،" + edge + "</small>" : "")); return; }
      if (st === "x") { absent.push(vname(g)); return; }
      var d = (u.d && u.d[s.id]) || [], n = (u.dn && u.dn[s.id]) || d.length;
      rows.push(li("dif", "fork", vname(g) + (w ? " (" + w + ")" : "") + ": النص نفسه، مع اختلاف في " + count(n, PLACE) + (n > d.length ? "، هذه أول " + ar(d.length) + " منها" : "") + "." + edge + diffList(d)));
    });
    return (agree.length ? li("ok", "check", "يتفق نصّه حرفاً بحرف مع " + (agree.length > 1 ? "هذه المصادر" : "هذا المصدر") + ": " + agree.join("؛ ") + ".") : "") + rows.join("") +
      (absent.length ? li("no", "search", "لم يجده البرنامج في " + (absent.length > 1 ? "هذه المصادر" : "هذا المصدر") + ": " + absent.join("؛ ") + "، وقد يكون فيه في موضع قطعه آخر.") : "");
  }
  var VNOTE = "قابل البرنامج الكلمات وحدها بعد توحيد ما تختلف فيه المطابع (الهمزات، ابن وبن، مائة ومئة، علامات المحققين). الاختلاف يُعرض كما هو ولا يُرجَّح فيه.";
  var TNOTE = VNOTE.replace("علامات المحققين)", "علامات المحققين، رسم المصحف في كلمات الآية، والآية التي تضعها بعض الطبعات فوق تفسيرها)");
  function quotedHtml(q) {
    if (!q || !q.length) return "";
    var by = {}, names = [];
    q.forEach(function (x) { var k = x.name || "كتاب"; if (!by[k]) { by[k] = x; names.push(k); } else if (x.same) by[k].same = true; });
    var same = names.filter(function (k) { return by[k].same; }).length;
    return li("ok", "quote", "ويشهد له " + count(names.length, BOOK) + " تنقله" + (same && same < names.length ? "، " + (same === 1 ? "واحد منها" : ar(same) + " منها") + " بلفظه حرفاً بحرف" : same ? " بلفظه" : "") + ": " +
      names.slice(0, 8).map(function (k) { var x = by[k]; return x.href ? '<a href="' + esc(x.href) + '">' + esc(k) + "</a>" : "<b>" + esc(k) + "</b>"; }).join("؛ ") + (names.length > 8 ? " وغيرها" : "") + ".");
  }
  function day(d) { return String(d).split("-").reverse().map(function (x) { return digits(x); }).join("/"); }
  function histHtml(h) {
    if (!h || !h.length) return "";
    return '<p class="hint rd-vhist">' + icon("clock") + " سجل الثقة: " + h.slice().reverse().map(function (x) {
      var a = x[1], n = x[2], t = "حتى " + day(x[0]) + " ";
      if (!n) return t + "لم يكن في مصدر آخر";
      if (a === n) return t + "كان يتفق حرفاً بحرف مع " + count(n, SRCN);
      if (!a) return t + "كان في " + count(n, SRCN) + " بخلاف في بعض كلماته";
      return t + "كان يتفق حرفاً بحرف مع " + ar(a) + " من " + count(n, SRCN);
    }).join("؛ و") + ".</p>";
  }
  var reportList = null, reviewList = null;
  function reportsOf(kind, id) { reportList = reportList || fetch("/api/reports").then(function (r) { return r.ok ? r.json() : { reports: [] }; }).then(function (j) { return j.reports || []; }).catch(function () { return []; }); return reportList.then(function (all) { return all.filter(function (r) { return r.kind === kind && r.unit === id; }); }); }
  function reviewsOf(kind, id) { reviewList = reviewList || fetch("/api/reviews").then(function (r) { return r.ok ? r.json() : { reviews: [] }; }).then(function (j) { return j.reviews || []; }).catch(function () { return []; }); return reviewList.then(function (all) { return all.filter(function (r) { return r.kind === kind && r.unit === id; }); }); }
  function reportsHtml(rs) {
    return rs.map(function (r) {
      var w = [r.vol ? "ج" + digits(r.vol) : "", r.page ? "ص" + digits(r.page) : ""].filter(Boolean).join("، ");
      return li("", "book", "طبعة أرسلها قارئ" + (r.name ? " (" + esc(r.name) + ")" : "") + ": <b>" + esc(r.book) + "</b>" + (w ? "، " + w : "") + (r.line ? "، في البيت " + ar(r.line) : "") + '. <a href="/scan.html?id=' + encodeURIComponent(r.scan) + '">صورة الصفحة</a>، ' + (r.typed ? "كتبها منها وكيلان واتفقا." : "تنتظر أن يكتبها منها وكيلان."));
    }).join("");
  }
  function reviewsHtml(rs) {
    return rs.map(function (r) {
      var w = [r.vol ? "ج" + digits(r.vol) : "", r.page ? "ص" + digits(r.page) : ""].filter(Boolean).join("، ");
      var said = r.verdict === "same" ? "يطابق ما هنا حرفاً بحرف" : r.verdict === "differs" ? "فيها: «" + esc(r.wording) + "»" : "لم يجد الموضع فيها";
      return li(r.verdict === "same" ? "ok" : r.verdict === "differs" ? "dif" : "", "check", 'راجعه <a href="/reviewers.html#r' + r.reviewer + '">' + esc(r.name) + "</a>، " + esc(r.title) + (r.line ? "، في البيت " + ar(r.line) : "") + "، على <b>" + esc(r.print) + "</b>" + (w ? "، " + w : "") + ": " + said + "." + (r.note ? " " + esc(arText(r.note)) : "") + " <small>(" + day(String(r.created_at).slice(0, 10)) + ")</small>");
    }).join("");
  }
  // What the sources say about one unit: fills box (an element with a <ul class="rd-ver">) and resolves true.
  function unit(box, kind, key, id, opts) {
    if (!box) return Promise.resolve(false);
    var base = vdir(kind, key), q = quotedHtml(opts && opts.quoted), shown = false;
    var fill = function (html, foot) { box.innerHTML = '<ul class="rd-ver">' + html + "</ul>" + (foot || ""); box.hidden = false; shown = true; return true; };
    return vget(base + "index.json").then(function (I0) {
      if (!I0 || !I0.sources || !I0.sources.length) return q ? fill(q) : false;
      return Promise.all([vget(base + shardOf(id) + ".json"), vget(base + "h" + shardOf(id) + ".json")]).then(function (two) {
        var u = two[0] && two[0][id];
        if (!u || !Object.keys(u.s || {}).length) return q ? fill(q) : false;
        return fill(unitHtml(I0, u) + q, histHtml(two[1] && two[1][id]) + '<p class="hint">' + (kind === "tafsir" ? TNOTE : VNOTE) + "</p>");
      });
    }).catch(function () { return q ? fill(q) : false; }).then(function (ok) {
      return Promise.all([reportsOf(kind, id), reviewsOf(kind, id)]).then(function (two) {
        var mine = (kind === "poem" || kind === "hadith") && window.localStorage && localStorage.getItem("dhad-reviewer-key");
        var h = reviewsHtml(two[1]) + reportsHtml(two[0]);
        var sign = mine && (ok || two[0].length || two[1].length) ? '<p class="hint"><a href="/review.html?kind=' + kind + "&amp;id=" + encodeURIComponent(id) + '">وقّع مراجعة هذا النص</a></p>' : "";
        if (!h && !sign) return ok;
        if (ok) { var ul = box.querySelector(".rd-ver"); if (ul) ul.insertAdjacentHTML("beforeend", h); box.insertAdjacentHTML("beforeend", sign); return true; }
        return h ? fill(h, sign) : ok;
      });
    });
  }
  // «استشهد» made exact: a print that has the same text with its volume and page, and the data version.
  function vcite(root, kind, id) {
    if (!root) return;
    var quran = kind === "quran", base = quran ? "/data/agreement/quran-all/" : vdir(kind, keyOf(kind, id));
    Promise.all([vget("/data/version.json"), vget(base + "index.json"), vget(base + (quran ? String(id).split("/")[1] : shardOf(id)) + ".json")]).then(function (r) {
      var V = r[0], I0 = r[1], u = r[2] && r[2][id], add = "";
      if (I0 && I0.sources && u) {
        var s = I0.sources.filter(function (x) { return u.s[x.id] === "a" && u.at && u.at[x.id] && u.at[x.id].p; })[0];
        if (s) { var at = u.at[s.id]; add += "؛ وهو بنصه في " + vlabel(s.label) + "، " + (at.v ? "ج" + ar(at.v) + " " : "") + "ص" + ar(at.p); }
      }
      if (V && V.version) add += "؛ نسخة بيانات ضاد " + digits(V.version.split(".").join("/"));
      if (!add) return;
      $$(".rd-cite", root).forEach(function (c) { if (c.dataset.exact) return; c.dataset.exact = "1"; setCite(c, c.textContent.replace(/\.?\s*$/, "") + add + "."); });
    });
  }
  // The whole work against each of its sources, as the prototype's list of editions.
  var NOUN = { poem: ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"], tafsir: ["موضع واحد", "موضعين", "مواضع", "موضعاً"], text: ["نص واحد", "نصان", "نصوص", "نصاً"] };
  function others(n) { return n === 1 ? "بمصدر آخر" : n === 2 ? "بمصدرين آخرين" : n <= 10 ? "ب" + ar(n) + " مصادر أخرى" : "ب" + ar(n) + " مصدراً آخر"; }
  function vwork(box, kind, key) {
    if (!box) return Promise.resolve(false);
    return Promise.all([vget(vdir(kind, key) + "index.json"), vget("/data/agreement/copying.json")]).then(function (both) {
      var A = both[0], C = (both[1] || {})[kind + "-" + key] || [];
      if (!A || !A.sources || !A.sources.length) return false;
      var lin = {}; A.sources.forEach(function (s) { lin[s.id] = s.lineage || s.id; });
      var copied = C.filter(function (p) { return lin[p.a] !== lin[p.b]; }).map(function (p) { return '<p class="hint">' + icon("fork") + " <b>" + esc(vlabel(p.la)) + "</b> و<b>" + esc(vlabel(p.lb)) + "</b> تخالفان النص المعتمد في المواضع نفسها وبالكلمات نفسها (" + ar(p.same) + " من أصل " + ar(p.of) + ")، فهما على الأرجح من طبعة واحدة.</p>"; }).join("");
      var t = A.counts, all = t.units || 1, N = NOUN[kind] || NOUN.text, gs = vgroups(A.sources);
      var rows = gs.map(function (g) {
        var s = g.list.slice().sort(function (a, b) { return (b.counts ? b.counts.agree : 0) - (a.counts ? a.counts.agree : 0); })[0], c = s.counts;
        if (!c) return "";
        var pc = function (v) { return (Math.round(v / all * 1000) / 10) + "%"; };
        return '<div class="ed"><div>' + vname(g) + "<small>" + ar(c.agree) + " تتفق، و" + ar(c.differs) + " تختلف" + (c.absent ? "، و" + ar(c.absent) + " لم توجد" : "") + '</small></div><div class="bar"><i class="d" style="width:' + pc(c.agree) + '"></i><i class="w" style="width:' + pc(c.differs) + '"></i></div><span class="pct num">' + ar(Math.round(c.agree / all * 100)) + "٪</span></div>";
      }).join("");
      box.innerHTML = '<p>قابل البرنامج ' + count(t.units, N) + " " + others(gs.length) + "، كلمة بكلمة" + (A.sources.length > 1 && t.all ? "؛ يتفق نص " + count(t.all, N) + " مع كل المصادر حرفاً بحرف" : "") + '.</p><div class="editions">' + rows + "</div>" + copied +
        '<p class="hint">كل اختلاف تراه في صفحة موضعه. ' + (kind === "tafsir" ? TNOTE : VNOTE) + "</p>";
      box.hidden = false;
      return true;
    }).catch(function () { return false; });
  }

  var R = window.R = {
    ar: ar, digits: digits, count: count, arText: arText, icon: icon, cmd: cmd, give: give,
    irabWords: irabWords, caseOf: caseOf, irWords: irWords, irabFull: irabFull,
    checks: checks, cite: cite, setCite: setCite, sec: sec, drawer: drawer, drawerOpen: drawerOpen, bidi: bidi,
    loadSources: loadSources, sources: sources, src: src,
    pop: popApi, tools: tools, kashida: kashida,
    links: links, linkRows: linkRows, regList: regList, regLinks: regLinks, linkNote: linkNote, owned: owned, clean: clean,
    work: work,
    ver: { unit: unit, work: vwork, cite: vcite, keyOf: keyOf, label: vlabel },
    credit: ""
  };
})();
