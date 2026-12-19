/* ضاد — the search page (docs/redesign, screen s-search).
   Three words or more: the text's source in the Quran and the diwans (/api/verify), with a verdict on top that sets
   what was typed beside what the source has. One or two words: the dictionaries (/api/lookup). Always: the library's
   catalog. ?q= runs a search, ?t=3 keeps only texts found in three sources or more. */
(function () {
  "use strict";
  var $ = D.$, esc = D.esc, fmt = D.fmt, count = D.count, fold = D.fold;
  var qs = new URLSearchParams(location.search);
  var out = $("#out"), input = $("#q"), form = $("#f"), facets = $("#facets"), sres = $("#sres"), verdict = $("#verdict"), mode = $("#smode"), how = $("#how");

  // Source marks in dictionary text (quotation marks @QB@…@QE@, page numbers @12@, line marks | and verse marks %) are not shown.
  function clean(t) { return String(t || "").replace(/@QB@|@QE@/g, "").replace(/@\d+@/g, "").replace(/\s*%\s*/g, " ").replace(/\s*\|\s*/g, " ").replace(/^\]\s*|\s*\[$/g, "").replace(/\s{2,}/g, " ").trim(); }
  function words(q) { return fold(q).split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/^(وال|بال|فال|ال)/, "") || w; }); }
  function wcount(q) { return fold(q).replace(/[^ء-ي\s]/g, " ").trim().split(/\s+/).filter(Boolean).length; }
  var bare = function (w) { return String(w).replace(/[\u064B-\u065F\u0670\u0640]/g, ""); };
  var key = function (w) { return fold(w).replace(/[^ء-ي]/g, ""); };

  /* ---------- data ---------- */
  var catalog = null, CAT = {}, SURAS = null;
  function works() {
    if (!catalog) catalog = fetch("/data/catalog.json").then(function (r) { return r.json(); }).then(function (d) { var w = d.works || []; w.forEach(function (x) { CAT[x.id] = x; }); return w; }).catch(function () { return []; });
    return catalog;
  }
  function suras() { if (!SURAS) SURAS = fetch("/data/suras.json").then(function (r) { return r.json(); }).catch(function () { return []; }); return SURAS; }
  var UNIT = { poem: "قصيدة", part: "جزءاً", entry: "مادة", proverb: "مثلاً", narrator: "راوياً", page: "صفحة", sura: "سورة" };
  function died(w) { return w.died == null ? (w.printed ? "طُبع " + D.ar(w.printed) + " م" : "") : w.died <= 1 ? "جاهلي" : "ت " + D.ar(w.died) + " هـ"; }

  // How far the other prints back one text (copied from versions.js: support, tally): prints that agree letter for
  // letter, and prints that hold it at all. Null when there is nothing to read it against.
  var vcache = {};
  var vget = function (u) { return vcache[u] || (vcache[u] = fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).catch(function () { return null; })); };
  var keyOf = function (kind, id) { var p = String(id).split("/"); return kind === "hadith" ? p[0] : p[1]; };
  var shardOf = function (id) { return Math.floor(Number((/\d+/.exec(String(id).split("/").pop()) || [0])[0]) / 250); };
  function tally(I0, u) {
    var by = {}, groups = [];
    I0.sources.forEach(function (s) { var k = s.lineage || s.id; if (!by[k]) { by[k] = []; groups.push(by[k]); } by[k].push(s); });
    var agree = 0, held = 0;
    groups.forEach(function (g) { var st = g.map(function (s) { return u.s[s.id]; }); if (st.indexOf("a") >= 0) agree++; if (st.indexOf("a") >= 0 || st.indexOf("d") >= 0) held++; });
    return { agree: agree, held: held };
  }
  function support(kind, id) {
    var quran = kind === "quran", base = quran ? "/data/agreement/quran-all/" : "/data/agreement/" + kind + "-" + keyOf(kind, id) + "/";
    return vget(base + "index.json").then(function (I0) {
      if (!I0 || !I0.sources) return null;
      return vget(base + (quran ? String(id).split("/")[1] : shardOf(id)) + ".json").then(function (part) { var u = part && part[id]; return u ? tally(I0, u) : { agree: 0, held: 0 }; });
    }).catch(function () { return null; });
  }
  // the seal for a text: S sources that hold it (ours with them), A that agree letter for letter
  function specOf(S, A) { S = Math.max(1, S); A = Math.min(S, Math.max(1, A)); return S + "," + A + ",0,0," + (S === 1 ? "r" : A === S ? "v" : "o"); }
  function diwanSpec(id) { var n = (CAT[id] || {}).src || 1; return specOf(n, n); }

  /* ---------- the searched words, lit where they run together in what was found ---------- */
  function lit(text, q) {
    var want = fold(q).replace(/[^ء-ي\s]/g, " ").split(/\s+/).filter(Boolean), halves = String(text).split(" … ");
    var toks = halves.map(function (h) { return h.split(/(\s+)/); }), ws = [];
    toks.forEach(function (t, hi) { t.forEach(function (w, i) { if (/\S/.test(w)) ws.push({ h: hi, i: i, k: key(w) }); }); });
    var on = {};
    for (var i = 0; i + want.length <= ws.length && want.length; i++) {
      var ok = true;
      for (var k = 0; k < want.length; k++) if (ws[i + k].k !== want[k]) { ok = false; break; }
      if (ok) { for (k = 0; k < want.length; k++) on[ws[i + k].h + ":" + ws[i + k].i] = 1; break; }
    }
    return toks.map(function (t, hi) { return t.map(function (w, i) { return on[hi + ":" + i] ? "<mark>" + esc(w) + "</mark>" : esc(w); }).join("").replace(/<\/mark>(\s+)<mark>/g, "$1"); });
  }
  // What was typed, set against the source: the run of the source's words that best fits, each typed word that
  // differs marked. Says whether the words differ, or only their hamzas and vowels.
  function compare(q, display) {
    var typed = q.trim().split(/\s+/).filter(function (w) { return key(w); });
    var src = String(display).replace(/ … /g, " ").split(/\s+/).filter(function (w) { return key(w); });
    var best = -1, at = 0;
    for (var i = 0; i + typed.length <= src.length; i++) {
      var s = 0; for (var k = 0; k < typed.length; k++) if (key(typed[k]) === key(src[i + k])) s++;
      if (s > best) { best = s; at = i; }
    }
    if (best < 0) return null;
    var wordsDiffer = 0, letters = 0;
    var html = typed.map(function (w, k) {
      var o = src[at + k] || "";
      if (bare(w) === bare(o)) return esc(w);
      if (key(w) === key(o)) { letters++; return "<ins>" + esc(w) + "</ins>"; }
      wordsDiffer++; return "<ins>" + esc(w) + "</ins>";
    }).join(" ");
    var note = wordsDiffer ? "تختلف " + count(wordsDiffer, ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"]) + " عما في المصدر، والبحث يجد النص ولو اختلفت كلمة."
      : letters ? "الفرق في الهمزات أو التاء المربوطة أو الألف المقصورة وحدها، والكلمات هي هي."
      : "كما في المصدر، كلمة بكلمة.";
    return { html: html, note: note, same: !wordsDiffer && !letters };
  }

  /* ---------- the groups and the facets ---------- */
  var NAMES = { "g-src": "مصدر النص", "g-dict": "في المعاجم", "g-lib": "في المكتبة" };
  var counts = {}, only = "", t3on = qs.get("t") === "3", texts = 0;
  function group(id, title, inner, n, label) {
    var el = document.getElementById(id);
    if (!el) { el = document.createElement("div"); el.className = "rgroup"; el.id = id; out.appendChild(el); }
    el.innerHTML = "<h3><span>" + title + "</span><span>" + (label || (n ? fmt(n) : "")) + "</span></h3>" + inner;
    el.dataset.f = id.replace(/-more$/, "");
    if (n !== undefined && NAMES[id]) {
      counts[id] = n; side();
      // a search that only the library answers shows the library first
      var none = $("#g-src") || $("#g-dict");
      if (none && counts[none.id] === 0 && counts["g-lib"] > 0) out.appendChild(none);
    }
    show();
    return el;
  }
  function side() {
    var ids = Object.keys(NAMES).filter(function (k) { return k in counts; }), all = ids.reduce(function (a, k) { return a + (counts[k] || 0); }, 0);
    facets.innerHTML = '<button type="button" data-t="" aria-pressed="' + !only + '">الكل <span>' + fmt(all) + "</span></button>" +
      ids.map(function (k) { return '<button type="button" data-t="' + k + '" aria-pressed="' + (only === k) + '"' + (counts[k] ? "" : " disabled") + ">" + NAMES[k] + " <span>" + fmt(counts[k] || 0) + "</span></button>"; }).join("") +
      (texts || t3on ? '<button type="button" class="t3" data-t3 aria-pressed="' + t3on + '" title="النص المعتمد ومطبوعان أو نسختان تتفقان معه حرفاً بحرف"><b aria-hidden="true">' + (t3on ? "✓" : "") + "</b>في ٣ مصادر فأكثر</button>" : "");
  }
  function show() { [].forEach.call(out.children, function (g) { g.hidden = !!only && g.dataset.f !== only; }); }
  facets.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || b.disabled) return;
    if (b.hasAttribute("data-t3")) {
      t3on = !t3on; trust();
      try { var u = new URL(location.href); if (t3on) u.searchParams.set("t", "3"); else u.searchParams.delete("t"); history.replaceState(null, "", u); } catch (_) {}
    } else only = b.dataset.t;
    side(); show();
  });

  // «في ٣ مصادر فأكثر»: each text counted in the sources that hold it as ours.
  function trust() {
    var shown = 0, all = 0;
    out.querySelectorAll(".hit[data-u]").forEach(function (a) { all++; var ok = !t3on || Number(a.dataset.n || 0) >= 3; a.hidden = !ok; if (ok) shown++; });
    var note = $("#t3note");
    if (t3on && all) {
      if (!note) { note = document.createElement("p"); note.id = "t3note"; note.className = "hint t3note"; var g = $("#g-src"); if (g) g.insertBefore(note, g.children[1] || null); }
      if (note) note.textContent = shown ? "يُعرض " + fmt(shown) + " من " + fmt(all) + ": ما في ثلاثة مصادر فأكثر." : "لا نص هنا في ثلاثة مصادر فأكثر بعد.";
    } else if (note) note.remove();
  }
  // Each text says how far its prints back it: «في N مصادر» when prints agree letter for letter, else
  // «في N نسخ، بينها خلاف في بعض الكلمات». The seal follows.
  function trustTags() {
    out.querySelectorAll(".hit[data-u]").forEach(function (a) {
      support(a.dataset.kind, a.dataset.u).then(function (t) {
        var n = t ? 1 + t.agree : 0; a.dataset.n = n;
        var tag = n > 1 ? "في " + count(n, ["مصدر واحد", "مصدرين", "مصادر", "مصدراً"]) : t && t.held ? "في " + count(1 + t.held, ["نسخة واحدة", "نسختين", "نسخ", "نسخة"]) + "، " + (t.held === 1 ? "بينهما" : "بينها") + " خلاف في بعض الكلمات" : "";
        var hm = a.querySelector(".hm");
        if (tag && hm && !a.querySelector(".srcn")) hm.insertAdjacentHTML("beforeend", ' <span class="srcn' + (n > 1 ? "" : " o") + '">' + tag + "</span>");
        if (t && a.dataset.kind !== "quran") {
          a.dataset.read = "1";
          var spec = specOf(1 + t.held, 1 + t.agree), s = a.querySelector(".seal");
          if (s) s.outerHTML = D.seal(spec, 40);
          if (a.hasAttribute("data-first")) { var vs = $("#v-seal"); if (vs) vs.innerHTML = D.seal(spec, 92); var vt = $("#v-trust"); if (vt && tag) vt.textContent = "، " + tag; }
        }
        trust();
      });
    });
  }

  /* ---------- the drawer for a seal on this page ---------- */
  D.sealInfo = function (spec, btn) {
    var a = btn.closest("[data-u]") || $(".hit[data-first]"), p = spec.split(","), S = +p[0], A = +p[1];
    if (p[4] === "q") return null;
    var open = a && a.getAttribute("href"), diwan = S > 1 && a && !a.dataset.read; // only the diwan's sources are known: this verse was not compared yet
    return {
      title: diwan ? "مصادر الديوان" : S > 1 ? (A === S ? "تتفق مصادره" : "بين مصادره خلاف") : "مصدر واحد",
      sub: a ? (a.dataset.src || "") : "",
      html: '<dl class="kv"><dt>المصادر</dt><dd>' + (diwan ? "للديوان " + count(S, ["مصدر واحد", "مصدران", "مصادر", "مصدراً"]) + "، ولم يُقابَل بها هذا البيت بعد" : S === 2 ? "مصدران، " + (A === 2 ? "يتفقان حرفاً بحرف" : "يختلفان في بعض الكلمات") : S > 2 ? count(S, ["", "", "مصادر", "مصدراً"]) + "، " + (A === S ? "تتفق كلها حرفاً بحرف" : A > 1 ? "يتفق منها " + fmt(A) + " حرفاً بحرف" : "تختلف في بعض الكلمات") : "لم نجده بعد إلا في مصدر واحد") + "</dd></dl>" +
        (open ? '<p style="margin-top:18px"><a class="btn" href="' + esc(open) + '">افتح القصيدة، ودليلها فيها</a></p>' : "") +
        (S === 1 ? '<p class="hint" style="margin-top:14px">عندك ديوان فيه هذا النص؟ <a href="/sources.html">اقترحه مصدراً</a>.</p>' : "") +
        '<p class="hint" style="margin-top:14px"><a href="/quality.html">ما معنى الختم؟</a></p>'
    };
  };

  var EMPTY = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M8.5 11h5"/></g></svg>';
  function empty(title, text, row) { return '<div class="empty">' + EMPTY + "<b>" + title + "</b><p>" + text + "</p>" + (row ? '<p class="row">' + row + "</p>" : "") + "</div>"; }

  /* ---------- the search ---------- */
  var seq = 0;
  function run(q) {
    q = q.trim(); var my = ++seq;
    out.innerHTML = ""; verdict.innerHTML = ""; counts = {}; only = ""; texts = 0; facets.innerHTML = "";
    sres.hidden = !q; how.classList.toggle("first", !q);
    if (!q) { document.title = "ابحث في التراث | ضاد"; return; }
    document.title = "«" + q + "» | ابحث في ضاد";
    var n = wcount(q);
    // The order of the groups follows what was most likely meant: a verse first, a word first, or a title first.
    if (n >= 3) group("g-src", "مصدر النص", '<p class="loading">جارٍ البحث في المصادر…</p>');
    else if (n) group("g-dict", "في المعاجم", '<p class="loading">جارٍ البحث في المعاجم…</p>');
    group("g-lib", "في المكتبة", '<p class="loading">…</p>');
    if (n >= 3) verdict.innerHTML = '<div class="leaf verdict"><span class="vs-wait" aria-hidden="true"></span><div><h2>أبحث عن مصدره…</h2><p class="hint">في القرآن الكريم وأبيات الدواوين، بلا تشكيل.</p></div></div>';

    works().then(function (all) {
      if (my !== seq) return;
      var ws = words(q), hits = ws.length ? all.filter(function (w) { var h = fold(w.title + " " + w.author); return ws.every(function (x) { return h.indexOf(x) >= 0; }); }) : [];
      group("g-lib", "في المكتبة", hits.length ? hits.slice(0, 12).map(function (w) {
        return '<a class="hit lib" href="' + esc(w.href) + '"><span class="ht">' + esc(w.title) + "</span><span class=\"hs\">" + (w.size ? fmt(w.size) + " " + (UNIT[w.unit] || "") : "") + '</span><span class="hm">' + esc(w.author || "") + (died(w) ? (w.author ? "، " : "") + died(w) : "") + "</span></a>";
      }).join("") + (hits.length > 12 ? '<p class="more"><a href="/library.html?q=' + encodeURIComponent(q) + '">كل الأعمال في المكتبة (' + fmt(hits.length) + ")</a></p>" : "")
        : '<p class="none">لا كتاب ولا ديوان بهذا الاسم في المكتبة.</p>', hits.length, hits.length ? count(hits.length, ["عمل واحد", "عملان", "أعمال", "عملاً"]) : "");
    });

    if (n >= 3) source(q, my);
    else if (n) lookup(q, my);
  }

  function source(q, my) {
    Promise.all([fetch("/api/verify?text=" + encodeURIComponent(q)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }), suras(), works()]).then(function (res) {
      if (my !== seq) return;
      var d = res[0], su = res[1];
      if (!d.found || !(d.matches || []).length) {
        verdict.innerHTML = "";
        var four = q.split(/\s+/).length > 4 ? '<a class="btn" href="?q=' + encodeURIComponent(q.split(/\s+/).slice(0, 4).join(" ")) + '">ابحث بأول أربع كلمات</a>' : "";
        group("g-src", "مصدر النص", empty("لم نجده في مصادرنا بعد", "ليس في المصادر المدرجة اليوم، وهذا لا يعني أنه غير موجود. إن كان عندك ديوان أو كتاب فيه هذا النص، دلّنا عليه.", '<a class="btn solid" href="/sources.html">اقترح مصدراً</a>' + four), 0);
        return;
      }
      var firstPoem = null, items = d.matches.map(function (m, i) {
        if (m.kind === "quran") {
          var sv = String(m.id).slice(6).split(":"), sn = +sv[0], an = +sv[1], sura = (su || []).filter(function (x) { return x.n === sn; })[0], sname = sura ? sura.name : D.ar(sn);
          return { m: m, quran: true, href: "/quran.html?s=" + sn + "#v" + an, u: "quran/" + sn + "/" + an, where: "القرآن الكريم، سورة " + sname + "، الآية " + D.ar(an), title: "آية من سورة " + sname, src: "سورة " + sname + "، الآية " + D.ar(an) };
        }
        var mm = /^poem\/(.+?)\/(p\d+)(?:#(\d+))?$/.exec(m.id) || [], pid = "meter/" + mm[1] + "/" + mm[2], line = +mm[3] || 0, src = String(m.source || "").split("(")[0].trim();
        var it = { m: m, href: "/poem.html?id=" + encodeURIComponent(pid) + (line ? "#b" + line : ""), u: pid, diwan: mm[1], line: line, pno: +String(mm[2] || "").slice(1), src: src };
        it.where = src + "، القصيدة " + D.ar(it.pno) + (line ? "، البيت " + D.ar(line) : "");
        var parts = src.split("، "), poet = (parts[1] || "").replace(/^أبو /, "أبي ");
        it.title = poet ? "بيت " + (/^ال/.test(poet) ? "لل" + poet.slice(2) : "ل" + poet) : "بيت من «" + parts[0] + "»";
        if (!firstPoem) firstPoem = { id: pid, i: i };
        return it;
      });
      texts = items.length;
      // the verdict: the first place found, what was typed beside it
      var f = items[0], cmp = compare(q, f.m.display), halves = String(f.m.display).split(" … ");
      var srcText = f.quran ? '<p class="yours src-q"><span class="k">في المصحف</span> ﴿' + esc(f.m.display) + "﴾</p>"
        : '<div class="yours src-v"><span class="k">في المصدر</span><div class="bayt">' + (f.line ? '<span class="bn">' + D.ar(f.line) + "</span>" : "<span></span>") + '<div class="hs"><span>' + esc(halves[0]) + "</span><span>" + esc(halves[1] || "") + "</span></div></div></div>";
      verdict.innerHTML = '<div class="leaf verdict"><span id="v-seal">' + D.seal(f.quran ? "0,0,0,0,q" : diwanSpec(f.diwan), 92) + "</span><div>" +
        "<h2>" + esc(f.title) + '<span id="v-trust"></span></h2><p class="meta v-where">' + esc(f.where) + "</p>" +
        (cmp ? '<p class="yours"><span class="k">كما كتبتَه</span> ' + cmp.html + "</p>" : "") + srcText +
        '<p class="hint">' + (cmp ? cmp.note + " " : "") + '<a href="' + f.href + '">' + (f.quran ? "افتح السورة عند الآية" : "افتح القصيدة") + "</a>" + (f.quran ? "، والتفسير والإعراب بجانبها." : "") + '<span id="v-more"></span></p>' +
        (items.length > 1 ? '<p class="meta v-also">' + "وهو أيضاً في " + count(items.length - 1, ["موضع آخر", "موضعين آخرين", "مواضع أخرى", "موضعاً آخر"]) + " أدناه.</p>" : "") + "</div></div>";

      group("g-src", "مصدر النص", items.map(function (it, i) {
        var h = lit(it.m.display, q);
        return '<a class="hit' + (it.quran ? " q" : "") + '" href="' + it.href + '" data-kind="' + (it.quran ? "quran" : "poem") + '" data-u="' + esc(it.u) + '" data-src="' + esc(it.where) + '"' + (i === 0 ? " data-first" : "") + ">" +
          '<span class="ht">' + (it.quran ? "﴿" + h.join(" … ") + "﴾" : h.map(function (x) { return '<span class="h">' + x + "</span>"; }).join(" ")) + "</span>" +
          D.seal(it.quran ? "0,0,0,0,q" : diwanSpec(it.diwan), 40) + '<span class="hm">' + esc(it.where) + "</span></a>";
      }).join(""), items.length, count(items.length, ["موضع واحد", "موضعان", "مواضع", "موضعاً"]));
      side(); trust(); trustTags();
      // The poem's meter, and the dictionaries that quote it, for the first verse found.
      if (firstPoem) fetch("/api/poem/" + encodeURIComponent(firstPoem.id)).then(function (r) { return r.ok ? r.json() : null; }).then(function (p) {
        if (!p || my !== seq) return;
        var vm = $("#v-more"); if (vm && p.meter_ar && firstPoem.i === 0) vm.innerHTML = ' <span class="tag">بحر ' + esc(p.meter_ar.replace(/^بحر\s*/, "")) + "</span>";
        var qd = (p.quoted_in || []).slice(0, 4);
        if (qd.length) group("g-src-more", "يُستشهد به في المعاجم", qd.map(function (x) {
          return '<a class="hit" href="/entry.html?id=' + encodeURIComponent(x.entry) + '"><span class="ht"><b>' + esc(x.root) + "</b></span><span></span><span class=\"hm\">" + esc(x.dictionary || "معجم") + "، مادة «" + esc(x.root) + "»</span></a>";
        }).join(""), undefined, fmt(qd.length));
        var g = $("#g-src-more"), s = $("#g-src"); if (g && s && s.nextSibling !== g) out.insertBefore(g, s.nextSibling);
      }).catch(function () {});
    }).catch(function (e) {
      if (my !== seq) return;
      verdict.innerHTML = "";
      dhadError(group("g-src", "مصدر النص", "<div></div>").lastChild, "تعذّر الوصول إلى الخادم. حاول بعد قليل.", function () { run(q); }, e);
    });
  }

  function lookup(q, my) {
    fetch("/api/lookup?word=" + encodeURIComponent(q)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
      if (my !== seq) return;
      if (!d.entries || !d.entries.length) { group("g-dict", "في المعاجم", empty("لم نجد «" + esc(q) + "» في المعاجم", "جرّب الكلمة بلا زوائد، أو اكتب ثلاث كلمات فأكثر من بيت لنبحث عن مصدره."), 0); return; }
      var roots = {}; d.entries.forEach(function (e) { roots[e.root] = (roots[e.root] || 0) + 1; });
      var root = Object.keys(roots).sort(function (a, b) { return roots[b] - roots[a]; })[0] || "";
      var dn = {}; d.entries.forEach(function (e) { dn[e.dictionary] = 1; }); var nd = Object.keys(dn).length;
      verdict.innerHTML = '<div class="leaf verdict root-v"><span class="tiles" aria-label="الجذر ' + esc(root) + '">' + [].slice.call(root).map(function (c) { return "<i>" + esc(c) + "</i>"; }).join("") + "</span><div>" +
        "<h2>«" + esc(q) + "» من الجذر «" + esc(root) + "»</h2><p class=\"lede-s\">في " + count(nd, ["معجم واحد", "معجمين", "معاجم", "معجماً"]) + ". هذا أول كل مادة، والمادة كاملة في صفحتها.</p>" +
        '<p class="hint"><a href="/indexes.html#dict">أين يقع الجذر في أبواب المعاجم</a></p></div></div>';
      group("g-dict", "في المعاجم", d.entries.map(function (e) {
        return '<a class="hit dict" href="/entry.html?id=' + encodeURIComponent(e.id) + '"><span class="ht"><b>' + esc(e.root) + "</b>: " + esc(clean(e.text)) + "…</span><span></span><span class=\"hm\">" + esc(e.dictionary) + "، مادة «" + esc(e.root) + "»، المادة كاملة</span></a>";
      }).join(""), d.entries.length);
      var oc = d.occurrences || [];
      if (oc.length) {
        group("g-dict-more", "ورد في الدواوين", oc.map(function (o) {
          return '<a class="hit" href="/poem.html?id=' + encodeURIComponent(o.poem) + '"><span class="ht">' + esc(o.opening || "قصيدة") + "</span><span></span><span class=\"hm\">«" + esc(o.word) + "»" + (o.poet ? "، " + esc(o.poet) : "") + "</span></a>";
        }).join(""), undefined, fmt(oc.length));
        var g = $("#g-dict-more"), s = $("#g-dict"); if (g && s) out.insertBefore(g, s.nextSibling);
      }
    }).catch(function (e) {
      if (my !== seq) return;
      dhadError(group("g-dict", "في المعاجم", "<div></div>").lastChild, "تعذّر الوصول إلى الخادم. حاول بعد قليل.", function () { run(q); }, e);
    });
  }

  /* ---------- the box ---------- */
  function sayMode() {
    var n = wcount(input.value);
    mode.textContent = !n ? "" : n >= 3 ? "يبدو بيتاً أو اقتباساً: أبحث عن مصدره" : "كلمة: أبحث عنها في المعاجم والمكتبة";
    mode.hidden = !n;
  }
  input.addEventListener("input", sayMode);
  var start = qs.get("q") || "";
  input.value = start; sayMode();
  if (start) run(start); else { run(""); input.focus(); }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); var q = input.value.trim();
    try { history.replaceState(null, "", "/search.html" + (q ? "?q=" + encodeURIComponent(q) + (t3on ? "&t=3" : "") : "")); } catch (_) {}
    run(q); input.blur();
  });
  works();
})();
