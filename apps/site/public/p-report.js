/* ضاد — أرسل قراءة طبعتك (report.html?kind=poem|hadith&id=…&n=…): a reader's printed edition reads a text otherwise.
   The text comes from /api/poem/<id> or /api/hadith?id=…; the report, with its photo, goes to POST /api/reports. */
(function () {
  "use strict";
  var $ = D.$, ar = D.ar, esc = D.esc;
  var kind = D.qs("kind"), id = D.qs("id") || "", n = parseInt(D.qs("n") || "0", 10) || 0;
  var body = $("#body"), skeleton = body.innerHTML;
  var COL = { bukhari: "صحيح البخاري", muslim: "صحيح مسلم", abudawud: "سنن أبي داود", tirmidhi: "سنن الترمذي", nasai: "سنن النسائي", ibnmajah: "سنن ابن ماجه", malik: "الموطأ", ahmad: "مسند أحمد" };
  var none = function (b, p) { body.innerHTML = '<div class="leaf" style="padding:30px 20px"><div class="empty"><b>' + b + "</b>" + (p ? "<p>" + p + "</p>" : "") + "</div></div>"; };
  if ((kind !== "poem" && kind !== "hadith") || !id) { none("افتح هذه الصفحة من قصيدة أو حديث", "«أرسل قراءة طبعتك» في دليل النص."); return; }
  var url = kind === "poem" ? "/api/poem/" + id.split("/").map(encodeURIComponent).join("/") : "/api/hadith?id=" + encodeURIComponent(id);

  // The photo is made smaller on the reader's device (at most 1600 pixels, a JPEG under 900 KB) before it is sent.
  function shrink(file) {
    return new Promise(function (ok, no) {
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src);
        for (var q = 0.85; q > 0.3; q -= 0.1) { var u = c.toDataURL("image/jpeg", q); if (u.length * 0.75 < 880000) return ok(u); }
        no("big");
      };
      img.onerror = function () { no("bad"); };
      img.src = URL.createObjectURL(file);
    });
  }

  function draw(d) {
    var back, title, have, start;
    if (kind === "poem") {
      var ln = (d.lines || []).filter(function (l) { return l.n === n; })[0];
      back = "/poem.html?id=" + encodeURIComponent(d.id); title = ar((d.poem && d.poem.title) || d.id);
      have = ln ? '<div class="bayt"><div class="hs"><span>' + esc(ln.sadr) + "</span><span>" + esc(ln.ajuz) + "</span></div></div>" :
        '<p class="opening">القصيدة كلها، مطلعها: «' + esc(d.poem && d.poem.opening) + "»</p>";
      start = ln ? ln.sadr + "\n" + ln.ajuz : "";
      if (ln) title += "، البيت " + ar(n);
    } else {
      back = "/hadith.html?h=" + encodeURIComponent(d.id); title = (COL[d.col] || d.col) + "، الحديث " + ar(d.n || String(d.id).split("/").pop());
      have = '<div class="matn">' + esc(d.matn || "") + "</div>"; start = "";
    }
    document.title = "أرسل قراءة طبعتك: " + title + " | ضاد";
    $("#crumbs").innerHTML = '<a href="' + back + '">' + esc(title) + "</a>";
    body.innerHTML = '<div class="rp">' +
      '<section class="leaf rp-have"><div class="kicker">ما في ضاد</div>' + have + '<p class="hint" style="margin-top:16px"><a href="' + back + '">' + esc(title) + "</a></p></section>" +
      '<form class="leaf mt-form" id="f" novalidate>' +
        '<label>القراءة كما في طبعتك<small>انسخ النص كما طُبع، حرفاً بحرف، بشكله إن كان مشكولاً.</small><textarea name="reading" required dir="rtl">' + esc(start) + "</textarea></label>" +
        '<label>الطبعة<small>العنوان، والمحقق أو الشارح، والناشر، والسنة.</small><input type="text" name="book" required placeholder="مثلاً: ديوان المتنبي بشرح العكبري، تحقيق …، دار …، ١٩٣٦"></label>' +
        '<div class="two"><label>الجزء<input type="text" name="vol" inputmode="numeric" autocomplete="off"></label><label>الصفحة<input type="text" name="page" inputmode="numeric" autocomplete="off"></label></div>' +
        '<div class="fld"><span>صورة الصفحة</span><small>صورة واضحة للصفحة كاملة، يظهر فيها النص ورقم الصفحة.</small><input type="file" name="photo" accept="image/*" required aria-label="صورة الصفحة"><img class="pv" id="pv" alt="" hidden></div>' +
        '<label>اسمك<small>إن أحببت أن نشكرك به بجانب الطبعة. اتركه فارغاً إن شئت.</small><input type="text" name="name" autocomplete="name"></label>' +
        '<p class="hint">إذا قُبل البلاغ نُشرت صورة الصفحة على الموقع بجانب النص. فلا تصوّر غير الصفحة.</p>' +
        '<div class="go"><button class="btn solid" type="submit">أرسل</button><p class="mt-msg" id="msg" role="status"></p></div>' +
      "</form></div>" +
      '<div class="sh"><svg class="star"><use href="#star"/></svg><h2>ما يحدث بعد الإرسال</h2><span class="line"></span></div>' +
      '<div class="pipe p3"><div><b>يُراجَع</b><p>يراجع القائم على الموقع البلاغ: أهي صفحة مطبوعة من هذا النص؟</p></div>' +
        "<div><b>يُكتب</b><p>يكتب الصفحةَ من الصورة وكيلان، كلٌّ على حدة، كما تُكتب صفحات المطبوعات المصوّرة.</p></div>" +
        "<div><b>يظهر</b><p>تظهر طبعتك في دليل النص بين مصادره، مع صورة صفحتها وما كُتب منها.</p></div></div>" +
      '<p class="hint" style="margin-top:14px;max-width:75ch">الصورة هي الدليل، فلا يُعرض شيء قبل أن تُكتب الصفحة منها. وإن خالفت طبعتُك ما هنا بقي الخلاف ظاهراً بين المصادر ولم يُحسم بالبلاغ وحده.</p>';

    var f = $("#f"), msg = $("#msg"), pv = $("#pv"), shot = null;
    var say = function (t, err) { msg.className = "mt-msg" + (err ? " err" : ""); msg.textContent = t; };
    f.photo.addEventListener("change", function () {
      var file = f.photo.files[0]; shot = null; pv.hidden = true; if (!file) return; say("");
      shrink(file).then(function (u) { shot = u; pv.src = u; pv.hidden = false; }).catch(function () { say("تعذّرت قراءة الصورة. جرّب صورة أخرى (JPEG أو PNG).", 1); });
    });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      // f.elements: a field called «name» is hidden by the form's own name property
      var v = function (k) { return f.elements[k].value.trim(); }, reading = v("reading"), book = v("book");
      if (reading.length < 2) return say("اكتب القراءة كما في طبعتك.", 1), f.reading.focus();
      if (book.length < 3) return say("اكتب أي طبعة هي.", 1), f.book.focus();
      if (!shot) return say("أرفق صورة الصفحة.", 1), f.photo.focus();
      var btn = f.querySelector("button"); btn.disabled = true; say("جارٍ الإرسال…");
      fetch("/api/reports", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: kind, unit: id, line: n || undefined, reading: reading, book: book, vol: v("vol"), page: v("page"), name: v("name"), image: shot }) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j.error || r.status; return j; }); })
        .then(function (j) { f.outerHTML = '<div class="leaf rp-done" role="status"><b>وصل بلاغك، ورقمه ' + ar(j.id) + '.</b><p>شكراً لك. يراجعه القائم على الموقع، ثم تُكتب الصفحة من صورتك، وتظهر طبعتك في دليل النص. <a href="' + back + '">ارجع إلى النص</a>.</p></div>'; })
        .catch(function (err) {
          btn.disabled = false;
          say(typeof err === "string" && /too large|900/.test(err) ? "الصورة كبيرة. جرّب صورة أصغر." : /day/.test(String(err)) ? "وصلنا منك عشرة بلاغات اليوم. شكراً لك، وأكمل غداً." : "تعذّر الإرسال. حاول مرة أخرى.", 1);
        });
    });
  }
  function load() {
    body.innerHTML = skeleton;
    fetch(url).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(draw).catch(function (e) {
      if (e === 404 || e === 400) none("لم نجد هذا النص."); else dhadError(body, "تعذّر تحميل النص", load, e);
    });
  }
  load();
})();
