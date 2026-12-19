/* ضاد — the diwans (docs/redesign, screen s-work). ?c=<collection> is one diwan: its facts, its meters and rhyme
   letters (both filter the poems), its copies, its poems, and the work done on it. With no ?c=, the list of diwans. */
(function () {
  "use strict";
  var $ = D.$, $$ = D.$$, esc = D.esc, fmt = D.fmt, ar = D.ar, count = LK.count;
  var POEM = ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"], LINE = ["بيت واحد", "بيتان", "أبيات", "بيتاً"], DIW = ["ديوان واحد", "ديوانان", "دواوين", "ديواناً"];
  function norm(s) { return D.fold(String(s || "").replace(/[\u06D6-\u06ED]/g, "")).replace(/\s+/g, " ").trim(); }
  var few = function (n, a, b) { return n % 100 >= 3 && n % 100 <= 10 ? a : b; };
  var cat = {}, catP = fetch("/data/catalog.json").then(function (r) { return r.ok ? r.json() : { works: [] }; }).then(function (d) { (d.works || []).forEach(function (w) { if (w.kind === "diwan") cat[w.id] = w; }); }).catch(function () {});
  var want = D.qs("c");
  function yr(c) { var w = cat[c.id]; return w && w.died != null ? w.died : c.id; }
  function spec(c) { var n = (cat[c.id] || {}).src || 1; return n + "," + n + ",2," + (c.done ? 2 : c.started ? 1 : 0) + "," + (n === 1 ? "r" : c.done ? "v" : "w"); }

  /* ================= every diwan ================= */
  function listView() {
    $("#v-list").hidden = false;
    var cols = [], sort = "time", sf = $("#sf"), tb = $("#l-rows");
    function row(c) {
      var pc = c.poems ? Math.round(100 * c.done / c.poems) : 0, href = "/browse.html?c=" + encodeURIComponent(c.id), n = (cat[c.id] || {}).src;
      return '<tr data-href="' + esc(href) + '" data-id="' + esc(c.id) + '"><td class="s">' + D.seal(spec(c), 40) + '</td><td><div class="ti"><a href="' + esc(href) + '">' + esc(c.title || "ديوان " + c.poet) + '</a></div><div class="au">' + esc(c.poet) + (LK.died(yr(c)) ? "، <span>" + LK.died(yr(c)) + "</span>" : "") + "</div>" +
        (n === 1 ? '<div class="nt"><span class="one">له مصدر واحد، ينتظر من يجد له ثانياً</span></div>' : "") + '</td><td class="hide-s"><span class="meta">' + LK.era(yr(c)) + '</span></td><td class="c-num hide-s">' + count(c.poems, POEM) + "، " + count(c.lines, LINE) + '</td><td class="mini hide-s"><div class="bar"><i class="d" style="width:' + pc + '%"></i></div><small>' + (c.done ? (c.done >= c.poems ? "اكتمل" : "تمّ " + fmt(c.done) + " من " + fmt(c.poems)) : c.started ? "بدأ العمل عليه" : "لم يبدأ") + "</small></td></tr>";
    }
    function draw() {
      var ws = norm(sf.value).split(" ").filter(Boolean), l = cols.filter(function (c) { var h = norm((c.poet || "") + " " + (c.title || "")); return ws.every(function (w) { return h.indexOf(w) >= 0; }); });
      if (sort === "name") l.sort(function (a, b) { return (a.poet || a.title).localeCompare(b.poet || b.title, "ar"); });
      if (sort === "size") l.sort(function (a, b) { return b.lines - a.lines; });
      if (sort === "done") l.sort(function (a, b) { return b.done / (b.poems || 1) - a.done / (a.poems || 1) || b.done - a.done || (b.started ? 1 : 0) - (a.started ? 1 : 0); });
      var last = "", html = "";
      l.forEach(function (c) { if (sort === "time") { var e = LK.era(yr(c)); if (e !== last) { last = e; html += '<tr class="grp"><td colspan="5"><div><h3>' + e + '</h3><span class="meta">' + fmt(l.filter(function (x) { return LK.era(yr(x)) === e; }).length) + "</span></div></td></tr>"; } } html += row(c); });
      tb.innerHTML = html || '<tr><td colspan="5"><div class="empty"><b>لا شاعر بهذا الاسم</b><p>جرّب كلمة أقصر، أو <a href="/sources.html">اقترح ديواناً</a>.</p></div></td></tr>';
      $("#l-count").textContent = l.length ? count(l.length, DIW) : "";
    }
    sf.addEventListener("input", draw);
    $("#l-sort").addEventListener("click", function (e) { var b = e.target.closest("[data-v]"); if (!b) return; sort = b.dataset.v; $$("button", this).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); draw(); });
    tb.addEventListener("click", function (e) { var t = e.target.closest("tr[data-href]"); if (t && !e.target.closest("a,button")) location.href = t.dataset.href; });
    D.sealInfo = function (s, b) { var t = b.closest("tr[data-id]"), c = t && cols.filter(function (x) { return x.id === t.dataset.id; })[0]; return c ? info(s, c) : null; };
    function go() {
      fetch("/api/poems").then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
        return catP.then(function () {
          cols = (d.collections || []).map(function (c, i) { return [LK.year(yr(c)), i, c]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; }); draw(); LK.load();
          var p = 0, n = 0; cols.forEach(function (c) { p += c.poems; n += c.lines; });
          $("#l-lede").textContent = count(cols.length, DIW) + " من الجاهلية إلى عصر النهضة، فيها " + count(p, POEM) + " و" + count(n, LINE) + "، كل قصيدة كما في مصدرها.";
        });
      }).catch(function (e) { tb.innerHTML = '<tr><td colspan="5"></td></tr>'; dhadError($("td", tb), "تعذّر تحميل الدواوين", go, e); });
    }
    go();
  }
  function info(s, c) {
    var title = c.title || "ديوان " + c.poet;
    return LK.info(s, { title: title, list: LK.sources(c.id, title),
      checks: [[c.done > 0, c.done ? "تمّ " + fmt(c.done) + " من " + count(c.poems, POEM) + " باتفاق وكيلين" : c.started ? "بدأ العمل عليه، ولم تتمّ قصيدة بعد" : "لم تتمّ قصيدة بعد"]],
      cite: c.poet + "، " + title + "، في ضاد: dhadproject.org/browse.html?c=" + c.id });
  }

  /* ================= one diwan ================= */
  var ORDER = "ءابتثجحخدذرزسشصضطظعغفقكلمنهوي".split("");
  var NAME = { "ء": "الهمزة", "ا": "الألف", "ب": "الباء", "ت": "التاء", "ث": "الثاء", "ج": "الجيم", "ح": "الحاء", "خ": "الخاء", "د": "الدال", "ذ": "الذال", "ر": "الراء", "ز": "الزاي", "س": "السين", "ش": "الشين", "ص": "الصاد", "ض": "الضاد", "ط": "الطاء", "ظ": "الظاء", "ع": "العين", "غ": "الغين", "ف": "الفاء", "ق": "القاف", "ك": "الكاف", "ل": "اللام", "م": "الميم", "ن": "النون", "ه": "الهاء", "و": "الواو", "ي": "الياء" };
  function letterOf(r) { r = r || ""; if ("أإآؤئ".indexOf(r) >= 0) return "ء"; if (r === "ة") return "ه"; if (r === "ى") return "ي"; return ORDER.indexOf(r) >= 0 ? r : "ا"; }
  var BAHR = ["طويل", "مديد", "بسيط", "وافر", "كامل", "هزج", "رجز", "رمل", "سريع", "منسرح", "خفيف", "مضارع", "مقتضب", "مجتث", "متقارب", "متدارك"];
  var NONE = "لم يُعرف بعد", REST = "غيرها";
  // The meter the agents and the program agreed on, else the one the edition names.
  function meterOf(p) { if (p.meter_ar) return p.meter_ar; var h = String(p.hint || ""); for (var i = 0; i < BAHR.length; i++) if (h.indexOf(BAHR[i]) >= 0) return "ال" + BAHR[i]; return NONE; }
  var COL = ["var(--ink)", "var(--rubric)", "var(--lapis)", "var(--verd)", "var(--ochre)", "var(--ink-2)"];
  function workView(id) {
    $("#v-work").hidden = false;
    var all = [], status = "all", letter = "", meter = "", top = [], cur = null, n = 1, q = $("#q"), list = $("#poems"), upto = 120;
    var base = function (skip) { // the poems the choices leave, leaving one of them out to count its options
      var k = norm(q.value);
      return all.filter(function (p) {
        return (status === "all" || (status === "done" ? p.status === "done" : p.status !== "done")) && (!k || norm(p.opening).indexOf(k) >= 0) &&
          (skip === "letter" || !letter || letterOf(p.rhyme) === letter) && (skip === "meter" || !meter || (meter === REST ? top.indexOf(meterOf(p)) < 0 : meterOf(p) === meter));
      });
    };
    function charts() {
      var by = {}; base("meter").forEach(function (p) { var m = meterOf(p); if (top.indexOf(m) < 0) m = REST; by[m] = (by[m] || 0) + 1; });
      var t = 0; for (var k in by) t += by[k];
      var L = top.concat([REST]).filter(function (m) { return by[m]; }), colOf = function (m) { return m === NONE ? "var(--hair)" : m === REST ? "var(--ink-3)" : COL[top.filter(function (x) { return x !== NONE; }).indexOf(m)]; };
      $("#meters").innerHTML = L.map(function (m) { var pc = Math.round(100 * by[m] / t); return '<button type="button" data-m="' + m + '" aria-pressed="' + (meter === m) + '" style="flex:' + by[m] + ";background:" + colOf(m) + (m === NONE ? ";color:var(--ink)" : "") + '" title="' + m + ": " + count(by[m], POEM) + '" aria-label="' + m + ": " + count(by[m], POEM) + '">' + (pc > 11 ? m : "") + "</button>"; }).join("");
      $("#mkeys").innerHTML = L.map(function (m) { return '<button type="button" data-m="' + m + '" aria-pressed="' + (meter === m) + '"><i style="background:' + colOf(m) + '"></i>' + m + " " + fmt(by[m]) + "</button>"; }).join("");
      var g = {}; base("letter").forEach(function (p) { var l = letterOf(p.rhyme); g[l] = (g[l] || 0) + 1; });
      $("#rawi").innerHTML = ORDER.filter(function (l) { return l !== "ا" || g[l]; }).map(function (l) { return '<button type="button" data-l="' + l + '" class="' + (g[l] ? "" : "z") + '"' + (g[l] ? "" : " disabled") + ' aria-pressed="' + (letter === l) + '" title="قافية ' + NAME[l] + '">' + l + "<small>" + (g[l] ? fmt(g[l]) : "") + "</small></button>"; }).join("");
    }
    function draw() {
      charts();
      var l = base(), f = [];
      if (meter) f.push("بحر: " + meter); if (letter) f.push("قافية " + NAME[letter]);
      $("#pfilter").hidden = !f.length; $("#pfilter").innerHTML = f.length ? '<span class="tag l">' + f.join("، ") + '</span><button type="button" class="btn quiet sm" data-clear>اعرض الكل</button>' : "";
      $("#p-count").textContent = l.length ? count(l.length, POEM) : "";
      if (!l.length) { list.innerHTML = '<div class="empty"><b>لا قصائد بهذا البحث</b></div>'; return; }
      list.innerHTML = l.slice(0, upto).map(function (p) {
        var no = +(/p0*(\d+)$/.exec(p.id) || [])[1] || all.indexOf(p) + 1, g = p.status === "done" ? 2 : p.status === "partial" ? 1 : 0;
        var m = p.meter_ar ? esc(p.meter_ar) : p.hint ? esc(p.hint) + " <small>في الطبعة</small>" : "";
        return '<a class="pr" href="/poem.html?id=' + encodeURIComponent(p.id) + '"><span class="no">' + ar(no) + '</span><span class="fl">' + esc(p.opening) + '<small class="sub">' + count(p.lines, LINE) + (m ? "، " + m : "") + '</small></span><span class="m">' + m + (p.status === "done" ? '<span class="tag v">مشكولة</span>' : p.status === "partial" ? '<span class="tag l">تمّ بعضها</span>' : "") + '</span><span class="c-num">' + count(p.lines, LINE) + "</span>" + D.seal(n + "," + n + ",2," + g + "," + (n === 1 ? "r" : g === 2 ? "v" : "w"), 34) + "</a>";
      }).join("") + (l.length > upto ? '<button type="button" class="btn showmore" data-more>أظهر ' + count(Math.min(120, l.length - upto), POEM) + " أخرى</button>" : "");
    }
    var reset = function () { upto = 120; draw(); };
    $("#v-work").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.m) { meter = meter === b.dataset.m ? "" : b.dataset.m; reset(); }
      else if (b.dataset.l) { letter = letter === b.dataset.l ? "" : b.dataset.l; reset(); }
      else if (b.dataset.s) { status = b.dataset.s; $$("#sw button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); reset(); }
      else if (b.hasAttribute("data-clear")) { meter = letter = ""; reset(); }
      else if (b.hasAttribute("data-more")) { upto += 120; draw(); }
    });
    q.addEventListener("input", reset);
    D.sealInfo = function (s, b) {
      if (!cur) return null; var a = b.closest("a.pr");
      if (!a) return info(s, cur);
      var p = all.filter(function (x) { return a.getAttribute("href") === "/poem.html?id=" + encodeURIComponent(x.id); })[0]; if (!p) return null;
      var r = LK.info(s, { title: p.opening, sub: p.status === "done" ? "مشكولة" : p.status === "partial" ? "تمّ بعضها" : "تنتظر وكيلاً", list: LK.sources(cur.id, cur.title),
        checks: [[p.status === "done", p.status === "done" ? "وزنها وتشكيلها باتفاق وكيلين" : p.status === "partial" ? "وُزن بعض أجزائها وشُكل" : "لم توزن ولم تُشكل بعد"]] });
      return r;
    };
    function go() {
      list.innerHTML = '<p class="loading">جارٍ تحميل الفهرس…</p>';
      Promise.all([fetch("/api/poems?collection=" + encodeURIComponent(id)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }), catP, LK.load()]).then(function (res) {
        var d = res[0], c = (d.collections || []).filter(function (x) { return x.id === d.collection; })[0];
        all = d.poems || []; cur = c;
        if (c) { if (c.id !== id) { id = c.id; try { history.replaceState(null, "", "?c=" + encodeURIComponent(id)); } catch (e) {} } head(c); } draw();
      }).catch(function (e) { dhadError(list, "تعذّر تحميل فهرس الديوان", go, e); });
    }
    function head(c) {
      var w = cat[c.id] || {}, title = c.title || "ديوان " + c.poet, srcs = LK.sources(c.id, title); n = w.src || LK.known(srcs) || 1; c.title = title;
      document.title = title + " | ضاد";
      $("#path").innerHTML = '<a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><a href="/browse.html">الدواوين</a><i>/</i><span>' + esc(title) + "</span>";
      $("#w-title").textContent = title;
      $("#w-by").textContent = [c.poet, LK.died(yr(c)), LK.era(yr(c))].filter(Boolean).join("، ");
      $("#w-tags").innerHTML = (c.done ? "" : '<span class="tag">' + (c.started ? "بدأ العمل عليه" : "ينتظر الوكلاء") + "</span>") + (w.wikidata ? '<a href="https://www.wikidata.org/wiki/' + esc(w.wikidata) + '" rel="noopener">ويكي بيانات</a>' : "");
      $("#w-seal").innerHTML = D.seal(spec(c), 86, true);
      // the six commonest meters keep their colours whatever is chosen
      var by = {}, part = 0; all.forEach(function (p) { var m = meterOf(p); by[m] = (by[m] || 0) + 1; if (p.status === "partial") part++; });
      var named = Object.keys(by).filter(function (m) { return m !== NONE; }).sort(function (a, b) { return by[b] - by[a]; });
      top = named.slice(0, 6).concat(by[NONE] ? [NONE] : []);
      var pc = c.poems ? 100 * c.done / c.poems : 0, pw = c.poems ? 100 * part / c.poems : 0, pct = function (x) { return x > 0 && x < 1 ? "أقل من ١٪" : ar(Math.floor(x)) + "٪"; };
      $("#w-facts").innerHTML = [[fmt(c.poems), few(c.poems, "قصائد ومقطوعات", "قصيدة ومقطوعة")], [fmt(c.lines), few(c.lines, "أبيات", "بيتاً")], [fmt(named.length), few(named.length, "أبحر", "بحراً")], [fmt(n), n === 1 ? "مصدر واحد" : few(n, "مصادر", "مصدراً")], [fmt(c.done), few(c.done, "قصائد تمّت", "قصيدة تمّت")]].map(function (x) { return "<div><b>" + x[0] + "</b><span>" + x[1] + "</span></div>"; }).join("");
      $("#editions").innerHTML = LK.eds(srcs); $("#ed-n").textContent = "ما وجدناه منه";
      if (srcs.length === 1) $("#ed-hint").innerHTML = 'لم نجد له نسخة ثانية بعد. <a href="/sources.html">اقترح مصدراً</a>';
      $("#wp-aside").textContent = "على " + count(c.poems, ["قصيدة واحدة", "قصيدتين", "قصائد", "قصيدة"]) + " معاً";
      var join = "اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على " + title + ": الوزن والتشكيل";
      $("#wprog").innerHTML = '<div class="wp"><b>الوزن والتشكيل</b><div class="bar"><i class="d" style="width:' + pc + '%"></i><i class="w" style="width:' + pw + '%"></i></div><span class="pc">' + (c.done ? pct(pc) : "—") + "</span><small>" + (part ? "تمّ بعض " + count(part, POEM) : "يفحصه برنامج العروض") + "</small>" + (c.done < c.poems ? '<button type="button" class="wl-a" data-copy="' + esc(join) + '" data-copy-msg="نُسخ السطر لوكيلك">أعطها وكيلك</button>' : "<span></span>") + '</div><p class="hint" style="margin-top:10px">الأخضر: تمّ واتفق عليه وكيلان. والأفتح: قصائد تمّ بعضها.</p>';
      $("#goal").innerHTML = "<div><h3>هدف مشترك: وزن " + esc(title) + " وتشكيله</h3><p>" + (c.done >= c.poems ? "تمّت قصائده كلها." : "بقيت " + count(c.poems - c.done, POEM) + " تنتظر الوكلاء.") + '</p></div><div class="gb"><div class="bar"><i class="d" style="width:' + pc + '%"></i><i class="w" style="width:' + pw + '%"></i></div><div class="meta"><span>' + (c.done ? "تمّ " + fmt(c.done) + " من " + fmt(c.poems) : "لم يتم شيء بعد") + "</span></div></div>" + '<a class="btn solid" href="/contribute.html">أعطه وكيلك</a>';
    }
    go();
  }
  if (want) workView(want); else listView();
})();
