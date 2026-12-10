/*
 * «النص في المصادر»: a text read against its other prints (tools/agreement.ts → /data/agreement/<kind>-<key>/).
 * Every source is lined up with ours word by word. Agreement names the sources; a difference lists the words each
 * has, as they are, and nothing is settled. Two files of one print (same lineage) count as one witness.
 *
 *   dhadVersions.unit(box, kind, key, id)  fills box with what the sources say about one unit (a poem, a narration…)
 *   dhadVersions.before(el, kind, id)      the same in a new card put before el (the page's work section)
 *   dhadVersions.work(box, kind, key)      the whole work: each source and how much of the text it agrees with
 *   dhadVersions.sources(kind, id)         how many sources hold the unit as ours, ours included (search's filter)
 */
(function () {
  var ar = function (n) { return window.dhadAr ? dhadAr(n) : String(n); };
  var esc = function (s) { var d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; };
  var count = function (n, f) { return window.dhadCount ? dhadCount(n, f) : ar(n) + " " + f[3]; };
  var I = function (n) { return window.dhadIcon ? dhadIcon(n) : ""; };
  var SHARD = 250, cache = {};
  var get = function (u) {
    return cache[u] || (cache[u] = fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).catch(function () { return null; }));
  };
  var dir = function (kind, key) { return "/data/agreement/" + kind + "-" + key + "/"; };
  var keyOf = function (kind, id) { var p = String(id).split("/"); return kind === "hadith" ? p[0] : p[1]; };
  var shardOf = function (id) { return Math.floor(Number((/\d+/.exec(String(id).split("/").pop()) || [0])[0]) / SHARD); };
  var WORD = ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"], PLACE = ["موضع واحد", "موضعين", "مواضع", "موضعاً"];
  var COPY = ["نسخة رقمية واحدة", "نسختان رقميتان", "نسخ رقمية", "نسخة رقمية"];

  /** Sources of one print together, in the index's order. */
  var groups = function (sources) {
    var by = {}, out = [];
    sources.forEach(function (s) {
      var k = s.lineage || s.id;
      if (!by[k]) { by[k] = { label: s.label, list: [] }; out.push(by[k]); }
      by[k].list.push(s);
    });
    return out;
  };
  // An unnamed print is known by its library number, written in Arabic digits.
  var digits = function (n) { return String(Number(n)).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
  var label = function (s) { return String(s).replace(/ \(([A-Za-z]+)0*(\d+)[A-Za-z0-9]*\)$/, function (m, l, n) { return " رقم " + digits(n); }).replace(/ رقم (\d+)$/, function (m, n) { return " رقم " + digits(n); }); };
  var name = function (g) { return "<b>" + esc(label(g.label)) + "</b>" + (g.list.length > 1 ? " (" + count(g.list.length, COPY) + ")" : ""); };
  var where = function (at) { return at && at.v ? "الجزء " + ar(at.v) + "، الصفحة " + ar(at.p) : at && at.p ? "الصفحة " + ar(at.p) : ""; };
  // Editors' names are written as their prints give them, so they follow a colon and are not declined.
  var list = function (xs) { return xs.join("؛ "); };

  var diffList = function (d) {
    return '<ul class="hd">' + d.map(function (x) {
      return "<li>" + (x[1] === null ? '<span class="h0">«' + esc(x[0]) + "» هنا، وليست فيها</span>"
        : !x[0] ? '<span class="h0">فيها زيادة: «' + esc(x[1]) + "»</span>"
        : '<span class="hh">هنا «' + esc(x[0]) + '»</span><span class="hy">وفيها «' + esc(x[1]) + "»</span>") + "</li>";
    }).join("") + "</ul>";
  };

  var unitHtml = function (I0, u) {
    var agree = [], absent = [], rows = [];
    groups(I0.sources).forEach(function (g) {
      // A print is read through its best file: one that agrees, else one that differs, else it is not found.
      var pick = function (st) { return g.list.filter(function (s) { return u.s[s.id] === st; })[0]; };
      var s = pick("a") || pick("d") || pick("x");
      if (!s) return;
      var st = u.s[s.id], at = u.at && u.at[s.id], w = where(at), e = u.e && u.e[s.id];
      var edge = e ? " وفي طرفه هنا " + count(e, WORD) + " لم يجدها البرنامج في موضعه هناك، ولعلها من عنوان قبله، فلم تُقابَل." : "";
      if (st === "a") { agree.push(name(g) + (w ? ' <span class="m-muted">(' + w + ")</span>" : "") + (edge ? '<span class="m-muted">،' + edge + "</span>" : "")); return; }
      if (st === "x") { absent.push(name(g)); return; }
      var d = (u.d && u.d[s.id]) || [], n = (u.dn && u.dn[s.id]) || d.length;
      rows.push('<div class="ha dif">' + I("fork") + "<span>" + name(g) + (w ? " (" + w + ")" : "") + ": النص نفسه، مع اختلاف في " + count(n, PLACE) +
        (n > d.length ? "، هذه أول " + ar(d.length) + " منها" : "") + "." + edge + "</span>" + diffList(d) + "</div>");
    });
    return (agree.length ? '<p class="ha ok">' + I("check") + "<span>يتفق نصّه حرفاً بحرف مع " + (agree.length > 1 ? "هذه المصادر" : "هذا المصدر") + ": " + list(agree) + ".</span></p>" : "") +
      rows.join("") +
      (absent.length ? '<p class="ha no">' + I("search") + "<span>لم يجده البرنامج في " + (absent.length > 1 ? "هذه المصادر" : "هذا المصدر") + ": " + list(absent) + "، وقد يكون فيه في موضع قطعه آخر.</span></p>" : "");
  };

  var NOTE = '<p class="vs-note">قابل البرنامج الكلمات وحدها بعد توحيد ما تختلف فيه المطابع (الهمزات، ابن وبن، مائة ومئة، علامات المحققين). الاختلاف يُعرض كما هو ولا يُرجَّح فيه.</p>';
  var head = function () { return '<div class="m-eyebrow">' + I("print") + " النص في المصادر</div>"; };

  var BOOK = ["كتاب واحد", "كتابان", "كتب", "كتاباً"], SRC = ["مصدر واحد", "مصدرين", "مصادر", "مصدراً"];

  /** The prints that agree with one unit letter for letter, and the prints that hold it at all (one per lineage). */
  var tally = function (I0, u) {
    var agree = 0, held = 0;
    groups(I0.sources).forEach(function (g) {
      var st = g.list.map(function (s) { return u.s[s.id]; });
      if (st.indexOf("a") >= 0) agree++;
      if (st.indexOf("a") >= 0 || st.indexOf("d") >= 0) held++;
    });
    return { agree: agree, held: held };
  };

  /**
   * «ويشهد له»: books that quote the unit (prose books, dictionaries, commentaries). Each is one more witness to its
   * wording, counted by book; a quotation in other words is a witness to that wording, not to ours.
   */
  var quotedHtml = function (q) {
    if (!q || !q.length) return "";
    var by = {}, names = [];
    q.forEach(function (x) { var k = x.name || "كتاب"; if (!by[k]) { by[k] = x; names.push(k); } else if (x.same) by[k].same = true; });
    var same = names.filter(function (k) { return by[k].same; }).length;
    return '<p class="ha ok">' + I("quote") + "<span>ويشهد له " + count(names.length, BOOK) + " تنقله" +
      (same && same < names.length ? "، " + (same === 1 ? "واحد منها" : ar(same) + " منها") + " بلفظه حرفاً بحرف" : same ? " بلفظه" : "") + ": " +
      list(names.slice(0, 8).map(function (k) { var x = by[k]; return x.href ? '<a href="' + esc(x.href) + '">' + esc(k) + "</a>" : "<b>" + esc(k) + "</b>"; })) +
      (names.length > 8 ? " وغيرها" : "") + ".</span></p>";
  };

  // «سجل الثقة»: what the count was before a source came (tools/trust-history.ts → h<shard>.json).
  var day = function (d) { return String(d).split("-").reverse().map(function (x) { return digits(x); }).join("/"); };
  var histHtml = function (h) {
    if (!h || !h.length) return "";
    return '<p class="vs-note vs-hist">' + I("clock") + " سجل الثقة: " + h.slice().reverse().map(function (x) {
      var a = x[1], n = x[2], t = "حتى " + day(x[0]) + " ";
      if (!n) return t + "لم يكن في مصدر آخر";
      if (a === n) return t + "كان يتفق حرفاً بحرف مع " + count(n, SRC);
      if (!a) return t + "كان في " + count(n, SRC) + " بخلاف في بعض كلماته";
      return t + "كان يتفق حرفاً بحرف مع " + ar(a) + " من " + count(n, SRC);
    }).join("؛ و") + ".</p>";
  };

  // Prints readers brought (PLAN-sources idea 11): accepted reports, their page photo, and whether two agents typed it.
  var reportList = null;
  var reportsOf = function (kind, id) {
    reportList = reportList || fetch("/api/reports").then(function (r) { return r.ok ? r.json() : { reports: [] }; }).then(function (j) { return j.reports || []; }).catch(function () { return []; });
    return reportList.then(function (all) { return all.filter(function (r) { return r.kind === kind && r.unit === id; }); });
  };
  var reportsHtml = function (rs) {
    if (!rs.length) return "";
    return rs.map(function (r) {
      var num = function (x) { return String(x).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
      var where = [r.vol ? "ج" + num(r.vol) : "", r.page ? "ص" + num(r.page) : ""].filter(Boolean).join("، ");
      return '<p class="ha">' + I("book") + "<span>طبعة أرسلها قارئ" + (r.name ? " (" + esc(r.name) + ")" : "") + ": <b>" + esc(r.book) + "</b>" + (where ? "، " + where : "") +
        (r.line ? "، في البيت " + ar(r.line) : "") + '. <a href="/scan.html?id=' + encodeURIComponent(r.scan) + '">صورة الصفحة</a>، ' +
        (r.typed ? "كتبها منها وكيلان واتفقا." : "تنتظر أن يكتبها منها وكيلان.") + "</span></p>";
    }).join("");
  };
  // Signed reviews (PLAN-sources idea 7): a named reviewer read the unit against a print they name.
  var reviewList = null;
  var reviewsOf = function (kind, id) {
    reviewList = reviewList || fetch("/api/reviews").then(function (r) { return r.ok ? r.json() : { reviews: [] }; }).then(function (j) { return j.reviews || []; }).catch(function () { return []; });
    return reviewList.then(function (all) { return all.filter(function (r) { return r.kind === kind && r.unit === id; }); });
  };
  var reviewsHtml = function (rs) {
    return rs.map(function (r) {
      var num = function (x) { return String(x).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
      var where = [r.vol ? "ج" + num(r.vol) : "", r.page ? "ص" + num(r.page) : ""].filter(Boolean).join("، ");
      var said = r.verdict === "same" ? "يطابق ما هنا حرفاً بحرف" : r.verdict === "differs" ? "فيها: «" + esc(r.wording) + "»" : "لم يجد الموضع فيها";
      return '<p class="ha' + (r.verdict === "same" ? " ok" : r.verdict === "differs" ? " dif" : "") + '">' + I("check") + '<span>راجعه <a href="/reviewers.html#r' + r.reviewer + '">' + esc(r.name) + "</a>، " + esc(r.title) +
        (r.line ? "، في البيت " + ar(r.line) : "") + "، على <b>" + esc(r.print) + "</b>" + (where ? "، " + where : "") + ": " + said + "." + (r.note ? " " + esc(window.dhadArText ? window.dhadArText(r.note) : r.note) : "") +
        ' <span class="m-muted">(' + day(String(r.created_at).slice(0, 10)) + ")</span></span></p>";
    }).join("");
  };
  var withReports = function (box, kind, id, filled, fill) {
    return Promise.all([reportsOf(kind, id), reviewsOf(kind, id)]).then(function (two) {
      var mine = (kind === "poem" || kind === "hadith") && window.localStorage && localStorage.getItem("dhad-reviewer-key");
      var h = reviewsHtml(two[1]) + reportsHtml(two[0]) +
        (mine && (filled || two[0].length || two[1].length) ? '<p class="m-small"><a href="/review.html?kind=' + kind + "&amp;id=" + encodeURIComponent(id) + '">وقّع مراجعة هذا النص</a></p>' : "");
      if (!h) return filled;
      if (filled) { box.insertAdjacentHTML("beforeend", h); if (window.dhadLook) dhadLook(box); return true; }
      return fill(h);
    });
  };

  /** What the sources say about one unit. Resolves true when the box was filled. opts.quoted: [{ name, href, same }]. */
  var unit = function (box, kind, key, id, opts) {
    if (!box) return Promise.resolve(false);
    var base = dir(kind, key), q = quotedHtml(opts && opts.quoted);
    var fill = function (html) {
      box.innerHTML = head() + html;
      box.hidden = false;
      if (window.dhadLook) dhadLook(box);
      return true;
    };
    return get(base + "index.json").then(function (I0) {
      if (!I0 || !I0.sources || !I0.sources.length) return q ? fill(q) : false;
      return Promise.all([get(base + shardOf(id) + ".json"), get(base + "h" + shardOf(id) + ".json")]).then(function (two) {
        var u = two[0] && two[0][id];
        if (!u || !Object.keys(u.s || {}).length) return q ? fill(q) : false;
        return fill(unitHtml(I0, u) + q + histHtml(two[1] && two[1][id]) + (kind === "tafsir" ? NOTE.replace("علامات المحققين)", "علامات المحققين، رسم المصحف في كلمات الآية، والآية التي تضعها بعض الطبعات فوق تفسيرها)") : NOTE));
      });
    }).catch(function () { return q ? fill(q) : false; }).then(function (ok) { return withReports(box, kind, id, ok, fill); });
  };

  /**
   * How many sources hold the unit's text as ours, ours included («٣ مصادر فأكثر» in search): 1 + the prints that
   * agree letter for letter. Resolves 0 when the work has no other print to read against.
   */
  var sources = function (kind, id) {
    return support(kind, id).then(function (t) { return t ? 1 + t.agree : 0; });
  };
  /** The prints that agree letter for letter (agree) and that hold the text at all (held). Null with nothing to read against. */
  var support = function (kind, id) {
    // The Quran is read as one work, a shard per sura (quran/<sura>/<verse>).
    var quran = kind === "quran", base = quran ? "/data/agreement/quran-all/" : dir(kind, keyOf(kind, id));
    return get(base + "index.json").then(function (I0) {
      if (!I0 || !I0.sources) return null;
      return get(base + (quran ? String(id).split("/")[1] : shardOf(id)) + ".json").then(function (part) { var u = part && part[id]; return u ? tally(I0, u) : { agree: 0, held: 0 }; });
    }).catch(function () { return null; });
  };

  /**
   * «استشهد» made exact (PLAN-sources idea 8): the citation under root gets a print that has the same text with its
   * volume and page, and the site's data version (/data/version.json), so it can be found again after sources change.
   */
  var cite = function (root, kind, id) {
    if (!root) return;
    var quran = kind === "quran", base = quran ? "/data/agreement/quran-all/" : dir(kind, keyOf(kind, id));
    Promise.all([get("/data/version.json"), get(base + "index.json"), get(base + (quran ? String(id).split("/")[1] : shardOf(id)) + ".json")]).then(function (r) {
      var V = r[0], I0 = r[1], u = r[2] && r[2][id], add = "";
      if (I0 && I0.sources && u) {
        var s = I0.sources.filter(function (x) { return u.s[x.id] === "a" && u.at && u.at[x.id] && u.at[x.id].p; })[0];
        if (s) { var at = u.at[s.id]; add += "؛ وهو بنصه في " + label(s.label) + "، " + (at.v ? "ج" + ar(at.v) + " " : "") + "ص" + ar(at.p); }
      }
      if (V && V.version) add += "؛ نسخة بيانات ضاد " + V.version.split(".").join("/").replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; });
      if (!add) return;
      root.querySelectorAll(".cite").forEach(function (c) {
        if (c.dataset.exact) return;
        c.dataset.exact = "1";
        var t = c.textContent.replace(/\.?\s*$/, "") + add + ".";
        c.textContent = t;
        var b = c.nextElementSibling;
        if (b && b.hasAttribute("data-copy-cite")) b.setAttribute("data-copy-cite", t);
      });
    });
  };

  var before = function (el, kind, id, opts) {
    if (!el || !el.parentNode || !id) return;
    var box = document.createElement("section");
    box.className = "m-card vsrc rv"; box.hidden = true; box.setAttribute("aria-label", "النص في المصادر");
    el.parentNode.insertBefore(box, el);
    unit(box, kind, keyOf(kind, id), id, opts).then(function (ok) { if (!ok) box.remove(); });
  };

  /** The whole work against each of its sources. */
  var NOUN = { hadith: ["رواية واحدة", "روايتان", "روايات", "رواية"], poem: ["قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"], part: ["جزء واحد", "جزءان", "أجزاء", "جزءاً"], entry: ["مادة واحدة", "مادتان", "مواد", "مادة"], text: ["نص واحد", "نصان", "نصوص", "نصاً"], tafsir: ["موضع واحد", "موضعين", "مواضع", "موضعاً"] };
  var others = function (n) { return n === 1 ? "بمصدر آخر" : n === 2 ? "بمصدرين آخرين" : n <= 10 ? "ب" + ar(n) + " مصادر أخرى" : "ب" + ar(n) + " مصدراً آخر"; };
  var work = function (box, kind, key) {
    if (!box) return Promise.resolve(false);
    return Promise.all([get(dir(kind, key) + "index.json"), get("/data/agreement/copying.json")]).then(function (both) {
      var A = both[0], C = (both[1] || {})[kind + "-" + key] || [];
      if (!A || !A.sources || !A.sources.length) return false;
      // «من نسخ عن من» (tools/copying.ts): two copies that differ from our text in the same words, the same way.
      var lin = {}; A.sources.forEach(function (s) { lin[s.id] = s.lineage || s.id; });
      var copied = C.filter(function (p) { return lin[p.a] !== lin[p.b]; }).map(function (p) {
        return '<p class="vs-note">' + I("fork") + " <b>" + esc(label(p.la)) + "</b> و<b>" + esc(label(p.lb)) + "</b> تخالفان النص المعتمد في المواضع نفسها وبالكلمات نفسها (" + ar(p.same) + " من أصل " + ar(p.of) + ")، فهما على الأرجح من طبعة واحدة.</p>";
      }).join("");
      var t = A.counts, all = t.units || 1, N = NOUN[kind] || NOUN.text, L = window.dhadL;
      var pc = function (v) { return Math.round(v / all * 1000) / 10; };
      var rows = groups(A.sources).map(function (g) {
        // The print's best file: the one that agrees most.
        var s = g.list.slice().sort(function (a, b) { return (b.counts ? b.counts.agree : 0) - (a.counts ? a.counts.agree : 0); })[0], c = s.counts;
        if (!c) return "";
        return '<div class="vs-src"><div class="vs-name">' + name(g) + "</div>" + (L ? L.bar([["o", pc(c.agree)], ["g", pc(c.differs)], ["r", pc(c.absent)]], 8) : "") +
          '<div class="vs-n m-small"><span><i class="dot o"></i>' + ar(c.agree) + " تتفق</span><span><i class=\"dot g\"></i>" + ar(c.differs) + " تختلف</span>" + (c.absent ? '<span><i class="dot r"></i>' + ar(c.absent) + " لم توجد</span>" : "") + "</div></div>";
      }).join("");
      box.innerHTML = head() +
        '<p class="vs-lead">قابل البرنامج ' + count(t.units, N) + " " + others(groups(A.sources).length) + "، كلمة بكلمة" +
        (A.sources.length > 1 && t.all ? "؛ يتفق نص " + count(t.all, N) + " مع كل المصادر حرفاً بحرف" : "") + ".</p>" + rows + copied +
        '<p class="vs-note">كل اختلاف تراه في صفحة موضعه. ' + (kind === "tafsir" ? NOTE.replace("علامات المحققين)", "علامات المحققين، رسم المصحف في كلمات الآية، والآية التي تضعها بعض الطبعات فوق تفسيرها)") : NOTE).replace(/^<p class="vs-note">|<\/p>$/g, "") + "</p>";
      box.hidden = false;
      if (window.dhadLook) dhadLook(box);
      return true;
    }).catch(function () { return false; });
  };

  window.dhadVersions = { unit: unit, before: before, work: work, keyOf: keyOf, sources: sources, support: support, tally: tally, cite: cite };
})();
