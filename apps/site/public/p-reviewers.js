/* ضاد — the reviewers (in the language of screens s-people and s-profile): who they are (/api/reviewers), and the
   form to apply (/api/reviewers/apply). A reviewer is reached by #r<id>. */
(function () {
  "use strict";
  var $ = D.$, esc = D.esc;
  var FIELD = { poetry: "الشعر", hadith: "الحديث", language: "اللغة والمعاجم" };
  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  var list = $("#rv-list");
  function load() {
    fetch("/api/reviewers").then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (j) {
      var rs = j.reviewers || [];
      list.innerHTML = rs.length ? rs.map(function (r) {
        var since = String(r.since || "").slice(0, 10).split("-");
        return '<div class="fe" id="r' + esc(r.id) + '">' + '<span class="av" style="background:#1F3D6E" aria-hidden="true">' + esc((r.name || "؟").trim().charAt(0)) + "</span>" + '<span class="t"><b>' + esc(r.name) + "</b>" + esc(r.title) +
          '<span class="meta">' + (FIELD[r.field] || esc(r.field)) + "، معتمد منذ " + D.ar(+since[2]) + " " + (MONTHS[since[1] - 1] || "") + " " + D.ar(since[0]) + "، " + (r.reviews ? D.count(r.reviews, ["مراجعة واحدة", "مراجعتان", "مراجعات", "مراجعة"]) : "لم يوقّع مراجعة بعد") + "</span></span><span></span></div>";
      }).join("") : '<p class="hint" style="padding:12px 0">لم يُعتمد مراجع بعد. إن كنت من أهل هذا الشأن فتقدّم.</p>';
      if (location.hash) { var el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView({ block: "center" }); }
    }).catch(function (e) { dhadError(list, "تعذّر تحميل المراجعين", load, e); });
  }
  load();

  var f = $("#rv-form"), msg = $("#rv-msg");
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var say = function (t, err) { msg.className = "rv-msg" + (err ? " err" : ""); msg.textContent = t; }, v = function (k) { return f.elements[k].value.trim(); };
    if (v("name").length < 3) { say("اكتب اسمك.", 1); f.elements.name.focus(); return; }
    if (v("title").length < 3) { say("اكتب صفتك.", 1); f.elements.title.focus(); return; }
    if (v("proof").length < 20) { say("اذكر أين يُرى عملك.", 1); f.elements.proof.focus(); return; }
    if (v("contact").length < 5) { say("اكتب كيف نتواصل معك.", 1); f.elements.contact.focus(); return; }
    var btn = $("button[type=submit]", f); btn.disabled = true; say("جارٍ الإرسال…");
    fetch("/api/reviewers/apply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: v("name"), title: v("title"), field: f.elements.field.value, proof: v("proof"), contact: v("contact") }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j.error || r.status; return j; }); })
      .then(function () { f.outerHTML = '<div class="leaf rv-done" role="status"><b style="font:600 19px/1.4 var(--f-title)">وصل طلبك</b><p style="margin-top:8px;color:var(--ink-2)">شكراً لك. يراجعه القائم على الموقع ويتواصل معك، وإن اعتُمدت أعطاك مفتاحاً توقّع به.</p></div>'; })
      .catch(function (err) { btn.disabled = false; say(/day/.test(String(err)) ? "وصلت ثلاثة طلبات اليوم من هذا المكان. حاول غداً." : "تعذّر الإرسال. حاول مرة أخرى.", 1); });
  });
})();
