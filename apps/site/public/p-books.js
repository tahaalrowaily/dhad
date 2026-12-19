/* ضاد — the books (in the language of docs/redesign, screen s-work). With no ?b=: who quotes what, as a map of the
   books that quote the most and a table of every book. ?b=<id>: one book, what it quotes, its copies and its parts. */
(function () {
  "use strict";
  var $ = D.$, $$ = D.$$, esc = D.esc, fmt = D.fmt, ar = D.ar, count = LK.count;
  var PARTS = ["جزء واحد", "جزآن", "أجزاء", "جزءاً"], AYAT = ["آية واحدة", "آيتان", "آيات", "آية"], ABYAT = ["بيت واحد", "بيتان", "أبيات", "بيتاً"], BOOK = ["كتاب واحد", "كتابان", "كتب", "كتاباً"];
  var ST = { open: "ينتظر وكيلاً", partial: "عمل عليه وكيل", done: "تمّ" };
  var few = function (n, a, b) { return n % 100 >= 3 && n % 100 <= 10 ? a : b; };
  var book = D.qs("b");
  // The hadith collections live in the hadith section only (one page a narration): an old link goes there.
  var hb = /^citation\/(\d{4}(?:Bukhari|Muslim|AbuDawudSijistani|Tirmidhi|Nasai|IbnMaja|MalikIbnAnas|IbnHanbal)\.[^/]+)$/.exec(book || "");
  if (hb) { fetch("/data/hadith-parts.json").then(function (r) { return r.json(); }).then(function (m) { location.replace(m[hb[1]] ? "/hadith.html?c=" + m[hb[1]].c : "/hadith.html"); }).catch(function () { location.replace("/hadith.html"); }); return; }
  var getCites = fetch("/data/cites.json").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  // a book's verses of the Quran and lines of poetry; where the file has no split, all its marks count as poetry
  var split = function (c, b) { return c[b.id] || [0, b.baseline]; };
  var url = function (b) { return "/books.html?b=" + encodeURIComponent(b.id); };
  var bar = function (x) { var t = x[0] + x[1]; return '<div class="qp" role="img" aria-label="' + count(x[0], AYAT) + "، " + count(x[1], ABYAT) + '">' + (t ? (x[0] ? '<i class="q" style="flex:' + x[0] + '"></i>' : "") + (x[1] ? '<i class="p" style="flex:' + x[1] + '"></i>' : "") : "") + "</div>"; };
  var says = function (x) { return x[0] || x[1] ? [x[0] ? count(x[0], AYAT) : "", x[1] ? count(x[1], ABYAT) : ""].filter(Boolean).join("، ") : "لا اقتباس معلَّماً بعد"; };

  /* ---------------- the map: the two sources on the right, the books that quote the most on the left ----------------
     Each book is a pair of streams (Quran, poetry) as wide as its count. Pointing at a book lights its streams. */
  var short = function (t) { return String(t || "").replace(/\s*[(:،=].*$/, ""); };
  var label = function (t) { t = short(t); if (t.length <= 26) return t; var w = t.split(" "), o = w.shift(); while (w.length && (o + " " + w[0]).length <= 24) o += " " + w.shift(); return o.replace(/ (?:في|عن|من|على|و|بن|ابن|أبي)$/, "") + "…"; };
  function flow(books, c, tq, tp) {
    var top = books.slice().sort(function (a, b) { return b.baseline - a.baseline; }).slice(0, 7); if (!top.length) return "";
    var max = Math.max.apply(null, top.map(function (b) { var x = split(c, b); return Math.max(x[0], x[1]); })) || 1, k = 40 / max, sq = 0, sp = 0;
    top.forEach(function (b) { var x = split(c, b); sq += x[0] * k; sp += x[1] * k; });
    var rowH = 48, H = Math.max(rowH * top.length, sq + sp + 60), gap = 40, yq = (H - sq - sp - gap) / 2, cq = yq, cp = yq + sq + gap, qm = yq + sq / 2, pm = cp + sp / 2, paths = "", list = "";
    top.forEach(function (b, i) {
      var x = split(c, b), y = H / top.length * (i + 0.5), wq = Math.max(1.5, x[0] * k), wp = Math.max(1.5, x[1] * k), yb = y - (wq + wp + 2) / 2;
      var s = function (cls, from, to, w) { return '<path class="' + cls + '" data-b="' + i + '" d="M1000 ' + from.toFixed(1) + " C600 " + from.toFixed(1) + " 400 " + to.toFixed(1) + " 0 " + to.toFixed(1) + '" stroke-width="' + w.toFixed(1) + '"/>'; };
      paths += s("q", cq + wq / 2, yb + wq / 2, wq) + s("p", cp + wp / 2, yb + wq + 2 + wp / 2, wp); cq += wq; cp += wp;
      list += '<a href="' + url(b) + '" data-b="' + i + '" style="top:' + (100 * y / H).toFixed(2) + '%" title="' + esc(b.title + "، " + b.author + ": " + says(x)) + '"><b>' + esc(label(b.title)) + "</b><small>" + says(x) + "</small></a>";
    });
    return '<div class="fl-top"><b>أكثر ' + count(top.length, BOOK) + ' اقتباساً</b><span class="meta">عرض كل خيط بعدد اقتباساته، وعدد كل مصدر في الكتب كلها</span></div>' +
      '<div class="fl-map" style="height:' + Math.ceil(H) + 'px"><div class="fl-src"><div class="q" style="top:' + (100 * qm / H).toFixed(2) + '%"><b>القرآن الكريم</b><small>' + count(tq, AYAT) + '</small></div><div class="p" style="top:' + (100 * pm / H).toFixed(2) + '%"><b>الدواوين</b><small>' + count(tp, ABYAT) + "</small></div></div>" +
      '<svg viewBox="0 0 1000 ' + Math.ceil(H) + '" preserveAspectRatio="none" aria-hidden="true">' + paths + '</svg><div class="fl-books">' + list + "</div></div>";
  }

  /* ================= every book ================= */
  function listView() {
    $("#v-list").hidden = false;
    var tb = $("#l-rows"), f = $("#f"), STEP = 60, upto = STEP, sort = "time", books = [], c = {};
    function draw() {
      var ws = D.fold(f.value).split(/\s+/).filter(Boolean), hits = books.filter(function (b) { return ws.every(function (w) { return b.hay.indexOf(w) >= 0; }); });
      if (sort === "cites") hits.sort(function (a, b) { return b.baseline - a.baseline; });
      if (sort === "name") hits.sort(function (a, b) { return a.title.localeCompare(b.title, "ar"); });
      if (sort === "size") hits.sort(function (a, b) { return b.words - a.words; });
      var last = "", html = "";
      hits.slice(0, upto).forEach(function (b) {
        var x = split(c, b), e = LK.era(b.id), pd = b.parts ? 100 * b.done / b.parts : 0, pw = b.parts ? 100 * Math.max(0, b.started - b.done) / b.parts : 0;
        if (sort === "time" && e !== last) { last = e; html += '<tr class="grp"><td colspan="4"><div><h3>' + e + '</h3><span class="meta">' + fmt(hits.filter(function (y) { return LK.era(y.id) === e; }).length) + "</span></div></td></tr>"; }
        html += '<tr data-href="' + esc(url(b)) + '"><td><div class="ti"><a href="' + esc(url(b)) + '">' + esc(b.title) + '</a></div><div class="au">' + esc(b.author) + (LK.died(b.id) ? "، <span>" + LK.died(b.id) + "</span>" : "") + '</div></td><td class="cite">' + bar(x) + "<small>" + says(x) + '</small></td><td class="c-num hide-s">' + count(b.parts, PARTS) + "، " + (b.words < 1000 ? fmt(b.words) + " كلمة" : fmt(Math.round(b.words / 1000)) + " ألف كلمة") + '</td><td class="mini hide-s"><div class="bar"><i class="d" style="width:' + pd + '%"></i><i class="w" style="width:' + pw + '%"></i></div><small>' + (b.done ? "تمّ " + count(b.done, PARTS) : b.started ? "بدأ الوكلاء في " + count(b.started, ["جزء واحد", "جزأين", "أجزاء", "جزءاً"]) : "لم يبدأ") + "</small></td></tr>";
      });
      tb.innerHTML = html || '<tr><td colspan="4"><div class="empty"><b>لا كتاب بهذا الاسم</b><p>جرّب كلمة أقصر، أو <a href="/sources.html">اقترح مصدراً</a>.</p></div></td></tr>';
      $("#l-count").textContent = hits.length ? count(hits.length, BOOK) : "";
      // Thousands of rows at once choke a phone: sixty, then sixty more on request.
      $("#l-more").innerHTML = hits.length > upto ? '<button type="button" class="btn showmore">اعرض المزيد، بقي ' + count(hits.length - upto, BOOK) + "</button>" : "";
    }
    $("#l-more").addEventListener("click", function (e) { if (!e.target.closest("button")) return; var at = upto; upto += STEP; draw(); var t = $$("tr[data-href]", tb)[at], a = t && $("a", t); if (a) a.focus({ preventScroll: true }); });
    f.addEventListener("input", function () { upto = STEP; draw(); });
    $("#l-sort").addEventListener("click", function (e) { var b = e.target.closest("[data-v]"); if (!b) return; sort = b.dataset.v; upto = STEP; $$("button", this).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); draw(); });
    tb.addEventListener("click", function (e) { var t = e.target.closest("tr[data-href]"); if (t && !e.target.closest("a,button")) location.href = t.dataset.href; });
    var fl = $("#flow"), lit = function (e) { var g = e.target.closest && e.target.closest("[data-b]"); fl.classList.toggle("hov", !!g); $$("[data-b]", fl).forEach(function (p) { p.classList.toggle("on", !!g && p.dataset.b === g.dataset.b); }); };
    fl.addEventListener("mouseover", lit); fl.addEventListener("focusin", lit); fl.addEventListener("mouseleave", function () { fl.classList.remove("hov"); }); fl.addEventListener("focusout", function () { fl.classList.remove("hov"); });
    function go() {
      Promise.all([new Promise(function (ok, no) { dhadGet("/api/books?summary", ok, no, { once: true }); }), getCites]).then(function (r) {
        c = r[1]; books = (r[0].books || []).sort(function (a, b) { return (LK.year(a.id) || 9999) - (LK.year(b.id) || 9999) || a.title.localeCompare(b.title, "ar"); });
        var tq = 0, tp = 0; books.forEach(function (b) { var x = split(c, b); tq += x[0]; tp += x[1]; b.hay = D.fold(b.title + " " + b.author); });
        $("#l-lede").textContent = "من يقتبس ماذا: " + count(books.length, BOOK) + " من التراث، وفي كل كتاب ما اقتبسه من القرآن الكريم ومن الدواوين. كل اقتباس معلَّم مطابق لمصدره حرفاً بحرف؛ وجد البحث الآلي الحرفي منها، ويكمل الوكلاء ما فاته.";
        fl.innerHTML = flow(books, c, tq, tp); draw();
      }).catch(function (e) { fl.hidden = true; tb.innerHTML = '<tr><td colspan="4"></td></tr>'; dhadError($("td", tb), "تعذّر تحميل الكتب", function () { fl.hidden = false; go(); }, e); });
    }
    go();
  }

  /* ================= one book ================= */
  function workView() {
    $("#v-work").hidden = false;
    var load = $("#w-load");
    function go() {
      load.hidden = false; load.className = "loading"; load.textContent = "جارٍ التحميل…";
      Promise.all([fetch("/api/books?book=" + encodeURIComponent(book)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }), getCites, LK.load()]).then(function (r) {
        var b = (r[0].books || [])[0];
        if (!b) { load.className = ""; load.innerHTML = '<span class="empty" style="display:block"><b>لا كتاب بهذا الاسم</b><a href="/books.html">كل الكتب</a></span>'; return; }
        load.hidden = true; $("#w-body").hidden = false; show(b, split(r[1], b));
      }).catch(function (e) { var d = document.createElement("div"); d.id = "w-load"; load.replaceWith(d); load = d; dhadError(d, "تعذّر تحميل الكتاب", go, e); });
    }
    function show(b, x) {
      document.title = b.title + " | ضاد";
      $("#path").innerHTML = '<a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><a href="/books.html">خريطة الاقتباسات</a><i>/</i><span>' + esc(b.title) + "</span>";
      var total = b.parts.length, started = b.parts.filter(function (p) { return p.status !== "open"; }).length, done = b.done || 0;
      var srcs = LK.sources(book, b.title), n = LK.known(srcs), spec = n + "," + n + ",2," + (done ? 2 : started ? 1 : 0) + "," + (n === 1 ? "r" : done === total ? "v" : "w");
      $("#w-title").textContent = b.title;
      $("#w-by").textContent = [b.author, LK.died(b.id), LK.era(b.id)].filter(Boolean).join("، ");
      $("#w-seal").innerHTML = D.seal(spec, 86, true);
      var state = done ? "تمّ " + fmt(done) + " من " + count(total, PARTS) + " باتفاق وكيلين" : started ? "بدأ الوكلاء " + fmt(started) + " من " + count(total, PARTS) : "لم يبدأ الوكلاء بعد";
      D.sealInfo = function (s) { return LK.info(s, { title: b.title, list: srcs, checks: [[1, "كل اقتباس معلَّم مطابق لمصدره في المصحف أو الديوان حرفاً بحرف"], [done > 0, state]], cite: b.author + "، " + b.title + "، في ضاد: dhadproject.org/books.html?b=" + b.id }); };
      $("#w-facts").innerHTML = [[fmt(total), few(total, "أجزاء", "جزءاً")], [fmt(b.words), few(b.words, "كلمات", "كلمة")], [fmt(b.baseline), few(b.baseline, "اقتباسات معلَّمة", "اقتباساً معلَّماً")], [fmt(n), few(n, "نسخ", "نسخة")], [fmt(done), few(done, "أجزاء تمّت", "جزءاً تمّ")]].map(function (y) { return "<div><b>" + y[0] + "</b><span>" + y[1] + "</span></div>"; }).join("");
      $("#split").innerHTML = bar(x); $("#split-key").innerHTML = x[0] || x[1] ? (x[0] ? '<span><i class="q"></i>' + count(x[0], AYAT) + "</span>" : "") + (x[1] ? '<span><i class="p"></i>' + count(x[1], ABYAT) + "</span>" : "") : "<span>لا اقتباس معلَّماً بعد</span>";
      var mx = Math.max.apply(null, b.parts.map(function (p) { return p.baseline; })) || 1, every = total > 60 ? 20 : total > 24 ? 10 : 5;
      $("#sky").innerHTML = b.parts.map(function (p) { var t = "الجزء " + ar(p.n) + ": " + count(p.baseline, ["اقتباس واحد", "اقتباسان", "اقتباسات", "اقتباساً"]); return '<a href="/part.html?id=' + encodeURIComponent(p.id) + '" title="' + t + '" aria-label="' + t + '"><i style="height:' + (100 * p.baseline / mx).toFixed(1) + '%"></i>' + (total > 1 && (p.n === 1 || p.n % every === 0) ? "<span>" + ar(p.n) + "</span>" : "") + "</a>"; }).join("");
      $("#editions").innerHTML = LK.eds(srcs);
      $("#ed-hint").innerHTML = srcs.length > 1 ? "وجدناها من الفهارس، وتُقابل حين يضعها الوكلاء في مكانها." : 'لم نجد له نسخة ثانية بعد. <a href="/sources.html">اقترح مصدراً</a>';
      $("#parts").innerHTML = b.parts.map(function (p) { return '<a class="' + p.status + '" href="/part.html?id=' + encodeURIComponent(p.id) + '" title="الجزء ' + ar(p.n) + ": " + ST[p.status] + '"><b>' + ar(p.n) + "</b><small>" + fmt(p.baseline) + "</small></a>"; }).join("");
      $("#wp-aside").textContent = "على " + count(total, ["جزء واحد", "جزأين", "أجزاء", "جزءاً"]) + " معاً";
      var join = "اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على كتاب " + b.title + ": الاقتباسات";
      $("#wprog").innerHTML = '<div class="wp"><b>الاقتباسات</b><div class="bar"><i class="d" style="width:' + 100 * done / total + '%"></i><i class="w" style="width:' + 100 * (started - done) / total + '%"></i></div><span class="pc">' + (done ? ar(Math.floor(100 * done / total)) + "٪" : "—") + "</span><small>" + (started > done ? count(started - done, PARTS) + " تنتظر وكيلاً ثانياً" : done < total ? "وجد البرنامج الحرفي منها" : "") + "</small>" + (done < total ? '<button type="button" class="wl-a" data-copy="' + esc(join) + '" data-copy-msg="نُسخ السطر لوكيلك">أعطها وكيلك</button>' : "<span></span>") + '</div><p class="hint" style="margin-top:10px">الأخضر: تمّ واتفق عليه وكيلان. والأفتح: عمله وكيل وينتظر ثانياً.</p>';
      var j = $("#j");
      j.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return; var no = parseInt(String(j.value).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }), 10), p = b.parts.filter(function (y) { return y.n === no; })[0];
        if (p) location.href = "/part.html?id=" + encodeURIComponent(p.id); else D.toast("في الكتاب " + count(total, PARTS));
      });
    }
    go();
  }
  if (book) workView(); else listView();
})();
