/* ضاد — the indexes: each kind of text in the order its own books keep (in the language of docs/redesign, s-library). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, $$ = D.$$, esc = D.esc, fmt = D.fmt, ar = D.ar, count = LK.count;
  var AB = "أبتثجحخدذرزسشصضطظعغفقكلمنهوي".split("");
  var W = { nar: ["رواية واحدة", "روايتان", "روايات", "رواية"], ch: ["باب واحد", "بابان", "أبواب", "باباً"], root: ["جذر واحد", "جذران", "جذور", "جذراً"], verse: ["آية واحدة", "آيتان", "آيات", "آية"], line: ["بيت واحد", "بيتان", "أبيات", "بيتاً"],
    poem: ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"], man: ["راوٍ واحد", "راويان", "رواة", "راوياً"], print: ["مطبوع واحد", "مطبوعان", "مطبوعات", "مطبوعاً"], part: ["جزء واحد", "جزآن", "أجزاء", "جزءاً"], book: ["كتاب واحد", "كتابان", "كتب", "كتاباً"] };
  function clean(s) { return String(s || "").replace(/@Q[BE]@/g, "").replace(/PageV\d+P\d+/g, " ").replace(/\s+/g, " ").trim(); }
  function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); }
  function fail(el, what, retry) { return function (e) { dhadError(el, "تعذّر تحميل " + what, retry, e); }; }

  // The section in view lights its link in the bar.
  if ("IntersectionObserver" in window) {
    var nav = $("ixnav"), links = {}; $$("a", nav).forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) {
      if (!e.isIntersecting) return; for (var k in links) { if (k === e.target.id) links[k].setAttribute("aria-current", "true"); else links[k].removeAttribute("aria-current"); }
      if (nav.scrollWidth > nav.clientWidth) { var a = links[e.target.id].getBoundingClientRect(), n = nav.getBoundingClientRect(); nav.scrollLeft += a.left + a.width / 2 - n.left - n.width / 2; }
    }); }, { rootMargin: "-30% 0px -60% 0px" });
    $$(".ix").forEach(function (s) { io.observe(s); });
  }

  /* ---- suras ---- */
  var SU = [], so = "m";
  function suras() {
    var mx = Math.max.apply(null, SU.map(function (x) { return x.verses; })), l = SU.slice(); if (so === "l") l.sort(function (a, b) { return b.verses - a.verses || a.n - b.n; });
    $("suras").innerHTML = l.map(function (x) { return '<a href="/quran.html?s=' + x.n + '"><span class="no">' + ar(x.n) + "</span><b>" + esc(x.name) + "</b><small>" + count(x.verses, W.verse) + '</small><i style="width:' + Math.max(2, x.verses / mx * 100).toFixed(1) + '%"></i></a>'; }).join("");
  }
  $("so").addEventListener("seg", function (e) { so = e.detail.dataset.so; if (SU.length) suras(); });
  (function load() { json("/data/suras.json").then(function (d) { SU = d; suras(); }).catch(fail($("suras"), "السور", load)); })();

  /* ---- hadith: the collection's books, from its chapters ---- */
  var COLS = [["bukhari", "صحيح البخاري"], ["muslim", "صحيح مسلم"], ["abudawud", "سنن أبي داود"], ["tirmidhi", "سنن الترمذي"], ["nasai", "سنن النسائي"], ["ibnmajah", "سنن ابن ماجه"], ["malik", "الموطأ"], ["ahmad", "مسند أحمد"]];
  $("hcol").innerHTML = COLS.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + "</option>"; }).join("");
  function kutub() {
    var col = $("hcol").value; $("kutub").innerHTML = '<p class="loading">جارٍ التحميل…</p>';
    dhadGet("/api/hadith?col=" + col, function (d) {
      if ($("hcol").value !== col) return;
      var ks = [], by = {};
      (d.chapters || []).forEach(function (x) { var k = clean(x.book) || clean(x.chapter).replace(/^باب /, ""); if (!by[k]) { by[k] = { t: k, n: 0, c: 0, ch: x.ch }; ks.push(by[k]); } by[k].n += x.count || 0; by[k].c++; });
      var mx = Math.max.apply(null, ks.map(function (k) { return k.n; }).concat([1])), all = ks.reduce(function (s, k) { return s + k.n; }, 0);
      $("hadith-p").textContent = "على ترتيب المصنّف نفسه في طبعته: " + count(ks.length, W.book) + "، و" + count(all, W.nar) + ". كل مربع كتاب من كتبه، يتسع ويغمق بعدد رواياته، ويفتح على أول أبوابه.";
      $("kutub").innerHTML = ks.map(function (k) { var a = Math.sqrt(k.n / mx); return '<a href="/hadith.html?c=' + col + "&ch=" + k.ch + '" class="' + (a > 0.62 ? "dark" : "") + '" style="flex-grow:' + Math.max(1, Math.round(Math.sqrt(k.n))) + ";--a:" + (6 + 80 * a).toFixed(0) + '%" title="' + esc(k.t) + ": " + count(k.n, W.nar) + "، " + count(k.c, W.ch) + '"><b>' + esc(k.t.replace(/^-?\s*كتاب /, "")) + "</b><small>" + fmt(k.n) + "</small></a>"; }).join("");
    }, fail($("kutub"), "الكتب", kutub));
  }
  $("hcol").addEventListener("change", kutub); kutub();

  /* ---- diwans and prints, from the library's catalog ---- */
  (function load() { json("/data/catalog.json").then(function (d) { var ws = d.works || []; diwans(ws); prints(ws.filter(function (w) { return w.kind === "scan" && w.printed; })); }).catch(fail($("dws"), "الدواوين", load)); })();
  function diwans(ws) {
    var g = [], last = "";
    ws.filter(function (w) { return w.kind === "diwan"; }).forEach(function (w) { var e = LK.era(w.died == null ? w.id : w.died); if (e !== last) { last = e; g.push([e, []]); } g[g.length - 1][1].push(w); });
    $("dws").innerHTML = g.map(function (x) { return "<h3>" + x[0] + ' <span class="meta">' + fmt(x[1].length) + "</span></h3><div>" + x[1].map(function (w) { return '<a href="' + esc(w.href) + '"><b>' + esc(w.title.replace(/^ديوان /, "")) + "</b><small>" + count(w.size, W.poem) + "</small></a>"; }).join("") + "</div>"; }).join("");
  }
  function prints(ps) {
    var y0 = 1820, y1 = 1930, bins = {}, mx = 1, all = 0, h = "";
    ps.forEach(function (w) { if (w.printed < y0 || w.printed >= y1) return; all++; var b = Math.floor(w.printed / 5) * 5; (bins[b] = bins[b] || []).push(w); mx = Math.max(mx, bins[b].length); });
    $("prints-p").textContent = count(all, W.print) + " طُبعت بين " + ar(y0) + " و" + ar(y1) + " م. كل عمود خمس سنوات. اضغط فترة لترى مطبوعاتها، واضغط مطبوعاً لترى صفحاته.";
    for (var b = y0; b < y1; b += 5) { var n = (bins[b] || []).length, t = ar(b) + " إلى " + ar(b + 4) + ": " + count(n, W.print); h += '<button type="button" data-y="' + b + '" aria-pressed="false" title="' + t + '" aria-label="' + t + '"' + (n ? "" : " disabled") + '><i style="height:' + (n / mx * 100).toFixed(1) + '%"></i><span>' + (b % 20 === 0 ? ar(b) : "") + "</span></button>"; }
    $("years").innerHTML = h;
    var open = function (btn) {
      var b = +btn.dataset.y, l = (bins[b] || []).slice().sort(function (x, y) { return x.printed - y.printed; });
      $$("[data-y]", $("years")).forEach(function (x) { x.setAttribute("aria-pressed", String(x === btn)); });
      $("ylist").innerHTML = '<p class="meta"><b>' + ar(b) + " إلى " + ar(b + 4) + " م</b>، " + count(l.length, W.print) + '</p><div class="ylist">' + l.map(function (w) { return '<a href="' + esc(w.href) + '" title="' + esc(w.title + (w.author ? "، " + w.author : "")) + '"><b>' + esc(w.title) + "</b><small>" + ar(w.printed) + "</small></a>"; }).join("") + "</div>";
    };
    $("years").onclick = function (e) { var x = e.target.closest("[data-y]"); if (x && !x.disabled) open(x); };
    var best = Object.keys(bins).sort(function (a, b) { return bins[b].length - bins[a].length; })[0]; if (best) open($("years").querySelector('[data-y="' + best + '"]'));
  }

  /* ---- dictionaries, books and the narrators' generations, from data/indexes.json ---- */
  var IX = null;
  function dict() {
    var d = IX.dictionaries.filter(function (x) { return x.dir === $("dsel").value; })[0]; if (!d) return;
    var mx = 1; for (var k in d.cells) mx = Math.max(mx, d.cells[k][0]);
    var h = "<span></span>" + AB.map(function (c) { return '<b data-c="' + c + '">' + c + "</b>"; }).join("");
    AB.forEach(function (bab) {
      h += '<b data-r="' + bab + '">' + bab + "</b>";
      AB.forEach(function (fasl) { var x = d.cells[bab + fasl]; h += x ? '<a href="/entry.html?id=' + encodeURIComponent("dict/" + d.id + "/e" + String(x[1]).padStart(5, "0")) + '" style="--a:' + (12 + 88 * Math.sqrt(x[0] / mx)).toFixed(0) + '%" data-b="' + bab + '" data-f="' + fasl + '" data-n="' + x[0] + '" aria-label="باب ' + bab + "، فصل " + fasl + ": " + count(x[0], W.root) + '"></a>' : "<span></span>"; });
    });
    $("lmx").innerHTML = h;
    $("dict-p").innerHTML = "يرتّب «" + esc(d.title) + "» " + count(d.roots, W.root) + " على <b>آخر حرف</b> فيها (الباب) ثم <b>أولها</b> (الفصل)، كالقافية. كل خلية جذور باب وفصل، وكلما غمق لونها كثرت، وتفتح على أول مادة فيها.";
  }
  function hover(e) {
    var a = e.target.closest && e.target.closest("#lmx a"), m = $("lmx"); $$("b.on", m).forEach(function (b) { b.classList.remove("on"); }); if (!a) return;
    var b = a.dataset.b, f = a.dataset.f; [m.querySelector('[data-r="' + b + '"]'), m.querySelector('[data-c="' + f + '"]')].forEach(function (x) { if (x) x.classList.add("on"); });
    $("lmx-out").innerHTML = "باب <b>" + b + "</b>، فصل <b>" + f + "</b>: " + count(+a.dataset.n, W.root) + ". اضغط لتفتح أول مادة فيها.";
  }
  $("lmx").addEventListener("mouseover", hover); $("lmx").addEventListener("focusin", hover);
  function book() {
    var b = IX.books.filter(function (x) { return x.id === $("bsel").value; })[0]; if (!b) return;
    var mx = 1, P = 0, Q = 0, every = b.parts.length > 60 ? 10 : 5; b.parts.forEach(function (p) { mx = Math.max(mx, p[0] + p[1]); P += p[0]; Q += p[1]; });
    $("sky").innerHTML = b.parts.map(function (p, i) { var n = i + 1, t = "الجزء " + ar(n) + ": " + count(p[0], W.line) + "، " + count(p[1], W.verse); return '<a href="/part.html?id=' + encodeURIComponent(b.id + "/part" + String(n).padStart(3, "0")) + '" title="' + t + '" aria-label="' + t + '"><i class="q" style="height:' + (p[1] / mx * 100).toFixed(1) + '%"></i><i class="p" style="height:' + (p[0] / mx * 100).toFixed(1) + '%"></i><span>' + (n % every === 0 ? ar(n) : "") + "</span></a>"; }).join("");
    $("book-p").textContent = "«" + b.title + "»، " + b.author + "، على أجزائه كما في نسخته: " + count(b.parts.length, W.part) + ". كل عمود جزء، وطوله ما وجد فيه البرنامج من اقتباسات.";
    $("sky-sum").textContent = "في الكتاب كله: " + count(P, W.line) + "، و" + count(Q, W.verse) + ".";
  }
  var TB = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة"];
  var TN = ["الصحابة", "كبار التابعين", "الوسطى من التابعين", "تلي الوسطى", "الصغرى من التابعين", "عاصروا الخامسة", "كبار أتباع التابعين", "الوسطى منهم", "الصغرى منهم", "كبار الآخذين عنهم", "الوسطى منهم", "صغارهم"];
  function tab() {
    var mx = Math.max.apply(null, IX.tabaqat);
    $("tab").innerHTML = IX.tabaqat.map(function (n, i) { var q = i === 0 ? "صحابي" : "من " + TB[i], t = "الطبقة " + TB[i] + "، " + TN[i] + ": " + count(n, W.man); return '<a href="/text.html?s=bio&amp;q=' + encodeURIComponent(q) + '" title="' + t + '" aria-label="' + t + '"><em>' + fmt(n) + '</em><i style="height:' + (n / mx * 100).toFixed(1) + '%"></i><span><b>' + ar(i + 1) + "</b><small>" + TN[i] + "</small></span></a>"; }).join("");
  }
  (function load() {
    json("/data/indexes.json").then(function (d) {
      IX = d;
      $("dsel").innerHTML = d.dictionaries.map(function (x) { return '<option value="' + x.dir + '">' + esc(x.title) + "</option>"; }).join("");
      $("bsel").innerHTML = d.books.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.title) + "، " + esc(x.author) + "</option>"; }).join("");
      var bayan = d.books.filter(function (x) { return /BayanWaTabyin/.test(x.id); })[0]; if (bayan) $("bsel").value = bayan.id;
      dict(); book(); tab();
    }).catch(function (e) { [["lmx", "المعاجم"], ["sky", "الكتب"], ["tab", "الطبقات"]].forEach(function (x) { fail($(x[0]), x[1], load)(e); }); });
  })();
  $("dsel").addEventListener("change", dict); $("bsel").addEventListener("change", book);
})();
