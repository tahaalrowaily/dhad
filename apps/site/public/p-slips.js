/* ضاد — أخطاء محتملة (slips.html): an errata sheet (جدول الخطأ والصواب): what the book has, what the source or the
   other copy has, of what kind, and where. Data: /api/slips (500 a page, read to the end) and /api/books?summary. */
(function () {
  "use strict";
  var $ = D.$, $$ = D.$$, fmt = D.fmt, esc = D.esc;
  var CLS = { dots: "تصحيف", letters: "تحريف", missing: "سقط", added: "زيادة", spelling: "فرق في الرسم", word: "كلمة مختلفة" };
  var TAG = { dots: "r", letters: "r", missing: "o", added: "o", spelling: "l", word: "o" };
  var all = [], titles = {}, cls = "all";
  function where(s) {
    if (s.kind === "quran") { var sv = s.ref.slice(6).split(":"); return "القرآن الكريم، السورة " + fmt(sv[0]) + "، الآية " + fmt(sv[1]); }
    if (s.kind === "edition") return "نسخة أخرى من الكتاب في OpenITI";
    var v = (s.ref.match(/#(\d+)$/) || [])[1];
    return '<a href="/poem.html?id=' + encodeURIComponent(s.ref.replace(/^poem\//, "meter/").replace(/#\d+$/, "")) + (v ? "#b" + v : "") + '">' + (v ? "البيت " + fmt(v) + " من قصيدة في الدواوين" : "بيت من ديوان") + "</a>";
  }
  // Strike the book's word only when the evidence is against it: a quoted source, or a form found
  // nowhere else while the other is common. Otherwise the two readings stand side by side.
  function bookWord(s) {
    var w = esc(s.book_words || "—");
    return s.likely === "ref" ? "<del>" + w + "</del>" : '<b class="alt">' + w + "</b>" + (s.likely === "book" ? '<small class="sl-lk">الأرجح</small>' : "");
  }
  function otherWord(s) {
    return esc(s.ref_words || "—") + (s.kind === "edition" ? '<small class="sl-lk">' + (s.likely === "ref" ? "الأرجح" : "في النسخة الأخرى") + "</small>" : "");
  }
  function match(s, c) { return c === "all" || (c === "edition" ? s.kind === "edition" : s.class === c && s.kind !== "edition"); }
  function draw() {
    var shown = all.filter(function (s) { return match(s, cls); });
    if (!shown.length) {
      $("#list").innerHTML = '<div class="empty" style="margin-top:40px"><b>' + (all.length ? "لا شيء من هذا النوع بعد." : "لم يُعثر على أخطاء محتملة بعد.") + "</b>" + (all.length ? "" : "<p>تظهر هنا حين يجد الوكلاء اقتباسات قريبة من مصادرها.</p>") + "</div>";
      return;
    }
    var groups = {}, order = [];
    shown.forEach(function (s) { var b = s.task_id.replace(/\/part\d+$/, ""); if (!groups[b]) { groups[b] = []; order.push(b); } groups[b].push(s); });
    $("#list").innerHTML = order.map(function (b) {
      var t = titles[b] || {};
      return '<section><div class="sh"><svg class="star"><use href="#star"/></svg><h2 class="wrapok sl-h">' + esc(t.title || b) + " <small>" + esc(t.author || "") + (t.author ? "، " : "") + fmt(groups[b].length) + '</small></h2><span class="line"></span></div>' +
        '<table class="dl sl-t"><thead><tr><th>في هذه النسخة</th><th>في المصدر أو النسخة الأخرى</th><th>النوع</th><th>المصدر والموضع</th></tr></thead><tbody>' +
        groups[b].map(function (s) {
          var part = +(s.task_id.match(/part(\d+)$/) || [0, 0])[1];
          return '<tr><td class="sl-ctx">…' + esc(s.before) + " " + bookWord(s) + " " + esc(s.after) + '…</td><td class="sl-fix' + (s.kind === "quran" ? " q" : "") + '">' + otherWord(s) + '</td><td><span class="tag ' + (TAG[s.class] || "") + '">' + (CLS[s.class] || esc(s.class)) + '</span></td><td class="sl-src">' + where(s) + '<br><a href="/part.html?id=' + encodeURIComponent(s.task_id) + "&at=" + s.start + "-" + s.end + '">الموضع في الجزء ' + fmt(part) + "</a></td></tr>";
        }).join("") + "</tbody></table></section>";
    }).join("");
  }
  $(".mt-filter").addEventListener("click", function (e) { var b = e.target.closest("[data-c]"); if (!b) return; cls = b.getAttribute("data-c"); $$(".mt-filter button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); draw(); });
  // The API gives 500 slips a page; read them all.
  function slips(after, got) {
    return fetch("/api/slips" + (after ? "?after=" + after : "")).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
      got = got.concat(d.slips || []); return d.next ? slips(d.next, got) : got;
    });
  }
  // Each filter shows how many it holds; an empty one stays visible but dimmed, without a number.
  function counts() {
    $$(".mt-filter button").forEach(function (b) {
      var c = b.getAttribute("data-c"), n = all.filter(function (s) { return match(s, c); }).length;
      var sp = b.querySelector(".n") || b.appendChild(document.createElement("span")); sp.className = "n"; sp.textContent = n ? fmt(n) : "";
      b.classList.toggle("none", !n);
    });
  }
  function load() {
    Promise.all([fetch("/api/books?summary").then(function (r) { if (!r.ok) throw r.status; return r.json(); }), slips(0, [])]).then(function (res) {
      (res[0].books || []).forEach(function (b) { titles[b.id] = { title: b.title, author: b.author }; });
      all = res[1].sort(function (a, b) { return a.task_id.localeCompare(b.task_id) || a.start - b.start; });
      counts(); draw();
    }).catch(function (e) { dhadError($("#list"), "تعذّر التحميل", load, e); });
  }
  load();
})();
