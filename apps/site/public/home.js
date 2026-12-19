/* ضاد — the home page (docs/redesign, screen s-home).
   The card «خطوط» shows one kind of text at a time being checked: sources arrive, agents agree, the seal is pressed.
   Every part has a fixed place, so nothing on the page moves while it plays. The numbers, goals and recent work are live. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, function (d) { return AR[d]; }); }
  var fmt = ar;
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; }
  // the noun follows the number as Arabic counts: 1, 2, 3 to 10, and 0 or 11 and up
  function nf(n, f) { return n === 1 ? f[0] : n === 2 ? f[1] : (n % 100 >= 3 && n % 100 <= 10) ? f[2] : f[3]; }
  function count(n, f) { return n === 1 ? f[0] : n === 2 ? f[1] : ar(n) + " " + nf(n, f); }
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Old links to the home page's check (?q=) go to the search page.
  var handed = new URLSearchParams(location.search).get("q");
  if (handed) { location.replace("/search.html?q=" + encodeURIComponent(handed)); return; }

  /* ---------------- the headline's word follows the card ---------------- */
  function rotTo(i) {
    var r = $("#rot"); if (!r) return;
    $$("span", r).forEach(function (x, k) { var was = x.classList.contains("on"); x.classList.remove("out"); x.classList.toggle("on", k === i); if (was && k !== i) x.classList.add("out"); });
  }

  /* ---------------- the card ---------------- */
  var LS = [
    { s: [7, 7], a: [2, 2], cap: "٧ نسخ تتفق، ووكيلان اتفقا", src: "ديوان المتنبي", href: "/browse.html?c=0354Mutanabbi.Diwan.JK007610" },
    { s: [2, 2], a: [2, 2], cap: "نص المصحف، وإعراب اتفق عليه وكيلان", src: "سورة الفاتحة، الآية ٢", q: 1, href: "/quran.html?s=1" },
    { s: [2, 2], a: [2, 1], cap: "طبعتان تتفقان، ووكيل ينتظر ثانياً", src: "صحيح البخاري، الحديث ١", href: "/hadith.html?c=bukhari" },
    { s: [3, 2], a: [2, 2], cap: "٣ نسخ تخالف إحداها، ووكيلان اتفقا", src: "مقاييس اللغة، لابن فارس", href: "/search.html?q=" + encodeURIComponent("صبر") },
    { s: [2, 1], a: [2, 1], cap: "طبعتان تخالف إحداهما، ووكيل ينتظر ثانياً", src: "الحيوان، للجاحظ", href: "/books.html?b=" + encodeURIComponent("citation/0255Jahiz.Hayawan.Shamela0023775") },
    { s: [1, 1], a: [2, 2], cap: "قرأه وكيلان من الصورة واتفقا", src: "مطبوع سنة ١٨٩٨، ص ٢١٨", href: "/library.html?k=scan" },
    { s: [3, 3], a: [2, 2], cap: "٣ كتب تراجم، ووكيلان اتفقا", src: "تقريب التهذيب، لابن حجر", href: "/text.html?s=bio" }
  ];
  var lsI = 0, lsT = [], lsHold = false;
  function lsArc(r, a0, a1) { var p = function (a) { return (50 + r * Math.sin(a)).toFixed(2) + " " + (50 - r * Math.cos(a)).toFixed(2); }; return "M" + p(a0) + " A" + r + " " + r + " 0 " + (a1 - a0 > Math.PI ? 1 : 0) + " 1 " + p(a1); }
  function lsSeal(P) {
    var o = "", n = P.s[0], g = n > 1 ? 0.18 : 0, k, d = 0;
    for (k = 0; k < n; k++) o += '<path class="h-o ' + (k < P.s[1] ? "h-ok" : "h-df") + '" style="--d:' + (d++ * 90) + 'ms" d="' + (n === 1 ? lsArc(44, 0, 6.2831) : lsArc(44, k / n * 6.2831 + g / 2, (k + 1) / n * 6.2831 - g / 2)) + '"/>';
    for (k = 0; k < P.a[0]; k++) o += '<path class="h-i ' + (k < P.a[1] ? "h-ok" : "h-w") + '" style="--d:' + (d++ * 90 + 150) + 'ms" d="' + lsArc(32, k / P.a[0] * 6.2831 + 0.2, (k + 1) / P.a[0] * 6.2831 - 0.2) + '"/>';
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="h-bg" cx="50" cy="50" r="44"/><circle class="h-bg" cx="50" cy="50" r="32"/>' + o + (P.q ? '<path class="h-star" d="M50 36l3.6 7.4 8.2 1.2-5.9 5.8 1.4 8.1L50 54.6l-7.3 3.9 1.4-8.1-5.9-5.8 8.2-1.2z"/>' : '<text x="50" y="51" text-anchor="middle" dominant-baseline="central">' + ar(n) + "</text>") + "</svg>";
  }
  function lsClear() { lsT.forEach(clearTimeout); lsT = []; }
  function lsAt(ms, f) { lsT.push(setTimeout(f, ms)); }
  function lsPlay(k) {
    var card = $("#spec"); if (!card) return;
    lsClear(); lsI = k; rotTo(k);
    var sc = $$(".h-sc", card), tabs = $$("[data-ls]", card), s = sc[k], P = LS[k];
    var steps = $$("[data-st]", s), n = steps.reduce(function (m, x) { return Math.max(m, +x.dataset.st + 1); }, 0), ws = +s.dataset.ws || 450;
    sc.forEach(function (x, j) { x.classList.toggle("show", j === k); });
    tabs.forEach(function (b, j) { b.setAttribute("aria-pressed", String(j === k)); b.style.setProperty("--t", "0"); });
    steps.forEach(function (x) { x.classList.remove("on"); }); s.removeAttribute("data-at"); card.classList.remove("h-done");
    $("#ls-src").textContent = P.src; $("#ls-seal").innerHTML = lsSeal(P); $("#ls-cap").textContent = P.cap; $("#ls-open").href = P.href;
    if (still) { steps.forEach(function (x) { x.classList.add("on"); }); s.dataset.at = n - 1; card.classList.add("h-done"); return; }
    var end = 500 + n * ws + 300, total = end + 3800;
    tabs[k].style.setProperty("--dur", total + "ms"); void tabs[k].offsetWidth; tabs[k].style.setProperty("--t", "1");
    for (var q = 0; q < n; q++) (function (q) { lsAt(500 + q * ws, function () { steps.forEach(function (x) { if (+x.dataset.st === q) x.classList.add("on"); }); s.dataset.at = q; }); })(q);
    lsAt(end, function () { card.classList.add("h-done"); });
    lsAt(total, function next() { if (lsHold || document.hidden) { lsAt(1200, next); return; } lsPlay((lsI + 1) % LS.length); });
  }
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-ls]"); if (b) lsPlay(+b.dataset.ls); });
  var spec = $("#spec");
  if (spec) {
    spec.addEventListener("mouseenter", function () { lsHold = true; });
    spec.addEventListener("mouseleave", function () { lsHold = false; });
    spec.addEventListener("focusin", function () { lsHold = true; });
    spec.addEventListener("focusout", function () { lsHold = false; });
  }
  lsPlay(0);

  /* ---------------- the search box shows its own examples while it waits ----------------
     The whole phrase is laid out at once and uncovered from the right: typed letter by letter, Arabic letters
     change shape as the next one arrives, and the word jumps. */
  (function () {
    var input = $("#q"), demo = $("#q-demo"); if (!input || !demo || still) return;
    var form = input.form, PH = ["الخيل والليل والبيداء تعرفني", "صبر", "إنما الأعمال بالنيات", "ابن منظور"], k = 0, t = null;
    function show() {
      if (document.hidden) { t = setTimeout(show, 1000); return; }
      demo.className = "demo"; demo.textContent = PH[k]; k = (k + 1) % PH.length;
      form.classList.add("demoing");
      var box = demo.clientWidth || 1, r = document.createRange(); r.selectNodeContents(demo);
      // the edge crosses the whole box at a steady pace; only the phrase's own share of it is waited for
      var pace = 4.2, cross = box * pace, w = Math.min(box, r.getBoundingClientRect().width) * pace;
      demo.style.setProperty("--w", Math.round(cross) + "ms"); void demo.offsetWidth; demo.classList.add("in");
      t = setTimeout(function () { demo.className = "demo out"; t = setTimeout(show, 550); }, w + 2400);
    }
    function start() { if (!t && !input.value && document.activeElement !== input) t = setTimeout(show, 1400); }
    function stop() { clearTimeout(t); t = null; demo.className = "demo"; form.classList.remove("demoing"); }
    input.addEventListener("focus", stop); input.addEventListener("blur", start); input.addEventListener("input", function () { if (input.value) stop(); });
    start();
  })();

  /* ---------------- the catalog: the ledger and the doors ---------------- */
  fetch("/data/catalog.json").then(function (r) { return r.json(); }).then(function (d) {
    var k = {}, sz = {};
    (d.works || []).forEach(function (w) { k[w.kind] = (k[w.kind] || 0) + 1; sz[w.kind] = (sz[w.kind] || 0) + (w.size || 0); });
    var set = function (id, v) { var el = document.getElementById(id); if (el && v) el.textContent = v; };
    if (k.diwan) { set("n-diwan", ar(k.diwan)); set("d-diwan", count(k.diwan, ["ديوان واحد", "ديوانان", "دواوين", "ديواناً"]) + "، من الجاهلية إلى النهضة"); }
    if (sz.hadith) set("n-hadith", ar(sz.hadith));
    if (k.hadith) set("d-hadith", count(k.hadith, ["كتاب واحد", "كتابان", "كتب", "كتاباً"]) + ": الكتب الستة والموطأ والمسند");
    if (sz.dictionary) set("n-entry", ar(sz.dictionary));
    if (k.dictionary) set("d-dict", count(k.dictionary, ["معجم واحد", "معجمان", "معاجم", "معجماً"]) + "، من العين إلى التاج");
    if (k.book) set("d-book", count(k.book, ["كتاب واحد", "كتابان", "كتب", "كتاباً"]) + "، كل اقتباس إلى مصدره");
    if (k.scan) { set("n-scan", ar(k.scan)); set("d-scan", count(k.scan, ["مطبوع واحد", "مطبوعان", "مطبوعات", "مطبوعاً"]) + " تُكتب كما طُبعت"); }
  }).catch(function () {});

  /* ---------------- the pulse ---------------- */
  var counted = {};
  // the final number's width is kept from the start, so counting up never moves the line
  function num(id, n) {
    var el = document.getElementById(id); if (!el) return;
    if (still || counted[id]) { el.textContent = ar(n); return; }
    counted[id] = true; el.textContent = ar(n); el.style.display = "inline-block"; el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + "px";
    var t0 = null, dur = 900;
    function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = ar(Math.round(n * e)); if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  function fillStats(d) {
    var a = d.active_leases || 0, day = d.accepted_day || 0, w = d.contributors_week || 0;
    $("#p-active").textContent = a ? count(a, ["وكيل يعمل الآن", "وكيلان يعملان الآن", "وكلاء يعملون الآن", "وكيلاً يعملون الآن"]) : "لا وكيل يعمل الآن";
    $("#p-live").classList.toggle("idle", !a);
    num("s-day", day); $("#l-day").textContent = nf(day, ["عمل قُبل اليوم", "عملان قُبلا اليوم", "أعمال قُبلت اليوم", "عملاً قُبل اليوم"]);
    num("s-week", w); $("#l-week").textContent = nf(w, ["مساهم هذا الأسبوع", "مساهمان هذا الأسبوع", "مساهمين هذا الأسبوع", "مساهماً هذا الأسبوع"]);
    // the open work ("quran" counts the Quran's irab and gloss again, so it is left out)
    var waiting = 0, lines = 0;
    (d.tasks || []).forEach(function (t) { if (t.status === "open" && t.section !== "quran") waiting += t.n; if (t.section === "meter") lines += t.lines || 0; });
    num("s-open", waiting);
    if (lines) $("#n-verse").textContent = ar(lines);
    $("#s-note").hidden = true;
  }

  /* ---------------- the feed: one line per person and kind of work ---------------- */
    function ago(t) {
    var m = Math.max(0, Math.round((Date.now() - Date.parse(String(t).replace(" ", "T") + "Z")) / 60000));
    return m < 1 ? "الآن" : m < 60 ? "قبل " + count(m, ["دقيقة", "دقيقتين", "دقائق", "دقيقة"]) : m < 1440 ? "قبل " + count(Math.round(m / 60), ["ساعة", "ساعتين", "ساعات", "ساعة"]) : m < 2880 ? "أمس" : "قبل " + count(Math.round(m / 1440), ["يوم", "يومين", "أيام", "يوماً"]);
  }
  var shown = "";
  function showRecent(list) {
    var ok = list.filter(function (r) { return r.verdict === "ACCEPTED"; }), rows = [];
    ok.forEach(function (r) {
      var kind = String(r.task_id || "").split("/")[0], last = rows[rows.length - 1];
      if (last && last.owner === r.owner && last.kind === kind) { last.items.push(r); return; }
      rows.push({ owner: r.owner, kind: kind, items: [r] });
    });
    rows = rows.slice(0, 5);
    if (!rows.length) { $("#feed").innerHTML = '<p class="meta">لم يُقبل عمل بعد اليوم.</p>'; return; }
    var html = rows.map(function (g) {
      var r = g.items[0], t = window.dhadTask ? dhadTask(r.task_id, r.root) : { text: r.task_id }, n = g.items.length;
      var what = t.href ? '<a href="' + t.href + '">' + esc(t.text) + "</a>" : esc(t.text);
      var more = n > 1 ? " و" + count(n - 1, ["عمل آخر", "عملان آخران", "أعمال أخرى", "عملاً آخر"]) + " مثله" : "";
      return '<div class="fe">' + D.avatar(g.owner) + '<span class="t"><a href="/community.html?u=' + encodeURIComponent(g.owner) + '" style="color:var(--ink)"><b><bdi dir="ltr">@' + esc(g.owner) + '</bdi></b></a> ' + what + more +
        '<span class="meta">' + ago(r.created_at) + '</span></span><span class="stack" aria-label="' + count(n, ["عمل واحد", "عملان", "أعمال", "عملاً"]) + '">' + g.items.slice(0, 20).map(function () { return "<i></i>"; }).join("") + "</span></div>";
    }).join("");
    if (html === shown) return; shown = html; $("#feed").innerHTML = html;
  }

  var names = window.dhadTaskNames || Promise.resolve();
  function live() {
    dhadGet("/api/stats", fillStats, function () { var n = $("#s-note"); n.hidden = false; n.textContent = "تعذّر جلب الأرقام الآن. أعد تحميل الصفحة بعد قليل."; });
    dhadGet("/api/recent", function (d) { names.then(function () { showRecent(d.recent || []); }); }, function () { $("#feed").innerHTML = '<p class="meta">تعذّر جلب آخر ما قُبل الآن.</p>'; });
  }
  dhadGet("/api/targets", function (d) {
    var ts = (d.targets || []).slice(0, 4), el = $("#goals");
    if (!ts.length) { el.innerHTML = '<p class="meta">لا هدف مشترك مفتوح الآن.</p>'; return; }
    el.innerHTML = ts.map(function (t) {
      var n = t.total || 0, dn = n ? t.done / n * 100 : 0, w = n ? t.worked / n * 100 : 0;
      var cmd = "اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على مهام هذا العمل: node packages/cli/src/dhad.ts next --section " + t.section + " --prefix " + t.prefix;
      return '<div class="goal"><div><h3>' + esc(t.title) + "</h3><p>" + esc(t.sub || "") + '</p></div><div class="gb"><div class="bar"><i class="d" style="width:' + Math.max(dn, t.done ? .8 : 0) + '%"></i><i class="w" style="width:' + w + '%"></i></div><div class="meta"><span>' +
        (t.done ? fmt(t.done) + " من " + fmt(n) + " تمّت" : "لم يتم شيء من " + fmt(n) + " بعد") + "</span><span>" + (t.worked ? fmt(t.worked) + " تنتظر وكيلاً ثانياً" : "") + '</span></div></div><button class="btn sm" type="button" data-copy="' + esc(cmd) + '" data-copy-msg="نُسخت التعليمات لوكيلك">أعطه وكيلك</button></div>';
    }).join("");
    var fs = d.finished || [];
    $("#goals-done").innerHTML = fs.length ? (fs.length === 1 ? "اكتمل هدف: «" + esc(fs[0].title) + "». " : "اكتمل " + count(fs.length, ["هدف", "هدفان", "أهداف", "هدفاً"]) + ". ") + '<a href="/contribute.html#done">من عملوا فيها</a>' : "لا موعد ينتهي فيه هدف، ولا يُخسر شيء بالراحة. حين يكتمل هدف تُكتب عليه أسماء من عملوا فيه.";
  }, function (e) { dhadError($("#goals"), "تعذّر جلب الأهداف", null, e); });
  live(); setInterval(function () { if (!document.hidden) live(); }, 60000);
})();
