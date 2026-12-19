/* ضاد — quran.html: the list of suras, and one sura as a page of a mushaf (prototype screen s-sura).
   The text is Tanzil's, shown exactly as /api/quran gives it: nothing here adds, drops or changes a letter or a mark
   of it. Marks around words are only spans. Work around the text (tafsir, i'rab, gloss, roots, names) stands apart. */
(function () {
  "use strict";
  var D = window.D, R = window.R, $ = D.$, $$ = D.$$, esc = D.esc, ar = R.ar, count = R.count, arT = R.arText, I = R.icon;
  var pg = $("#pg"), s = Number(D.qs("s")) || 0, AY = ["آية واحدة", "آيتان", "آيات", "آية"];
  var QE = '<span class="rd-qe"><img class="lt" src="/partners/quranenc.svg" alt="QuranEnc.com" width="92" height="22"><img class="dk" src="/partners/quranenc-dark.svg" alt="QuranEnc.com" width="92" height="22"></span>';
  var SPEC = "0,0,0,0,q", srcHtml = null, srcAfter = null;
  var json = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); };
  var soft = function (u, d) { return json(u).catch(function () { return d; }); };
  var store = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, read = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var fail = function (what) { return function (e) { if (e && e.stack) console.error(e); var w = $("#q-wait"); w.hidden = false; w.innerHTML = ""; window.dhadError(w, what, null, typeof e === "number" ? e : null); }; };
  function openSrc() { R.drawer("مصدر النص", "النص المعتمد", srcHtml(), SPEC, "src", srcAfter); }
  D.sealInfo = function (x, b) { if (b.closest("#drawer") || !srcHtml) return null; setTimeout(openSrc, 0); return { title: "مصدر النص", sub: "النص المعتمد", html: "" }; };
  $$(".rd-seal").forEach(function (x) { x.outerHTML = D.seal(SPEC, 80, true); });

  /* ---------------- where the text and the tafsirs come from ---------------- */
  function srcDrawer(tf0, list) {
    var day = function (x) { return x ? "، نُقل في " + new Date(x + "T12:00:00Z").toLocaleDateString("ar-u-ca-gregory-nu-arab", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) + "م" : ""; };
    var tfs = list && list.length ? list : [{ name: "المختصر في تفسير القرآن الكريم", site: "موسوعة القرآن الكريم (QuranEnc.com)", url: "https://quranenc.com" }];
    var qp = tfs.filter(function (t) { return t.lineage === "Quranpedia"; }), qe = tfs.filter(function (t) { return t.lineage !== "Quranpedia"; });
    srcHtml = function () {
      return "<p>نص القرآن الكريم من مشروع تنزيل، منقولاً كما هو. لا يعمل عليه وكيل، ويُعرض حوله منفصلاً عنه: التفسير والإعراب والغريب.</p>" +
        R.sec("print", "المصدر", R.src("digital", "مشروع تنزيل", '<bdi dir="ltr">Tanzil Quran Text</bdi>، برخصة المشاع الإبداعي مع شرط النقل دون تغيير. تبدأ الآية الأولى من كل سورة فيه بالبسملة.', "https://tanzil.net") +
          R.src("digital", "نص المصحف في موسوعة القرآن الكريم", "بالرسم العثماني، كما تعطيه الموسوعة مع كل تفسير. يُقابَل به نص تنزيل ولا يُعرض.", "https://quranenc.com") +
          R.src("digital", "مصحف حفص في الموسوعة القرآنية", "بالرسم العثماني، موافقاً لطبعة مجمع الملك فهد. يُقابَل به نص تنزيل ولا يُعرض.", "https://quranpedia.net")) +
        R.sec("book", "التفسير", qe.map(function (t) { return R.src("quote", t.name, (t.by ? esc(t.by) + "، " : "") + "من " + esc(t.site || "موسوعة القرآن الكريم (QuranEnc.com)") + day(t.fetched), t.url || "https://quranenc.com"); }).join("") + '<p style="margin-top:10px">' + QE + "</p>") +
        (qp.length ? R.sec("book", "كتب التفسير من الموسوعة القرآنية", '<p class="hint">من ملفات بيانات الموسوعة القرآنية <bdi dir="ltr">(Quranpedia.net)</bdi>. يقرأ البرنامج الكتاب كله بترتيبه، ولا يضع نصاً تحت آية إلا حيث يقتبس الكتاب كلماتها، وما لم يقتبسه لا يوضع.</p>' + qp.map(function (t) {
          var p = t.print || {}; return R.src("quote", t.name, esc(t.by) + (t.died ? " (ت " + esc(t.died) + "هـ)" : "") + (p.editor ? "، تحقيق " + esc(p.editor) : "") + (p.publisher ? "، " + esc(p.publisher) : "") + (p.edition ? "، الطبعة " + R.digits(esc(p.edition)) : "") + (p.year ? "، " + R.digits(esc(p.year)) : "") + ". وُضع على " + ar(t.placed) + " آية من " + ar(t.units) + (t.dump && t.dump.manifest ? "، من نسخة البيانات " + esc(t.dump.manifest) : ""), "https://quranpedia.net");
        }).join("")) : "") + '<div id="q-tfwork"></div>' +
        R.sec("shield", "الفحص", R.checks([[1, "النص كما في المصدر، لا يغيّره وكيل ولا برنامج"], [1, "قوبل النص بنسختين أخريين من نص المصحف حرفاً بحرف"], [1, "الإعراب يفحصه برنامج النحو على حركات النص نفسه"], [1, "كل تفسير منقول بنصه، ومعه اسم كتابه ومصدره"], [1, "لا يوضع نص من كتب المتقدمين تحت آية إلا حيث يقتبس الكتاب كلماتها"]]));
    };
  }

  /* ---------------- the list of suras ---------------- */
  function listPage(suras) {
    srcDrawer(null, null);
    $("#q-suras").innerHTML = suras.map(function (x) { return '<a class="qs-r" href="/quran.html?s=' + x.n + '"><span class="no">' + ar(x.n) + "</span><b>" + esc(x.name) + '</b><span class="c">' + count(x.verses, AY) + "</span></a>"; }).join("");
    $("#q-wait").hidden = true; $("#q-list").hidden = false;
    soft("/data/agreement/quran-all/index.json").then(function (A) {
      if (!A || !A.sources) return; var c = A.counts, n = A.sources.length, p = $("#q-all");
      p.innerHTML = I("check") + "<span>قابل البرنامج نص تنزيل ب" + (n === 2 ? "نسختين أخريين" : ar(n) + " نسخ أخرى") + " من نص المصحف: " + A.sources.map(function (x) { return esc(x.label); }).join("، و") + ". اتفقت كلها في " + count(c.all, AY) + " من " + ar(c.units) + (c.units - c.all ? "، وتختلف كتابة كلمة في الباقي (" + count(c.units - c.all, AY) + ")، تراه في سورته" : "") + ".</span>"; p.hidden = false;
    });
  }

  /* ---------------- one sura ---------------- */
  var SHORT = { arabic_moyassar: "الميسر", arabic_nafahat: "النفحات المكية", arabic_yaseer: "بيان المعاني", arabic_seraj: "معاني الكلمات", tabari: "الطبري", ibnkathir: "ابن كثير", baghawi: "البغوي", qurtubi: "القرطبي", ibnatiyya: "ابن عطية", zamakhshari: "الزمخشري", ibnjuzayy: "ابن جزي", nasafi: "النسفي", jalalayn: "الجلالين", abussuud: "أبو السعود", shawkani: "الشوكاني", saadi: "السعدي", shinqiti: "الشنقيطي" };
  var NML = { person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم" };
  var ownedBy = function (n) { return n === 1 ? "علّمه وكيل واحد" : n === 2 ? "علّمه وكيلان" : "اتفق عليه " + count(n, ["", "", "وكلاء", "وكيلاً"]); };
  var FIRST = "arabic_mokhtasar", TF = {}, cur = read("dhad-tafsir") || FIRST;
  function loadTf(k) {
    return TF[k] || (TF[k] = json("/data/tafsir/" + k + "/" + s + ".json").then(function (f) {
      // A classical book's piece may treat several verses together (aya to to): it is shown under each of them.
      var by = {}; f.verses.forEach(function (x) { if (!((x.text || "").trim() || x.head)) return; var e = { text: x.text || null, head: x.head || null, p: x.p || 0, footnotes: x.footnotes || null, pg: x.pg || null, from: x.aya, to: x.to || x.aya }; for (var a = e.from; a <= e.to; a++) (by[a] = by[a] || []).push(e); });
      return { meta: f, by: by };
    }, function (e) { delete TF[k]; throw e; }));
  }

  function suraPage(suras, d, TFI) {
    var me = suras[s - 1], name = "سورة " + me.name, tf0 = (d.tafsirs || [])[0], V = {}, g = d.groups || [], TN = null; // TN: the chosen tafsir's file
    d.verses.forEach(function (v) { V[v.n] = v; });
    var verse = function (n) { return name + "، الآية " + ar(n); };
    document.title = name + " | ضاد";
    pg.dataset.cite = "القرآن الكريم، " + name + " (نص مشروع تنزيل)";
    $("#q-path").innerHTML = '<a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><a href="/quran.html">القرآن الكريم</a><i>/</i><span>' + esc(name) + "</span>";
    $("#q-h1").textContent = name; $("#q-by").textContent = "السورة " + ar(s) + "، " + count(me.verses, AY) + "، والنص من مشروع تنزيل كما هو حرفاً بحرف";
    $("#q-c1").textContent = count(me.verses, AY); $("#q-c2").textContent = name; $("#q-c3").textContent = "السورة " + ar(s);

    // The basmala on a line of its own, as a printed mushaf has it: when verse 1 opens with it (every sura but al-Fatiha,
    // where it is the verse, and al-Tawba, which has none) its own letters are shown there and the verse goes on after it.
    var bare = function (w) { return w.replace(/[ً-ٰٟـ]/g, ""); };
    var basm = (function () { var v = d.verses[0]; if (!v || s === 1) return null; var w = String(v.text).split(" "); return w.length > 4 && bare(w.slice(0, 4).join(" ")) === "بسم الله الرحمن الرحيم" ? { head: w.slice(0, 4).join(" "), rest: w.slice(4).join(" ") } : null; })();
    if (basm) { $("#q-basm").textContent = basm.head; $("#q-basm").hidden = false; }

    /* ---- the tafsirs ---- */
    var TFS = [{ key: FIRST, name: tf0 ? tf0.name : "المختصر في تفسير القرآن الكريم", short: "المختصر", group: "modern" }].concat(TFI.filter(function (t) { return !t.db; }).map(function (t) { return { key: t.key, name: t.name, short: SHORT[t.key] || t.name, group: t.group === "classic" ? "classic" : "modern" }; }));
    var line = function () { return TFI.filter(function (t) { return t.key === cur; })[0] || {}; }, isQP = function () { return line().lineage === "Quranpedia"; };
    var meta = function () { if (cur === FIRST) return tf0 || { name: TFS[0].name, by: "", site: "موسوعة القرآن الكريم (QuranEnc.com)", url: "https://quranenc.com/ar/browse/arabic_mokhtasar/" + s }; return Object.assign({}, line(), TN.meta, { name: line().name || TN.meta.name }); };
    var tfOf = function (v) { return cur === FIRST ? v.tafsir || null : TN.by[v.n] || null; };
    var short = function () { return (TFS.filter(function (t) { return t.key === cur; })[0] || TFS[0]).short; };
    var opts = function () { return [["modern", "تفاسير معاصرة"], ["classic", "تفاسير المتقدمين"]].map(function (G) { var l = TFS.filter(function (t) { return t.group === G[0]; }); return l.length ? '<optgroup label="' + G[1] + '">' + l.map(function (t) { return '<option value="' + t.key + '"' + (t.key === cur ? " selected" : "") + ">" + esc(t.short) + "</option>"; }).join("") + "</optgroup>" : ""; }).join(""); };
    var pick = function () { return '<label class="tf-pick"><span>من</span><select data-tf aria-label="اختر التفسير">' + opts() + "</select></label>"; };
    var head = function (x) { if (!x.text) return x.head || ""; var f = x.text.replace(/[\n\t]+/g, " "), c = f.lastIndexOf(" ", 400); return f.length <= 400 ? f : f.slice(0, c > 200 ? c : 400); };
    function tafsirHtml(v, full) {
      var t = tfOf(v), m = meta();
      if (!t) return '<p class="meta">' + (cur === "arabic_seraj" ? "لا كلمات مشروحة في هذه الآية في «" + esc(m.name) + "»." : isQP() ? "لم يجد البرنامج في «" + esc(m.name) + "» موضعاً يقتبس هذه الآية، فلا يوضع منه شيء تحتها." : "لا تفسير لهذه الآية في «" + esc(m.name) + "».") + "</p>";
      if (!isQP()) return t.map(function (x) { return "<p>" + esc(x.text) + "</p>" + (full && x.footnotes ? '<p class="hint">' + esc(x.footnotes) + "</p>" : ""); }).join("");
      return t.map(function (x) {
        var r = x.from !== x.to ? '<p class="meta">تفسير الآيات ' + ar(x.from) + "–" + ar(x.to) + "</p>" : "";
        if (!x.text || (!full && x.text.length > 420)) return r + "<p>" + esc(head(x)) + "…</p>" + (full ? '<p class="meta">جارٍ تحميل التفسير كاملاً…</p>' : '<button type="button" class="wl-a" data-v="' + v.n + '">أكمل التفسير</button>');
        return r + x.text.split("\n").map(function (l) { return l.indexOf("\t") >= 0 ? '<p class="rd-tfpo">' + l.split("\t").map(function (z) { return "<span>" + esc(z) + "</span>"; }).join("") + "</p>" : "<p>" + esc(l) + "</p>"; }).join("");
      }).join("");
    }
    function credit(full, x) {
      var m = meta();
      if (!isQP()) return QE + "<span>«" + esc(m.name) + "»" + (m.by ? "، " + esc(m.by) : "") + "، منقولاً بنصه من " + (m.url ? '<a href="' + esc(m.url) + '" rel="noopener">موسوعة القرآن الكريم</a>' : "موسوعة القرآن الكريم") + "، شريك ضاد</span>";
      var p = m.print || {}, q = x && x.pg ? x.pg.split("/") : null;
      return "<span>«" + esc(m.name) + "»، " + esc(m.by) + (m.died ? " (ت " + esc(m.died) + "هـ)" : "") + (full ? (p.editor ? "، تحقيق " + esc(p.editor) : "") + (p.publisher ? "، " + esc(p.publisher) : "") + (p.edition ? "، الطبعة " + R.digits(esc(p.edition)) : "") + (p.year ? "، " + R.digits(esc(p.year)) : "") + (q ? "، " + (q[0] && (p.vols > 1 || q[0] !== "1") ? "الجزء " + ar(+q[0]) + " " : "") + "الصفحة " + ar(+q[1]) : "") : "") + '، من <a href="https://quranpedia.net" rel="noopener">الموسوعة القرآنية</a>.' + (m.note ? " " + esc(arT(m.note)) : "") + "</span>";
    }
    // The whole of a long classical piece: its part file, once, when its verse is opened.
    var PARTS = {};
    function needFull(v, then) {
      var t = isQP() ? tfOf(v) : null, k = cur, T = TN, miss = (t || []).filter(function (e) { return !e.text && e.p; }); if (!miss.length) return;
      Promise.all(miss.map(function (e) { var u = k + "/" + s + "-" + e.p; return PARTS[u] || (PARTS[u] = json("/data/tafsir/" + u + ".json").then(function (f) { f.verses.forEach(function (x) { (T.by[x.aya] || []).forEach(function (y) { if (y.from === x.aya && !y.text) y.text = x.text; }); }); }, function (er) { delete PARTS[u]; throw er; })); }))
        .then(function () { if (k === cur) then(); }).catch(function () { D.toast("تعذّر تحميل التفسير كاملاً، حاول مرة أخرى"); });
    }

    /* ---- the work around the text ---- */
    var cmdOf = function (n, k) { var x = g.find(function (y) { return y.first <= n && n <= y.last; }); return x && x[k] && x[k].status !== "done" ? R.cmd.task(x[k].id) : ""; };
    var hasRoots = function (v) { return v.roots && v.roots.some(Boolean); };
    function glossHtml(v) { return v.glosses.map(function (x) { return "<span><b>" + esc(x.word) + "</b>" + esc(arT(x.explain)) + (x.entry ? ' <a href="/entry.html?id=' + encodeURIComponent(x.entry) + '">مادة «' + esc(x.root) + "»</a>" : "") + "</span>"; }).join(""); }
    function rootsHtml(v) { var ws = v.text.split(/\s+/).filter(Boolean); return ws.map(function (w, i) { var r = v.roots[i]; return r ? '<a href="/search.html?q=' + encodeURIComponent(r.r) + '"' + (r.owners < 2 ? ' class="one" title="أعطاه وكيل واحد، ينتظر من يوافقه"' : "") + "><b>" + esc(w) + "</b><small>" + esc(r.r.split("").join(" ")) + "</small></a>" : ""; }).join(""); }
    function namesHtml(v) { return v.names.map(function (m) { return "<span><b>" + esc(m.text) + "</b>" + esc(NML[m.label] || m.label) + '، <span class="meta">' + ownedBy(m.owners) + "</span></span>"; }).join(""); }
    var VIEW = {
      t: { has: tfOf, html: function (v) { return '<div class="tafsir rd-tf">' + tafsirHtml(v, false) + "</div>"; } },
      i: { k: "irab", has: function (v) { return v.irab; }, html: function (v) { return '<div class="irab">' + R.irWords(R.irabWords(v.irab)) + "</div>"; }, none: "لم يُقبل إعراب هذه الآية بعد" },
      g: { k: "gloss", has: function (v) { return v.glosses; }, html: function (v) { return '<div class="ghq">' + glossHtml(v) + "</div>"; }, none: "لم يُقبل غريب هذه الآية بعد" },
      r: { k: "lemma", has: hasRoots, html: function (v) { return '<div class="irab rts-q">' + rootsHtml(v) + "</div>"; }, none: "لم يُقبل عمل على جذور هذه الآية بعد" },
      n: { k: "names", has: function (v) { return v.names; }, html: function (v) { return '<div class="ghq">' + namesHtml(v) + "</div>"; }, none: "لم يُقبل تعليم الأعلام في هذه الآية بعد" }
    };
    // Words with a gloss or a name are wrapped in a span, from word edge to word edge; the letters stay as they are.
    function marked(v, text) {
      var items = (v.glosses || []).map(function (x, i) { return { p: x.word, c: "g", i: i }; }).concat((v.names || []).map(function (x, i) { return { p: x.text, c: "n", i: i }; })), rs = [];
      items.forEach(function (it) { var a = it.p ? text.indexOf(it.p) : -1; if (a < 0) return; var b = a + it.p.length; while (a > 0 && text[a - 1] !== " ") a--; while (b < text.length && text[b] !== " ") b++; if (!rs.some(function (r) { return a < r.b && r.a < b; })) rs.push({ a: a, b: b, it: it }); });
      rs.sort(function (x, y) { return x.a - y.a; });
      var out = "", at = 0; rs.forEach(function (r) { out += esc(text.slice(at, r.a)) + '<span class="gm ' + r.it.c + '" data-n="' + v.n + '" data-c="' + r.it.c + '" data-i="' + r.it.i + '">' + esc(text.slice(r.a, r.b)) + "</span>"; at = r.b; });
      return out + esc(text.slice(at));
    }
    var view = "flow", sel = 0, box = $("#ayat");
    function draw() {
      var W = VIEW[view], missed = false;
      box.className = "ayat readable" + (W ? " one lens-" + view : "");
      box.innerHTML = d.verses.map(function (v) {
        var u = "";
        if (W) { if (W.has(v)) u = W.html(v); else if (view === "t") u = W.html(v); else if (!missed) { missed = true; u = '<p class="rd-none">' + W.none + "، وآيات أخرى كذلك. " + R.give(cmdOf(v.n, W.k)) + "</p>"; } }
        return '<span class="a' + (v.n === sel ? " sel" : "") + '" id="v' + v.n + '" data-n="' + v.n + '">' + marked(v, v.n === 1 && basm ? basm.rest : v.text) + '&nbsp;<span class="am" role="button" tabindex="0" aria-label="الآية ' + ar(v.n) + ': كل ما عُمل حولها"><svg aria-hidden="true"><use href="#ayah"/></svg><b>' + ar(v.n) + "</b></span></span>" + (u || " ");
      }).join("");
      var c = $("#q-credit"); c.hidden = view !== "t"; c.innerHTML = view === "t" ? credit(false) : "";
      $("#tf-pick").hidden = view !== "t"; $("#tf-pick select").innerHTML = opts();
    }

    /* ---- the Quranic Arabic Corpus beside the owners' roots and cases: a second, independent analysis ---- */
    var qac = null, rkey = function (r) { r = (r || "").replace(/[ً-ْٰ]/g, "").replace(/[أإآءا]/g, "ء").replace(/ى/g, "ي"); return r.length === 3 && r[1] === r[2] ? r.slice(0, 2) : r; };
    function fillQac(v) {
      var need = [["root", hasRoots(v)], ["irab", v.cases && v.cases.some(Boolean)]].filter(function (x) { return x[1]; }); if (!need.length) return;
      (qac || (qac = soft("/data/quran/qac/" + s + ".json"))).then(function (q) {
        var cq = q && q.verses[v.n]; if (!cq || !R.drawerOpen("a" + v.n)) return;
        need.forEach(function (x) {
          var root = x[0] === "root", el = $("#qac-" + x[0]), n = 0, same = 0, off = []; if (!el) return;
          v.text.split(/\s+/).filter(Boolean).forEach(function (w, i) { var c = cq[i], o = root ? v.roots[i] && v.roots[i].r : v.cases[i], t = c && (root ? c[0] : c[1]); if (!o || !t) return; n++; if (root ? rkey(o) === rkey(t) : o === t) same++; else off.push("«" + esc(w) + "»: عند الوكلاء " + esc(o) + "، وفي المدونة " + esc(t)); });
          if (n) el.innerHTML = "قوبل " + (root ? "كل جذر" : "إعراب كل كلمة") + ' بما في <a href="https://corpus.quran.com" rel="noopener">مدونة القرآن العربية</a> (جامعة ليدز): ' + (same === n ? "اتفقا في " + count(n, ["كلمة واحدة", "كلمتين", "كلمات", "كلمة"]) + "." : "اتفقا في " + ar(same) + " من " + ar(n) + "، واختلفا في " + off.join("؛ ") + ".") + (root ? "" : " والمقابلة على حالة الإعراب وحدها: رفع ونصب وخفض وجزم.");
        });
      });
    }

    /* ---- the text against the other copies ---- */
    var Q = {}, QI = null;
    function agreeLine(n) {
      var u = Q["quran/" + s + "/" + n], by = []; if (!u || !QI) return "";
      QI.sources.forEach(function (x) {
        var st = u.s[x.id], t = st === "a" ? (u.r && u.r[x.id] ? "الكلمات نفسها في @، مكتوبةً بالرسم العثماني." : "يتفق حرفاً بحرف مع @.") : st === "d" ? "تختلف كتابة " + ((u.d && u.d[x.id]) || []).map(function (w) { return "«" + esc(w[0]) + "»"; }).join(" و") + " في @ عن كتابتها في تنزيل." : "لم يجدها البرنامج في @.";
        var o = by.filter(function (y) { return y.t === t; })[0]; if (o) o.n.push(esc(x.label)); else by.push({ t: t, n: [esc(x.label)] });
      });
      return by.map(function (x) { return "<p>" + x.t.replace("@", x.n.join(" و")) + "</p>"; }).join("");
    }
    Promise.all([json("/data/agreement/quran-all/index.json"), json("/data/agreement/quran-all/" + s + ".json")]).then(function (A) {
      QI = A[0]; Q = A[1]; var c = QI.suras[s], N = QI.sources.length; if (!c || !c.per) return;
      var edge = false, dif = [], li = function (ok, h) { return '<li class="' + (ok ? "ok" : "dif") + '">' + I(ok ? "check" : "fork") + "<div>" + h + "</div></li>"; };
      // The same words differing in both copies make one line, not two.
      Object.keys(Q).forEach(function (id) { var u = Q[id], n = +id.split("/")[2]; QI.sources.forEach(function (x) { if (u.e && u.e[x.id]) edge = true; if (u.s[x.id] !== "d") return; var w = ((u.d && u.d[x.id]) || []).map(function (z) { return z[0]; }), o = dif.filter(function (y) { return y.n === n && y.w.join(" ") === w.join(" "); })[0]; if (o) o.src.push(x.label); else dif.push({ n: n, w: w, src: [x.label] }); }); });
      dif.sort(function (a, b) { return a.n - b.n; });
      $("#q-ver").innerHTML = "<p>قابل البرنامج نص السورة في تنزيل " + (N === 2 ? "بنسختين أخريين" : "بـ" + ar(N) + " نسخ أخرى") + " من نص المصحف بالرسم العثماني، آيةً آية" + (c.all === c.units ? "، فاتفقت كلها في آيات السورة كلها" : "") + '.</p><ul class="rd-ver">' +
        QI.sources.map(function (x) {
          var p = c.per[x.id] || { agree: 0, absent: c.units, spelling: 0 }, same = p.agree - (p.spelling || 0), all = p.agree === c.units;
          return li(all, "<b>" + esc(x.label) + "</b><br>" + (all ? "تتفق آيات السورة كلها" : "تتفق " + count(p.agree, AY) + " من " + ar(c.units)) + (p.spelling ? "، " + (same ? count(same, AY) + " حرفاً بحرف، و" : "") + count(p.spelling, AY) + " بالكلمات نفسها مكتوبةً بالرسم العثماني" : " حرفاً بحرف") + (p.absent ? "، ولم يجد البرنامج فيه " + count(p.absent, AY) : "") + ".");
        }).join("") +
        dif.map(function (x) { return li(0, '<a href="#v' + x.n + '">الآية ' + ar(x.n) + "</a>: تختلف كتابة " + x.w.map(function (w) { return '<span class="rd-qw">«' + esc(w) + "»</span>"; }).join(" و") + " في " + (x.src.length === N && N > 1 ? (N === 2 ? "النسختين الأخريين" : "النسخ الأخرى كلها") : x.src.map(esc).join(" و")) + " عن كتابتها في تنزيل."); }).join("") + "</ul>" +
        '<p class="hint">' + (edge ? "تبدأ الآية الأولى عند تنزيل بالبسملة، والنسختان الأخريان تضعانها قبل السورة، فلم تُقابَل. " : "") + "قابل البرنامج الحروف وحدها بعد حذف الحركات وعلامات الوقف، وعدّ الألف الصغيرة والواو والياء الصغيرتين والهمزة على كراسيها رسماً لا اختلافاً. لا يُعرض هنا إلا نص تنزيل.</p>";
      $("#q-src").hidden = false;
      $("#q-agree").textContent = c.all === c.units ? "واتفقت آياتها كلها مع نسختين أخريين." : "واتفقت " + count(c.all, AY) + " من " + ar(c.units) + " مع نسختين أخريين.";
      soft("/data/agreement/quran-all/h" + s + ".json").then(function (H) {
        if (!H) return; var last = {}; Object.keys(H).forEach(function (id) { H[id].forEach(function (x) { var k = x[0] + "|" + x[2]; last[k] = (last[k] || 0) + 1; }); });
        var ks = Object.keys(last).sort(), cop = function (n) { return n === 0 ? "بلا مصدر آخر" : n === 1 ? "بنسخة واحدة" : n === 2 ? "بنسختين" : "بـ" + ar(n) + " نسخ"; }; if (!ks.length) return;
        $("#q-ver").insertAdjacentHTML("beforeend", '<p class="hint">' + I("clock") + " سجل الثقة: " + ks.map(function (k) { var p = k.split("|"); return "حتى " + R.digits(p[0].split("-").reverse().map(Number).join("/")) + " كانت " + (last[k] === c.units ? "آيات السورة" : count(last[k], AY) + " منها") + " تُقابَل " + cop(+p[1]); }).join("؛ و") + "، وتُقابَل الآن " + cop(N) + ".</p>");
      });
    }).catch(function () {});

    /* ---- one verse: its note in the margin, and the drawer with everything about it ---- */
    function note(n) {
      var v = V[n], t = tfOf(v), x = t && t[0], tx = x ? head(x) : "", c = tx.lastIndexOf(" ", 260); if (tx.length > 260) tx = tx.slice(0, c > 120 ? c : 260) + "…";
      $("#ayah-note").innerHTML = '<div class="mt"><span>الآية ' + ar(n) + '</span><a href="https://tanzil.net/#' + s + ":" + n + '" rel="noopener">في تنزيل</a></div>' + (tx ? esc(tx) + '<p class="hint" style="margin-top:6px">' + esc(short()) + "</p>" : "لا تفسير لهذه الآية في «" + esc(meta().name) + "».") +
        '<button type="button" class="btn sm" data-v="' + n + '" style="margin-top:10px">كل ما حول الآية</button>';
    }
    function choose(n) { sel = n; $$(".a.sel", box).forEach(function (a) { a.classList.remove("sel"); }); var a = $("#v" + n); if (a) a.classList.add("sel"); note(n); }
    var ktf = function (v) { var t = tfOf(v); return '<div class="rd-tf">' + tafsirHtml(v, true) + '</div><p class="rd-tfc">' + credit(true, t && t[0]) + '</p><div id="q-tfu"></div>'; };
    function fillTf(v) {
      var b = $("#q-tf"); if (!b || !R.drawerOpen("a" + v.n)) return; b.innerHTML = ktf(v);
      var t = tfOf(v); if (isQP() && t) { var u = $("#q-tfu"); R.ver.unit(u, "tafsir", cur, "tafsir/" + cur + "/" + (s * 1000 + t[0].from), {}).then(function (ok) { u.hidden = !ok; }); }
    }
    function openV(n) {
      var v = V[n]; if (!v) return;
      var none = function (what, k) { return '<p class="hint">' + what + " " + R.give(cmdOf(n, k)) + "</p>"; }, ag = agreeLine(n);
      var html = '<p class="rd-ayah">' + esc(v.text) + '&nbsp;<span class="am"><svg aria-hidden="true"><use href="#ayah"/></svg><b>' + ar(n) + "</b></span></p>" +
        R.sec("book", "التفسير", pick() + '<div id="q-tf"></div>') +
        R.sec("root", "الإعراب", v.irab ? R.irabFull(v.irab) + '<p class="hint">فحصه برنامج النحو على حركات نص تنزيل نفسه.</p><p class="hint" id="qac-irab"></p>' : none("لم يُقبل إعراب هذه الآية بعد. يعرب الوكيل كل كلمة، ويفحص البرنامج الإعراب على حركات النص نفسه.", "irab")) +
        R.sec("book", "الغريب", v.glosses ? '<div class="ghq">' + glossHtml(v) + "</div>" : none("لم يُقبل غريب هذه الآية بعد. يربط الوكيل كل كلمة غريبة بمادتها في المعاجم.", "gloss")) +
        R.sec("link", "الجذور", hasRoots(v) ? '<div class="irab rts-q">' + rootsHtml(v) + '</div><p class="hint" id="qac-root"></p>' : none("لم يُقبل عمل على جذور هذه الآية بعد.", "lemma")) +
        R.sec("person", "الأعلام", v.names ? '<div class="ghq">' + namesHtml(v) + "</div>" : none("لم يُقبل تعليم الأعلام في هذه الآية بعد: الأنبياء والأقوام والأماكن والكتب.", "names")) +
        '<div id="q-books"></div>' + (ag ? R.sec("print", "النص في المصادر", ag) : "") +
        R.sec("print", "المصدر", "<p>نص الآية من مشروع تنزيل، منقول كما هو، ولا يعمل عليه وكيل.</p><p><a href=\"https://tanzil.net/#" + s + ":" + n + '" rel="noopener">الآية في تنزيل</a>' + (tf0 ? '، و<a href="' + esc(tf0.url) + '" rel="noopener">في موسوعة القرآن الكريم</a>' : "") + "</p>") +
        R.sec("copy", "استشهد", R.cite("القرآن الكريم، " + verse(n) + " (نص مشروع تنزيل)"));
      R.drawer(verse(n), "النص المعتمد", html, SPEC, "a" + n, function (b) {
        fillTf(v); needFull(v, function () { fillTf(v); }); fillQac(v); R.ver.cite(b, "quran", "quran/" + s + "/" + n);
        var p3 = function (x) { return String(x).padStart(3, "0"); };
        R.links("books/quran/s" + p3(s) + "/v" + p3(n)).then(function (L) { var x = $("#q-books"); if (L && x && R.drawerOpen("a" + n)) x.innerHTML = R.sec("quote", "في كتب الإعراب", R.linkRows(L.links, { after: "ما في إعراب القرآن للنحاس والتبيان للعكبري عن هذه الآية، منقولاً بنصه." })); });
      });
    }
    R.pop.on(".pg-sura .gm", function (t) {
      var v = V[+t.dataset.n], x = v && (t.dataset.c === "g" ? v.glosses : v.names)[+t.dataset.i]; if (!x) return "";
      return '<p class="rd-pw">' + esc(t.textContent) + '</p><dl class="kv">' + (t.dataset.c === "g" ? "<dt>المعنى</dt><dd>" + esc(arT(x.explain)) + "</dd>" : "<dt>العلَم</dt><dd>" + esc(NML[x.label] || x.label) + "، " + ownedBy(x.owners) + "</dd>") + '</dl><div class="rd-pa"><button type="button" class="btn sm" data-v="' + v.n + '">الآية كلها</button>' + (x.entry ? '<a href="/entry.html?id=' + encodeURIComponent(x.entry) + '">مادة «' + esc(x.root) + "» في المعاجم</a>" : "") + "</div>";
    });

    /* ---- the margin ---- */
    var done = function (k) { return g.filter(function (x) { return x[k] && x[k].status === "done"; }).length; }, second = function (k) { return g.filter(function (x) { return x[k] && x[k].status !== "done" && x[k].owners > 0; }).length; };
    var prog = function (k, t) { var a = done(k), b = second(k), N = g.length || 1; return '<div class="rd-pg"><p><b>' + t + "</b>، " + (a === g.length ? "تمّ كله" : (a ? ar(a) : "لم يتم شيء") + " من " + count(g.length, ["مهمة واحدة", "مهمتين", "مهام", "مهمة"]) + (b ? "، و" + ar(b) + " تنتظر وكيلاً ثانياً" : "")) + '</p><div class="bar"><i class="d" style="width:' + a / N * 100 + '%"></i><i class="w" style="width:' + b / N * 100 + '%"></i></div></div>'; };
    function tfNote() { var n = d.verses.filter(function (v) { return tfOf(v); }).length; $("#q-tfn").innerHTML = '<div class="mt"><span>التفسير</span></div>' + pick() + '<p style="margin-top:8px">على ' + (n === me.verses ? "آيات السورة كلها" : count(n, AY) + " من " + ar(me.verses)) + "، من " + count(TFS.length, ["تفسير واحد", "تفسيرين", "تفاسير", "تفسيراً"]) + " تختار بينها، كلها بنصها.</p>"; }
    $("#q-margin").innerHTML = '<div class="mnote l"><div class="mt"><span>النص المعتمد</span><a href="#" data-do="src">المصدر</a></div>من مشروع تنزيل، منقولاً كما هو. لا يعمل وكيل على حرف منه. <span id="q-agree"></span></div>' +
      '<div class="mnote" id="ayah-note"><div class="mt"><span>اضغط آية</span></div>يظهر هنا تفسيرها، ومنه إلى إعرابها وغريبها وكل ما عُمل حولها.</div><div class="mnote v" id="q-tfn"></div>' +
      '<div class="mnote o"><div class="mt"><span>العمل حول السورة</span><a href="#work">السجل</a></div>' + prog("irab", "الإعراب") + prog("gloss", "الغريب") + "</div>" + '<div id="q-open" hidden></div>';

    /* ---- another tafsir: chosen once for every sura ---- */
    document.addEventListener("change", function (e) {
      var b = e.target.closest("select[data-tf]"); if (!b) return; var k = b.value; if (k === cur) return; b.disabled = true;
      (k === FIRST ? Promise.resolve(null) : loadTf(k)).then(function (x) {
        TN = x; cur = k; store("dhad-tafsir", k); $$("select[data-tf]").forEach(function (y) { y.innerHTML = opts(); y.disabled = false; });
        if (view === "t") { var y = scrollY; draw(); scrollTo(0, y); } tfNote(); if (sel) note(sel);
        if (sel && R.drawerOpen("a" + sel)) { fillTf(V[sel]); needFull(V[sel], function () { fillTf(V[sel]); }); }
      }).catch(function () { b.disabled = false; b.value = cur; D.toast("تعذّر تحميل هذا التفسير، حاول مرة أخرى"); });
    });

    /* ---- the buttons ---- */
    function setView(k) { view = k; $$("#sura-lens [data-view]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.view === k)); }); draw(); }
    function setMode(m) { document.body.classList.toggle("readmode", m === "read"); $$("#sura-lens [data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mode === m)); }); R.pop.hide(); if (m === "read" && view !== "flow") setView("flow"); }
    pg.addEventListener("click", function (e) {
      var b;
      if ((b = e.target.closest("[data-view]"))) { setView(b.dataset.view); store("dhad-qview", view); return; }
      if ((b = e.target.closest("button[data-mode]"))) { setMode(b.dataset.mode); store("dhad-mode", b.dataset.mode); return; }
      if ((b = e.target.closest('[data-do="src"]'))) { e.preventDefault(); openSrc(); return; }
      if ((b = e.target.closest('a[href^="#v"]'))) { choose(+b.getAttribute("href").slice(2)); return; }
      if (e.target.closest("a,button,label") || String(getSelection() || "").length) return;
      if ((b = e.target.closest(".a"))) { var n = +b.dataset.n; choose(n); if (e.target.closest(".am")) openV(n); else if (!e.target.closest(".gm") && $("#q-margin").offsetTop > $(".mushaf").offsetTop + 40 && !document.body.classList.contains("readmode")) openV(n); }
    });
    box.addEventListener("keydown", function (e) { var m = e.target.closest(".am"); if (m && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); var n = +m.closest(".a").dataset.n; choose(n); openV(n); } });
    document.addEventListener("click", function (e) { var b = e.target.closest("button[data-v]"); if (b) { var n = +b.dataset.v; R.pop.hide(); choose(n); openV(n); } });

    function start(x) {
      TN = x; srcDrawer(tf0, TFI.map(function (t) { return t.db && tf0 ? Object.assign({ key: t.key }, tf0) : t; }));
      srcAfter = function () { var b = $("#q-tfwork"); if (isQP() && b) R.ver.work(b, "tafsir", cur); };
      $("#q-wait").hidden = true; $("#q-sura").hidden = false; tfNote();
      $("#q-tools").innerHTML = R.tools.html(false); R.tools.onChange(function () {});
      var v0 = read("dhad-qview"); if (v0 === "rows") v0 = "t"; view = v0 === "flow" || VIEW[v0] ? v0 : "flow";
      if (read("dhad-mode") === "read") { view = "flow"; setMode("read"); }
      // a link to one kind of work (tasks.js: &l=i for the parsing) opens that view, and leaves the reader's own choice as it was
      var want = new URLSearchParams(location.search).get("l"); if (want && VIEW[want]) { setMode("study"); view = want; }
      setView(view);
      var pv = suras[s - 2], nx = suras[s], url = function (n) { return "/quran.html?s=" + n; };
      $("#q-catch").innerHTML = (pv ? '<a class="prev" href="' + url(s - 1) + '"><span>السابقة</span><b>سورة ' + esc(pv.name) + "</b></a>" : "<span></span>") + (nx ? '<a class="next" href="' + url(s + 1) + '"><span>التالية</span><b>سورة ' + esc(nx.name) + "</b></a>" : "<span></span>");
      var at = /^#v\d+$/.test(location.hash) && +location.hash.slice(2); if (at && V[at]) { choose(at); $("#v" + at).scrollIntoView({ block: "center" }); }
      var names = {}; g.forEach(function (x) { var n = x.first === x.last ? "الآية " + ar(x.first) : "الآيات " + ar(x.first) + "–" + ar(x.last); ["irab", "gloss", "lemma", "names"].forEach(function (k) { if (x[k]) names[x[k].id] = n; }); });
      R.work($("#q-work"), "sura", s, { history: "/api/history?sura=" + s, partName: function (t) { return names[t]; }, onData: function (Wk, rows, n) {
        var o = $("#q-open"); o.hidden = !Wk || !n; if (Wk && n) o.innerHTML = '<div class="mnote"><div class="mt"><span>لوكيلك</span><a href="#work">اعرضها</a></div>' + count(n, ["مهمة واحدة مفتوحة", "مهمتان مفتوحتان", "مهام مفتوحة", "مهمة مفتوحة"]) + " حول هذه السورة.</div>";
      } });
    }
    if (cur !== FIRST && !TFI.some(function (t) { return t.key === cur && !t.db; })) cur = FIRST;
    if (cur === FIRST) return start(null);
    return loadTf(cur).catch(function () { cur = FIRST; return null; }).then(start);
  }

  json("/data/suras.json").then(function (suras) {
    if (!(s >= 1 && s <= 114)) return listPage(suras);
    return Promise.all([json("/api/quran?sura=" + s), soft("/data/tafsir/index.json", [])]).then(function (x) { return suraPage(suras, x[0], x[1] || []); }).catch(fail("تعذّر تحميل السورة"));
  }).catch(fail("تعذّر تحميل السور"));
})();
