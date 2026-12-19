/* ضاد — the reviewers' page (review.html; docs/redesign, screen s-review).
   An approved reviewer sets a text (?kind=poem|hadith&id=…&n=line) beside a print of their own, says whether it
   agrees, and signs: POST /api/reviews with the key the maintainer gave, kept in this browser. Without a key the page
   asks for it, and says what can be done without one. */
(function () {
  "use strict";
  var $ = D.$, $$ = D.$$, esc = D.esc, ar = D.ar, KEY = "dhad-reviewer-key";
  var kind = D.qs("kind"), id = D.qs("id") || "", n = parseInt(D.qs("n") || "0", 10) || 0;
  var body = $("#body"), COL = { bukhari: "صحيح البخاري", muslim: "صحيح مسلم", abudawud: "سنن أبي داود", tirmidhi: "سنن الترمذي", nasai: "سنن النسائي", ibnmajah: "سنن ابن ماجه", malik: "الموطأ", ahmad: "مسند أحمد" };
  var store = { get: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, set: function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} }, del: function () { try { localStorage.removeItem(KEY); } catch (e) {} } };
  function me(k) { return fetch("/api/reviews/me", { headers: { "x-reviewer-key": k } }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); }
  var refused = function (e) { return e === 400 || e === 401 || e === 403 || e === 404; };

  /* ---------- the key: pasted once, kept in this browser ---------- */
  function askKey(err) {
    $("#who").textContent = "";
    body.innerHTML = '<form class="leaf rv-card wk-form" id="k" novalidate><div class="kicker">للمراجعين المعتمدين</div><h1>وقّع مراجعة</h1>' +
      '<p class="why">تقابل النص بطبعة أو مخطوطة عندك، ثم توقّع، فتظهر مراجعتك باسمك في دليل النص.</p>' +
      '<label class="fld"><b>مفتاح المراجع</b><input type="text" name="key" dir="ltr" autocomplete="off" spellcheck="false" aria-describedby="khint"><small id="khint">الصق المفتاح الذي أعطاك إياه القائم على الموقع. يبقى في هذا المتصفح وحده، فلا تشاركه.</small></label>' +
      '<div class="send"><button class="btn solid" type="submit">ادخل</button><p class="msg' + (err ? " err" : "") + '" id="msg" role="status">' + (err ? esc(err) : "") + "</p></div></form>" +
      '<div class="nokey"><h2>ليس عندك مفتاح؟</h2><ul><li><a href="/reviewers.html">تقدّم مراجعاً</a><span>إن كنت من أهل التخصص وعندك طبعة تقابل بها.</span></li><li><a href="/slips.html">تصفّح الأخطاء المحتملة</a><span>مواضع تخالف فيها كتبٌ ما تنقله، ومعها القراءتان.</span></li><li><a href="/sources.html">اقترح مصدراً</a><span>ديوان أو كتاب من مصدر موثوق.</span></li></ul></div>';
    var k = $("#k");
    k.addEventListener("submit", function (e) {
      e.preventDefault(); var v = k.key.value.trim(), msg = $("#msg"), btn = $("button", k);
      if (!v) { msg.className = "msg err"; msg.textContent = "الصق المفتاح أولاً."; k.key.focus(); return; }
      btn.disabled = true; msg.className = "msg"; msg.textContent = "جارٍ التحقق…";
      me(v).then(function (j) { store.set(v); start(v, j.reviewer); }).catch(function (e) { askKey(refused(e) ? "هذا المفتاح غير معتمد." : "تعذّر الاتصال. حاول مرة أخرى."); $("#k").key.value = v; });
    });
  }

  /* ---------- the text and the question ---------- */
  function bayt(l) { return '<div class="bayt"><span class="bn">' + ar(l.n) + '</span><div class="hs"><span>' + esc(l.sadr) + "</span><span>" + esc(l.ajuz) + "</span></div></div>"; }
  function start(key, who) {
    $("#who").textContent = "المراجع: " + who.name;
    if ((kind !== "poem" && kind !== "hadith") || !id) {
      body.innerHTML = '<div class="leaf rv-card"><h1>أهلاً بك، ' + esc(who.name) + '.</h1><p class="why">افتح قصيدة أو حديثاً، ثم «وقّع مراجعة هذا النص» من دليله.</p><div class="send"><a class="btn solid" href="/browse.html">الدواوين</a><a class="btn" href="/hadith.html">الحديث</a><button class="btn quiet" type="button" id="out">لست ' + esc(who.name) + "؟</button></div></div>";
      $("#out").addEventListener("click", leave); return;
    }
    body.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
    fetch(kind === "poem" ? "/api/poem/" + id.split("/").map(encodeURIComponent).join("/") : "/api/hadith?id=" + encodeURIComponent(id)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
      var back, title, have;
      if (kind === "poem") {
        var ln = (d.lines || []).filter(function (l) { return l.n === n; })[0];
        back = "/poem.html?id=" + encodeURIComponent(d.id) + (ln ? "#b" + n : ""); title = ar((d.poem && d.poem.title) || d.id) + (ln ? "، البيت " + ar(n) : "");
        have = '<div class="ctx poem">' + (ln ? [ln] : d.lines || []).map(bayt).join("") + "</div>";
      } else {
        back = "/hadith.html?h=" + encodeURIComponent(d.id); title = (COL[d.col] || d.col) + "، الحديث " + ar(d.n || String(d.id).split("/").pop());
        have = '<div class="ctx matn">' + esc(d.matn) + "</div>";
      }
      var b = $("#back"); b.href = back; b.textContent = "→ ارجع إلى النص";
      $("#crumbs").innerHTML = '<a href="/">ضاد</a><i>/</i><a href="/reviewers.html">المراجعون</a><i>/</i><a href="' + esc(back) + '">' + esc(title) + "</a>";
      var opt = function (v, cls, i, t) { return '<label class="' + cls + '"><input type="radio" name="verdict" value="' + v + '"' + (i === 1 ? " checked" : "") + "><kbd>" + ar(i) + "</kbd>" + t + "</label>"; };
      body.innerHTML = '<form class="leaf rv-card wk-form" id="f" novalidate><div class="kicker">' + esc(title) + "</div><h1>هل يطابق هذا النص طبعتك؟</h1>" + have +
        '<div class="answer" role="radiogroup" aria-label="النتيجة">' + opt("same", "yes", 1, "يطابقها حرفاً بحرف") + opt("differs", "no", 2, "يخالفها في بعض اللفظ") + opt("cannot", "", 3, "لم أجده فيها") + "</div>" +
        '<label class="fld" id="wl" hidden><b>لفظ طبعتك حيث تخالف</b><textarea class="txt" name="wording" dir="rtl"></textarea><small>انسخه كما طُبع.</small></label>' +
        '<label class="fld"><b>الطبعة أو المخطوطة</b><input type="text" name="print" required><small>العنوان، والمحقق، والناشر، والسنة؛ أو المكتبة ورقم المخطوطة.</small></label>' +
        '<div class="pair"><label class="fld"><b>الجزء</b><input type="text" name="vol" inputmode="numeric" autocomplete="off"></label><label class="fld"><b>الصفحة أو الورقة</b><input type="text" name="page" autocomplete="off"></label></div>' +
        '<label class="fld"><b>ملاحظة</b><textarea name="note" dir="rtl"></textarea><small>اختيارية، تظهر مع مراجعتك.</small></label>' +
        '<div class="send"><button class="btn solid" type="submit">وقّع باسم ' + esc(who.name) + '</button><p class="msg" id="msg" role="status"></p></div></form>' +
        '<p class="hint foot-note">تُنشر المراجعة باسمك وصفتك ولا تُحذف. <button type="button" class="lnk" id="out">لست ' + esc(who.name) + "؟</button></p>";
      $("#out").addEventListener("click", leave);
      var f = $("#f"), msg = $("#msg"), wl = $("#wl");
      f.addEventListener("change", function () { wl.hidden = f.verdict.value !== "differs"; });
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var say = function (t, err) { msg.className = "msg" + (err ? " err" : ""); msg.textContent = t; }, v = function (k) { return f[k].value.trim(); };
        if (v("print").length < 3) { say("اذكر الطبعة أو المخطوطة.", 1); f.print.focus(); return; }
        if (f.verdict.value === "differs" && v("wording").length < 2) { say("اكتب لفظ طبعتك.", 1); f.wording.focus(); return; }
        var btn = $(".send button", f); btn.disabled = true; say("جارٍ الإرسال…");
        fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json", "x-reviewer-key": key }, body: JSON.stringify({ kind: kind, unit: id, line: n || undefined, verdict: f.verdict.value, print: v("print"), vol: v("vol"), page: v("page"), wording: v("wording"), note: v("note") }) })
          .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j.error || r.status; return j; }); })
          .then(function () { body.innerHTML = '<div class="leaf rv-card done" role="status"><h1>وُقّعت مراجعتك.</h1><p class="why">شكراً لك. تظهر في دليل النص خلال دقائق.</p><div class="send"><a class="btn solid" href="' + esc(back) + '">ارجع إلى النص</a></div></div>'; body.scrollIntoView({ block: "center" }); })
          .catch(function () { btn.disabled = false; say("تعذّر الإرسال. حاول مرة أخرى.", 1); });
      });
    }).catch(function (e) {
      if (e === 400 || e === 404) body.innerHTML = '<div class="leaf rv-card empty"><b>لم نجد هذا النص.</b><p>افتح القصيدة أو الحديث من المكتبة، ثم «وقّع مراجعة هذا النص» من دليله.</p></div>';
      else dhadError(body, "تعذّر جلب النص", function () { start(key, who); }, e);
    });
  }
  function leave() { store.del(); askKey(); }
  // 1, 2, 3 choose the answer, when nothing is being typed
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "") || (document.activeElement && document.activeElement.type === "text")) return;
    var i = { "1": 0, "2": 1, "3": 2, "١": 0, "٢": 1, "٣": 2 }[e.key], rs = $$(".answer input", body);
    if (i !== undefined && rs[i]) { rs[i].checked = true; rs[i].dispatchEvent(new Event("change", { bubbles: true })); rs[i].focus(); }
  });

  function open() {
    var k = store.get(); if (!k) { askKey(); return; }
    me(k).then(function (j) { start(k, j.reviewer); }).catch(function (e) {
      if (refused(e)) { store.del(); askKey("هذا المفتاح غير معتمد."); } else dhadError(body, "تعذّر الاتصال بالخادم", open, e);
    });
  }
  open();
})();
