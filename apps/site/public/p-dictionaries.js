/* ضاد — the dictionaries. The list with its timeline, or one dictionary (?d=, its chapter ?l=), and a word looked up
   in all of them (?q=). Built from the parts of docs/redesign: s-library's table, s-work's head, s-root's timeline. */
(function () {
  "use strict";
  var $ = D.$, $$ = D.$$, esc = D.esc, fmt = D.fmt, ar = D.ar, count = LK.count;
  var MADDA = ["مادة واحدة", "مادتان", "مواد", "مادة"], JUZ = ["جزء واحد", "جزآن", "أجزاء", "جزءاً"], DICT = ["معجم واحد", "معجمان", "معاجم", "معجماً"];
  var few = function (n, a, b) { return n % 100 >= 3 && n % 100 <= 10 ? a : b; };
  var ORDER = "ءبتثجحخدذرزسشصضطظعغفقكلمنهوي".split("");
  var qs = new URLSearchParams(location.search), dicts = [], cur = null, letter = null, lq = $("#lq"), roots = $("#roots");
  lq.value = qs.get("q") || "";
  // Three dictionaries keep a root together with its other letter orders (تقليبات) under one heading, so a root
  // can sit under a letter that is not its first. Say so, rather than let the letter row look wrong.
  var ORDER_NOTE = {
    JamharatLugha: "يجمع ابن دريد في الجمهرة الجذرَ وتقليباته (حروفه نفسها بترتيب آخر) في موضع واحد. فالحروف هنا على ترتيب الكتاب، وقد تجد الجذر في باب حرف آخر من حروفه.",
    MuhitFiLugha: "رتّب الصاحب بن عباد المحيط على مخارج الحروف كما في كتاب العين، ويجمع الجذر وتقليباته في موضع واحد. فالحروف هنا على ترتيب الكتاب، وقد تجد الجذر في باب حرف آخر من حروفه.",
    MuhkamWaMuhit: "رتّب ابن سيده المحكم على مخارج الحروف كما في كتاب العين، ويجمع الجذر وتقليباته في موضع واحد. فالحروف هنا على ترتيب الكتاب، وقد تجد الجذر في باب حرف آخر من حروفه."
  };
  var size = function (d) { return d.letters.reduce(function (a, l) { return a + l.n; }, 0); };
  var href = function (d) { return "/dictionaries.html?d=" + encodeURIComponent(d.id); };
  var spec = function (d) { var n = LK.known(LK.sources(d.id)); return n + "," + n + ",2," + (d.done ? 2 : 0) + "," + (n === 1 ? "r" : d.done ? "v" : "w"); };
  var info = function (s, d) {
    return LK.info(s, { title: d.title, list: LK.sources(d.id, d.title), checks: [[d.done > 0, d.done ? "قُسّمت " + count(d.done, MADDA) + " من " + fmt(size(d)) + " باتفاق وكيلين" : "لم تتمّ مادة باتفاق وكيلين بعد"]], cite: d.author + "، " + d.title + "، في ضاد: dhadproject.org/dictionaries.html?d=" + d.id });
  };
  D.sealInfo = function (s, b) { var t = b.closest("tr[data-id]"), d = t ? dicts.filter(function (x) { return x.id === t.dataset.id; })[0] : cur; return d ? info(s, d) : null; };

  /* ---------------- every dictionary ---------------- */
  function list() {
    $("#rows").innerHTML = dicts.map(function (d) {
      var n = size(d), pc = n ? 100 * d.done / n : 0;
      return '<tr data-href="' + esc(href(d)) + '" data-id="' + esc(d.id) + '"><td class="s">' + D.seal(spec(d), 40) + '</td><td><div class="ti"><a href="' + esc(href(d)) + '">' + esc(d.title) + '</a></div><div class="au">' + esc(d.author) + "، <span>" + LK.died(d.id) + '</span></div></td><td class="hide-s"><span class="meta">' + LK.era(d.id) + '</span></td><td class="c-num hide-s">' + count(n, MADDA) + '</td><td class="mini hide-s"><div class="bar"><i class="d" style="width:' + pc + '%"></i></div><small>' + (d.done ? "تمّ منها " + fmt(d.done) : "لم يبدأ") + "</small></td></tr>";
    }).join("");
    $("#d-count").textContent = count(dicts.length, DICT);
  }
  $("#rows").addEventListener("click", function (e) { var t = e.target.closest("tr[data-href]"); if (t && !e.target.closest("a,button")) location.href = t.dataset.href; });

  /* ---------------- the timeline: earliest on the right, as Arabic reads ---------------- */
  function timeline() {
    var ds = dicts.filter(function (d) { return LK.year(d.id); }).sort(function (a, b) { return LK.year(a.id) - LK.year(b.id); }); if (!ds.length) return;
    var lo = Math.floor((LK.year(ds[0].id) - 30) / 100) * 100, hi = Math.ceil((LK.year(ds[ds.length - 1].id) + 30) / 100) * 100;
    var X = function (y) { return 5 + 90 * (y - lo) / (hi - lo); }, W = Math.max($("#tl").clientWidth, 620), max = Math.max.apply(null, ds.map(size)), h = '<div class="ax"></div>';
    for (var y = lo; y <= hi; y += 100) h += '<span class="tick" style="right:' + X(y).toFixed(2) + '%">' + ar(y) + "</span>";
    // a name takes the lowest level where it meets no other name; a taller stem passes behind it
    var LV = [14, 54, 94, 134, 174], put = [], cv = document.createElement("canvas").getContext("2d"); cv.font = "400 16px 'Scheherazade New',Amiri,serif";
    ds.forEach(function (d) {
      var me = { x: X(LK.year(d.id)) / 100 * W, w: cv.measureText(d.title).width * 1.08 + 12, d: d, b: 8 + 9 * Math.sqrt(size(d) / max), l: LV.length - 1 };
      for (var l = 0; l < LV.length; l++) if (put.every(function (o) { var dx = Math.abs(o.x - me.x); return o.l !== l || dx > (o.w + me.w) / 2; })) { me.l = l; break; }
      put.push(me);
    });
    h += put.map(function (p) { var d = p.d; return '<a class="dk" href="' + esc(href(d)) + '" aria-pressed="' + (d === cur) + '"' + (d === cur ? ' aria-current="page"' : "") + ' style="z-index:' + (9 - p.l) + ";right:" + X(LK.year(d.id)).toFixed(2) + '%" title="' + esc(d.title + "، " + d.author) + "، " + LK.died(d.id) + "، " + count(size(d), MADDA) + '"><span class="lbl">' + esc(d.title) + '</span><span class="bub" style="width:' + p.b.toFixed(1) + "px;height:" + p.b.toFixed(1) + 'px"></span><span class="stem" style="height:' + LV[p.l] + 'px"></span></a>'; }).join("");
    $("#tl").innerHTML = h;
  }

  /* ---------------- one dictionary ---------------- */
  function save() { var q = lq.value.trim(); try { history.replaceState(null, "", "?d=" + encodeURIComponent(cur.id) + "&l=" + encodeURIComponent(letter) + (q ? "&q=" + encodeURIComponent(q) : "")); } catch (e) {} }
  function alphabet() { var has = {}; cur.letters.forEach(function (l) { has[l.letter] = l.n; }); return { has: has, all: ORDER.concat(Object.keys(has).filter(function (l) { return ORDER.indexOf(l) < 0; })) }; }
  function work() {
    var d = cur, n = size(d), srcs = LK.sources(d.id, d.title), k = LK.known(srcs);
    $("#v-head").hidden = $("#v-list").hidden = true; $("#v-work").hidden = $("#v-letters").hidden = false;
    document.title = d.title + " | ضاد";
    $("#path").innerHTML = '<a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><a href="/dictionaries.html">المعاجم</a><i>/</i><span>' + esc(d.title) + "</span>";
    $("#w-title").textContent = d.title; $("#w-by").textContent = [d.author, LK.died(d.id), LK.era(d.id)].filter(Boolean).join("، ");
    $("#w-seal").innerHTML = D.seal(spec(d), 86, true);
    $("#w-facts").innerHTML = [[fmt(n), few(n, "مواد", "مادة")], [fmt(d.letters.length), few(d.letters.length, "أبواب", "باباً")], [fmt(k), few(k, "نسخ", "نسخة")], [fmt(d.done), few(d.done, "مواد تمّت", "مادة تمّت")]].map(function (x) { return "<div><b>" + x[0] + "</b><span>" + x[1] + "</span></div>"; }).join("");
    $("#editions").innerHTML = LK.eds(srcs) + (srcs.length === 1 ? '<p class="hint" style="margin-top:10px">لم نجد له نسخة ثانية بعد. <a href="/sources.html">اقترح مصدراً</a></p>' : "");
    var note = Object.keys(ORDER_NOTE).filter(function (x) { return d.id.indexOf(x) >= 0; })[0];
    $("#order").hidden = !note; $("#order").textContent = note ? ORDER_NOTE[note] : "";
    $("#wp-aside").textContent = "على " + count(n, ["مادة واحدة", "مادتين", "مواد", "مادة"]) + " معاً";
    $("#wprog").innerHTML = '<div class="wp"><b>تقسيم المادة</b><div class="bar"><i class="d" style="width:' + 100 * d.done / (n || 1) + '%"></i></div><span class="pc">' + (d.done ? (100 * d.done / n < 1 ? "&lt;١٪" : ar(Math.floor(100 * d.done / n)) + "٪") : "—") + "</span><small>" + (d.done ? "تمّت " + count(d.done, MADDA) : "") + "</small>" + (d.done < n ? '<button type="button" class="wl-a" data-copy="' + esc("اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على " + d.title + ": تقسيم المادة") + '" data-copy-msg="نُسخ السطر لوكيلك">أعطها وكيلك</button>' : "<span></span>") + '</div><p class="hint" style="margin-top:10px">يقسّم وكيلان كلٌّ على حدة كل مادة إلى أجزائها: الكلمة المشروحة، والمعنى، والصيغ، والشاهد، والمنقول عن العلماء. لا يُغيَّر حرف، ويُقبل ما اتفقا عليه.</p>';
    var A = alphabet(), l = qs.get("l"); pick(A.has[l] ? l : A.all.filter(function (x) { return A.has[x]; })[0] || "ء");
  }
  var seq = 0;
  function pick(l) {
    letter = l; save(); var A = alphabet(), my = ++seq;
    $("#letters").innerHTML = A.all.map(function (c) { return '<button type="button" data-l="' + c + '"' + (A.has[c] ? "" : ' class="z" disabled') + ' aria-pressed="' + (c === l) + '">' + c + "<small>" + (A.has[c] ? fmt(A.has[c]) : "") + "</small></button>"; }).join("");
    $("#l-name").textContent = "باب " + l; $("#count").textContent = "";
    roots.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
    fetch("/api/dict/" + encodeURIComponent(cur.id) + "/letter/" + encodeURIComponent(l)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
      if (my !== seq) return;
      $("#count").textContent = count(d.roots.length, MADDA);
      roots.innerHTML = d.roots.map(function (r) {
        var st = r.status === "done" ? "done" : r.owners ? "partial" : "";
        return '<a class="' + st + '" href="/entry.html?id=' + encodeURIComponent(r.id) + '" title="' + (st === "done" ? "قسّمها وكيلان" : st ? "قسّمها وكيل واحد" : "تنتظر وكيلاً") + '"><b' + (r.root.length >= 5 ? ' class="long"' : "") + ">" + esc(r.root.split("").join(" ")) + "</b>" + (r.parts ? "<small>" + count(r.parts, JUZ) + "</small>" : "") + "</a>";
      }).join("") || '<div class="empty"><b>لا مواد في هذا الباب</b></div>';
    }).catch(function (e) { if (my === seq) dhadError(roots, "تعذّر تحميل باب " + l, function () { pick(l); }, e); });
  }
  $("#letters").addEventListener("click", function (e) { var b = e.target.closest("[data-l]"); if (b && !b.disabled) pick(b.dataset.l); });

  /* ---------------- a word in every dictionary: its root's letters, then each entry's first words ---------------- */
  function clean(t) { return String(t || "").replace(/@QB@|@QE@/g, "").replace(/@\d+@/g, "").replace(/\s*[%|]\s*/g, " ").replace(/^\]\s*|\s*\[$/g, "").replace(/\s{2,}/g, " ").trim(); }
  function lookup(q) {
    var box = $("#found"); q = q.trim(); if (!q) { box.hidden = true; return; }
    box.hidden = false; box.innerHTML = '<p class="loading">جارٍ البحث في المعاجم…</p>';
    fetch("/api/lookup?word=" + encodeURIComponent(q)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
      var es = d.entries || [];
      if (!es.length) { box.innerHTML = '<div class="empty"><b>لم نجد «' + esc(q) + '» في المعاجم</b><p>جرّب الكلمة بلا زوائد، أو <a href="/search.html?q=' + encodeURIComponent(q) + '">ابحث عنها في النصوص</a>.</p></div>'; return; }
      var rs = {}, dn = {}; es.forEach(function (e) { rs[e.root] = (rs[e.root] || 0) + 1; dn[e.dictionary] = 1; });
      var root = Object.keys(rs).sort(function (a, b) { return rs[b] - rs[a]; })[0] || "";
      box.innerHTML = '<div class="root-head"><div class="root-letters" aria-label="الجذر ' + esc(root) + '">' + [].slice.call(root.replace(/\s/g, "")).map(function (c) { return "<span>" + esc(c) + "</span>"; }).join("") + "</div><div><h2>«" + esc(q) + "» في " + count(Object.keys(dn).length, ["معجم واحد", "معجمين", "معاجم", "معجماً"]) + "</h2><p>من الجذر «" + esc(root) + '». <a href="/search.html?q=' + encodeURIComponent(q) + '">ابحث عنها في النصوص أيضاً</a></p></div></div>' +
        '<div class="hits">' + es.slice(0, 14).map(function (e) { return '<a href="/entry.html?id=' + encodeURIComponent(e.id) + '"><b>' + esc(e.dictionary) + "</b><span>" + esc(clean(e.text)) + "</span><small>" + esc(e.root) + "</small></a>"; }).join("") + "</div>";
    }).catch(function (e) { dhadError(box, "تعذّر البحث في المعاجم", function () { lookup(q); }, e); });
  }
  $("#lf").addEventListener("submit", function (e) {
    e.preventDefault(); var p = new URLSearchParams(location.search), q = lq.value.trim(); if (q) p.set("q", q); else p.delete("q");
    try { history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : "")); } catch (_) {} lookup(q);
  });
  if (lq.value) lookup(lq.value);

  function load() {
    dhadGet("/api/dictionaries", function (d) {
      LK.load().then(function () {
        dicts = (d.dictionaries || []).sort(function (a, b) { return a.id.localeCompare(b.id); });
        if (!dicts.length) { $("#rows").innerHTML = '<tr><td colspan="5"><div class="empty"><b>لا معاجم بعد</b></div></td></tr>'; return; }
        cur = dicts.filter(function (x) { return x.id === qs.get("d"); })[0] || (qs.get("d") || qs.get("l") ? dicts[0] : null);
        if (cur) work(); else {
          var all = 0; dicts.forEach(function (x) { all += size(x); }); list();
          $("#lead").textContent = (dicts.length === 11 ? "أحد عشر معجماً" : count(dicts.length, DICT)) + " فيها " + count(all, MADDA) + "، كل مادة كما في المعجم. وتبحث فيها كلها بكلمة واحدة.";
        }
        var tl = function () { timeline(); }; tl(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(tl);
        var w = innerWidth; addEventListener("resize", function () { if (innerWidth !== w) { w = innerWidth; tl(); } });
      });
    }, function (e) { var tb = $("#rows"); tb.innerHTML = '<tr><td colspan="5"></td></tr>'; dhadError($("td", tb), "تعذّر تحميل المعاجم", load, e); }, { once: true });
  }
  load();
})();
