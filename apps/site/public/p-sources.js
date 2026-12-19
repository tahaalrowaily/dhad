/* ضاد — suggest a source (sources.html), in the language of the workshop and the review screen.
   The form posts to /api/proposals, which checks the link at once and answers with each check; the register lists the
   proposals (GET /api/proposals); «مطلوبة الآن» lists the works with one source, and fills the form. */
(function () {
  "use strict";
  var $ = D.$, esc = D.esc, count = D.count;
  var NAME = { "trusted host": "مصدر موثوق", "fixed version": "رابط ثابت", "described": "العنوان والمؤلف والنوع", "new to the site": "غير موجود من قبل", "reachable": "النص متاح", "Arabic": "نص عربي", "archive item": "مادة في archive.org" };
  var KIND = { diwan: "ديوان", book: "كتاب", reference: "نص مرجعي" };
  var HOST = { openiti: "OpenITI", wikisource: "ويكي مصدر", archive: "archive.org", hindawi: "هنداوي" };
  var safe = function (u) { return /^https?:\/\//i.test(u || "") ? u : "#"; };

  /* ---------- the register ---------- */
  function load() {
    fetch("/api/proposals").then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
      var ps = d.proposals || [];
      $("#list").innerHTML = ps.length ? '<table class="board"><thead><tr><th>المصدر</th><th class="hide-s">النوع</th><th class="hide-s">من</th><th>الحالة</th></tr></thead><tbody>' + ps.map(function (p) {
        var ok = p.status === "accepted", from = p.owner ? '<a href="/community.html?u=' + encodeURIComponent(p.owner) + '"><bdi dir="ltr">@' + esc(p.owner) + "</bdi></a>" : "زائر";
        return "<tr><td><b>" + esc(p.title) + "</b>، " + esc(p.author) + '<small><a href="' + esc(safe(p.url)) + '" rel="noopener nofollow">' + esc(HOST[p.host] || p.host) + '</a><span class="only-s">، ' + esc(KIND[p.kind] || p.kind) + "، " + from + '</span></small></td><td class="hide-s">' + esc(KIND[p.kind] || p.kind) + '</td><td class="hide-s">' + from +
          '</td><td><span class="tag ' + (ok ? "v" : "o") + '">' + (ok ? "أُضيف" : "ينتظر المشرف") + "</span></td></tr>";
      }).join("") + "</tbody></table>" : '<p class="empty"><b>لا اقتراحات بعد.</b></p>';
    }).catch(function (e) { dhadError($("#list"), "تعذّر جلب السجل", load, e); });
  }
  load();

  /* ---------- the form ---------- */
  var f = $("#f"), out = $("#out"), go = $("#go");
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = {}; new FormData(f).forEach(function (v, k) { data[k] = v; });
    go.disabled = true; out.className = "out"; out.textContent = "جارٍ الفحص…";
    fetch("/api/proposals", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) }).then(function (r) { return r.json(); }).then(function (d) {
      var ok = d.status === "waiting";
      out.className = "out " + (ok ? "ok" : "no");
      out.innerHTML = "<b>" + (ok ? "اجتاز الفحص، وينتظر المشرف (رقم " + D.ar(d.id) + ")." : d.error ? esc(d.error) : "لم يجتز الفحص:") + "</b>" +
        (d.checks ? "<ul>" + d.checks.map(function (c) { return '<li class="' + (c.ok ? "" : "bad") + '"><svg aria-hidden="true"><use href="#' + (c.ok ? "i-check" : "i-x") + '"/></svg><span><span class="sr-only">' + (c.ok ? "اجتاز: " : "لم يجتز: ") + "</span>" + esc(NAME[c.name] || c.name) + (c.note ? '<small dir="auto">' + esc(c.note) + "</small>" : "") + "</span></li>"; }).join("") + "</ul>" : "");
      if (ok) { f.reset(); load(); }
    }).catch(function () { out.className = "out no"; out.innerHTML = "<b>تعذّر الاتصال. حاول مرة أخرى.</b>"; }).finally(function () { go.disabled = false; });
  });

  /* ---------- the works with one source, the longest first; «أعرف مصدراً» fills the form ---------- */
  fetch("/data/catalog.json").then(function (r) { return r.json(); }).then(function (d) {
    var one = (d.works || []).filter(function (w) { return w.src === 1; }).sort(function (a, b) { return (b.lines || 0) - (a.lines || 0); }), shown = 6, more = $("#need-more");
    if (!one.length) return;
    function draw() {
      $("#need-list").innerHTML = one.slice(0, shown).map(function (w, i) {
        return '<div class="nd">' + D.seal("1,1,0,0,r", 38) + '<div><a href="' + esc(w.href) + '">' + esc(w.title) + "</a><small>" + (w.lines ? count(w.lines, ["بيت واحد", "بيتان", "أبيات", "بيتاً"]) : esc(w.author || "")) + '</small></div><button type="button" class="btn sm" data-i="' + i + '">أعرف مصدراً</button></div>';
      }).join("");
      more.hidden = one.length <= shown; more.textContent = "والبقية (" + D.fmt(one.length - shown) + ")";
    }
    more.addEventListener("click", function () { shown = one.length; draw(); });
    $("#need-list").addEventListener("click", function (e) {
      var b = e.target.closest("[data-i]"); if (!b) return; var w = one[+b.getAttribute("data-i")];
      f.elements.title.value = w.title; f.elements.author.value = w.author || ""; f.elements.kind.value = w.kind === "diwan" ? "diwan" : "book";
      f.scrollIntoView({ behavior: "smooth", block: "start" }); setTimeout(function () { f.elements.url.focus({ preventScroll: true }); }, 300);
    });
    $("#need-n").textContent = count(one.length, ["عمل واحد", "عملان", "أعمال", "عملاً"]);
    draw(); $("#need").hidden = false;
  }).catch(function () {});
})();
