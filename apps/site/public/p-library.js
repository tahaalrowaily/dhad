/* ضاد — the library (docs/redesign/live/library.mjs).
   Two views in one page. The front: nine halls drawn from /data/halls.json (11 KB). The list: a hall, a search or a
   century, from /data/catalog.json, read only when it is needed or once the front is up.
   URL: ?h= hall, g= shelf, f= text|scan, c= century, e= era (old links), q= search, sort= src|time|name|size|need|done. */
(function () {
  "use strict";
  var $ = D.$, $$ = D.$$, esc = D.esc, fmt = D.fmt, ar = D.ar;
  function count(n, f) { return n === 1 ? f[0] : n === 2 ? f[1] : (n % 100 >= 3 && n % 100 <= 10) ? fmt(n) + " " + f[2] : fmt(n) + " " + (n >= 100 && n % 100 < 3 ? f[3].replace(/اً$|ً$/, "") : f[3]); }
  var UNITS = { poem: ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"], narration: ["رواية واحدة", "روايتان", "روايات", "رواية"], part: ["جزء واحد", "جزآن", "أجزاء", "جزءاً"], entry: ["مادة واحدة", "مادتان", "مواد", "مادة"],
    proverb: ["مثل واحد", "مثلان", "أمثال", "مثلاً"], narrator: ["ترجمة واحدة", "ترجمتان", "تراجم", "ترجمة"], page: ["صفحة واحدة", "صفحتان", "صفحات", "صفحة"], sura: ["سورة واحدة", "سورتان", "سور", "سورة"],
    work: ["عمل واحد", "عملان", "أعمال", "عملاً"], book: ["كتاب واحد", "كتابان", "كتب", "كتاباً"] };
  var ERAS = { j: [0, 40, "الجاهلية وصدر الإسلام"], u: [40, 132, "العصر الأموي"], a1: [132, 334, "العصر العباسي الأول"], a2: [334, 656, "العصر العباسي الثاني"], m: [656, 1213, "المماليك والعثمانيون"], n: [1213, 99999, "عصر النهضة"] };
  var SORTS = [["src", "الأوفر مصادر"], ["time", "الأقدم"], ["name", "الاسم"], ["size", "الأطول"], ["need", "الأحوج إلى مصدر"], ["done", "الأكثر إنجازاً"]];
  var FORMS = [["", "الكل"], ["text", "نصوص"], ["scan", "مصوّرة"]];
  var OTHER = { id: "other", name: "لم يُصنّف بعد", col: "ink-2", shelves: [{ id: "other" }], translated: [] };
  // Where the links of the old shelves lead now.
  var OLD = { quran: { h: "quran" }, hadith: { h: "hadith" }, diwan: { h: "poetry", f: "text" }, dictionary: { h: "language", g: "dictionary", f: "text" }, book: { f: "text" }, proverbs: { h: "adab", f: "text" }, narrators: { h: "hadith" }, scan: { f: "scan" } };

  var H = null, works = null, poems = {}, scansBy = {}, state = {}, shown = 60, STEP = 60;
  var root = $(".pg-library"), input = $("#q");
  function read() {
    var p = new URLSearchParams(location.search), k = OLD[p.get("k")] || {};
    state = { q: p.get("q") || "", h: p.get("h") || k.h || "", g: p.get("g") || k.g || "", f: p.get("f") || k.f || "", c: +p.get("c") || 0, e: ERAS[p.get("e")] ? p.get("e") : "", sort: p.get("sort") || "src" };
    if (state.c < 1 || state.c > 14) state.c = 0;
    if (!SORTS.some(function (s) { return s[0] === state.sort; })) state.sort = "src";
    input.value = state.q; shown = STEP;
  }
  function address() {
    var p = new URLSearchParams();
    ["h", "g", "f", "c", "e", "q"].forEach(function (k) { if (state[k]) p.set(k, state[k]); }); if (state.sort !== "src") p.set("sort", state.sort);
    return location.pathname + (p.toString() ? "?" + p : "");
  }
  var isFront = function () { return !state.h && !state.g && !state.f && !state.c && !state.e && !state.q; };
  var hallOf = function (id) { return id === "other" ? OTHER : H && H.halls.filter(function (x) { return x.id === id; })[0]; };
  function go(next, replace) {
    var was = isFront(); Object.assign(state, next); shown = STEP;
    try { history[replace ? "replaceState" : "pushState"](null, "", address()); } catch (e) {}
    var turn = was !== isFront() || (next.h !== undefined && !replace);
    if (turn && document.startViewTransition && !matchMedia("(prefers-reduced-motion:reduce)").matches) document.startViewTransition(function () { draw(); scrollTo({ top: 0, behavior: "instant" }); });
    else { draw(); if (turn) scrollTo({ top: 0, behavior: "instant" }); }
  }

  /* ---------------- the front ---------------- */
  var col = function (h) { return "var(--" + h.col + ")"; };
  var unsorted = function () { var u = $("#unsorted"); if (H.unsorted) { u.hidden = false; u.textContent = "لم يُصنّف بعد"; } };

  /* ---------------- finding ---------------- */
  function fold(s) { return D.fold(s).toLowerCase(); }
  function wordsOf(q) { return fold(q).split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/^(وال|بال|فال|ال)/, "") || w; }); }
  function matches(w, ws) { if (!ws.length) return true; var hay = w._f || (w._f = fold(w.title + " " + w.author + (w.catalog_title ? " " + w.catalog_title : ""))); return ws.every(function (x) { return hay.indexOf(x) >= 0; }); }
  function mark(s, ws) {
    if (!ws.length) return esc(s);
    var f = fold(s); if (f.length !== s.length) return esc(s); var on = [];
    ws.forEach(function (x) { for (var i = f.indexOf(x); i >= 0; i = f.indexOf(x, i + 1)) for (var k = i; k < i + x.length; k++) on[k] = true; });
    var out = "", open = false; for (var i = 0; i < s.length; i++) { if (!!on[i] !== open) { out += open ? "</mark>" : "<mark>"; open = !open; } out += esc(s[i]); } return out + (open ? "</mark>" : "");
  }
  function centOf(w) { return w.died == null || w.kind === "quran" ? 0 : Math.min(14, Math.max(1, Math.ceil(w.died / 100))); }
  var inHall = function (w, h) { return !h || h.shelves.some(function (s) { return s.id === w.genre; }); };
  var inForm = function (w) { return !state.f || (state.f === "scan") === (w.kind === "scan"); };
  var inTime = function (w) { if (state.c) return centOf(w) === state.c; var e = ERAS[state.e]; return !e || (w.died != null && w.kind !== "quran" && w.died > e[0] && w.died <= e[1]); };
  function pct(w) { var p = poems[w.id]; return p && p.poems ? p.done / p.poems : -1; }
  var first = function (w) { return w.kind === "quran" ? 3 : w.kind !== "book" && w.kind !== "scan" ? 1 : 0; };
  var ORDER = {
    src: function (a, b) { return (state.q ? 0 : first(b) - first(a)) || (b.src || 0) + (b.prints || 0) - (a.src || 0) - (a.prints || 0) || (a.died || 9999) - (b.died || 9999); },
    time: function (a, b) { return first(b) === 3 ? 1 : first(a) === 3 ? -1 : (a.died || 9999) - (b.died || 9999); },
    name: function (a, b) { return a.title.localeCompare(b.title, "ar"); },
    size: function (a, b) { var s = function (w) { return w.unit === "page" ? w.size : w.words ? w.words / 250 : w.lines ? w.lines / 15 : w.size / 4; }; return s(b) - s(a); },
    need: function (a, b) { return (a.src || 99) - (b.src || 99) || (a.died || 9999) - (b.died || 9999); },
    done: function (a, b) { return pct(b) - pct(a) || (b.lines || 0) - (a.lines || 0); },
  };

  /* ---------------- one work ---------------- */
  function died(w) { return w.kind === "quran" ? "" : w.died == null ? (w.printed ? "طُبع " + ar(w.printed) + " م" : "") : w.died <= 1 ? "جاهلي" : "ت " + ar(w.died) + " هـ"; }
  function specOf(w) { if (w.kind === "quran") return "0,0,0,0,q"; var n = w.src || 0, p = poems[w.id], g = p ? (p.done ? 2 : p.started ? 1 : 0) : 0; return n + "," + n + "," + (p ? 2 : 0) + "," + g + "," + (n === 1 ? "r" : n ? "" : "x"); }
  function row(w, ws) {
    var size = (w.volumes > 1 ? (w.volumes === 2 ? "مجلدان، " : fmt(w.volumes) + (w.volumes <= 10 ? " مجلدات، " : " مجلداً، ")) : "") + count(w.size, UNITS[w.unit] || UNITS.work);
    var who = [w.author ? mark(w.author, ws) : "", died(w)].filter(Boolean).join("، ");
    var np = Math.max(w.prints || 0, w.kind === "diwan" ? scansBy[w.author] || 0 : 0), p = poems[w.id], tags = "";
    if (w.kind === "scan") tags = '<span class="wt scan">مصوّر</span>';
    else if (np) tags = '<span class="wt" title="' + esc("له " + (np === 1 ? "مطبوع مصوّر" : np === 2 ? "مطبوعان مصوّران" : fmt(np) + " مطبوعات مصوّرة") + " في المكتبة") + '">' + (np === 1 ? "له مصوّر" : fmt(np) + " مصوّرة") + "</span>";
    if (w.src === 1) tags += '<span class="wt one">مصدر واحد</span>';
    var bar = p && p.done ? '<span class="bar" role="img" aria-label="تمّ ' + fmt(p.done) + " من " + fmt(p.poems) + '"><i class="d" style="width:' + Math.max(2, Math.round(100 * p.done / p.poems)) + '%"></i></span>' : "";
    return '<div class="work" data-href="' + esc(w.href) + '">' + D.seal(specOf(w), 40) + '<div class="wm"><a href="' + esc(w.href) + '">' + mark(w.title, ws) + "</a>" + (who ? "<small>" + who + "</small>" : "") + "</div>" +
      '<div class="wl"><div class="wts">' + tags + '</div><div class="wz">' + size + bar + "</div></div></div>";
  }

  /* ---------------- drawing ---------------- */
  var pressed = function (on) { return ' aria-pressed="' + !!on + '"'; };
  function bars(cents) {
    var max = Math.max.apply(null, cents.concat(1));
    $("#agebars").innerHTML = cents.map(function (n, i) {
      var c = i + 1, era = ERAS[state.e], on = state.c ? state.c === c : era ? c * 100 > era[0] && i * 100 < era[1] : true;
      return '<button type="button" data-c="' + c + '"' + pressed(state.c === c) + ' class="' + (on ? "" : "off") + '"' + (n ? "" : " disabled") + ' aria-label="القرن ' + ar(c) + " الهجري: " + count(n, UNITS.work) + '"><em>' + (n ? fmt(n) : "") + '</em><i style="--v:' + (n / max).toFixed(4) + '"></i><span>' + ar(c) + "</span></button>";
    }).join("");
    $("#age-sel").innerHTML = state.c || state.e ? '<button type="button" class="pick" data-c0>' + (state.c ? "القرن " + ar(state.c) : ERAS[state.e][2]) + '<svg width="12" height="12"><use href="#i-x"/></svg></button>' : "";
  }
  function crumb(h) {
    $("#crumb").innerHTML = isFront() ? "<span>المكتبة</span>" : '<a href="/library.html" data-front>المكتبة</a>';
    $("#lib-h").textContent = h ? h.name : state.q ? "نتائج البحث" : state.c ? "القرن " + ar(state.c) + " الهجري" : state.e ? ERAS[state.e][2] : state.f === "scan" ? "المطبوعات المصوّرة" : state.f === "text" ? "النصوص" : "المكتبة";
    document.title = ($("#lib-h").textContent === "المكتبة" ? "" : $("#lib-h").textContent + " | ") + "المكتبة | ضاد";
  }
  function draw() {
    if (!H) return;
    var f = isFront(), h = hallOf(state.h); if (state.h && !h) state.h = "";
    root.dataset.v = f ? "front" : "list"; root.style.setProperty("--c", h ? col(h) : "var(--lapis)");
    crumb(h);
    $("#halls").hidden = !f; $("#listing").hidden = f; $("#translated").hidden = !f || !H.foreign;
    $("#pin").innerHTML = ""; $("#shelves").hidden = true;
    if (f) { bars(H.cents); return; }
    if (!works) { bars(h && h.cents ? h.cents : H.cents); load(); return; }
    var ws = wordsOf(state.q), found = works.filter(function (w) { return matches(w, ws); });
    var here = found.filter(function (w) { return inHall(w, h); });
    // the shelves of the hall; with no hall chosen, the halls themselves
    var box = $("#shelves"), opts;
    if (h) opts = h.shelves.length > 1 ? h.shelves.map(function (s) { return [s.id, s.label, here.filter(function (w) { return w.genre === s.id && inTime(w) && inForm(w); }).length, state.g === s.id]; }) : [];
    else opts = H.halls.map(function (x) { return [x.id, x.name, here.filter(function (w) { return inHall(w, x) && inTime(w) && inForm(w); }).length, false]; }).filter(function (o) { return o[2]; });
    box.hidden = !opts.length;
    box.innerHTML = (h && opts.length ? '<button type="button" class="chip" data-g=""' + pressed(!state.g) + ">الكل</button>" : "") + opts.map(function (o) { return '<button type="button" class="chip" data-' + (h ? "g" : "in") + '="' + o[0] + '"' + pressed(o[3]) + ">" + esc(o[1]) + " <b>" + fmt(o[2]) + "</b></button>"; }).join("");
    if (state.g) here = here.filter(function (w) { return w.genre === state.g; });
    var cents = new Array(14).fill(0); here.forEach(function (w) { var c = centOf(w); if (c && inForm(w)) cents[c - 1]++; }); bars(cents);
    here = here.filter(inTime);
    var nText = here.filter(function (w) { return w.kind !== "scan"; }).length, nF = { "": here.length, text: nText, scan: here.length - nText };
    var nTr = h && H.foreign ? h.translated.reduce(function (n, s) { return n + (H.foreign[s] || 0); }, 0) : 0;
    $("#forms").innerHTML = FORMS.filter(function (x) { return nF[x[0]] || state.f === x[0]; }).map(function (x) { return '<button type="button" data-own data-f="' + x[0] + '"' + pressed(state.f === x[0]) + ">" + x[1] + (x[0] ? " <b>" + fmt(nF[x[0]]) + "</b>" : "") + "</button>"; }).join("") +
      (nTr ? '<a href="/translated.html?h=' + h.id + '">مترجمة <b>' + fmt(nTr) + "</b></a>" : "");
    var list = here.filter(inForm).sort(ORDER[state.sort]);
    var anyDone = list.some(function (w) { return poems[w.id]; });
    $("#sort").innerHTML = SORTS.filter(function (s) { return s[0] !== "done" || anyDone || state.sort === "done"; }).map(function (s) { return '<option value="' + s[0] + '"' + (state.sort === s[0] ? " selected" : "") + ">" + s[1] + "</option>"; }).join("");
    $("#lib-count").textContent = list.length ? count(list.length, UNITS.work) : "";
    if (h && h.id === "quran" && !state.q && !state.c && !state.e && state.f !== "scan") mushaf();
    var part = list.filter(function (w) { return w.kind !== "quran" || !$("#pin").innerHTML; }).slice(0, shown);
    $("#lib-rows").innerHTML = part.map(function (w) { return row(w, ws); }).join("") ||
      '<div class="empty"><b>لا شيء بهذا الاسم</b><p>' + (state.q ? '<a href="/search.html?q=' + encodeURIComponent(state.q) + '">ابحث عنه داخل النصوص والمعاجم</a>، أو ' : "") + '<a href="/sources.html">اقترح مصدراً</a></p></div>';
    var left = list.length - part.length;
    $("#list-more").innerHTML = left > 0 && list.length > shown ? '<button type="button" class="btn showmore" id="more">المزيد <b>' + fmt(list.length - shown) + "</b></button>" : state.q && list.length ? '<a class="showmore inside" href="/search.html?q=' + encodeURIComponent(state.q) + '">ابحث عن «' + esc(state.q) + "» داخل النصوص</a>" : "";
  }
  // The Quran stands first in its hall: every sura a line of its length.
  var suras = null;
  function mushaf() {
    var put = function () { $("#pin").innerHTML = '<a class="mushaf" href="/quran.html"><b>القرآن الكريم</b><span class="sbars" aria-hidden="true">' + (suras || []).map(function (x) { return '<i style="height:' + x + '%"></i>'; }).join("") + '</span><span class="btn">افتح المصحف</span></a>'; };
    put(); if (suras) return;
    fetch("/data/suras.json").then(function (r) { return r.json(); }).then(function (su) { var mx = Math.max.apply(null, su.map(function (x) { return x.verses; })); suras = su.map(function (x) { return Math.round(Math.sqrt(x.verses / mx) * 100); }); if ($("#pin .mushaf")) put(); }).catch(function () { suras = []; });
  }

  /* ---------------- what the reader presses ---------------- */
  root.addEventListener("click", function (e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    var b = e.target.closest("a[data-h],a[data-front],button,.work"); if (!b) return;
    if (b.matches("a[data-h]")) { e.preventDefault(); go({ h: b.dataset.h, g: "", f: "", c: 0, e: "", q: "" }); input.value = ""; return; }
    if (b.matches("a[data-front]")) { e.preventDefault(); input.value = ""; go({ h: "", g: "", f: "", c: 0, e: "", q: "", sort: "src" }); return; }
    if (b.matches("[data-in]")) return go({ h: b.dataset.in, g: "" });
    if (b.matches("[data-g]")) return go({ g: b.dataset.g }, true);
    if (b.matches("[data-f]")) return go({ f: b.dataset.f }, true);
    if (b.matches("[data-c]")) { var c = +b.dataset.c; return go({ c: state.c === c ? 0 : c, e: "" }, !isFront()); }
    if (b.matches("[data-c0]")) return go({ c: 0, e: "" }, true);
    if (b.id === "more") { shown += STEP * 2; draw(); return; }
    if (b.matches(".work") && !e.target.closest("a,.seal,button")) location.href = b.dataset.href;
  });
  $("#sort").addEventListener("change", function () { go({ sort: this.value }, true); });
  var t = null;
  input.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { go({ q: input.value.trim() }, !isFront()); }, 140); });
  addEventListener("popstate", function () { read(); draw(); });
  addEventListener("keydown", function (e) {
    if (e.key !== "/" || e.ctrlKey || e.metaKey) return;
    var a = document.activeElement || {}; if (/INPUT|TEXTAREA|SELECT/.test(a.tagName || "") || a.isContentEditable) return;
    e.preventDefault(); e.stopPropagation(); input.focus();
  }, true);

  /* ---------------- the data ---------------- */
  var loading = false, printed = null;
  function load() {
    if (loading || works) return; loading = true;
    Promise.all([fetch("/data/catalog.json").then(function (r) { if (!r.ok) throw r.status; return r.json(); }), LK.load()]).then(function (res) {
      works = res[0].works || [];
      works.forEach(function (w) { if (w.src || w.kind === "scan" || w.kind === "quran") return; var e = res[1][String(w.id).replace("citation/", "")]; if (e) w.src = 1 + (e.o || []).length + (e.s || []).length; });
      works.forEach(function (w) { if (w.kind === "scan" && w.author) scansBy[w.author] = (scansBy[w.author] || 0) + 1; });
      titles(); if (!isFront()) draw();
    }).catch(function (e) { loading = false; if (!isFront()) { $("#lib-rows").innerHTML = ""; dhadError($("#lib-rows"), "تعذّر تحميل الفهرس", load, e); } });
    fetch("/api/poems").then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) { (d.collections || []).forEach(function (c) { poems[c.id] = c; }); if (works && !isFront()) draw(); }).catch(function () {});
    // Books catalogued in Latin letters take the title two agents copied from the title page.
    fetch("/api/scan-titles").then(function (r) { return r.ok ? r.json() : {}; }).then(function (m) { printed = m || {}; if (titles() && !isFront()) draw(); }).catch(function () {});
  }
  function titles() { if (!printed || !works) return false; var n = 0; works.forEach(function (w) { var x = w.kind === "scan" && printed[w.id]; if (x && w.title !== x) { w.catalog_title = w.title; w.title = x; w._f = null; n++; } }); return n > 0; }
  D.sealInfo = function (spec, b) {
    var t = b.closest(".work"), w = t && works.filter(function (x) { return x.href === t.dataset.href; })[0]; if (!w || w.kind === "quran") return null;
    if (!w.src) return LK.info(spec, { title: w.title, sub: w.kind === "scan" ? "مطبوع مصوّر" : "", checks: [[0, w.kind === "scan" ? "يقرأ الوكلاء صفحاته من الصورة ويكتبونها كما طُبعت" : "لم يُبحث له عن مصادر أخرى بعد"]] });
    var p = poems[w.id];
    return LK.info(spec, { title: w.title, list: LK.sources(w.id, w.title), checks: p ? [[p.done > 0, p.done ? "تمّ " + fmt(p.done) + " من " + count(p.poems, UNITS.poem) + " باتفاق وكيلين" : "لم تتم منه قصيدة بعد"]] : [] });
  };
  function start() {
    dhadHalls($("#halls"), $("#translated")).then(function (j) {
      H = j; unsorted(); draw();
      // the rest of the books are read while the reader looks at the halls
      if (isFront()) (window.requestIdleCallback || setTimeout)(function () { setTimeout(load, 900); });
      H.foreignReady.then(function () { if (H.foreign) draw(); });
    }).catch(function (e) { $("#halls").innerHTML = ""; dhadError($("#halls"), "تعذّر فتح المكتبة", start, e); });
  }
  read(); start();
})();
