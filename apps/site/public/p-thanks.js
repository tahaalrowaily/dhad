/* ضاد — the month's thanks (in the language of screens s-people and s-profile).
   /thanks.html shows the last month written; ?m=YYYY-MM a given month. Everyone whose agent's work was accepted that
   month, by kind of work, with no order and no numbers; and the month's honours. From /api/thanks. */
(function () {
  "use strict";
  var $ = D.$, esc = D.esc, count = D.count, S = window.dhadSections || {};
  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function name(m) { return MONTHS[Number(m.slice(5, 7)) - 1] + " " + D.ar(m.slice(0, 4)); }
  function who(p) { return '<a href="/community.html?u=' + encodeURIComponent(p.handle) + '">' + (p.name ? esc(p.name) : '<bdi dir="ltr">@' + esc(p.handle) + "</bdi>") + "</a>"; }
  var STAR = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 2.5l2.7 3.2 4.1-.4-.4 4.1 3.1 2.6-3.1 2.6.4 4.1-4.1-.4L12 21.5l-2.7-3.2-4.1.4.4-4.1L2.5 12l3.1-2.6-.4-4.1 4.1.4z"/></svg>';
  var body = $("#tk-body"), months = $("#tk-months"), h1 = $("#tk-h");
  months.addEventListener("click", function (e) {
    var b = e.target.closest("[data-m]"); if (!b) return;
    var x = b.dataset.m; try { history.replaceState(null, "", "?m=" + x); } catch (err) {} load(x);
  });
  function load(m) {
    dhadGet("/api/thanks" + (m ? "?m=" + m : ""), function (d) {
      months.innerHTML = (d.months || []).map(function (x) { return '<button type="button" class="chip" data-m="' + esc(x) + '" aria-pressed="' + (x === d.month) + '">' + name(x) + "</button>"; }).join("");
      months.hidden = !(d.months || []).length;
      if (!d.month) { body.innerHTML = '<div class="empty"><b>أول قائمة تُكتب في أول يوم من الشهر القادم</b><p>وحتى ذلك الحين ترى من يعمل الآن في <a href="/community.html#latest">آخر ما قُبل</a>.</p></div>'; return; }
      h1.textContent = "شكر شهر " + name(d.month);
      $("#tk-crumb").textContent = "شكر " + name(d.month);
      var hs = d.honours || [];
      var hon = hs.length ? '<div class="sh" style="margin-top:0"><svg class="star"><use href="#star"/></svg><h2>تكريم الشهر</h2><span class="line"></span></div><div class="feed" style="margin-bottom:12px">' + hs.map(function (h) {
        return '<div class="fe">' + (h.handle ? D.avatar(h.handle) : '<span class="av" style="background:var(--ink-3)">؟</span>') + '<span class="t"><b>' + (h.handle ? who(h) : "مساهم لم يذكر اسمه") + '</b><span class="meta">' + esc(h.title) + (h.place > 1 ? "، " + (h.place === 2 ? "الثاني" : "الثالث") : "") + '</span></span><span class="tk-star">' + STAR + "</span></div>";
      }).join("") + "</div>" : "";
      var kinds = d.kinds || [];
      body.innerHTML = hon + '<div class="sh"' + (hon ? "" : ' style="margin-top:0"') + '><svg class="star"><use href="#star"/></svg><h2>بحسب نوع العمل</h2><span class="line"></span></div>' +
        (kinds.length ? '<div class="tk-kinds">' + kinds.map(function (k) {
          var n = k.names.length + (k.hidden || 0);
          return '<section class="leaf tk-kind"><h3>' + esc((S[k.section] || {}).name || k.section) + "<small>" + count(n, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]) + '</small></h3><p class="tk-names">' + k.names.map(who).join("، ") +
            (k.hidden ? (k.names.length ? "، و" : "") + count(k.hidden, ["مساهم لم يذكر اسمه", "مساهمان لم يذكرا اسميهما", "مساهمين لم يذكروا أسماءهم", "مساهماً لم يذكروا أسماءهم"]) : "") + "</p></section>";
        }).join("") + "</div>" : '<p class="meta">لم يُقبل عمل في هذا الشهر.</p>');
    }, function (e) { dhadError(body, "تعذّر تحميل قائمة الشكر", function () { load(m); }, e); });
  }
  load(D.qs("m"));
})();
