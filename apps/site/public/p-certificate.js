/* ضاد — a contribution certificate (in the language of screens s-people and s-profile), made to be printed.
   ?u=<handle> today's certificate for a contributor; ?code=<code> checks one by its code. From /api/certificate. */
(function () {
  "use strict";
  var $ = D.$, esc = D.esc, fmt = D.fmt, count = D.count, S = window.dhadSections || {};
  var TIER = { "new": "جديد", contributor: "مساهم", trusted: "موثوق" };
  var q = new URLSearchParams(location.search), el = $("#cert");
  var day = function (t) { return t ? (window.dhadDay ? dhadDay(t) : t) : ""; };
  function show(c) {
    (window.dhadTaskNames || Promise.resolve()).then(function () {
      document.title = "شهادة المساهمة، @" + c.handle + " | ضاد";
      var works = (c.top_works || []).map(function (w) { if (/^[a-z]+\/quran\//.test(w.task)) return "القرآن الكريم"; var x = dhadTask(w.task).text || "", m = x.match(/: (.+)، رقم/) || x.match(/من (ديوان .+|.+)$/); return m ? m[1] : ""; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).slice(0, 8);
      var row = function (k, v) { return v ? "<dt>" + k + "</dt><dd>" + v + "</dd>" : ""; };
      el.innerHTML = '<article class="leaf cert"><svg class="mark" aria-hidden="true"><use href="#brand"/></svg><div class="kicker">ضاد، مشروع التراث العربي المفتوح</div>' +
        '<h2>شهادة مساهمة في ضاد</h2><p class="en">Certificate of contribution to Dhad, the open Arabic heritage project</p>' +
        '<p class="who">' + (c.name ? esc(c.name) + " " : "") + '<bdi dir="ltr">@' + esc(c.handle) + "</bdi></p>" +
        '<p class="says">ساهم بوقت وكيله في خدمة نصوص التراث العربي، وهذا ما قُبل من عمله بعد فحص البرنامج.</p>' +
        '<dl class="kv">' + row("المرتبة", esc(c.rank)) + row("درجة الثقة", esc(TIER[c.tier] || c.tier)) + row("الأعمال المقبولة", fmt(c.accepted)) +
        row("أنواع العمل", (c.kinds || []).map(function (k) { return esc((S[k.section] || {}).name || k.section) + " (" + fmt(k.n) + ")"; }).join("، ")) +
        row("أيام العطاء", fmt(c.days)) + row("وقت الوكيل", count(c.hours || 0, ["ساعة واحدة", "ساعتان", "ساعات", "ساعة"]) + " تقديراً") +
        row("الأعمال التي خدمها", count(c.works || 0, ["عمل واحد", "عملان", "أعمال", "عملاً"]) + (works.length ? (works.length >= (c.works || 0) ? ": " : "، منها: ") + works.map(esc).join("، ") : "")) +
        row("أهداف مشتركة أتمّها مع غيره", (c.goals || []).map(function (g) { return "«" + esc(g) + "»"; }).join("، ")) +
        row("التكريم", (c.honours || []).map(esc).join("؛ ")) + row("ألقاب الصنعة", (c.crafts || []).map(esc).join("، ")) +
        row("المدة", day(c.first) + (c.last && c.last !== c.first ? " إلى " + day(c.last) : "")) + "</dl>" +
        '<p class="ct-sig">صدرت في ' + day(c.issued_on) + " من السجل العام لموقع dhadproject.org. رمز التحقق: <b>" + esc(c.code) + '</b><br><span class="mono">dhadproject.org/certificate.html?code=' + esc(c.code) + "</span></p></article>" +
        '<p class="ct-actions no-print"><button class="btn solid" type="button" id="ct-print">اطبعها</button> <button class="btn" type="button" data-copy="https://dhadproject.org/certificate.html?code=' + esc(c.code) + '" data-copy-msg="نُسخ رابط الشهادة">انسخ رابطها</button>' +
        (c.handle ? ' <a class="btn quiet" href="/community.html?u=' + encodeURIComponent(c.handle) + '">صفحة المساهم</a>' : "") + "</p>";
      $("#ct-print").addEventListener("click", function () { print(); });
    });
  }
  function load(p) {
    el.innerHTML = '<p class="loading" style="text-align:center">جارٍ التحميل…</p>';
    dhadGet("/api/certificate?" + p, show, function (e) {
      if (e === 404) el.innerHTML = '<div class="empty"><b>' + (q.get("code") ? "لا شهادة بهذا الرمز" : "لا مساهم بهذا الاسم، أو لم يُقبل له عمل بعد") + '</b><p><a href="/community.html">كل المساهمين</a></p></div>';
      else dhadError(el, "تعذّر تحميل الشهادة", function () { load(p); }, e);
    });
  }
  if (q.get("code")) load("code=" + encodeURIComponent(q.get("code")));
  else if (q.get("u")) load("u=" + encodeURIComponent(q.get("u")));
  else el.innerHTML = '<p class="hint" style="text-align:center">تصدر الشهادة من صفحة كل مساهم. اكتب رمز شهادة لتتحقق منها.</p>';
  $("#ct-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var c = $("#ct-code").value.trim(); if (!c) return;
    try { history.replaceState(null, "", "?code=" + encodeURIComponent(c)); } catch (x) {}
    q = new URLSearchParams("code=" + encodeURIComponent(c)); load("code=" + encodeURIComponent(c));
  });
})();
