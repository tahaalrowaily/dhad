/* ضاد — translated books (docs/redesign/live/translated.mjs).
   /translated.html                 the covers: ?s= shelf, h= hall, l= language, q= search (from /api/shelf)
   /translated.html?id=pg-994&p=3   one book: a chapter, or a run of its passages, in Arabic beside its original.
   The frame is the same for every book; the page itself follows the kind of text: a play has its speakers in the
   margin and its stage directions apart, verse keeps its lines, a children's story is set larger. */
(function () {
  "use strict";
  var $ = D.$, $$ = D.$$, esc = D.esc, fmt = D.fmt, ar = D.ar, view = $("#view"), qs = new URLSearchParams(location.search);
  var SUBJECTS = { stories: ["القصص", "rubric"], children: ["للأطفال", "ochre"], drama: ["المسرح", "lapis"], poetry: ["الشعر", "rubric"], philosophy: ["الفلسفة", "ink-2"], economics: ["الاقتصاد", "verd"], society: ["المجتمع", "ink-2"],
    education: ["التعليم", "verd"], law: ["القانون", "ink-2"], science: ["العلوم", "lapis"], technology: ["التقنية", "ink-2"], medicine: ["الطب", "verd"], math: ["الرياضيات", "lapis"], history: ["التاريخ", "ochre"], travel: ["الرحلات", "verd"],
    biography: ["السير", "ochre"], arabs: ["العرب بأقلام الغرب", "ochre"], language: ["اللغة", "lapis"],
    myths: ["الأساطير والحكايات", "ochre"], essays: ["المقالات والنقد", "rubric"], arts: ["الفنون", "lapis"], home: ["الطعام والبيت", "verd"], general: ["متنوعات", "ink-2"] };
  var sub = function (s) { return SUBJECTS[s] || [s, "ink-2"]; }, lang = function (l) { return LK.LANGS[l] || l; };
  var PSG = ["مقطع واحد", "مقطعان", "مقاطع", "مقطعاً"];
  var LABEL = "ترجمة وكيل ذكاء اصطناعي";
  // «O. Henry (1862–1910)»: the name, without the years
  var name = function (b) { return b.author_ar || String(b.author).replace(/\s*\([^)]*\)/g, ""); };

  /* ---------------- the mark: two leaves, the original and its translation. One filled, translated; both, compared. ---------------- */
  var STATE = { open: "لم يُترجم بعد", taken: "يُترجم الآن", draft: "تُرجم، ولم يُقابل بالأصل بعد", marked: "قوبل، وينتظر تصحيحاً", disputed: "اختلف عليه المقابلون", checked: "تُرجم وقوبل بالأصل" };
  function leaves(state) { return '<svg class="leaves ' + state + '" viewBox="0 0 24 18" width="24" height="18" aria-hidden="true"><path class="r" d="M12.8 3.2C15 1.6 18.6 1.2 22 2v13c-3.4-.8-7-.4-9.2 1.2z"/><path class="l" d="M11.2 3.2C9 1.6 5.4 1.2 2 2v13c3.4-.8 7-.4 9.2 1.2z"/></svg>'; }

  /* ================= the covers ================= */
  // The old edition's own cover or title page where one is kept, else a card in the same shape with the original title.
  var photo = function (b, cls) { return '<img class="' + cls + '" src="/pics/' + esc(b.id) + '/cover.jpg" width="' + b.cover[0] + '" height="' + b.cover[1] + '" alt="" loading="lazy" decoding="async">'; };
  function cover(b) {
    var s = sub(b.subject), pT = b.passages ? b.translated / b.passages * 100 : 0, pC = b.passages ? b.checked / b.passages * 100 : 0;
    var long = b.title.length > 46 ? " xs" : b.title.length > 26 ? " sm" : "";
    return '<a class="cover" style="--c:var(--' + s[1] + ')" href="/translated.html?id=' + esc(b.id) + '">' +
      (b.cover ? '<span class="cv has">' + photo(b, "") + "</span>" : '<span class="cv" dir="ltr" lang="' + esc(b.lang) + '" aria-hidden="true"><b class="ct' + long + '">' + esc(b.title) + '</b><span class="ca">' + esc(String(b.author).replace(/\s*\([^)]*\)/g, "")) + "</span></span>") +
      '<b class="cn"' + (b.title_ar ? "" : ' dir="ltr" lang="' + esc(b.lang) + '"') + ">" + esc(b.title_ar || b.title) + '</b><span class="cw"' + (b.author_ar ? "" : ' dir="ltr"') + ">" + esc(name(b)) + "</span>" +
      '<span class="cf"><span>' + esc(lang(b.lang)) + "</span>" + (b.translated ? '<span class="cp" role="img" aria-label="تُرجم ' + fmt(b.translated) + " من " + fmt(b.passages) + '"><i style="width:' + pT + '%"></i><i class="k" style="width:' + pC + '%"></i></span>' : "<span>" + LK.count(b.passages, PSG) + "</span>") + "</span></a>";
  }
  function list() {
    var st = { s: qs.get("s") || "", h: qs.get("h") || "", l: qs.get("l") || "", q: qs.get("q") || "" }, page = 0, hall = null, turn = 0;
    view.innerHTML = '<div class="lib-top"><h1 id="tr-h">كتب مترجمة</h1><label class="libsearch"><svg><use href="#i-search"/></svg><span class="sr-only">ابحث في الكتب المترجمة</span><input id="q" type="search" placeholder="عنوان أو مؤلف" autocomplete="off" enterkeyhint="search"></label></div>' +
      '<div class="lib-shelves" id="subs" role="group" aria-label="الموضوع"></div><div class="covers" id="covers">' + '<span class="cover ghost"></span>'.repeat(10) + '</div><div id="more"></div>';
    var input = $("#q"); input.value = st.q;
    var ask = function (add) {
      var of = st.s || (hall ? hall.translated.join(",") : ""), my = ++turn, p = new URLSearchParams();
      if (of) p.set("subject", of); if (st.l) p.set("lang", st.l); if (st.q) p.set("q", st.q); if (page) p.set("page", page);
      var keep = new URLSearchParams(); ["h", "s", "l", "q"].forEach(function (k) { if (st[k]) keep.set(k, st[k]); });
      history.replaceState(null, "", location.pathname + (keep.toString() ? "?" + keep : ""));
      fetch("/api/shelf" + (p.toString() ? "?" + p : "")).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
        if (my !== turn) return;
        var by = {}, langs = {}, all = 0;
        d.shelves.forEach(function (x) { if (hall && hall.translated.indexOf(x.subject) < 0) return; if (!st.l || st.l === x.lang) { by[x.subject] = (by[x.subject] || 0) + x.books; all += x.books; } if (!st.s || st.s === x.subject) langs[x.lang] = (langs[x.lang] || 0) + x.books; });
        $("#tr-h").textContent = hall ? hall.name + "، مترجمة" : "كتب مترجمة";
        var ls = Object.keys(langs).sort(function (a, b) { return langs[b] - langs[a]; });
        $("#subs").innerHTML = '<button type="button" class="chip" data-s="" aria-pressed="' + !st.s + '">الكل <b>' + fmt(all) + "</b></button>" + Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (k) { return '<button type="button" class="chip" data-s="' + k + '" aria-pressed="' + (st.s === k) + '">' + esc(sub(k)[0]) + " <b>" + fmt(by[k]) + "</b></button>"; }).join("") +
          (ls.length > 1 || st.l ? '<label class="sortby"><span class="sr-only">اللغة الأصلية</span><select id="lang"><option value="">كل اللغات</option>' + ls.map(function (l) { return '<option value="' + l + '"' + (st.l === l ? " selected" : "") + ">" + esc(lang(l)) + "</option>"; }).join("") + "</select></label>" : "");
        var h = d.books.map(cover).join(""), box = $("#covers");
        if (add) box.insertAdjacentHTML("beforeend", h); else box.innerHTML = h || '<div class="empty"><b>لا كتاب بهذا الاسم</b></div>';
        $("#more").innerHTML = (page + 1) * d.size < d.total ? '<button type="button" class="btn showmore">المزيد <b>' + fmt(d.total - (page + 1) * d.size) + "</b></button>" : "";
      }).catch(function (e) { if (my === turn && !add) dhadError($("#covers"), "تعذّر فتح الكتب المترجمة", ask, e); });
    };
    view.addEventListener("click", function (e) {
      var b = e.target.closest("[data-s]"); if (b) { st.s = b.dataset.s; page = 0; ask(); return; }
      if (e.target.closest("#more button")) { page++; ask(true); }
    });
    view.addEventListener("change", function (e) { if (e.target.id === "lang") { st.l = e.target.value; page = 0; ask(); } });
    var t; input.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { st.q = input.value.trim(); page = 0; ask(); }, 220); });
    if (st.h) fetch("/data/halls.json").then(function (r) { return r.json(); }).then(function (j) { hall = j.halls.filter(function (x) { return x.id === st.h; })[0] || null; ask(); }).catch(function () { ask(); }); else ask();
  }

  /* ================= one book ================= */
  var SPEAKER = /^(\p{Lu}[\p{Lu} .'’-]{1,30})\.\s+/u, STAGE = /^[[(][\s\S]*[\])]$/;
  function sacred(html, texts) {
    return html.replace(/\{\{((quran|hadith):([^}]+))\}\}/g, function (m, key, what, ref) {
      var t = texts[key], s = ref.split(/[:-]/);
      if (what === "quran") return '<a class="sq" href="/quran.html?s=' + s[0] + "#v" + s[1] + '">' + (t ? "﴿" + esc(t) + "﴾" : "الآية " + ar(s[1]) + " من السورة " + ar(s[0])) + "</a>";
      return '<span class="sh-t">' + (t ? "«" + esc(t) + "»" : "حديث") + "</span>";
    });
  }
  /** One paragraph, set by what the original says it is: a heading, verse, a speaker's line, a stage direction, prose. */
  function para(text, src, kind, d, arabic) {
    var play = d.subject === "drama", m = play && SPEAKER.exec(src), cls = "", html;
    if (kind === "h") return "<h3>" + esc(text) + "</h3>";
    if (kind === "v") cls = "verse";
    else if (play && STAGE.test(src)) { cls = "stage"; text = text.replace(/^[[(]|[\])]$/g, ""); }
    else if (!m && src.length < 90 && /\p{Lu}/u.test(src) && !/\p{Ll}/u.test(src)) cls = "cap";
    else if (m) {
      cls = "line"; var who = arabic ? /^([^.:()«»]{2,24})[.:]\s*/.exec(text) : SPEAKER.exec(text), how = "";
      if (who) {
        text = text.slice(who[0].length);
        var h = arabic ? /^\(([^)]{2,90})\)\s*/.exec(text) : /^([^—.]{2,80})\.—/.exec(text);
        if (h) { how = "<em>" + esc(h[1]) + "</em> "; text = text.slice(h[0].length); }
        return '<p class="line"><b class="who">' + esc(who[1]) + "</b><span>" + how + sacred(esc(text), d.sacred) + "</span></p>";
      }
    }
    html = sacred(esc(text), d.sacred).replace(/\n/g, "<br>");
    return '<p class="' + cls + '">' + html + "</p>";
  }
  function passage(p, d) {
    var o = 'dir="ltr" lang="' + esc(d.lang) + '"';
    var who = p.by ? "ترجمه " + esc(p.by) + (p.model ? ' <bdi dir="ltr">' + esc(p.model) + "</bdi>" : "") + (p.checked_by ? "، وقابله بالأصل " + esc(p.checked_by) + (p.checked_model ? ' <bdi dir="ltr">' + esc(p.checked_model) + "</bdi>" : "") : "") : "";
    var figs = function (at) { return (p.pics || []).filter(function (x) { return x.at === at; }).map(function (x) { return '<figure class="pic"><img src="/pics/' + esc(d.id) + "/" + esc(x.f) + '" width="' + x.w + '" height="' + x.h + '" alt="صورة من الكتاب" loading="lazy" decoding="async"></figure>'; }).join(""); };
    var rows = figs(0) + p.paras.map(function (src, i) {
      var k = p.kinds[i] || "p";
      return '<div class="tw k-' + k + '">' + (p.ar ? '<div class="ar">' + para(p.ar[i] || "", src, k, d, true) + "</div>" : "") + '<div class="or" ' + o + ">" + para(src, src, k, d, false) + "</div></div>" + figs(i + 1);
    }).join("");
    return '<section class="psg ' + p.state + (p.ar ? "" : " none") + '" id="p' + p.n + '"><button type="button" class="pm" aria-expanded="false" aria-label="المقطع ' + ar(p.n) + "، " + STATE[p.state] + '" title="' + STATE[p.state] + '"><span>' + ar(p.n) + "</span>" + leaves(p.state) + "</button>" +
      '<p class="pw" hidden>' + STATE[p.state] + (who ? ". " + who : "") + ".</p>" + rows + "</section>";
  }
  function book(id) {
    var from = +qs.get("p") || 1, mode = null, d = null;
    try { mode = localStorage.getItem("dhad-tr-mode"); } catch (e) {}
    function load(n, push) {
      fetch("/api/shelf/" + encodeURIComponent(id) + "?from=" + n).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (x) {
        d = x; if (push) history.pushState(null, "", "/translated.html?id=" + id + "&p=" + n); draw(n, push);
      }).catch(function (e) { if (e === 404) view.innerHTML = '<div class="empty"><b>لا كتاب بهذا العنوان</b><p><a href="/translated.html">كل الكتب المترجمة</a></p></div>'; else dhadError(view, "تعذّر فتح الكتاب", function () { load(n); }, e); });
    }
    function draw(n, moved) {
      var s = sub(d.subject), title = d.title_ar || d.title, some = d.data.some(function (p) { return p.ar; });
      document.title = title + " | ضاد"; $("#crumb").innerHTML = '<a href="/translated.html">كتب مترجمة</a>';
      var chap = d.chapters.filter(function (c) { return d.from >= c.from && d.from <= c.to; })[0] || d.chapters[0], ct = function (c) { return c.title_ar || c.title; };
      var cells = ""; for (var i = 1; i <= d.passages; i++) cells += '<button type="button" data-p="' + i + '" class="' + (d.states[i] || "open") + (i >= d.from && i <= d.to ? " here" : "") + '" aria-label="المقطع ' + ar(i) + '" title="' + ar(i) + "، " + STATE[d.states[i] || "open"] + '"></button>';
      var by = [esc(name(d)), d.year ? ar(d.year) : ""].filter(Boolean).join("، ");
      var names = d.terms && d.terms.list || [], shown = names.filter(function (t) { return d.data.some(function (p) { return p.paras.join(" ").indexOf(t.src) >= 0; }); });
      var both = !some || (mode ? mode !== "ar" : innerWidth > 1000); // a phone opens on the Arabic alone: a press shows a paragraph's original
      view.innerHTML = '<header class="bk' + (d.cover ? " has" : "") + '" style="--c:var(--' + s[1] + ')">' + (d.cover ? photo(d, "bk-c") : "") + '<div class="bk-t"><h1' + (d.title_ar ? "" : ' dir="ltr" lang="' + esc(d.lang) + '"') + ">" + esc(title) + '</h1><p class="by">' + by + "</p>" +
          (d.title_ar ? '<p class="ot" dir="ltr" lang="' + esc(d.lang) + '">' + esc(d.title) + "</p>" : "") + '</div><div class="bk-s">' + (d.translated ? '<span class="tag ai">' + LABEL + "</span>" : '<span class="tag">' + STATE.open + "</span>") + '<a class="tag" href="' + esc(d.meta.url) + '" rel="noopener">الأصل بـ' + esc(lang(d.lang)) + "</a></div></header>" +
        '<div class="strip" role="group" aria-label="مقاطع الكتاب">' + cells + "</div>" +
        '<div class="lensbar">' + (some ? '<div class="seg" role="group" aria-label="طريقة العرض"><button type="button" data-mode="both" aria-pressed="' + both + '">مع الأصل</button><button type="button" data-mode="ar" aria-pressed="' + !both + '">العربية وحدها</button></div>' : "") +
          (d.chapters.length > 1 ? '<label class="sortby"><span class="sr-only">الفصل</span><select id="chap">' + d.chapters.map(function (c) { return '<option value="' + c.from + '"' + (c === chap ? " selected" : "") + ">" + esc(ct(c)) + "</option>"; }).join("") + "</select></label>" : "") +
          (d.translated < d.passages ? '<a class="btn sm" href="/contribute.html#translate">ترجم مع وكيلك</a>' : "") + "</div>" +
        '<article class="sheet tw-sheet k-' + esc(d.subject) + (both ? " both" : " solo") + (some ? "" : " raw") + '" id="leaf">' + body(d, some) +
          '<nav class="catch" aria-label="التنقل">' + (d.from > 1 ? '<a class="prev" data-p="' + Math.max(1, before(d)) + '" href="/translated.html?id=' + id + "&p=" + before(d) + '">السابق</a>' : "<span></span>") + (d.to < d.passages ? '<a class="next" data-p="' + (d.to + 1) + '" href="/translated.html?id=' + id + "&p=" + (d.to + 1) + '">التالي</a>' : "<span></span>") + "</nav></article>" +
        (shown.length ? '<section class="names"><h2>الأسماء كما ثبتت في هذا الكتاب</h2><dl>' + shown.map(function (t) { return "<div><dt>" + esc(t.ar) + '</dt><dd dir="ltr" lang="' + esc(d.lang) + '">' + esc(t.src) + "</dd></div>"; }).join("") + "</dl></section>" : "");
      if (moved) $(".lensbar").scrollIntoView({ block: "start", behavior: "instant" });
      else if (n > d.from) { var t = $("#p" + n); if (t) { var g = t.closest("details"); if (g) g.open = true; t.scrollIntoView({ block: "center", behavior: "instant" }); } }
    }
    // Between translated passages, a run nobody has translated is one quiet line that opens to its original.
    function body(d, some) {
      if (!some) return d.data.map(function (p) { return passage(p, d); }).join("");
      var out = "", run = [];
      var shut = function () {
        if (!run.length) return; var a = run[0].n, z = run[run.length - 1].n;
        out += '<details class="gap"><summary>' + leaves("open") + "<span>" + (a === z ? "المقطع " + ar(a) + " لم يُترجم بعد" : "المقاطع " + ar(a) + " إلى " + ar(z) + " لم تُترجم بعد") + "</span><b>الأصل</b></summary>" + run.map(function (p) { return passage(p, d); }).join("") + "</details>"; run = [];
      };
      d.data.forEach(function (p) { if (p.ar) { shut(); out += passage(p, d); } else run.push(p); }); shut(); return out;
    }
    // A long chapter is read eight passages at a time; «السابق» goes back a chapter's start or eight passages.
    function before(d) { var t = d.from - 1, c = d.chapters.filter(function (c) { return t >= c.from && t <= c.to; })[0]; return c ? c.from + Math.floor((t - c.from) / 8) * 8 : 1; }
    view.addEventListener("click", function (e) {
      var b = e.target.closest("[data-p]"); if (b && !e.ctrlKey && !e.metaKey) { e.preventDefault(); load(+b.dataset.p, true); return; }
      b = e.target.closest("[data-mode]"); if (b) {
        mode = b.dataset.mode; try { localStorage.setItem("dhad-tr-mode", mode); } catch (x) {}
        $$("[data-mode]", view).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        var leaf = $("#leaf"); leaf.classList.toggle("both", mode === "both"); leaf.classList.toggle("solo", mode === "ar"); return;
      }
      b = e.target.closest(".pm"); if (b) { var w = b.nextElementSibling; w.hidden = !w.hidden; b.setAttribute("aria-expanded", String(!w.hidden)); return; }
      // in Arabic alone, a press on a paragraph shows its original under it
      b = e.target.closest(".solo .tw"); if (b && !e.target.closest("a") && !String(getSelection())) b.classList.toggle("peek");
    });
    view.addEventListener("change", function (e) { if (e.target.id === "chap") load(+e.target.value, true); });
    addEventListener("popstate", function () { load(+new URLSearchParams(location.search).get("p") || 1); });
    load(from);
  }

  if (/^[a-z]+-[A-Za-z0-9.-]{1,60}$/.test(qs.get("id") || "")) book(qs.get("id")); else list();
})();
