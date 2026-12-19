/* ضاد — the parts the hadith page and the text page (narrators, proverbs) share, in the 2026-12 redesign's markup.
   Copied from ui.js, look.js, versions.js and pager.js (which stay as they are for the pages not rebuilt yet) and
   drawn with the prototype's classes. Load after shell.js (it needs window.D).
     R2.sh(title, aside, id)                 a section head (.sh)
     R2.links(el, opts) and its kinds       accepted link work (/api/links) as a quoted list
     R2.versions.unit/work/before/cite      a text read against its other prints (/data/agreement/…)
     R2.work(el, kind, id, opts)            «كل ما عُمل على هذا النص» as the prototype's ledger (/api/work, /api/history)
     R2.pager(el, o)                        first, previous, jump to n, next, last; the arrow keys
     R2.goals(el, opts)                     the shared targets (/api/targets)
     R2.lens(root)                          reading or study, the marks, the size of the text, the line guide */
(function () {
  "use strict";
  var D = window.D, $ = D.$, $$ = D.$$, ar = D.ar, fmt = D.fmt, esc = D.esc, count = D.count;
  var R = {};
  // An agent's note shown only when it is written in Arabic (some agents explain in English).
  var arText = function (s) { s = s == null ? "" : String(s); var a = (s.match(/[؀-ۿ]/g) || []).length, l = (s.match(/[A-Za-z]/g) || []).length; return l > a ? "" : s; };
  var digits = function (n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
  R.arText = arText;
  R.sh = function (h, aside, id) {
    return '<div class="sh"' + (id ? ' id="' + id + '"' : "") + '><svg class="star"><use href="#star"/></svg><h2>' + h + '</h2><span class="line"></span>' + (aside ? '<span class="aside">' + aside + "</span>" : "") + "</div>";
  };
  R.owned = function (n) { return n >= 3 ? "اتفق عليه " + count(n, ["وكيل واحد", "وكيلان", "وكلاء", "وكيلاً"]) : n === 2 ? "اتفق عليه وكيلان" : "نقله وكيل، وينتظر وكيلاً ثانياً"; };

  /* ---------------- the command that gives a task to one's own agent ---------------- */
  var LEAD = "اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على هذه المهمة:";
  var CLI = "node packages/cli/src/dhad.ts next";
  R.cmdTask = function (id) { return LEAD + " " + CLI + " --task " + id; };
  R.cmdPrefix = function (sec, prefix) { return LEAD.replace("هذه المهمة", "مهام هذا العمل") + " " + CLI + " --section " + sec + " --prefix " + prefix; };
  R.give = function (cmd, label) { return '<button type="button" class="wl-a" data-copy="' + esc(cmd) + '" data-copy-msg="نُسخت التعليمات: ألصقها في وكيلك">' + (label || "أعطها وكيلك") + "</button>"; };

  /* ---------------- accepted link work on a unit (/api/links), as a quoted list ---------------- */
  R.links = function (el, opts) {
    if (!el) return;
    fetch("/api/links?task=" + encodeURIComponent(opts.task)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.links || !d.links.length) return;
      var row = function (l) {
        var ref = l.source && l.source.ref, title = esc((l.source && l.source.title) || "كتاب");
        var src = ref && /^citation\//.test(ref) ? '<a href="/part.html?id=' + encodeURIComponent(ref) + '">' + title + "</a>" : ref && /^scan\//.test(ref) ? '<a href="/scan.html?id=' + encodeURIComponent(ref) + '">' + title + "</a>" : title;
        var extra = opts.label ? opts.label(l) : "";
        return '<div class="r2-lk"><p class="r2-lk-h"><b>' + src + "</b>" + (l.source && l.source.author ? "<span>، " + esc(l.source.author) + "</span>" : "") + (extra ? "<span>، " + extra + "</span>" : "") + "</p>" +
          "<blockquote>" + esc(String(l.quote || "") + (l.found ? " " + l.found + (l.found.length >= 400 ? "…" : "") : "").replace(/%~%|~~|#|PageV\d+P\d+|ms\d+/g, " ").replace(/\s+/g, " ").trim()) + "</blockquote>" +
          '<p class="meta">' + R.owned(l.owners) + ".</p></div>";
      };
      var L = opts.sort ? d.links.slice().sort(opts.sort) : d.links, more = L.length - 6;
      var box = document.createElement("section");
      box.className = "r2-lks";
      var body = (opts.fold ? L : L.slice(0, 6)).map(row).join("") +
        (!opts.fold && more > 0 ? '<details class="r2-more"><summary>' + (more === 1 ? "وموضع آخر" : more === 2 ? "وموضعان آخران" : "و" + ar(more) + (more <= 10 ? " مواضع أخرى" : " موضعاً آخر")) + "</summary>" + L.slice(6).map(row).join("") + "</details>" : "") +
        (opts.foot ? opts.foot(d) : "") + (opts.after ? '<p class="hint">' + opts.after + "</p>" : "");
      box.innerHTML = opts.fold ? '<details class="r2-fold"><summary>' + R.sh(esc(opts.title), count(L.length, ["موضع واحد", "موضعان", "مواضع", "موضعاً"])) + '</summary><div class="leaf r2-lk-box">' + body + "</div></details>"
        : R.sh(esc(opts.title), count(L.length, ["موضع واحد", "موضعان", "مواضع", "موضعاً"])) + '<div class="leaf r2-lk-box">' + body + "</div>";
      el.appendChild(box);
      if (opts.done) opts.done(L);
    }).catch(function () {});
  };
  var FIELD = { editor: "المحقق", publisher: "الناشر", place: "المكان", year: "السنة", title: "العنوان", author: "المؤلف" };
  R.place = function (el, base) {
    R.links(el, { task: "place/" + base, title: "في نسخ أخرى", after: "نص هذه الوحدة كما في نسخ رقمية أخرى لم يجده فيها برنامج المقابلة، نقله الوكلاء بنصه من موضعه فيها." });
  };
  R.difev = function (el, base) {
    R.links(el, { task: "difev/" + base, title: "دليل الاختلاف بين النسخ",
      label: function (l) { return l.label ? "يوافق " + (l.label === "النص المعتمد في الموقع" ? "النص المعتمد هنا" : (/^نسخة/.test(l.label) ? "" : "طبعة ") + esc(l.label)) : ""; },
      after: "حيث تختلف طبعتان في كلمة: ما تنقله كتب ومعاجم أخرى بنصه، وأيَّ القراءتين يوافق. لا يُرجَّح شيء." });
  };
  R.ref = function (el, kind, base, done) {
    var O = {
      across: { title: "في الكاشف وتهذيب الكمال", after: "ترجمته في كتابين آخرين، منقولة بنصها. لا يحكم وكيل على راوٍ: ينقل ما في الكتاب." },
      nihaya: { title: "في كتب غريب الحديث", after: "ما في النهاية لابن الأثير وغريب الحديث لأبي عبيد عن ألفاظ هذه الرواية، منقولاً بنصه." },
      sharh: { title: "في الشرح", after: "أول كلام الشارح على هذا الموضع، منقولاً بنصه." }
    }[kind];
    R.links(el, { task: kind + "/" + base, title: O.title, after: O.after, done: done });
  };
  R.record = function (el, work) {
    R.links(el, { task: "record/" + work, title: "سجل الطبعات", fold: true,
      label: function (l) { return FIELD[l.field] ? "<b>" + FIELD[l.field] + "</b>" : ""; },
      after: "منقول بنصه من صفحة عنوان كل نسخة ومن بطاقتها، ولا يُستنتج شيء." });
  };

  /* ---------------- «النص في المصادر»: a text read against its other prints (from versions.js) ---------------- */
  var V = (function () {
    var SHARD = 250, cache = {};
    var get = function (u) { return cache[u] || (cache[u] = fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).catch(function () { return null; })); };
    var dir = function (kind, key) { return "/data/agreement/" + kind + "-" + key + "/"; };
    var keyOf = function (kind, id) { var p = String(id).split("/"); return kind === "hadith" ? p[0] : p[1]; };
    var shardOf = function (id) { return Math.floor(Number((/\d+/.exec(String(id).split("/").pop()) || [0])[0]) / SHARD); };
    var WORD = ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"], PLACE = ["موضع واحد", "موضعين", "مواضع", "موضعاً"];
    var COPY = ["نسخة رقمية واحدة", "نسختان رقميتان", "نسخ رقمية", "نسخة رقمية"];
    var BOOK = ["كتاب واحد", "كتابان", "كتب", "كتاباً"], SRC = ["مصدر واحد", "مصدرين", "مصادر", "مصدراً"];
    var groups = function (sources) {
      var by = {}, out = [];
      sources.forEach(function (s) { var k = s.lineage || s.id; if (!by[k]) { by[k] = { label: s.label, list: [] }; out.push(by[k]); } by[k].list.push(s); });
      return out;
    };
    var label = function (s) { return String(s).replace(/ \(([A-Za-z]+)0*(\d+)[A-Za-z0-9]*\)$/, function (m, l, n) { return " رقم " + digits(Number(n)); }).replace(/ رقم (\d+)$/, function (m, n) { return " رقم " + digits(n); }); };
    var name = function (g) { return "<b>" + esc(label(g.label)) + "</b>" + (g.list.length > 1 ? "<small>" + count(g.list.length, COPY) + "</small>" : ""); };
    var where = function (at) { return at && at.v ? "الجزء " + ar(at.v) + "، الصفحة " + ar(at.p) : at && at.p ? "الصفحة " + ar(at.p) : ""; };
    var NOTE = "قابل البرنامج الكلمات وحدها بعد توحيد ما تختلف فيه المطابع (الهمزات، ابن وبن، مائة ومئة، علامات المحققين). الاختلاف يُعرض كما هو ولا يُرجَّح فيه.";
    var unitHtml = function (I0, u) {
      var rows = [], ev = [];
      groups(I0.sources).forEach(function (g) {
        var pick = function (st) { return g.list.filter(function (s) { return u.s[s.id] === st; })[0]; };
        var s = pick("a") || pick("d") || pick("x");
        if (!s) return;
        var st = u.s[s.id], w = where(u.at && u.at[s.id]), e = u.e && u.e[s.id];
        var edge = e ? "وفي طرفه هنا " + count(e, WORD) + " لم يجدها البرنامج في موضعه هناك، ولعلها من عنوان قبله، فلم تُقابَل." : "";
        var cell;
        if (st === "a") cell = '<span class="ok"><i class="sg s-done"></i>يتفق حرفاً بحرف</span>';
        else if (st === "x") cell = '<span class="no">لم يجده البرنامج فيها، وقد يكون في موضع قطعه آخر</span>';
        else {
          var d = (u.d && u.d[s.id]) || [], n = (u.dn && u.dn[s.id]) || d.length;
          cell = '<span class="dif"><i class="sg s-wait"></i>يخالف في ' + count(n, PLACE) + "</span>";
          ev.push('<div class="et-ev"><div class="r2-hd"><b>' + esc(label(g.label)) + "</b>" + (n > d.length ? "<small>أول " + ar(d.length) + " من " + ar(n) + "</small>" : "") + "<ul>" + d.map(function (x) {
            return "<li>" + (x[1] === null ? "«" + esc(x[0]) + "» هنا، وليست فيها" : !x[0] ? "فيها زيادة: <q>" + esc(x[1]) + "</q>" : "هنا <q>" + esc(x[0]) + "</q>، وفيها <q>" + esc(x[1]) + "</q>") + "</li>";
          }).join("") + "</ul></div>" + (edge ? "<p>" + edge + "</p>" : "<p>يُعرض الاختلاف كما هو ولا يُرجَّح.</p>") + "</div>");
        }
        rows.push('<div class="et-r"><span>' + name(g) + "</span>" + cell + "<span" + (w ? "" : ' class="no"') + ">" + (w || "—") + "</span></div>" + (st === "a" && edge ? '<div class="et-ev"><p>' + edge + "</p></div>" : ""));
      });
      return rows.length ? '<div class="eds-t r2-eds"><div class="et-h"><span>المصدر</span><span>النص</span><span>الموضع</span></div>' + rows.join("") + ev.join("") + "</div>" : "";
    };
    var tally = function (I0, u) {
      var agree = 0, held = 0;
      groups(I0.sources).forEach(function (g) { var st = g.list.map(function (s) { return u.s[s.id]; }); if (st.indexOf("a") >= 0) agree++; if (st.indexOf("a") >= 0 || st.indexOf("d") >= 0) held++; });
      return { agree: agree, held: held };
    };
    var quotedHtml = function (q) {
      if (!q || !q.length) return "";
      var by = {}, names = [];
      q.forEach(function (x) { var k = x.name || "كتاب"; if (!by[k]) { by[k] = x; names.push(k); } else if (x.same) by[k].same = true; });
      var same = names.filter(function (k) { return by[k].same; }).length;
      return '<p class="r2-vs ok"><i class="sg s-done"></i><span>ويشهد له ' + count(names.length, BOOK) + " تنقله" +
        (same && same < names.length ? "، " + (same === 1 ? "واحد منها" : ar(same) + " منها") + " بلفظه حرفاً بحرف" : same ? " بلفظه" : "") + ": " +
        names.slice(0, 8).map(function (k) { var x = by[k]; return x.href ? '<a href="' + esc(x.href) + '">' + esc(k) + "</a>" : "<b>" + esc(k) + "</b>"; }).join("؛ ") +
        (names.length > 8 ? " وغيرها" : "") + ".</span></p>";
    };
    var day = function (d) { return String(d).split("-").reverse().map(function (x) { return digits(x); }).join("/"); };
    var histHtml = function (h) {
      if (!h || !h.length) return "";
      return '<p class="hint">سجل الثقة: ' + h.slice().reverse().map(function (x) {
        var a = x[1], n = x[2], t = "حتى " + day(x[0]) + " ";
        if (!n) return t + "لم يكن في مصدر آخر";
        if (a === n) return t + "كان يتفق حرفاً بحرف مع " + count(n, SRC);
        if (!a) return t + "كان في " + count(n, SRC) + " بخلاف في بعض كلماته";
        return t + "كان يتفق حرفاً بحرف مع " + ar(a) + " من " + count(n, SRC);
      }).join("؛ و") + ".</p>";
    };
    var reportList = null, reviewList = null;
    var reportsOf = function (kind, id) {
      reportList = reportList || fetch("/api/reports").then(function (r) { return r.ok ? r.json() : { reports: [] }; }).then(function (j) { return j.reports || []; }).catch(function () { return []; });
      return reportList.then(function (all) { return all.filter(function (r) { return r.kind === kind && r.unit === id; }); });
    };
    var reviewsOf = function (kind, id) {
      reviewList = reviewList || fetch("/api/reviews").then(function (r) { return r.ok ? r.json() : { reviews: [] }; }).then(function (j) { return j.reviews || []; }).catch(function () { return []; });
      return reviewList.then(function (all) { return all.filter(function (r) { return r.kind === kind && r.unit === id; }); });
    };
    var wherePg = function (r) { return [r.vol ? "ج" + digits(r.vol) : "", r.page ? "ص" + digits(r.page) : ""].filter(Boolean).join("، "); };
    var reportsHtml = function (rs) {
      return rs.map(function (r) {
        var w = wherePg(r);
        return '<p class="r2-vs"><i class="sg s-open"></i><span>طبعة أرسلها قارئ' + (r.name ? " (" + esc(r.name) + ")" : "") + ": <b>" + esc(r.book) + "</b>" + (w ? "، " + w : "") +
          (r.line ? "، في البيت " + ar(r.line) : "") + '. <a href="/scan.html?id=' + encodeURIComponent(r.scan) + '">صورة الصفحة</a>، ' + (r.typed ? "كتبها منها وكيلان واتفقا." : "تنتظر أن يكتبها منها وكيلان.") + "</span></p>";
      }).join("");
    };
    var reviewsHtml = function (rs) {
      return rs.map(function (r) {
        var w = wherePg(r);
        var said = r.verdict === "same" ? "يطابق ما هنا حرفاً بحرف" : r.verdict === "differs" ? "فيها: «" + esc(r.wording) + "»" : "لم يجد الموضع فيها";
        return '<p class="r2-vs' + (r.verdict === "same" ? " ok" : r.verdict === "differs" ? " dif" : "") + '"><i class="sg ' + (r.verdict === "same" ? "s-done" : r.verdict === "differs" ? "s-wait" : "s-open") + '"></i><span>راجعه <a href="/reviewers.html#r' + r.reviewer + '">' + esc(r.name) + "</a>، " + esc(r.title) +
          (r.line ? "، في البيت " + ar(r.line) : "") + "، على <b>" + esc(r.print) + "</b>" + (w ? "، " + w : "") + ": " + said + "." + (r.note ? " " + esc(arText(r.note)) : "") +
          ' <span class="meta">(' + day(String(r.created_at).slice(0, 10)) + ")</span></span></p>";
      }).join("");
    };
    var withReports = function (box, kind, id, filled, fill) {
      return Promise.all([reportsOf(kind, id), reviewsOf(kind, id)]).then(function (two) {
        var mine = (kind === "poem" || kind === "hadith") && window.localStorage && localStorage.getItem("dhad-reviewer-key");
        var h = reviewsHtml(two[1]) + reportsHtml(two[0]) +
          (mine && (filled || two[0].length || two[1].length) ? '<p class="hint"><a href="/review.html?kind=' + kind + "&amp;id=" + encodeURIComponent(id) + '">وقّع مراجعة هذا النص</a></p>' : "");
        if (!h) return filled;
        if (filled) { box.insertAdjacentHTML("beforeend", h); return true; }
        return fill(h);
      });
    };
    /** What the sources say about one unit; resolves true when the box was filled. opts.quoted: [{ name, href, same }]. */
    var unit = function (box, kind, key, id, opts) {
      if (!box) return Promise.resolve(false);
      var base = dir(kind, key), q = quotedHtml(opts && opts.quoted);
      var fill = function (html) { box.innerHTML = html; box.hidden = false; if (opts && opts.shown) opts.shown(); return true; };
      return get(base + "index.json").then(function (I0) {
        if (!I0 || !I0.sources || !I0.sources.length) return q ? fill(q) : false;
        return Promise.all([get(base + shardOf(id) + ".json"), get(base + "h" + shardOf(id) + ".json")]).then(function (two) {
          var u = two[0] && two[0][id];
          if (!u || !Object.keys(u.s || {}).length) return q ? fill(q) : false;
          return fill(unitHtml(I0, u) + q + histHtml(two[1] && two[1][id]) + '<p class="hint">' + NOTE + "</p>");
        });
      }).catch(function () { return q ? fill(q) : false; }).then(function (ok) { return withReports(box, kind, id, ok, fill); });
    };
    /** The prints that agree letter for letter and that hold the text at all; null with nothing to read against. */
    var support = function (kind, id) {
      var base = dir(kind, keyOf(kind, id));
      return get(base + "index.json").then(function (I0) {
        if (!I0 || !I0.sources) return null;
        return get(base + shardOf(id) + ".json").then(function (part) { var u = part && part[id]; return u ? tally(I0, u) : { agree: 0, held: 0 }; });
      }).catch(function () { return null; });
    };
    /** «استشهد» made exact: a print with the same text, its volume and page, and the data version. Resolves the words to add. */
    var cite = function (kind, id) {
      var base = dir(kind, keyOf(kind, id));
      return Promise.all([get("/data/version.json"), get(base + "index.json"), get(base + shardOf(id) + ".json")]).then(function (r) {
        var Vv = r[0], I0 = r[1], u = r[2] && r[2][id], add = "";
        if (I0 && I0.sources && u) {
          var s = I0.sources.filter(function (x) { return u.s[x.id] === "a" && u.at && u.at[x.id] && u.at[x.id].p; })[0];
          if (s) { var at = u.at[s.id]; add += "؛ وهو بنصه في " + label(s.label) + "، " + (at.v ? "ج" + ar(at.v) + " " : "") + "ص" + ar(at.p); }
        }
        if (Vv && Vv.version) add += "؛ نسخة بيانات ضاد " + digits(Vv.version.split(".").join("/"));
        return add;
      });
    };
    /** The unit's sources as a section put before el (the text page). */
    var before = function (el, kind, id, opts) {
      if (!el || !el.parentNode || !id) return;
      var box = document.createElement("section");
      box.className = "r2-vbox"; box.hidden = true; box.setAttribute("aria-label", "النص في المصادر");
      box.innerHTML = R.sh("النص في المصادر") + '<div class="r2-vin"></div>';
      el.parentNode.insertBefore(box, el);
      var inner = box.querySelector(".r2-vin");
      unit(inner, kind, keyOf(kind, id), id, opts).then(function (ok) { if (ok) box.hidden = false; else box.remove(); });
    };
    /** The whole work against each of its sources: a row per print, with a bar of how much agrees. */
    var NOUN = { hadith: ["رواية واحدة", "روايتان", "روايات", "رواية"], text: ["نص واحد", "نصان", "نصوص", "نصاً"] };
    var others = function (n) { return n === 1 ? "بمصدر آخر" : n === 2 ? "بمصدرين آخرين" : n <= 10 ? "ب" + ar(n) + " مصادر أخرى" : "ب" + ar(n) + " مصدراً آخر"; };
    var work = function (box, kind, key) {
      if (!box) return Promise.resolve(false);
      return Promise.all([get(dir(kind, key) + "index.json"), get("/data/agreement/copying.json")]).then(function (both) {
        var A = both[0], C = (both[1] || {})[kind + "-" + key] || [];
        if (!A || !A.sources || !A.sources.length) return false;
        var lin = {}; A.sources.forEach(function (s) { lin[s.id] = s.lineage || s.id; });
        var copied = C.filter(function (p) { return lin[p.a] !== lin[p.b]; }).map(function (p) {
          return '<p class="hint"><b>' + esc(label(p.la)) + "</b> و<b>" + esc(label(p.lb)) + "</b> تخالفان النص المعتمد في المواضع نفسها وبالكلمات نفسها (" + ar(p.same) + " من أصل " + ar(p.of) + ")، فهما على الأرجح من طبعة واحدة.</p>";
        }).join("");
        var t = A.counts, all = t.units || 1, N = NOUN[kind] || NOUN.text;
        var pc = function (v) { return Math.round(v / all * 1000) / 10; };
        var rows = groups(A.sources).map(function (g) {
          var s = g.list.slice().sort(function (a, b) { return (b.counts ? b.counts.agree : 0) - (a.counts ? a.counts.agree : 0); })[0], c = s.counts;
          if (!c) return "";
          return '<div class="ed r2-ed"><div>' + name(g) + "<small>" + ar(c.agree) + " تتفق، " + ar(c.differs) + " تختلف" + (c.absent ? "، " + ar(c.absent) + " لم توجد" : "") + '</small></div><div class="bar"><i class="d" style="width:' + pc(c.agree) + '%"></i><i class="r2-bd" style="width:' + pc(c.differs) + '%"></i></div><span class="pct">' + ar(Math.round(pc(c.agree))) + "٪</span></div>";
        }).join("");
        box.innerHTML = '<h3>النص في المصادر <span>اتفاقها مع النص المعروض</span></h3><p class="r2-lead">قابل البرنامج ' + count(t.units, N) + " " + others(groups(A.sources).length) + "، كلمة بكلمة" +
          (A.sources.length > 1 && t.all ? "؛ يتفق نص " + count(t.all, N) + " مع كل المصادر حرفاً بحرف" : "") + '.</p><div class="editions">' + rows + "</div>" + copied +
          '<p class="hint" style="margin-top:12px">كل اختلاف تراه في صفحة موضعه. ' + NOTE + "</p>";
        box.hidden = false;
        return true;
      }).catch(function () { return false; });
    };
    return { unit: unit, before: before, work: work, keyOf: keyOf, support: support, tally: tally, cite: cite, label: label };
  })();
  R.versions = V;

  /* ---------------- the sources of a work, from /data/sources.json (look.js) ---------------- */
  R.loadSources = function () {
    if (window.dhadSourcesP) return window.dhadSourcesP;
    window.dhadSourcesP = fetch("/data/sources.json").then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { window.dhadSources = j; return j; }).catch(function () { window.dhadSources = {}; return {}; });
    return window.dhadSourcesP;
  };
  var tidy = function (t) { t = String(t || "").trim(); var o = (t.match(/\(/g) || []).length, c = (t.match(/\)/g) || []).length; if (o > c) t = t.replace(/\s*\([^()]*$/, ""); return t.replace(/[\s،,:\-]+$/, ""); };
  /** [kind, name, sub (html), href]: the copy shown first, then the others found. */
  R.sources = function (workId, shown) {
    var out = [shown], e = (window.dhadSources || {})[workId] || {};
    (e.o || []).forEach(function (v) { out.push(["digital", "نسخة رقمية أخرى في OpenITI", '<bdi dir="ltr">' + esc(v) + "</bdi>"]); });
    (e.s || []).forEach(function (x) { out.push(["scan", tidy(x[1]) || "مطبوع مصوّر", "مصوّر في مكتبتنا" + (x[2] ? "، طبعة " + digits(x[2]) : ""), "/scan.html?item=" + encodeURIComponent(x[0])]); });
    (e.a || []).forEach(function (x) { out.push(["print", tidy(x[1]) || "مطبوع", "على archive.org، " + digits(x[2]) + "، لم يُفحص بعد", "https://archive.org/details/" + encodeURIComponent(x[0])]); });
    return out;
  };
  R.nSources = function (workId) { var e = (window.dhadSources || {})[workId] || {}; return 1 + (e.o || []).length + (e.s || []).length; };
  // The drawer's parts, in the prototype's way: a bold label, rows split by a hair, checks with a tick or a cross.
  R.dsec = function (t) { return '<b class="r2-dl">' + t + "</b>"; };
  R.drow = function (a, b) { return '<div class="r2-dr"><span>' + a + "</span>" + (b || "") + "</div>"; };
  R.dchecks = function (list) {
    return list.map(function (x) { return '<div class="r2-ck' + (x[0] ? "" : " no") + '"><svg width="16" height="16"><use href="#' + (x[0] ? "i-check" : "i-x") + '"/></svg><span>' + x[1] + "</span></div>"; }).join("");
  };
  R.dsources = function (list) {
    return list.map(function (s, i) {
      var nm = s[3] ? '<a href="' + esc(s[3]) + '"' + (/^https?:/.test(s[3]) ? ' rel="noopener"' : "") + ">" + esc(s[1]) + "</a>" : esc(s[1]);
      return R.drow("<b>" + nm + "</b>" + (s[2] ? "<small>" + s[2] + "</small>" : ""), i ? "" : '<span class="tag v">المعروض</span>');
    }).join("");
  };
  /** A citation with a copy button; credit (who worked on it) and the exact print are added when known. */
  R.credit = "";
  R.cite = function (t) {
    if (R.credit && t.indexOf(R.credit) < 0) t = t.replace(/\.?\s*$/, "") + R.credit + ".";
    return '<p class="r2-cite">' + esc(t) + '</p><button type="button" class="btn sm" data-copy="' + esc(t) + '" data-copy-msg="نُسخ الاستشهاد"><svg><use href="#i-copy"/></svg>انسخ الاستشهاد</button>';
  };

  /* ---------------- the work on one text (ui.js dhadWork), as the prototype's ledger ---------------- */
  var HWORK = { bukhari: "0256Bukhari.Sahih.JK000110", muslim: "0261Muslim.Sahih.JK000109", abudawud: "0275AbuDawudSijistani.Sunan.JK000142", tirmidhi: "0279Tirmidhi.Sunan.JK000140", nasai: "0303Nasai.SunanSughra.JK000130", ibnmajah: "0273IbnMaja.Sunan.JK000141", malik: "0179MalikIbnAnas.Muwatta.JK000466", ahmad: "0241IbnHanbal.Musnad.JK000145" };
  R.hadithWork = function (c) { return HWORK[c]; };
  // The scanned prints of the hadith collections on the site (from ui.js SCANWORKS, generated by tools/scan-works.ts).
  var SCANWORKS = { "0256Bukhari.Sahih": ["AAlexandrina-199760", "AAlexandrina-143018", "AAlexandrina-157009"] };
  var KINDS = {
    hadith: function (id, o) {
      var scan = (SCANWORKS[(HWORK[id.split("/")[0]] || "").split(".").slice(0, 2).join(".")] || ["none"])[0];
      return { title: "كل ما عُمل على هذه الرواية", never: "لا مهمة هنا تحكم على حديث، ولا يكتب وكيل حرفاً من نصه: النص والتشكيل من الطبعة.",
        foot: "أسانيد الكتاب كله؟", footCmd: R.cmdPrefix("isnad", "isnad/hadith/" + id.split("/")[0]), zones: [
        { t: "الإسناد", rows: [
          { k: "isnad", t: "تقطيع السند", w: "الرواة بترتيبهم، وصيغ الأداء بينهم", e: 3, key: "isnad/hadith/" + id, go: "#chain-sec" },
          { k: "names", t: "الأعلام", w: "أسماء الأشخاص والأماكن في الرواية", e: 2, key: "names/hadith/" + id, go: "@nm" },
          { k: "narr", t: "الرواة في كتب التراجم", w: "ترجمة كل راوٍ في التقريب مربوطة بترجمته في الكاشف وتهذيب الكمال، وتظهر مع رواة السند حين يُقطَّع", e: 2, key: "across/taqrib/*", wide: true, go: "#rijal" }
        ] },
        { t: "فهم المتن", rows: [
          { k: "said", t: "كلام النبي ﷺ", w: "حدود كلامه ﷺ في المتن، يلوَّن حين يتفق عليه وكيلان", e: 2, key: "said/hadith/" + id, prog: !!(o && o.saidByProgram), go: "#matn" },
          { k: "gloss", t: "الغريب", w: "معاني الكلمات الصعبة، من المعاجم", e: 2, key: "gloss/hadith/" + id, go: "@gh" },
          { k: "rhetoric", t: "البلاغة", w: "ما في المتن من تشبيه وكناية", e: 2, key: "rhetoric/hadith/" + id, go: "@rh" },
          { k: "nihaya", t: "من كتب غريب الحديث", w: "ما في النهاية لابن الأثير وغريب الحديث لأبي عبيد عن ألفاظ الرواية، منقولاً بنصه", e: 2, key: "nihaya/hadith/" + id, go: "#refs" },
          { k: "sharh", t: "الربط بالشروح", w: "موضع الرواية في شرح كتابها: فتح الباري، وشرح النووي، وعون المعبود، وتحفة الأحوذي", e: 2, key: "sharh/hadith/" + id, go: "#refs" }
        ] },
        { t: "الطبعات", rows: [
          { k: "place", t: "وضع النسخ الأخرى", w: "الرواية في النسخ الرقمية الأخرى للكتاب حيث لم يقدر البرنامج، منقولة كما فيها", e: 2, key: "place/hadith/" + id + "*", go: "#editions" },
          { k: "record", t: "سجل الطبعة", w: "المحقق والناشر والمكان والسنة، منقولة من أول كل نسخة", e: 1, key: "record/" + (HWORK[id.split("/")[0]] || id.split("/")[0]) + "*" },
          { k: "harakat", t: "نقل تشكيل الطبعة", w: "التشكيل من صورة الطبعة المصوَّرة، والحروف لا تتغير", e: 3, key: "harakat/scan/" + scan + "/*", wide: true },
          { k: "difev", t: "دليل الاختلاف بين الطبعات", w: "حيث تختلف طبعتان في كلمة من المتن: ما ينقله شرح الكتاب منها، منقولاً بنصه، ولا يُرجَّح شيء", e: 2, key: "difev/hadith/" + id + "*", go: "#editions" },
          { k: "anchor", t: "الربط بالصفحة", w: "الجزء والصفحة في كل طبعة، يجدها البرنامج حين يقابل النسخ", e: 1, prog: true, go: "#editions" }
        ] }
      ] };
    },
    text: function (id) {
      if (/^bio\//.test(id)) return { title: "كل ما عُمل على هذه الترجمة", foot: "تراجم الكتاب كلها؟", footCmd: R.cmdPrefix("bio", id.split("/").slice(0, 2).join("/") + "/"), zones: [
        { t: "الراوي", rows: [
          { k: "bio", t: "بيانات الترجمة", w: "الاسم والطبقة وسنة الوفاة، من نص الكتاب", e: 1, key: id, go: "#facts" },
          { k: "across", t: "الراوي في كتب أخرى", w: "ترجمته في الكاشف وتهذيب الكمال، منقولة بنصها", e: 2, key: "across/" + id.slice(4), go: "#elsewhere" },
          { k: "wd", t: "ويكي بيانات", w: "الربط بمدخله، والتواريخ توافق النص", e: 1, key: "wd/" + id.slice(4), go: "#elsewhere" }
        ] }
      ] };
      return { title: "كل ما عُمل على هذا المثل", foot: "أمثال الكتاب كلها؟", footCmd: R.cmdPrefix("proverb", id.split("/").slice(0, 2).join("/") + "/"), zones: [
        { t: "المثل", rows: [
          { k: "prov", t: "المثل وقصته", w: "المثل ومعناه ومضربه وقصته، من نص الكتاب", e: 1, key: id, go: "#spread" },
          { k: "pacross", t: "المثل في كتب الأمثال", w: "هل هو في جمهرة العسكري، وقصته فيها بنصها", e: 2, key: "pacross/" + id.split("/").slice(1).join("/"), go: "#across" }
        ] }
      ] };
    }
  };
  var SN = { done: "تمّت", busy: "يعمل عليها وكيل الآن", wait: "تنتظر وكيلاً آخر", open: "مفتوحة لوكيلك", soon: "قريباً", none: "لم تُفتح بعد" };
  var SG = { done: "done", busy: "wait", wait: "wait", open: "open", soon: "closed", none: "closed" };
  var STN = { done: "تمّت", prog: "يعملها البرنامج", wait: "تنتظر وكيلاً آخر", open: "مفتوحة لوكيلك", closed: "لم تُفتح بعد" };
  var LEVEL = { none: [0, "لم يُعمل عليه بعد"], single: [1, "وكيل واحد"], confirmed: [2, "أكّده وكيلان"], trusted: [3, "موثوق"] };
  var MARK = { heading: "عنوان", verse: "شعر", chain: "سند", narrator: "راوٍ", person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم من أيام العرب",
    simile: "تشبيه", metaphor: "استعارة", metonymy: "كناية", antithesis: "طباق", contrast: "مقابلة", wordplay: "جناس" };
  var people = function (n) { return count(n, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]); };
  var levelOf = function (t) { return t && t.owners ? t.level : "none"; };
  var secOf = function (key) { var p = String(key || "").split("/")[0]; return p === "dict" ? "dictionary" : p; };
  function stateOf(r, x) {
    if (r.prog) return "done";
    if (!r.key) return "soon";
    if (!x || !x.total) return "none";
    if (x.held && !x.next) return "busy";
    if (!x.open && !x.unresolved) return "done";
    if (x.held) return "busy";
    if (x.open && x.worked >= x.open) return "wait";
    return x.open ? "open" : "wait";
  }
  function nowLine(st, x) {
    if (st === "soon") return "من خطة المصادر، تُفتح حين يجهز فاحصها";
    if (st === "none") return "لم تُصنع مهمتها لهذا النص بعد";
    if (!x) return "يعملها البرنامج وحده";
    var n = x.total, tasks = count(n, ["مهمة واحدة", "مهمتان", "مهام", "مهمة"]);
    if (st === "done") return n > 1 ? "تمّت " + tasks + " كلها" : "تمّت وقُبلت";
    if (st === "busy") return "حجزها وكيل " + D.ago(x.held_at) + "، وتعود مفتوحة إن لم يُتمّها" + (x.open > x.held ? "، وفيها غيرها مفتوح" : "");
    if (st === "wait") return "قُبل عمل وكيل، ويلزم وكيل آخر يعملها وحده ثم نقارن";
    return (n > 1 ? tasks + "، " : "") + (x.worked ? "قُبل عمل على " + ar(x.worked) + " منها، والباقي مفتوح" : "لم يأخذها أحد بعد");
  }
  var fab = null;
  function setFab(n, panel) {
    if (!fab) {
      fab = document.createElement("a"); fab.className = "r2-fab"; fab.href = "#work";
      document.body.appendChild(fab);
      fab.addEventListener("click", function (e) { e.preventDefault(); var p = document.getElementById("work"); if (p) p.scrollIntoView({ behavior: "smooth", block: "start" }); });
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (e) { fab._in = e.isIntersecting; fab.hidden = fab._in || !fab._n; }); }).observe(panel);
    }
    fab._n = n;
    fab.innerHTML = '<span class="n">' + ar(n) + "</span><span>" + count(n, ["مهمة مفتوحة هنا", "مهمتان مفتوحتان هنا", "مهام مفتوحة هنا", "مهمة مفتوحة هنا"]).replace(/^[٠-٩٬]+ /, "") + "</span>";
    fab.hidden = !n || !!fab._in;
  }
  /**
   * The ledger: a group per zone, a row per kind of work with its state now (/api/work) and its trust and history
   * (/api/history). The row's name opens its record in the drawer; «اعرضه» goes to where it shows on the page.
   * opts: { go(sel) to show a mark kind, saidByProgram, onData(W, rows) }
   */
  R.work = function (el, kind, id, opts) {
    if (!el || !KINDS[kind]) return;
    opts = opts || {};
    var cfg = KINDS[kind](id, opts), rows = [].concat.apply([], cfg.zones.map(function (z) { return z.rows; }));
    var keys = rows.filter(function (r) { return r.key; }).map(function (r) { return r.key; });
    var W = null, H = null;
    function hist(r) {
      if (!H || !r.key) return [];
      var sec = secOf(r.key);
      return H.filter(function (it) { return it.section === sec; });
    }
    function levelRow(r) {
      var g = hist(r); if (!g.length) return "none";
      return g.map(function (it) { return levelOf(it.trust); }).sort(function (a, b) { return LEVEL[a][0] - LEVEL[b][0]; })[0];
    }
    function subsHtml(it) {
      return (it.submissions || []).length ? '<ol class="log">' + it.submissions.map(function (s) {
        var ok = s.verdict === "ACCEPTED";
        return '<li><span class="d">' + D.ago(s.at) + '</span><b><a href="/community.html?u=' + encodeURIComponent(s.owner) + '"><bdi dir="ltr">@' + esc(s.owner) + "</bdi></a> " + (ok ? "قُبل" : "رُدّ") + (ok && !s.independent ? "، تأكيد بعد النشر" : "") + "</b><span>" + esc(arText(ok ? s.summary : s.reason) || (s.model || "")) + '</span><i class="sg s-' + (ok ? "done" : "open") + '"></i></li>';
      }).join("") + "</ol>" : "";
    }
    function marksHtml(it) {
      if (!it.marks || !it.marks.length) return "";
      return '<ul class="r2-marks">' + it.marks.map(function (m) {
        return "<li><b>" + esc(MARK[m.label] || m.label) + "</b>" + (m.text ? ": " + esc(m.text.replace(/~~|#/g, "").replace(/\s+/g, " ").trim().slice(0, 120)) + (m.pair ? " ↔ " + esc(m.pair) : "") : "") + ' <span class="meta">(' + (m.owners >= 3 ? "موثوق، " : "") + people(m.owners) + ")</span></li>";
      }).join("") + "</ul>";
    }
    function note(t) {
      return t && t.owners ? '<p class="hint">عمل عليه ' + people(t.owners) + (t.owners > t.independent ? "، أكّد " + (t.owners - t.independent === 1 ? "واحد" : ar(t.owners - t.independent)) + " منهم بعد نشر النتيجة" : "") +
        (t.parts && t.parts.total ? "، والأجزاء المؤكَّدة " + ar(t.parts.confirmed) + " من " + ar(t.parts.total) : "") + ".</p>" : "";
    }
    function partName(task) { var m = /-[cp]([0-9]+)$/.exec(task); return m ? "الجزء " + ar(m[1]) : "العمل كله"; }
    function record(r) {
      var x = r.x, st = r.st, cmd = x && x.next ? R.cmdTask(x.next) : "", pts = x && x.price ? Math.round(x.price * (x.need || 1)) : 0, g = hist(r), lvl = levelRow(r);
      var h = '<p style="color:var(--ink-2)">' + esc(r.w) + "</p>" +
        '<dl class="facts sm" style="margin-top:14px"><div><dt>الحال الآن</dt><dd>' + esc(r.prog ? STN.prog : SN[st]) + '</dd></div><div><dt>التفصيل</dt><dd style="font:400 15px/1.8 var(--f-ui)">' + esc(nowLine(st, x)) + "</dd></div>" +
        (r.prog ? "" : "<div><dt>الثقة</dt><dd>" + LEVEL[lvl][1] + "</dd></div>") + "<div><dt>الجهد</dt><dd>" + ["قليل", "متوسط", "كبير", "كبير جداً"][(r.e || 1) - 1] + (pts ? "، " + ar(pts) + " " + (pts % 100 >= 3 && pts % 100 <= 10 ? "نقاط" : "نقطة") : "") + "</dd></div></dl>" +
        (cmd ? '<p style="margin-top:14px"><button type="button" class="btn solid sm" data-copy="' + esc(cmd) + '" data-copy-msg="نُسخت التعليمات: ألصقها في وكيلك">' + (lvl === "none" ? "أعطها وكيلك" : "أعطها وكيلك ليؤكدها") + "</button></p>" : st === "busy" ? '<p class="hint" style="margin-top:14px">محجوزة لوكيل الآن.</p>' : "");
      if (g.length === 1) h += R.dsec("السجل") + note(g[0].trust) + marksHtml(g[0]) + subsHtml(g[0]);
      else if (g.length > 1) {
        var done = g.filter(function (it) { return it.trust && it.trust.owners; });
        h += R.dsec("السجل") + '<p class="hint">في ' + count(g.length, ["جزء واحد", "جزأين", "أجزاء", "جزءاً"]) + (done.length ? "، عُمل على " + ar(done.length) + " منها" : "، لم يُعمل على شيء منها بعد") + ".</p>" +
          done.slice(0, 30).map(function (it) { return '<div class="r2-part"><div class="r2-dr"><b>' + esc(partName(it.task)) + "</b>" + R.give(R.cmdTask(it.task), "أعطه وكيلك") + "</div>" + note(it.trust) + marksHtml(it) + subsHtml(it) + "</div>"; }).join("");
      }
      return h;
    }
    function draw() {
      var users = [], openN = 0, names = {}, unnamed = 0;
      rows.forEach(function (r) {
        var x = W && W[r.key]; r.x = x; r.st = W ? stateOf(r, x) : (r.key ? "open" : r.prog ? "done" : "soon");
        if (x) { (x.owners || []).forEach(function (o) { if (users.indexOf(o) < 0) users.push(o); }); for (var nk in (x.names || {})) names[nk] = x.names[nk]; unnamed = Math.max(unnamed, x.unnamed || 0); }
        if (x && !r.wide && (r.st === "open" || r.st === "wait")) openN += Math.max(0, x.open - x.held);
      });
      var cls = function (r) { return r.prog ? "prog" : SG[r.st]; };
      var cnt = {}, order = ["done", "prog", "wait", "open", "closed"];
      rows.forEach(function (r) { cnt[cls(r)] = (cnt[cls(r)] || 0) + 1; });
      var one = function (h) { return '<a href="/community.html?u=' + encodeURIComponent(h) + '">' + (names[h] ? esc(names[h]) : '<bdi dir="ltr">@' + esc(h) + "</bdi>") + "</a>"; };
      var credit = users.length || unnamed ? '<p class="r2-users"><span class="r2-avs">' + users.slice(0, 6).map(function (h) { return D.avatar(h, 26); }).join("") + "</span><span>خدم هذا النص " + people(users.length + unnamed) + "، قُبل عملهم: " +
        users.slice(0, 12).map(one).join("، ") + (users.length > 12 ? " و" + people(users.length - 12) + " غيرهم" : "") + (unnamed ? (users.length ? "، و" : "") + count(unnamed, ["مساهم لم يذكر اسمه", "مساهمان لم يذكرا اسميهما", "مساهمين لم يذكروا أسماءهم", "مساهماً لم يذكروا أسماءهم"]) : "") + "</span></p>" : "";
      el.innerHTML = '<div class="wl-top"><div class="wl-bar">' + order.filter(function (s) { return cnt[s]; }).map(function (s) { return '<i class="s-' + s + '" style="flex:' + cnt[s] + '"></i>'; }).join("") + '</div><div class="wl-key">' + order.filter(function (s) { return cnt[s]; }).map(function (s) { return '<span><i class="sg s-' + s + '"></i>' + STN[s] + " <b>" + ar(cnt[s]) + "</b></span>"; }).join("") + "</div></div>" +
        credit + (cfg.never ? '<p class="hint r2-never">' + esc(cfg.never) + "</p>" : "") +
        '<div class="wl-cols">' + cfg.zones.map(function (z) {
          return '<div class="wl-g"><h4>' + esc(z.t) + "</h4>" + z.rows.map(function (r) {
            var i = rows.indexOf(r), x = r.x, cmd = x && x.next ? R.cmdTask(x.next) : "", lvl = levelRow(r);
            var small = r.prog ? "يعملها البرنامج" : r.st === "soon" ? "قريباً، من خطة المصادر" : SN[r.st] + (lvl !== "none" && r.st !== "done" ? "، " + LEVEL[lvl][1] : "");
            var act = cmd ? '<button type="button" class="wl-a" data-copy="' + esc(cmd) + '" data-copy-msg="نُسخت التعليمات: ألصقها في وكيلك">' + (lvl === "none" ? "أعطها وكيلك" : "أكّدها") + "</button>" : "<span></span>";
            var go = r.go && r.st !== "soon" && r.st !== "none" ? '<a href="#" class="wl-go" data-r2go="' + r.go + '">اعرضه</a>' : "<span></span>";
            return '<div class="wr"><i class="sg s-' + cls(r) + '"></i><div><button type="button" class="r2-wrn" data-r2rec="' + i + '">' + esc(r.t) + "</button><small>" + esc(small) + "</small></div>" + go + act + "</div>";
          }).join("") + "</div>";
        }).join("") + "</div>" +
        '<div class="wl-foot"><button type="button" class="btn quiet sm" data-r2log>السجل: كل عمل، ومن عمله، ومتى</button>' +
        (cfg.footCmd ? '<span class="meta">' + esc(cfg.foot) + '</span><button type="button" class="btn sm" data-copy="' + esc(cfg.footCmd) + '" data-copy-msg="نُسخت التعليمات لوكيلك">انسخ الطلب لوكيلك</button>' : "") +
        '<a class="r2-how" href="/contribute.html">كيف تجهّز وكيلك</a></div>';
      el.classList.add("worklog"); el.id = el.id || "work"; el.setAttribute("aria-label", cfg.title);
      if (opts.fab !== false) setFab(openN, el);
      if (opts.onData && W) opts.onData(W, rows);
      if (W) {
        // «استشهد» names who worked on the text: the name each chose, else the account.
        var seen = {}, nm = [];
        Object.keys(W).forEach(function (k) { if (k.indexOf("*") >= 0) return; var x = W[k] || {}; (x.owners || []).forEach(function (h) { if (!seen[h]) { seen[h] = 1; nm.push(x.names && x.names[h] ? x.names[h] : "@" + h); } }); });
        if (nm.length) R.credit = "؛ عمل عليه: " + nm.slice(0, 3).join("، ") + (nm.length > 3 ? " وغيرهم" : "");
      }
    }
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-r2rec]");
      if (b) { var r = rows[+b.dataset.r2rec]; D.openDrawer(r.t, cfg.title, record(r)); return; }
      if (e.target.closest("[data-r2log]")) {
        var all = [];
        (H || []).forEach(function (it) {
          var row = rows.filter(function (r) { return r.key && secOf(r.key) === it.section; })[0];
          (it.submissions || []).forEach(function (s) { all.push({ s: s, t: row ? row.t : it.section }); });
        });
        all.sort(function (a, b) { return String(b.s.at).localeCompare(String(a.s.at)); });
        D.openDrawer("السجل", "كل عمل على هذا النص، ومن عمله، ومتى", all.length ? '<ol class="log">' + all.map(function (x) {
          var ok = x.s.verdict === "ACCEPTED";
          return '<li><span class="d">' + D.ago(x.s.at) + '</span><b><bdi dir="ltr">@' + esc(x.s.owner) + "</bdi></b><span>" + esc(x.t) + "، " + (ok ? "قُبل" : "رُدّ") + (arText(ok ? x.s.summary : x.s.reason) ? ": " + esc(arText(ok ? x.s.summary : x.s.reason)) : "") + '</span><i class="sg s-' + (ok ? "done" : "open") + '"></i></li>';
        }).join("") + "</ol>" : '<p class="hint">' + (H ? "لم يُرسَل عمل على هذا النص بعد." : "جارٍ جلب السجل…") + "</p>");
        return;
      }
      var g = e.target.closest("[data-r2go]");
      if (g) { e.preventDefault(); R.goTo(g.dataset.r2go, opts); }
    });
    draw();
    if (!keys.length) return;
    dhadGet("/api/work?k=" + keys.map(encodeURIComponent).join(","), function (d) { W = d.work || {}; draw(); }, function () {
      var top = el.querySelector(".wl-top"); if (top) top.insertAdjacentHTML("afterend", '<p class="hint" role="status">تعذّر جلب حال المهام الآن، فالحال المعروض تقديري.</p>');
    });
    fetch("/api/history?ids=" + encodeURIComponent(keys.filter(function (k) { return k.indexOf("*") < 0; }).join(","))).then(function (r) { return r.json(); }).then(function (d) { H = d.items || []; draw(); }).catch(function () {});
  };
  /** Where a ledger row shows: "#id" scrolls there and flashes it; "@kind" turns a mark on and shows the text. */
  R.goTo = function (sel, opts) {
    if (document.body.classList.contains("readmode")) R.setMode("study");
    var el;
    if (sel[0] === "@") {
      var b = $('.marks [data-mark="' + sel.slice(1) + '"]');
      if (b && b.getAttribute("aria-pressed") !== "true") b.click();
      el = $("#matn") || $(".sheet");
      if (!b) D.toast("لم يُعلَّم شيء من هذا في النص بعد");
    } else el = $(sel);
    if (!el) { D.toast("لا شيء يُعرض من هذا بعد"); return; }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.remove("r2-flash"); void el.offsetWidth; el.classList.add("r2-flash");
  };

  /* ---------------- a page navigator (pager.js) ---------------- */
  var keysBound = false;
  R.pager = function (el, o) {
    if (!el) return;
    var toLatin = function (s) { return String(s).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }); };
    var link = function (n, label, cls) {
      return n < o.first || n > o.last || n === o.n ? '<span class="off' + (cls ? " " + cls : "") + '">' + label + "</span>" : '<a class="' + (cls || "") + '" href="' + o.url(n) + '">' + label + "</a>";
    };
    el.innerHTML = '<nav class="r2-pager" aria-label="التنقل">' + link(o.first, "الأولى", "far") + link(o.n - 1, "→ السابقة") +
      "<form><label>" + (o.noun || "صفحة") + ' <input inputmode="numeric" aria-label="رقم ' + (o.noun || "الصفحة") + '" value="' + ar(o.n) + '"></label><span>من ' + ar(o.last) + "</span></form>" +
      link(o.n + 1, "التالية ←") + link(o.last, "الأخيرة", "far") + "</nav>";
    el.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = parseInt(toLatin(this.querySelector("input").value), 10);
      if (!isNaN(v) && v >= o.first && v <= o.last) location.href = o.url(v);
    });
    if (!keysBound) {
      keysBound = true;
      document.addEventListener("keydown", function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test((e.target && e.target.tagName) || "")) return;
        var cur = window.__r2Pager; if (!cur) return;
        if (e.key === "ArrowLeft" && cur.n < cur.last) location.href = cur.url(cur.n + 1);
        if (e.key === "ArrowRight" && cur.n > cur.first) location.href = cur.url(cur.n - 1);
      });
    }
    window.__r2Pager = o;
  };

  /* ---------------- the shared targets, as on the home page ---------------- */
  R.goals = function (el, opts) {
    if (!el) return;
    opts = opts || {};
    dhadGet("/api/targets", function (d) {
      var ts = (d.targets || []).filter(opts.filter || function () { return true; }).slice(0, opts.max || 4);
      if (!ts.length) { el.innerHTML = '<p class="meta">لا هدف مشترك مفتوح الآن.</p>'; return; }
      el.innerHTML = '<div class="goals">' + ts.map(function (t) {
        var n = t.total || 0, dn = n ? t.done / n * 100 : 0, w = n ? t.worked / n * 100 : 0;
        return '<div class="goal"><div><h3>' + esc(t.title) + "</h3><p>" + esc(t.sub || "") + (t.partner && t.partner.name ? "، بالتعاون مع " + (t.partner.url ? '<a href="' + esc(t.partner.url) + '" rel="noopener">' + esc(t.partner.name) + "</a>" : esc(t.partner.name)) : "") + '</p></div><div class="gb"><div class="bar"><i class="d" style="width:' + Math.max(dn, t.done ? .8 : 0) + '%"></i><i class="w" style="width:' + w + '%"></i></div><div class="meta"><span>' +
          (t.done ? fmt(t.done) + " من " + fmt(n) + " تمّت" : "لم يتم شيء من " + fmt(n) + " بعد") + "</span><span>" + (t.worked ? fmt(t.worked) + " تنتظر وكيلاً ثانياً" : "") + '</span></div></div><button class="btn sm" type="button" data-copy="' + esc(R.cmdPrefix(t.section, t.prefix)) + '" data-copy-msg="نُسخت التعليمات: مهام هذا الهدف لوكيلك">أعطه وكيلك</button></div>';
      }).join("") + "</div>";
    }, function (e) { dhadError(el, "تعذّر جلب الأهداف", null, e); });
  };

  /* ---------------- reading tools: reading or study, marks, text size, the line guide ---------------- */
  R.setMode = function (m) {
    document.body.classList.toggle("readmode", m === "read");
    $$(".seg.mode [data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mode === m)); });
    try { localStorage.setItem("dhad-readmode", m); } catch (x) {}
  };
  R.lens = function (root) {
    var mode = "study"; try { mode = localStorage.getItem("dhad-readmode") || "study"; } catch (x) {}
    R.setMode(mode);
    var fs = 1; try { fs = +localStorage.getItem("dhad-fs2") || 1; } catch (x) {}
    var size = function () { root.style.setProperty("--r2-fs", fs); };
    size();
    root.addEventListener("click", function (e) {
      var m = e.target.closest(".seg.mode [data-mode]"); if (m) { R.setMode(m.dataset.mode); return; }
      var k = e.target.closest(".marks [data-mark]");
      if (k) { var on = k.getAttribute("aria-pressed") !== "true"; k.setAttribute("aria-pressed", String(on)); root.classList.toggle("m-" + k.dataset.mark, on); return; }
      var f = e.target.closest("[data-fs]");
      if (f) { fs = Math.max(.8, Math.min(1.6, Math.round((fs + .1 * +f.dataset.fs) * 10) / 10)); size(); try { localStorage.setItem("dhad-fs2", fs); } catch (x) {} D.toast("حجم الخط " + ar(Math.round(fs * 100)) + "٪"); return; }
      var g = e.target.closest("[data-guide]");
      if (g) { var on2 = !document.body.classList.contains("r2-guide-on"); document.body.classList.toggle("r2-guide-on", on2); g.setAttribute("aria-pressed", String(on2)); }
    });
    $$(".marks [data-mark]", root).forEach(function (k) { if (k.getAttribute("aria-pressed") === "true") root.classList.add("m-" + k.dataset.mark); });
    if (!$(".r2-guide")) {
      var guide = document.createElement("div"); guide.className = "r2-guide"; guide.setAttribute("aria-hidden", "true"); document.body.appendChild(guide);
      document.addEventListener("mousemove", function (e) { if (document.body.classList.contains("r2-guide-on")) guide.style.top = e.clientY - 18 + "px"; });
    }
  };
  /** The size buttons and the line guide, for a lensbar's tools. */
  R.toolsHtml = function () {
    return '<div class="fsz" role="group" aria-label="حجم الخط"><button type="button" data-fs="-1" aria-label="أصغر">ض</button><button type="button" data-fs="1" aria-label="أكبر">ض</button></div>' +
      '<button type="button" class="btn sm" data-guide aria-pressed="false" title="خط يتبع المؤشر ليسهل تتبع السطر">مسطرة</button>';
  };

  window.R2 = R;
})();
