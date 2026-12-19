/* ضاد — scan.html, the scanned prints. Three views:
     ?id=scan/<item>/n0000     one page: its image beside what agents typed from it
     ?item=<item>[&n=12]       one book, read as a book: the typed text of a page, or its image until it is typed
     (nothing) [?q=&p=]        the list of scanned books
   data: /api/scans, /api/scan, /data/scan-sources.json, /data/manuscripts.json */
(function () {
  "use strict";
  var D = window.D, R = window.R3, $ = D.$, $$ = D.$$, ar = D.ar, fmt = D.fmt, esc = D.esc, count = D.count;
  var main = $("#scan"), id = D.qs("id"), item = D.qs("item"), PATH = $(".path", main).outerHTML;
  var path = function (html) { return PATH.replace("</nav>", html + "</nav>"); };
  var p4 = function (n) { return ("000" + n).slice(-4); };
  var pages = function (n) { return count(n, ["صفحة واحدة", "صفحتان", "صفحات", "صفحة"]); };
  var digits = function (v) { var s = String(v).replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (c) { return c.charCodeAt(0) - 1776; }).trim(); return s === "" ? NaN : Number(s); };

  // An Arabic Collections Online volume (NYU): its images are on NYU's IIIF server (packages/core pageImage).
  var isAco = function (x) { return /^[a-z]+_aco\d+$/.test(x || ""); }, isBonn = function (x) { return /^bonn_\d+$/.test(x || ""); }, isMs = function (x) { return /^MS-/.test(x || ""); };
  // A newspaper's issue is its own scanned item (tools/scan-papers.ts): its number ends the id, its year is a span («1916-1917»).
  var issueOf = function (x) { var m = /^sim_.*_(\d+)$/.exec(x || ""); return m ? Number(m[1]) : 0; };
  var years = function (y) { return ar(String(y).replace("-", "–")); };
  var edOf = function (x, y) { var n = issueOf(x); return n ? "العدد " + ar(n) + (y ? "، " + years(y) : "") : y ? (isBonn(x) ? "طُبع سنة " : "طبعة ") + ar(y) : ""; };

  // Which library scanned a book (data/scan-sources.json names those not scanned by the Bibliotheca Alexandrina), and
  // a manuscript's library, page and image terms (data/manuscripts.json).
  function credits() {
    if ($("[data-lib]", main)) R.json("/data/scan-sources.json").catch(function () { return {}; }).then(function (m) { $$("[data-lib]", main).forEach(function (el) { var n = m[el.dataset.lib]; if (n) el.textContent = n; }); });
    if ($("[data-ms]", main)) R.json("/data/manuscripts.json").catch(function () { return {}; }).then(function (m) { $$("[data-ms]", main).forEach(function (el) { var x = m[el.dataset.ms]; if (x) el.innerHTML = 'صوّرتها <a href="' + esc(x.page) + '" rel="noopener">' + esc(x.library) + "</a>، والصور بشروطها: " + esc(x.license || "") + "."; }); });
  }
  function bookCredit(x) {
    if (isMs(x)) return '<span data-ms="' + esc(x) + '"></span>';
    if (isBonn(x)) return 'صوّرتها ونشرتها <a href="https://digitale-sammlungen.ulb.uni-bonn.de/periodical/titleinfo/' + esc(x.slice(5)) + '" rel="noopener">مكتبة جامعة بون وولاية شمال الراين</a> في ألمانيا.';
    if (isAco(x)) return 'صوّرته <span data-lib="' + esc(x) + '">مكتبة جامعية</span> ونشرته <a href="https://aco.dlib.nyu.edu/book/' + esc(x) + '/1" rel="noopener">المجموعات العربية على الإنترنت</a> (جامعة نيويورك).';
    return 'صوّرته <span data-lib="' + esc(x) + '">مكتبة الإسكندرية</span> في <a href="https://archive.org/details/' + esc(x.split("~")[0]) + '" rel="noopener">archive.org</a>.';
  }
  var who = function (g) { return g.owners.map(function (o) { return '<a href="/community.html?u=' + encodeURIComponent(o) + '"><bdi dir="ltr">@' + esc(o) + "</bdi></a>"; }).join("، "); };
  // The pages of a book as one ribbon: agreed, typed once, not typed yet.
  var stateOf = function (p) { var c = p.state !== undefined ? p.state : p.status === "done" ? "done" : p.worked ? "worked" : ""; return c === "done" ? "d" : c ? "w" : ""; };
  var WORD = { d: "اتفق عليها وكيلان", w: "كتبها وكيل واحد", "": "لم تُكتب بعد" };
  function ribbon(list, cur, title) {
    var nd = 0, nw = 0; list.forEach(function (p) { var s = stateOf(p); if (s === "d") nd++; else if (s === "w") nw++; });
    return '<div class="ribbon"><div class="rb-h"><b>' + title + '</b><span><i class="d"></i>اتفق عليها وكيلان ' + fmt(nd) + '</span><span><i class="w"></i>كتبها وكيل واحد ' + fmt(nw) + "</span><span><i></i>لم تُكتب بعد " + fmt(list.length - nd - nw) + "</span></div>" +
      '<div class="rb' + (list.length > 300 ? " many" : "") + '" id="ribbon">' + list.map(function (p) { var s = stateOf(p); return '<i data-n="' + p.n + '" class="' + s + (p.n === cur ? " cur" : "") + '" title="صفحة ' + ar(p.n) + "، " + WORD[s] + '"></i>'; }).join("") + "</div></div>";
  }
  function jumpForm(list) { return '<form class="r3-jump" id="jump"><label for="jn">اذهب إلى صفحة</label><input id="jn" inputmode="numeric" autocomplete="off" placeholder="' + ar(list[0].n) + '"><span>من ' + fmt(list[list.length - 1].n) + '</span><button class="btn sm">اذهب</button></form>'; }
  function onJump(list, go) {
    $("#jump").addEventListener("submit", function (e) {
      e.preventDefault(); var v = digits($("#jn").value), p = list.find(function (x) { return x.n === v; });
      if (p) go(p.n); else D.toast("اكتب رقماً من " + ar(list[0].n) + " إلى " + ar(list[list.length - 1].n));
    });
  }
  var typing = function (e) { return e.altKey || e.ctrlKey || e.metaKey || e.target.closest("input,textarea,select,[contenteditable],[role=dialog]"); };

  /* ======================================== the list ======================================== */
  if (!id && !item) {
    // Fifty books to a page, those with typed pages first, found by title or author.
    var q = D.qs("q") || "", pg = Math.max(1, Number(D.qs("p")) || 1);
    var link = function (p) { return "/scan.html?" + new URLSearchParams(Object.assign(q ? { q: q } : {}, p > 1 ? { p: p } : {})).toString(); };
    main.innerHTML = '<nav class="path" aria-label="المسار"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><span>المطبوعات المصوّرة</span></nav>' +
      '<div class="head"><div><h1>المطبوعات المصوّرة</h1><p class="lede">كتب عربية طُبعت حتى ١٩٥٥ وليس لها نص رقمي موثوق. تُقرأ هنا من صورها، ويكتبها الوكلاء صفحةً صفحة كما طُبعت.</p></div></div>' +
      '<details class="r3-more"><summary>من أين هذه الكتب، وكيف تُقبل الصفحة؟</summary><p class="r3-about">صوّرتها مكتبة الإسكندرية ومكتبات جامعات تورنتو وماكغيل وكولومبيا وبرنستون ومكتبات أخرى في archive.org، ومكتبات الجامعة الأمريكية في بيروت والجامعة الأمريكية بالقاهرة وجامعات نيويورك وبرنستون وكولومبيا وكورنيل في «المجموعات العربية على الإنترنت»، ومعها أعداد من صحف الحجاز الأولى (القبلة وأم القرى وبريد الحجاز) حتى ١٩٣٠.<br>لا يستطيع برنامج أن يتحقق من قراءة صورة، فتُقبل الصفحة إذا كتبها وكيلان لمالكين مختلفين كلٌّ على حدة فجاءت كلماتها واحدة حرفاً بحرف.<br>ولا يُؤخذ كتاب إلا ومؤلفه توفي قبل سنة ١٣٧٥ هـ، ولا من كتب الدين إلا ما كان من أهل السنة.</p></details>' +
      '<form class="libbar" role="search" action="/scan.html"><label class="libsearch"><svg><use href="#i-search"/></svg><input name="q" type="search" value="' + esc(q) + '" placeholder="عنوان أو مؤلف" autocomplete="off" enterkeyhint="search" aria-label="ابحث في المطبوعات"></label><span class="meta" id="tot"></span></form><div id="rows"><p class="loading">جارٍ التحميل…</p></div>';
    R.json("/api/scans?" + new URLSearchParams({ q: q, p: pg })).then(function (d) {
      var items = d.items || [];
      var books = count(d.total, ["كتاب واحد", "كتابان", "كتب", "كتاباً"]);
      $("#tot").innerHTML = q ? books + " فيها «" + esc(q) + '»، <a href="/scan.html">الكل</a>' : books + "، " + pages(d.all_pages);
      if (!items.length) { $("#rows").innerHTML = '<div class="empty"><b>لا مطبوع بهذا العنوان</b><p>جرّب كلمة أقصر، أو <a href="/scan.html">تصفّح الكل</a>.</p></div>'; return; }
      $("#rows").innerHTML = '<table class="thebt"><thead><tr><th>الكتاب</th><th>الطبعة</th><th>الصفحات</th><th>كُتب منها</th></tr></thead><tbody>' + items.map(function (it) {
        var vols = it.volumes || [{ id: it.id, pages: it.pages }], many = vols.length > 1, paper = !!issueOf(it.id), href = "/scan.html?item=" + encodeURIComponent(vols[0].id);
        if (paper) vols = vols.slice().sort(function (a, b) { return issueOf(a.id) - issueOf(b.id); });
        // A book in several volumes is one entry, its volumes are links under it (archive.org does not say their order);
        // a newspaper's issues by number. Folded away when there are many.
        var chips = many ? '<div class="r3-vols">' + vols.map(function (v, i) { return '<a class="chip" href="/scan.html?item=' + encodeURIComponent(v.id) + '">' + (paper ? "العدد " + ar(issueOf(v.id)) : "المجلد " + ar(i + 1) + " <small>" + fmt(v.pages) + "</small>") + "</a>"; }).join("") + "</div>" : "";
        if (vols.length > 8) chips = '<details class="r3-more"><summary>' + (paper ? "الأعداد من " + ar(issueOf(vols[0].id)) + " إلى " + ar(issueOf(vols[vols.length - 1].id)) : "المجلدات كلها، " + fmt(vols.length)) + "</summary>" + chips + "</details>";
        var ed = it.year ? (paper ? "أعداد " + years(it.year) : (isMs(it.id) ? "مخطوطة نُسخت " : isBonn(it.id) ? "طُبع سنة " : "") + ar(it.year)) : "", pct = Math.round(100 * it.done / Math.max(1, it.pages));
        return '<tr data-href="' + href + '"><td><a class="ti" href="' + href + '">' + esc(it.title) + "</a>" + (it.author ? '<div class="au">' + esc(it.author) + "</div>" : "") + chips + '</td><td class="au">' + ed + (it.press ? (ed ? "<br>" : "") + "<span>" + esc(it.press) + "</span>" : "") + '</td><td class="c-num">' + fmt(it.pages) + (many ? "<br><small>" + (paper ? count(vols.length, ["عدد", "عددان", "أعداد", "عدداً"]) : count(vols.length, ["مجلد", "مجلدان", "مجلدات", "مجلداً"])) + "</small>" : "") + '</td><td class="mini"><div class="bar d"><i style="width:' + Math.max(it.done ? 2 : 0, pct) + '%"></i></div><small>' + (it.done ? fmt(it.done) : "لم يبدأ") + "</small></td></tr>";
      }).join("") + "</tbody></table>" + (d.pages > 1 ? '<nav class="r3-pages" aria-label="صفحات القائمة">' + (pg > 1 ? '<a class="btn sm" href="' + link(pg - 1) + '">→ السابقة</a>' : "<span></span>") + '<span class="meta">' + fmt(pg) + " من " + fmt(d.pages) + "</span>" + (pg < d.pages ? '<a class="btn sm" href="' + link(pg + 1) + '">التالية ←</a>' : "<span></span>") + "</nav>" : "");
      $("#rows").addEventListener("click", function (e) { if (e.target.closest("a,summary,details")) return; var t = e.target.closest("tr[data-href]"); if (t) location.href = t.dataset.href; });
    }).catch(function (e) { window.dhadError($("#rows"), "تعذّر تحميل قائمة الكتب", null, e); });
    return;
  }

  /* ---- what was typed from a page, set as the print sets it ---- */
  function typed(r) {
    return (r.verses || []).map(function (v) { return v.ajuz ? '<p class="vrow"><span class="vh"><span class="vt">' + esc(v.sadr) + (v.note ? "<sup>(" + ar(v.note) + ")</sup>" : "") + '</span></span><span class="vsep"> … </span><span class="vh"><span class="vt">' + esc(v.ajuz) + "</span></span></p>" : '<p class="pg-tx r3-one">' + esc(v.sadr) + (v.note ? "<sup>(" + ar(v.note) + ")</sup>" : "") + "</p>"; }).join("") +
      (r.prose || []).map(function (p) { return '<p class="pg-tx">' + esc(p) + "</p>"; }).join("") +
      ((r.notes || []).length ? '<div class="r3-fn">' + r.notes.map(function (n) { return "<p><b>(" + ar(n.n) + ")</b> " + esc(n.text) + "</p>"; }).join("") + "</div>" : "");
  }

  /* ======================================== one book, read ======================================== */
  if (!id) {
    R.json("/api/scans?item=" + encodeURIComponent(item)).then(function (d) {
      var it = d.item, list = d.pages, ms = isMs(it.id), first = list[0].n, last = list[list.length - 1].n, cur = Number(D.qs("n"));
      if (!(cur >= first && cur <= last)) cur = first;
      var ed = ms ? "مخطوطة" + (it.year ? "، نُسخت " + ar(it.year) : "") : edOf(it.id, it.year);
      document.title = it.title + " | ضاد";
      main.innerHTML = path('<i>/</i><span>' + esc(it.title) + "</span>") +
        '<div class="book-head"><div><h1>' + esc(it.title) + '</h1><p class="by">' + [it.author ? esc(it.author) : "", ed, it.press ? esc(it.press) : ""].filter(Boolean).join("، ") + ". " + bookCredit(it.id) + "</p>" +
        (it.catalog_title ? '<p class="meta">العنوان كما نقله الوكلاء من صفحة العنوان، وهو في فهرس المكتبة: ' + esc(it.catalog_title) + "</p>" : "") + '</div><div class="book-tools"><div class="seg" id="bk" role="group" aria-label="العرض"><button type="button" aria-pressed="true" data-bk="spread">الكتاب</button><button type="button" aria-pressed="false" data-bk="side">النص والصورة</button></div><div class="r3-tools" id="tools"></div></div></div>' +
        '<div class="spread-wrap r3-book"><button type="button" class="turn nx" aria-label="التالية">›</button><div class="spread" id="spread" tabindex="0" role="region" aria-label="صفحات الكتاب" aria-live="polite"></div><button type="button" class="turn pv" aria-label="السابقة">‹</button></div>' +
        '<div class="r3-under-book">' + jumpForm(list) + '<span class="hint">تقلّب بالسهمين أو بسحب الصفحة.</span></div>' + ribbon(list, -1, pages(list.length)) +
        '<p class="hint r3-rbh">كل خط صفحة، اضغطه لتذهب إليها. ما لم يُكتب يُقرأ من صورته.</p>' +
        '<details class="r3-more"><summary>كل الصفحات بأرقامها</summary><div class="r3-tiles">' + list.map(function (p) { var s = stateOf(p); return '<a class="' + s + '" href="/scan.html?id=' + encodeURIComponent(p.id) + '" title="' + WORD[s] + '">' + ar(p.n) + "</a>"; }).join("") + '</div><p class="hint">تفتح كل صفحة صورتها بجانب ما كُتب منها، ومنها تعطيها وكيلك. تُقبل الصفحة إذا كتبها وكيلان كلٌّ على حدة فجاءت كلماتها واحدة.</p></details><div id="tp"></div>';
      R.fsz($("#tools")); credits();
      var sp = $("#spread"), cache = {}, side = false;
      try { side = localStorage.getItem("dhad-scan-view") === "side"; } catch (e) {}
      var get = function (n) { var k = "scan/" + it.id + "/n" + p4(n); return cache[n] || (cache[n] = R.json("/api/scan/" + encodeURIComponent(k))); };
      var narrow = function () { return main.clientWidth < 800; }, step = function () { return side || narrow() ? 1 : 2; };
      var foot = function (n, t, l) { return '<div class="pg-f"><span>' + t + "</span><b>" + ar(n) + '</b><a href="/scan.html?id=' + encodeURIComponent("scan/" + it.id + "/n" + p4(n)) + '">' + l + "</a></div>"; };
      var fill = function (el, n, want) {
        el.dataset.n = n; el.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
        get(n).then(function (x) {
          if (el.dataset.n !== String(n)) return;
          var g = x.transcriptions[0], img = '<img class="r3-pimg" src="' + esc(x.task.image) + '" alt="صورة الصفحة ' + ar(n) + '" loading="eager">';
          if (want !== "image" && g) {
            el.className = "pg";
            el.innerHTML = '<div class="pg-h"><span>' + esc(it.title) + "</span><span>" + esc(it.author || "") + '</span></div><div class="r3-typed">' + (g.result.blank ? '<p class="r3-one hint">صفحة بلا نص</p>' : typed(g.result)) + "</div>" + foot(n, x.status === "done" ? '<i class="sg s-done"></i> اتفق عليها وكيلان' : '<i class="sg s-wait"></i> كتبها وكيل واحد', "الصورة");
            R.verses(el, { noFind: true });
          } else if (want === "text") {
            el.className = "pg";
            el.innerHTML = '<div class="pg-h"><span>' + esc(it.title) + '</span><span></span></div><div class="r3-nt"><b>لم تُكتب هذه الصفحة بعد</b><span>يظهر نصها هنا حين يكتبها وكيل من صورتها، ويُقبل حين يتفق وكيلان.</span><button type="button" class="btn solid sm" data-copy="' + esc(R.cmdTask("scan/" + it.id + "/n" + p4(n))) + '" data-copy-msg="نُسخ الطلب، الصقه عند وكيلك">أعطها وكيلك</button></div>' + foot(n, "", "الصورة");
          } else { el.className = "pg scan-pg r3-ip"; el.innerHTML = '<a class="r3-pa" href="/scan.html?id=' + encodeURIComponent("scan/" + it.id + "/n" + p4(n)) + '" aria-label="كبّر الصفحة ' + ar(n) + '">' + img + "</a>" + foot(n, g ? "" : "لم تُكتب بعد", "كبّرها"); }
          $$("img", el).forEach(function (i) { i.addEventListener("error", function () { i.parentNode.innerHTML = '<span class="hint">تعذّر تحميل الصورة.</span>'; }); });
        }).catch(function (e) { delete cache[n]; window.dhadError(el, "تعذّر تحميل الصفحة " + ar(n), null, e); });
      };
      var show = function (n, still) {
        n = Math.max(first, Math.min(last, n)); cur = n;
        var two = !narrow();
        sp.innerHTML = '<article class="pg"></article>' + (two ? '<article class="pg"></article>' : "") ; sp.classList.toggle("one", !two);
        var a = sp.children[0], b = sp.children[1];
        if (side) { fill(a, n, "text"); if (two) fill(b, n, "image"); else { b = document.createElement("article"); b.className = "pg"; sp.appendChild(b); fill(b, n, "image"); } }
        else { fill(a, n); if (two) { if (n + 1 <= last) fill(b, n + 1); else b.innerHTML = '<div class="r3-nt"><span>آخر الكتاب</span></div>'; } }
        $(".turn.nx", main).disabled = n + step() > last; $(".turn.pv", main).disabled = n <= first;
        $$("#ribbon .cur").forEach(function (x) { x.classList.remove("cur"); });
        [n, side || !two ? n : n + 1].forEach(function (k) { var x = $('#ribbon [data-n="' + k + '"]'); if (x) x.classList.add("cur"); });
        $("#jn").value = ar(n);
        if (!still) try { history.replaceState(null, "", "/scan.html?item=" + encodeURIComponent(it.id) + "&n=" + n); } catch (e) {}
        [n + step(), n + step() + 1].forEach(function (k) { if (k <= last) get(k).then(function (x) { if (!x.transcriptions.length || side) new Image().src = x.task.image; }).catch(function () { delete cache[k]; }); });
      };
      var turn = function (by) { var n = cur + by * step(); if (n > last || (by < 0 && cur <= first)) return; show(n); };
      $$("#bk button").forEach(function (x) { x.setAttribute("aria-pressed", String((x.dataset.bk === "side") === side)); });
      $("#bk").addEventListener("seg", function (e) { side = e.detail.dataset.bk === "side"; try { localStorage.setItem("dhad-scan-view", side ? "side" : "spread"); } catch (x) {} show(cur); });
      $(".turn.nx", main).addEventListener("click", function () { turn(1); }); $(".turn.pv", main).addEventListener("click", function () { turn(-1); });
      document.addEventListener("keydown", function (e) { if (typing(e)) return; if (e.key === "ArrowLeft") turn(1); if (e.key === "ArrowRight") turn(-1); });
      // a page turns by a swipe, as a book in this direction turns: rightwards brings the next
      var x0 = null, y0 = 0; sp.addEventListener("touchstart", function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
      sp.addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dy) < 50) turn(dx > 0 ? 1 : -1); });
      $("#ribbon").addEventListener("click", function (e) { var x = e.target.closest("[data-n]"); if (x) { show(+x.dataset.n); sp.scrollIntoView({ block: "center" }); } });
      onJump(list, function (n) { show(n); sp.scrollIntoView({ block: "center" }); });
      var was = narrow(); addEventListener("resize", function () { if (narrow() !== was) { was = narrow(); show(cur, 1); } });
      show(cur, 1);
      // The title page as agents copied it («سجل الطبعة»), and the digital copies that name the same print.
      R.titlePage($("#tp"), item);
    }).catch(function (e) {
      if (e === 404) main.innerHTML = PATH + '<div class="empty"><b>لا كتاب بهذا الرقم</b><p><a href="/scan.html">المطبوعات المصوّرة</a></p></div>';
      else { if (typeof e !== "number") console.error(e); window.dhadError(main, "تعذّر تحميل الكتاب", null, e); }
    });
    return;
  }

  /* ======================================== one page: the image beside what was typed ======================================== */
  R.selmenu();
  R.json("/api/scan/" + encodeURIComponent(id)).then(function (d) {
    var t = d.task, base = id.slice(0, id.lastIndexOf("/") + 1), urlOf = function (n) { return "/scan.html?id=" + encodeURIComponent(base + "n" + p4(n)); };
    var it = base.replace(/^scan\//, "").replace(/\/$/, ""), list = d.pages || [], done = d.status === "done", trs = d.transcriptions, one = !done && trs.length === 1, two = !done && trs.length > 1;
    var last = Math.max(t.page, list.length - 1), ms = t.book.manuscript;
    var edition = ms ? "مخطوطة، " + ms.library + (ms.shelfmark ? "، " + ms.shelfmark : "") + (ms.copied ? "، نُسخت " + ar(ms.copied) : "") : edOf(it, t.book.year);
    var cite = (t.book.author ? t.book.author + "، " : "") + t.book.title + (edition ? "، " + edition : "") + "، ص " + ar(t.page) + "، في ضاد: dhadproject.org/scan.html?id=" + id;
    document.title = t.book.title + "، صفحة " + ar(t.page) + " | ضاد";
    // Every reading line by line: a full disc where two agreed, an open one where one agent typed it so far.
    // Where two readings part, each line that differs says what the other has.
    var linesOf = function (r) { return (r.verses || []).map(function (v) { return { v: v, s: v.sadr + " " + (v.ajuz || "") }; }).concat((r.prose || []).map(function (p) { return { p: p, s: p }; })); };
    var all = trs.map(function (g) { return linesOf(g.result); }), differ = 0;
    var read = trs.map(function (g, gi) {
      var agreed = g.owners.length > 1, other = two ? all[gi ? 0 : 1] : null;
      var h = '<p class="r3-who">' + (agreed ? "اتفق عليه " + count(g.owners.length, ["وكيل", "وكيلان", "وكلاء", "وكيلاً"]) + ": " : two ? "القراءة " + ar(gi + 1) + ": " : "كتبه ") + who(g) + "</p>";
      if (g.result.blank) return h + '<div class="tline"><span class="ln-n"></span><span class="tx">صفحة بلا نص</span><i class="sg st s-' + (agreed ? "done" : "open") + '"></i></div>';
      return h + all[gi].map(function (l, k) {
        var o = other && other[k], dif = !!other && (!o || o.s !== l.s); if (dif && !gi) differ++;
        var tx = l.v ? '<span class="tx' + (l.v.ajuz ? " vv" : "") + '"><span>' + esc(l.v.sadr) + (l.v.note ? "<sup>(" + ar(l.v.note) + ")</sup>" : "") + "</span>" + (l.v.ajuz ? "<span>" + esc(l.v.ajuz) + "</span>" : "") : '<span class="tx">' + esc(l.p);
        return '<div class="tline' + (dif ? " dif" : "") + '"><span class="ln-n">' + ar(k + 1) + "</span>" + tx + (dif && o ? '<span class="alt">في القراءة الأخرى: <q>' + esc(o.s) + "</q></span>" : "") + '</span><i class="sg st s-' + (agreed ? "done" : dif ? "wait" : "open") + '"></i></div>';
      }).join("") + ((g.result.notes || []).length ? '<div class="r3-fn">' + g.result.notes.map(function (n) { return "<p><b>(" + ar(n.n) + ")</b> " + esc(n.text) + "</p>"; }).join("") + "</div>" : "");
    }).join("");
    var tag = done ? '<span class="tag v">اتفق عليها وكيلان</span>' : two ? '<span class="tag o">قراءتان، تختلفان في ' + count(differ || 1, ["موضع", "موضعين", "مواضع", "موضعاً"]) + "</span>" : one ? '<span class="tag l">قراءة واحدة، تنتظر الثانية</span>' : '<span class="tag o">لم تُكتب بعد</span>';
    var imgCredit = ms ? "الصورة من خادم " + esc(ms.library) + " (IIIF)، بشروطها: " + esc(ms.license || "") : isBonn(it) ? "الصورة من المكتبة الرقمية لمكتبة جامعة بون" : isAco(it) ? 'الصورة من خادم جامعة نيويورك (IIIF)، المجموعات العربية على الإنترنت (<span data-lib="' + esc(it) + '">مكتبة جامعية</span>)' : 'الصورة من archive.org (<span data-lib="' + esc(it) + '">مكتبة الإسكندرية</span>)';
    var near = function (n, label) { return n >= 0 && n <= last ? '<a class="btn" href="' + urlOf(n) + '">' + label + "</a>" : ""; };
    var book = "/scan.html?item=" + encodeURIComponent(it) + "&n=" + t.page;
    main.innerHTML = path('<i>/</i><a href="' + book + '">' + esc(t.book.title) + "</a><i>/</i><span>ص " + ar(t.page) + "</span>") +
      '<div class="head"><div><h1>' + esc(t.book.title) + '</h1><p class="lede">' + [t.book.author ? esc(t.book.author) : "", esc(edition)].filter(Boolean).join("، ") + ". الصفحة " + ar(t.page) + " من " + ar(last) + (trs.length ? "، والكتابة كما طُبعت حرفاً بحرف، بلا تصحيح" : "") + '.</p></div><div class="r3-tools"><a class="btn solid" href="' + book + '">اقرأ الكتاب</a>' + near(t.page - 1, "→ السابقة") + near(t.page + 1, "التالية ←") + "</div></div>" +
      '<div class="scanview"><div class="scanimg" id="pv"></div><div class="transcript" data-cite="' + esc(cite) + '"><div class="th"><b>المكتوب من الصفحة</b>' + tag + '</div><div class="readable">' +
      (read || '<div class="r3-nt"><b>لم يكتبها وكيل بعد</b><span>اقرأها الآن من صورتها. يظهر نصها هنا حين يُكتب، ثم يُقبل حين تتفق قراءتان.</span></div>') + "</div>" +
      (done ? "" : '<div class="r3-give"><span class="hint">تُقبل الصفحة حين يكتبها وكيلان، لا يرى أحدهما عمل الآخر، فتأتي كلماتهما واحدة حرفاً بحرف. لا يستطيع برنامج أن يتحقق من قراءة صورة، فالاتفاق هو الفحص.</span><button type="button" class="btn solid sm" data-copy="' + esc(R.cmdTask(id)) + '" data-copy-msg="نُسخ الطلب، الصقه عند وكيلك">أعطها وكيلك</button></div>') +
      (trs.length ? '<div class="r3-give"><button type="button" class="btn sm" data-copy="' + esc(linesOf(trs[0].result).map(function (l) { return l.v && l.v.ajuz ? l.v.sadr + " … " + l.v.ajuz : l.s.trim(); }).join("\n") + "\n— " + cite) + '" data-copy-msg="نُسخ النص ومعه مصدره"><svg><use href="#i-copy"/></svg>انسخ النص مع مصدره</button></div>' : "") + "</div></div>" +
      '<p class="hint r3-imgc">' + imgCredit + '. <a href="' + esc(t.viewer) + '" rel="noopener">افتح الأصل</a>.</p>' + ribbon(list, t.page, pages(last + 1)) +
      '<div class="r3-under-book">' + (list.length ? jumpForm(list) : "") + '</div><div id="workh"></div><section id="work"></section>';
    credits();
    // The page image: zoom with the wheel, a pinch or the buttons; drag to move; full screen. The next image loads ahead.
    R.viewer($("#pv"), { src: t.image, alt: "صورة الصفحة " + ar(t.page), label: "ص " + ar(t.page) + " من " + ar(last), prev: t.page > 0 ? urlOf(t.page - 1) : "", next: t.page < last ? urlOf(t.page + 1) : "" });
    if (t.page < last && !isBonn(it)) new Image().src = isAco(it) ? t.image.replace("/" + (t.page + 1) + "/full/", "/" + (t.page + 2) + "/full/") : t.image.replace("/n" + t.page + "_", "/n" + (t.page + 1) + "_").replace("_" + p4(t.page) + ".jp2", "_" + p4(t.page + 1) + ".jp2");
    document.addEventListener("keydown", function (e) { if (typing(e)) return; if (e.key === "ArrowLeft" && t.page < last) location.href = urlOf(t.page + 1); if (e.key === "ArrowRight" && t.page > 0) location.href = urlOf(t.page - 1); });
    if (list.length) { $("#ribbon").addEventListener("click", function (e) { var x = e.target.closest("[data-n]"); if (x) location.href = urlOf(+x.dataset.n); }); onJump(list, function (n) { location.href = urlOf(n); }); }
    $("#workh").innerHTML = R.worklogHead("scan", id);
    R.worklog($("#work"), "scan", id);
  }).catch(function (e) {
    if (e === 404) main.innerHTML = PATH + '<div class="empty"><b>هذه الصفحة غير موجودة</b><p><a href="/scan.html">المطبوعات المصوّرة</a></p></div>';
    else { if (typeof e !== "number") console.error(e); window.dhadError(main, "تعذّر تحميل الصفحة", null, e); }
  });
})();
