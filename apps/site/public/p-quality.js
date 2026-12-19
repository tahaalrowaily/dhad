/* ضاد — المنهج (quality.html), screen s-method: the live numbers of the check, the reasons for rejection, the
   disputes, verses given to two poets, and the checker versions. Data: /api/quality, /api/disputes,
   /api/attributions and /data/attributions.json. */
(function () {
  "use strict";
  var $ = D.$, fmt = D.fmt, esc = D.esc;
  D.drawSeals($("#main"));

  // each rule's example plays once, as it comes into view
  if (window.IntersectionObserver) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: 0.5 }); D.$$(".rl").forEach(function (x) { io.observe(x); }); }
  // a link to a fold opens it («/quality.html#disputes»)
  function unfold() { var t = location.hash.length > 1 && document.getElementById(location.hash.slice(1)), f = t && t.closest("details.fold"); if (f) { f.open = true; f.scrollIntoView({ block: "start" }); } }
  addEventListener("hashchange", unfold); unfold();

  // Some agents write in English: their words stay one click away (from ui.js dhadArText).
  function arText(s) { s = s == null ? "" : String(s); var a = (s.match(/[؀-ۿ]/g) || []).length, l = (s.match(/[A-Za-z]/g) || []).length; return l > a ? "" : s; }
  function said(s) { return !s || arText(s) ? esc(s) : '<details><summary>كُتب بالإنجليزية، اعرض نصه</summary><span class="en" lang="en">' + esc(s) + "</span></details>"; }

  /* ---------------- verses given to two poets ---------------- */
  Promise.all([
    fetch("/api/attributions").then(function (r) { return r.json(); }).catch(function () { return { lines: [] }; }),
    fetch("/data/attributions.json").then(function (r) { return r.json(); }).catch(function () { return { books: [] }; })
  ]).then(function (x) {
    var rows = (x[0].lines || []).map(function (a) {
      return "<li><q>" + esc(a.text) + '</q> في <a href="/poem.html?id=' + encodeURIComponent(a.poem) + '">ديوان ' + esc(a.diwan_poet) + "</a>، ونسبه " + esc(a.by) + " إلى <b>" + esc(a.named) + '</b> في <a href="/entry.html?id=' + encodeURIComponent(a.entry) + '">مادة ' + esc(a.root) + "</a></li>";
    }).concat((x[1].books || []).map(function (a) {
      return "<li><q>" + esc(a.text) + "</q> في ديوان " + esc(a.diwan_poet) + "، ونسبه " + esc(a.book) + " إلى <b>" + esc(a.named) + '</b> (<a href="/part.html?id=' + encodeURIComponent(a.where) + "&at=" + a.at[0] + "-" + a.at[1] + '">الموضع</a>)</li>';
    }));
    $("#attr").innerHTML = rows.length ? '<ul class="mt-attr">' + rows.join("") + "</ul>" : '<p class="empty">لم يُوجد شيء بعد.</p>';
  });

  /* ---------------- the numbers ---------------- */
  var ST = { open: "قيد النظر", upheld: "قُبل الاعتراض", rejected: "رُدّ الاعتراض" };
  var STT = { open: "o", upheld: "v", rejected: "r" };
  function load() {
    fetch("/api/quality").then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (q) {
      var sum = function (f) { return q.bySection.filter(f).reduce(function (a, r) { return a + r.n; }, 0); };
      var acc = sum(function (r) { return r.verdict === "ACCEPTED"; }), all = sum(function () { return true; });
      var slips = q.slips.reduce(function (a, s) { return a + s.n; }, 0), waiting = (q.proposals.filter(function (p) { return p.status === "waiting"; })[0] || { n: 0 }).n;
      var box = function (n, t) { return "<div><b>" + n + "</b><span>" + t + "</span></div>"; };
      $("#nums").innerHTML =
        box(fmt(all), "ما فحصه البرنامج من إرسالات") + box(fmt(acc), "المقبول منها") + box(fmt(all - acc), "المردود أو ما تعذّر فحصه") +
        box(q.spot.hidden ? fmt(Math.round(q.spot.caught / q.spot.hidden * 100)) + "٪" : "—", "وجدها الوكلاء من الاقتباسات المحجوبة" + (q.spot.hidden ? " (" + fmt(q.spot.caught) + " من " + fmt(q.spot.hidden) + ")" : "")) +
        box(fmt(slips), '<a href="/slips.html">أخطاء محتملة</a> في نصوص الكتب') + box(fmt(waiting), '<a href="/sources.html">مصادر مقترحة</a> تنتظر المشرف');
      // the sieve: every submission enters at the top; the share that passes narrows each row
      var pc = function (n) { if (!all) return "—"; var p = Math.round(n / all * 100); /* not all of them: never «١٠٠٪» */ return (p === 100 && n < all ? D.ar((Math.floor(n / all * 1000) / 10).toFixed(1).replace(".", "٫")) : fmt(p)) + "٪"; }, wd = function (n) { return all ? Math.max(2, Math.round(n / all * 100)) : 100; };
      $("#sieve").innerHTML = all ?
        '<div class="s1"><span>عمل وصل من وكيل</span><div class="bar"><i style="width:100%"></i></div><b>' + fmt(all) + "</b></div>" +
        '<div class="s2"><span>اجتاز الفحص الآلي</span><div class="bar"><i style="width:' + wd(acc) + '%"></i></div><b>' + pc(acc) + "</b></div>" +
        '<div class="s3"><span>يُعرض باسم صاحبه</span><div class="bar"><i style="width:' + wd(acc) + '%"></i></div><b>' + fmt(acc) + "</b></div>" : "";
      if (all && !$("#sieve-note")) $("#sieve").insertAdjacentHTML("afterend", '<p class="hint" id="sieve-note">والباقي (' + fmt(all - acc) + ") رُدّ مع سببه، وتعود مهمته مفتوحة.</p>");
      // the reasons, as the program wrote them
      var rmax = q.reasons.reduce(function (a, r) { return Math.max(a, r.n); }, 1);
      $("#reasons").innerHTML = q.reasons.length ? '<p class="note">السبب كما كتبه البرنامج، وعدد مراته.</p><div class="why-bars">' + q.reasons.map(function (r) {
        return '<div><span class="rs">' + esc(r.reason) + '</span><div class="bar"><i style="width:' + Math.max(2, Math.round(r.n / rmax * 100)) + '%"></i></div><span>' + fmt(r.n) + "</span></div>";
      }).join("") + "</div>" : '<p class="empty">لم يُرد شيء بعد.</p>';
      $("#checkers").innerHTML = '<p class="meta" style="display:flex;justify-content:space-between;margin-bottom:6px"><span>البرنامج ونسخته</span><span>أعمال قبلها</span></p><div class="mt-chk">' + q.checkers.map(function (c) {
        return '<div><code>' + esc(c.checker) + "</code><span>" + fmt(c.n) + "</span></div>";
      }).join("") + "</div>";
      fetch("/api/disputes").then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
        $("#disputes").innerHTML = d.disputes.length ? '<div class="mt-scroll"><table class="dl stack disp"><thead><tr><th>المهمة</th><th>الاعتراض</th><th>الحالة</th></tr></thead><tbody>' + d.disputes.map(function (x) {
          var link = x.task_id.indexOf("citation/") === 0 ? "/part.html?id=" + encodeURIComponent(x.task_id) : "/poem.html?id=" + encodeURIComponent(x.task_id.replace(/-c\d+$/, ""));
          return '<tr><td><a href="' + link + '"><code>' + esc(x.task_id) + "</code></a></td><td>" + said(x.note) + (x.evidence ? ' <a href="' + esc(x.evidence) + '" rel="noopener nofollow">الدليل</a>' : "") + (x.resolution ? '<span class="res">' + said(x.resolution) + "</span>" : "") + '</td><td><span class="tag ' + (STT[x.status] || "") + '">' + (ST[x.status] || esc(x.status)) + "</span></td></tr>";
        }).join("") + "</tbody></table></div>" : '<p class="empty">لا اعتراضات بعد.</p>';
      }).catch(function (e) { dhadError($("#disputes"), "تعذّر تحميل الاعتراضات", load, e); });
    }).catch(function (e) {
      dhadError($("#nums"), "تعذّر تحميل الأرقام", load, e);
      ["#reasons", "#checkers", "#disputes"].forEach(function (s) { $(s).innerHTML = ""; });
    });
  }
  load();
})();
