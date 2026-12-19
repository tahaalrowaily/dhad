/* ضاد — poem.html: one poem as a page of a diwan (prototype screen s-poem), with its حاشية beside it.
   The text and everything said of it come from /api/poem/<id>; a word opens its card, a verse's number its drawer. */
(function () {
  "use strict";
  var D = window.D, R = window.R, $ = D.$, $$ = D.$$, esc = D.esc, ar = R.ar, count = R.count, arT = R.arText, I = R.icon;
  var pg = $("#pg"), id = D.qs("id");
  var wait = function (html) { var w = $("#p-wait"); w.hidden = false; w.innerHTML = html; $("#p-all").hidden = true; };
  if (!id) { wait('لم تُحدَّد قصيدة. <a href="/library.html?k=diwan">الدواوين</a>.'); return; }

  var abyat = function (n) { return count(n, ["بيت واحد", "بيتان", "أبيات", "بيتاً"]); };
  var NM = { person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم من أيام العرب" };
  var RH = { simile: "تشبيه", metaphor: "استعارة", metonymy: "كناية", antithesis: "طباق", contrast: "مقابلة", wordplay: "جناس" };
  var owners = function (n) { return n === 1 ? "علّمه وكيل واحد" : n === 2 ? "علّمه وكيلان" : "علّمه " + count(n, ["", "", "وكلاء", "وكيلاً"]); };
  var ws = function (s) { return String(s || "").split(/\s+/).filter(Boolean); };
  var fold = function (w) { return String(w || "").replace(/[ًٌٍَُِّْٰـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/[^ء-ي]/g, ""); };

  // Long (L) and short (S) syllables of each foot, for the drawn beats. A foot not in this list shows its name only.
  var FEET = { "فعولن": "SLL", "فعول": "SLS", "فعولُ": "SLS", "فعو": "SL", "مفاعيلن": "SLLL", "مفاعيلُ": "SLLS", "مفاعيل": "SLLS", "مفاعلن": "SLSL", "مفاعي": "SLL",
    "فاعلن": "LSL", "فعِلن": "SSL", "فعلن": "SSL", "فعْلن": "LL", "فعْ": "L", "فع": "L", "فعل": "SL", "مستفعلن": "LLSL", "مستعلن": "LSSL", "متفعلن": "SLSL", "مفتعلن": "LSSL", "مفعولن": "LLL",
    "متفاعلن": "SSLSL", "متْفاعلن": "LLSL", "مستفعلان": "LLSLL", "مفاعلتن": "SLSSL", "مفاعلْتن": "SLLL", "فاعلاتن": "LSLL", "فعلاتن": "SSLL", "فاعلاتُ": "LSLS", "فاعلات": "LSLS",
    "مفعولات": "LLLS", "مفعولاتُ": "LLLS", "فاعلاتان": "LSLLL", "فاعلان": "LSLL", "فعولان": "SLLL", "مفاعلان": "SLSLL", "فعلاتُ": "SSLS", "مستفعلْ": "LLL", "فاعلْ": "LL", "فعولْ": "SLL", "متفاعلْ": "SSLL" };
  var feetData = function (s) { return ws(s).map(function (f) { var k = f.replace(/[ًٌٍَّ]/g, ""); return { n: f, p: FEET[k] || FEET[k.replace(/[ُِْ]/g, "")] || "" }; }); };
  var beatsOk = function (l) { var f = feetData(l.sadr_feet).concat(feetData(l.ajuz_feet)); return f.length && f.every(function (x) { return x.p; }); };
  var pros = function (p) { return p.split("").map(function (c) { return c === "L" ? "/٥" : "/"; }).join(""); };

  function render(d, cat, allSrc) {
    var LY = d.layers || {}, work = (cat.works || []).find(function (w) { return w.id === d.collection; }) || {};
    var poet = d.poem && d.poem.poet || work.author || "", coll = work.title || (poet ? "ديوان " + poet : "ديوان");
    var pm = /^(.*\/p)(\d+)$/.exec(d.id), num = pm ? Number(pm[2]) : null, base = d.id.replace(/^meter\//, "");
    var first = d.lines[0] ? d.lines[0].sadr : "", N = d.lines.length;
    var byN = {}; d.lines.forEach(function (l) { byN[l.n] = l; });
    document.title = first + (poet ? "، " + poet : "") + " | ضاد";
    var cite = poet + "، " + coll + (num ? "، القصيدة " + ar(num) : "") + ". عن ضاد، dhadproject.org";
    var citeV = function (n) { return cite.replace(". عن ضاد", "، البيت " + ar(n) + ". عن ضاد"); };
    var nsrc = Math.max(1, work.src || 1), checked = d.lines.filter(function (l) { return l.checked; }).length, cb = d.checked_by || [], ag = cb.length;
    var sub = !checked ? "لم يُشكَّل بيت منها بعد" : checked === N ? (N === 1 ? "البيت مشكول ومتحقَّق منه" : "أبياتها كلها مشكولة ومتحقَّق منها") : abyat(checked) + " من " + ar(N) + " مشكولة، والباقي ينتظر";
    var vst = function (l) { return !l.checked ? "w" : (l.readings || l.unscannable) ? "o" : nsrc > 1 ? "v" : "r"; };
    // the seal: sources found, agreeing, agents needed (two), agents agreed, status
    var spec = function (st) { return st === "w" ? nsrc + "," + nsrc + ",2,0,w" : nsrc + "," + nsrc + "," + Math.max(2, ag) + "," + ag + "," + st; };
    var pst = !checked ? "w" : nsrc > 1 ? "v" : "r";
    var STN = { v: "موثّق", o: "تختلف المصادر", r: "مصدر واحد", w: "لم يُفحص بعد" };
    var meter = d.meter_ar || (d.poem && d.poem.source_meter_hint) || "", rh = d.rhyme_detail;
    var open1 = function (x) { return x ? ((x.open && x.open.length ? x.open : x.tasks) || [])[0] : null; };
    var cmdOf = function (layer) { var t = open1(LY[layer]); return t ? R.cmd.task(t) : ""; };
    var LN = { meter: "meter", irab: "irab", gloss: "gloss", root: "lemma", names: "names", rh: "rhetoric" };
    var marksOf = function (K) { var M = K === "rhetoric" ? RH : NM, out = []; d.lines.forEach(function (l) { (l.marks || []).forEach(function (m) { if (m.layer === K && M[m.label]) out.push({ l: l, m: m, t: M[m.label] }); }); }); return out; };
    var span = function (l, m) { return ws(l[m.half]).slice(m.from, m.to + 1).join(" "); };

    /* ---- the head ---- */
    pg.dataset.cite = cite;
    var collHref = d.collection ? "/browse.html?c=" + encodeURIComponent(d.collection) : "/library.html?k=diwan";
    $("#p-path").innerHTML = '<a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><a href="/browse.html">الدواوين</a><i>/</i><a href="' + collHref + '">' + esc(coll) + "</a>" + (num ? "<i>/</i><span>القصيدة " + ar(num) + "</span>" : "");
    $("#p-h1").textContent = d.lines[0] ? d.lines[0].sadr_v || first : "";
    $("#p-by").innerHTML = (poet ? esc(poet) + "، " : "") + '<a href="' + collHref + '">' + esc(coll) + "</a>";
    $("#tags").innerHTML = '<span class="tag">' + (meter ? esc(meter) + (d.meter_ar ? "" : "، بحسب الطبعة") : "البحر لم يُحدَّد بعد") + "</span>" +
      (rh && (rh.name || rh.rawi) ? '<span class="tag">' + esc(rh.name || "روي " + rh.rawi) + "</span>" : d.rhyme ? '<span class="tag">على ' + esc(d.rhyme) + "</span>" : "") +
      '<span class="tag">' + abyat(N) + "</span>" +
      (LY.purpose && LY.purpose.labels || []).map(function (x) { return '<span class="tag' + (x.owners < 3 ? "" : " v") + '" title="' + esc(owners(x.owners)) + '">الغرض: ' + esc(x.label) + "</span>"; }).join("") +
      '<span class="tag' + (checked === N ? " v" : checked ? " o" : "") + '"><span class="dot"></span>' + esc(sub) + "</span>";
    $("#p-seal").outerHTML = D.seal(spec(pst), 86, true, ' id="p-seal" data-rd="poem"');
    $("#p-rh1").textContent = coll; $("#p-rh2").textContent = (num ? "القصيدة " + ar(num) + "، " : "") + abyat(N);

    /* ---- one hemistich, word by word: each word a target, and the marks agents put on runs of words ---- */
    var rep = {}; // per verse: root → colour number, for the roots that repeat in the verse
    d.lines.forEach(function (l) { var c = {}, k = 0, o = {}; ["sadr", "ajuz"].forEach(function (h) { ((l.roots || {})[h] || []).forEach(function (r) { if (r && r.r) c[r.r] = (c[r.r] || 0) + 1; }); }); Object.keys(c).forEach(function (r) { if (c[r] > 1) o[r] = Math.min(++k, 3); }); rep[l.n] = o; });
    function half(l, h, lens) {
      var p = ws(l[h]), vt = l[h + "_v"], vs = vt ? ws(vt) : null, use = vs && vs.length === p.length ? vs : null;
      if (vt && !use) return esc(vt);
      var ms = (l.marks || []).filter(function (m) { return m.half === h && (m.layer === "names" ? NM : RH)[m.label]; });
      var gl = (l.glosses || []).map(function (g) { return fold(g.word); });
      var tok = []; // words and the spaces between them, each with the marks it lies in
      p.forEach(function (w, i) {
        var inn = ms.filter(function (m) { return m.from <= i && i <= m.to; });
        if (i) tok.push({ h: " ", m: inn.filter(function (m) { return m.from < i; }) });
        var r = (l.roots && l.roots[h] || [])[i], f = fold(w), g = gl.some(function (x) { return x === f || (f.length > 2 && x.indexOf(f) >= 0); });
        tok.push({ m: inn, h: '<span class="w' + (g ? " g" : "") + (r && r.r && rep[l.n][r.r] ? " rp" + rep[l.n][r.r] : "") + (r && r.r && r.owners < 2 ? " one" : "") + '" data-l="' + l.n + '" data-h="' + h + '" data-i="' + i + '"' + (lens === "root" && r && r.r ? ' data-root="' + esc(r.r.split("").join(" ")) + '"' : "") + ">" + esc(use ? use[i] : w) + "</span>" });
      });
      var out = "", i = 0;
      while (i < tok.length) {
        var j = i, s = ""; while (j < tok.length && tok[j].m.length === tok[i].m.length && tok[j].m.every(function (m, k) { return m === tok[i].m[k]; })) s += tok[j++].h;
        tok[i].m.forEach(function (m) { s = '<span class="mk ' + (m.layer === "names" ? "nm" : "rh") + (m.owners < 3 ? " p" : "") + '">' + s + "</span>"; });
        out += s; i = j;
      }
      return out;
    }

    /* ---- what the chosen lens shows under a verse; the first verse without it says so, with the task ---- */
    var missed = false;
    function todo(what, lens, word) {
      if (missed) return ""; missed = true;
      return '<p class="gl"><span class="meta">' + what + "، و" + (word || "أبيات أخرى كذلك") + ".</span> " + R.give(cmdOf(LN[lens])) + "</p>";
    }
    function feetHtml(l) { return '<div class="feet">' + ["sadr", "ajuz"].map(function (h) { return '<div class="f">' + feetData(l[h + "_feet"]).map(function (f) { return "<span>" + (f.p ? '<i class="rd-pros" aria-hidden="true">' + pros(f.p) + "</i>" : "") + esc(f.n) + "</span>"; }).join("") + "</div>"; }).join("") + "</div>"; }
    function irabHtml(l) {
      // one string a word, sadr first: the two halves are parted where the counts allow it
      var a = ws(l.sadr).length, t = a + ws(l.ajuz).length, A = l.irab, two = A.length === t;
      return (two ? [A.slice(0, a), A.slice(a)] : [A]).map(function (x) { return '<div class="ir">' + R.irWords(R.irabWords(x)) + "</div>"; }).join("");
    }
    function glossHtml(l) { return l.glosses.map(function (g) { return "<b>" + esc(g.word) + "</b>: " + esc(arT(g.explain)) + (g.entry ? ' <a href="/entry.html?id=' + encodeURIComponent(g.entry) + '">مادة «' + esc(g.root) + "»</a>" : g.root ? " «" + esc(g.root) + "»" : ""); }).join("؛ "); }
    var hasRoots = function (l) { return l.roots && ["sadr", "ajuz"].some(function (h) { return (l.roots[h] || []).some(function (r) { return r && r.r; }); }); };
    function under(l, lens) {
      if (lens === "meter") return l.sadr_feet || l.ajuz_feet ? feetHtml(l) : todo("لم يُقطَّع هذا البيت بعد", lens);
      if (lens === "irab") return l.irab && l.irab.length ? irabHtml(l) : todo("لم يُعرب هذا البيت بعد", lens);
      if (lens === "gloss") return l.glosses && l.glosses.length ? '<p class="gl">' + glossHtml(l) + "</p>" : (LY.gloss || {}).n ? '<p class="gl"><span class="meta">لا غريب في هذا البيت</span></p>' : todo("لم يُعمل على غريب هذا البيت بعد", lens);
      if (lens === "root") {
        if (!hasRoots(l)) return todo("لم تُستخرج جذور هذا البيت بعد", lens);
        var rs = Object.keys(rep[l.n]);
        return !rs.length ? "" : '<p class="gl rts">' + ("يتكرر في البيت: " + rs.map(function (r) { return '<a href="/search.html?q=' + encodeURIComponent(r) + '"><b class="rp' + rep[l.n][r] + '">' + esc(r.split("").join(" ")) + "</b></a>"; }).join("، ")) + "</p>";
      }
      return "";
    }
    function whys(l) {
      return (l.unscannable && !l.readings ? '<p class="rd-why o">لم يستقم وزنه كما ورد في الطبعة، ولعل فيه خطأً مطبعياً. <a href="https://github.com/tahaalrowaily/dhad/issues?q=' + encodeURIComponent('is:issue label:text "' + d.id + '"') + '" rel="noopener">المسألة على GitHub</a>' + (arT(l.reason) ? " <span>" + esc(arT(l.reason)) + "</span>" : "") + "</p>" : "") +
        (l.readings || []).map(function (x) { return '<p class="rd-why">في الطبعة «' + esc(x.edition || "") + "»، والقراءة المعتمدة «" + esc(x.ajuz || x.sadr || "") + "»" + (l.read ? "، وعليها التشكيل" : "، ولم يُشكَّل عليها بعد") + "." + (arT(x.why) ? " <span>" + esc(arT(x.why)) + "</span>" : "") + "</p>"; }).join("") +
        (l.mudawwar ? '<p class="rd-why">بيت مدوَّر: تمتد كلمة من الشطر الأول إلى الثاني، فوُزن البيت كله.</p>' : "");
    }
    var lens = "none", sel = 0, box = $("#abyat"), sheet = $("#poem-sheet");
    function draw() {
      missed = false;
      sheet.className = "sheet lens-" + lens + (lens !== "none" ? " lens-on" : "");
      var last = null;
      box.innerHTML = d.lines.map(function (l) {
        var brk = last !== null && last !== !!l.checked ? '<p class="rd-brk">' + (l.checked ? "الأبيات التالية مشكولة ومتحقَّق منها" : "الأبيات التالية لم تُشكَّل بعد") + "</p>" : ""; last = !!l.checked;
        var st = vst(l), u = lens === "none" ? "" : under(l, lens);
        return brk + '<div class="bayt' + (st === "o" ? " flag" : st === "w" && checked ? " pend" : "") + (l.n === sel ? " sel" : "") + '" id="b' + l.n + '" data-n="' + l.n + '"><button type="button" class="bn" data-v="' + l.n + '" aria-label="البيت ' + ar(l.n) + "، " + STN[st] + ': كل ما عُمل عليه" title="' + STN[st] + '، اضغط لترى كل ما عُمل عليه">' + ar(l.n) + "</button>" +
          '<div class="hs"><span>' + half(l, "sadr", lens) + '</span><i class="sr"> ... </i><span>' + half(l, "ajuz", lens) + "</span></div>" +
          (u ? '<div class="under">' + u + "</div>" : "") + whys(l) + "</div>";
      }).join("");
      R.tools.strip(box); R.kashida(box);
    }

    /* ---- the margin: who checked it, the meter of the verse picked, the marks, the books ---- */
    var firstB = d.lines.find(beatsOk), nms = marksOf("names"), rhs = marksOf("rhetoric");
    $("#n-names").textContent = nms.length ? ar(nms.length) : ""; $("#n-rh").textContent = rhs.length ? ar(rhs.length) : "";
    var note = function (cls, t, link, html, extra) { return '<div class="mnote' + (cls ? " " + cls : "") + '"' + (extra || "") + '><div class="mt"><span>' + t + "</span>" + (link || "") + "</div>" + html + "</div>"; };
    var markNote = function (list, K, cls, show, t, none) {
      return note(cls, t, "", list.length ? list.slice(0, 12).map(function (x) { return "<b>" + esc(span(x.l, x.m)) + '</b>، <a href="#b' + x.l.n + '">البيت ' + ar(x.l.n) + "</a>: " + esc(x.t) + (x.m.owners < 3 ? "، " + owners(x.m.owners) : ""); }).join("<br>") + (list.length > 12 ? "<br>و" + count(list.length - 12, ["موضع آخر", "موضعان آخران", "مواضع أخرى", "موضعاً آخر"]) + " في الأبيات." : "") +
        '<p class="hint" style="margin-top:6px">اضغط الكلمة المعلَّمة لترى من علّمها. ' + (K === "rhetoric" ? "والخط المتقطع ينتظر أن يؤكده غيرهم." : "") + "</p>" : (LY[K] || {}).n ? none : "لم يعمل وكيل على هذا في القصيدة بعد. " + R.give(cmdOf(K)), ' data-show="' + show + '"');
    };
    var DF = { same: "بلفظ الديوان", order: "بترتيب آخر", spelling: "بخلاف في الرسم", dots: "بتصحيف", letters: "بتحريف حرف", word: "بكلمة أخرى", missing: "بسقط كلمة", added: "بزيادة كلمة" };
    var W = d.witnesses || [], Q = d.quoted_in || [], wk = "";
    if (W.length) wk = R.regList("شواهد القصيدة ومن قالها", count(W.length, ["موضع واحد في كتب الأدب", "موضعان في كتب الأدب", "مواضع في كتب الأدب", "موضعاً في كتب الأدب"]), '<div class="rd-lks">' + W.map(function (w) {
      return '<div class="rd-lk"><p class="rd-lk-h"><b><a href="/part.html?id=' + encodeURIComponent(w.part) + '">' + esc(w.book || "كتاب") + "</a></b><span>، البيت " + ar(w.line) + ((w.diff || []).length ? "، " + w.diff.map(function (k) { return esc(DF[k] || k); }).join(" و") : "") + '</span></p><blockquote class="rd-q">' + esc(R.clean(w.quote)) + '</blockquote><p class="meta">' +
        (w.poet === "other" ? "ينسبه الكتاب إلى <b>" + esc(w.said) + "</b>" : w.poet === "same" ? "ينسبه إلى " + esc(w.said) : "لا يسمّي الكتاب قائله") + "، " + R.owned(w.owners) + ".</p></div>";
    }).join("") + "</div>");
    var wBooks = {}, wOther = 0; W.forEach(function (w) { wBooks[w.book || "كتاب"] = 1; if (w.poet === "other") wOther++; });
    var issue = "https://github.com/tahaalrowaily/dhad/issues/new?title=" + encodeURIComponent("خطأ في " + d.id) + "&body=" + encodeURIComponent("الصفحة: " + location.href + "\n\nما الخطأ، وما الدليل عليه (مصدر آخر، صورة صفحة، قاعدة):\n");
    $("#p-margin").innerHTML =
      note("l", checked ? "عمل عليها" : "لم تُفحص بعد", '<a href="#" data-do="guide">الدليل</a>', checked ? cb.slice(0, 3).map(function (c) { return '<b><a href="/community.html?u=' + encodeURIComponent(c.owner) + '"><bdi dir="ltr">@' + esc(c.owner) + "</bdi></a></b> شكّل ووزن، وقبله البرنامج " + D.ago(c.at); }).join("<br>") + (cb.length > 3 ? "<br>و" + count(cb.length - 3, ["وكيل آخر", "وكيلان آخران", "وكلاء آخرون", "وكيلاً آخر"]) : "") + "." : "الأبيات كما في مصدرها. حين يشكّلها وكيل ويقبلها برنامج العروض يمتلئ الختم. " + R.give(cmdOf("meter"))) +
      (firstB ? note("", '<span id="b-lab"></span>', '<button type="button" class="rd-play" data-do="play" aria-label="أرني إيقاع الوزن">' + I("play") + "</button>", '<div class="rd-beats" id="b-poem"></div><p class="hint">طويل <i class="rd-k L"></i>، قصير <i class="rd-k S"></i>. اضغط بيتاً ليظهر وزنه.</p>') : "") +
      markNote(nms, "names", "v", "names", "الأعلام", "لم يُعلَّم في القصيدة علم.") +
      markNote(rhs, "rhetoric", "o", "rh", "البلاغة", "لم يُعلَّم في القصيدة شيء من البلاغة.") +
      (W.length ? note("", "شواهده ومن قاله", '<a href="#" data-rd-links="' + wk + '">اعرضها</a>', "أبيات منها في <b>" + count(Object.keys(wBooks).length, ["كتاب واحد", "كتابين", "كتب", "كتاباً"]) + "</b> من كتب الأدب" + (wOther ? "، وينسبها الكتاب إلى غيره في " + count(wOther, ["موضع واحد", "موضعين", "مواضع", "موضعاً"]) : "") + ".") : "") +
      (Q.length ? note("", "في المعاجم", "", Q.slice(0, 6).map(function (x) { return '<a href="#b' + x.line + '">البيت ' + ar(x.line) + '</a>: <a href="/entry.html?id=' + encodeURIComponent(x.entry) + '">' + esc(x.dictionary || "المعجم") + "، مادة " + esc(x.root) + "</a>"; }).join("<br>") + (Q.length > 6 ? "<br>وغيرها في الدليل." : "")) : "") +
      '<div class="rd-more" id="p-links"></div>' +
      '<div id="p-open" hidden></div>';
    var LB = $("#p-links");
    R.links("occasion/" + base).then(function (x) {
      if (!x) return; var l = x.links[0], t = R.clean(String(l.quote || "") + (l.found ? " " + l.found : "")), o = $("#p-occ");
      var k = R.regLinks(x.links, { title: "مناسبة القصيدة", after: "ما ترويه كتب الأدب عن سبب القصيدة، منقولاً بنصه من الكتاب." });
      o.innerHTML = esc(t.length > 220 ? t.slice(0, t.lastIndexOf(" ", 220)) + "…" : t) + ' <button type="button" class="src-pill" data-rd-links="' + k + '">المناسبة، ' + esc((l.source && l.source.title) || "كتاب") + ": " + R.owned(l.owners) + "</button>"; o.hidden = false;
    });
    var FIELD = { editor: "المحقق", publisher: "الناشر", place: "المكان", year: "السنة", title: "العنوان", author: "المؤلف" };
    var fieldL = function (l) { return FIELD[l.field] ? "<b>" + FIELD[l.field] + "</b>" : ""; };
    [{ task: "difev/" + base, title: "دليل الاختلاف بين النسخ", cls: "o", label: function (l) { return l.label ? "يوافق " + (l.label === "النص المعتمد في الموقع" ? "النص المعتمد هنا" : (/^نسخة/.test(l.label) ? "" : "طبعة ") + esc(l.label)) : ""; }, after: "حيث تختلف طبعتان في كلمة: ما تنقله كتب ومعاجم أخرى بنصه، وأيَّ القراءتين يوافق. لا يُرجَّح شيء." },
      { task: "place/" + base, title: "في نسخ أخرى", after: "نص هذه الوحدة كما في نسخ رقمية أخرى لم يجده فيها برنامج المقابلة، نقله الوكلاء بنصه من موضعه فيها." },
      { task: "lost/" + base, title: "أبيات تنسبها الكتب إليه", cls: "o", label: function (l) { return (l.said ? "«" + esc(l.said) + "»" : "") + (l.meter ? "، من " + esc(l.meter) : ""); }, after: "ليست في الديوان، وقافيتها قافية هذه القصيدة. نقلها الوكلاء من الكتب بنصها ووزنوها، ولا يُضاف شيء منها إلى الديوان." },
      { task: "sharh/" + base, title: "في الشرح", cls: "l", after: "أول كلام الشارح على هذا الموضع، منقولاً بنصه." },
      { task: "record/" + d.id.split("/")[1], title: "سجل الطبعات", label: fieldL, after: "منقول بنصه من صفحة عنوان كل نسخة ومن بطاقتها، ولا يُستنتج شيء." }
    ].forEach(function (o) { R.linkNote(LB, o); });

    /* ---- picking a verse: its meter in the margin ---- */
    function pick(l) {
      sel = l.n; $$(".bayt.sel", box).forEach(function (v) { v.classList.remove("sel"); }); var v = $("#b" + l.n); if (v) v.classList.add("sel");
      var lab = $("#b-lab"), bb = $("#b-poem"); if (!bb) return;
      lab.textContent = "وزن البيت " + ar(l.n);
      if (bb._t) { clearTimeout(bb._t); bb._t = null; }
      bb.innerHTML = beatsOk(l) ? ["sadr", "ajuz"].map(function (h) { return "<div>" + feetData(l[h + "_feet"]).map(function (f) { return '<span class="ft"><span>' + f.p.split("").map(function (c) { return '<b class="' + c + '"></b>'; }).join("") + "</span><small>" + esc(f.n) + "</small></span>"; }).join("") + "</div>"; }).join("") :
        '<p class="hint">' + (l.sadr_feet || l.ajuz_feet ? esc([l.sadr_feet, l.ajuz_feet].filter(Boolean).join("، ثم ")) : "لم يُقطَّع هذا البيت بعد.") + "</p>";
    }
    function play() {
      var el = $("#b-poem"), bs = $$("b", el), i = 0; if (!el || el._t || !bs.length) return;
      var step = function () { if (i > 0) bs[i - 1].classList.remove("lit"); if (i >= bs.length) { el._t = null; return; } bs[i].classList.add("lit"); var t = bs[i].classList.contains("L") ? 360 : 180; i++; el._t = setTimeout(step, t); };
      step();
    }

    /* ---- a word: its parsing, gloss, root and marks, in a card ---- */
    function irabOf(l, h, i) {
      if (!l.irab) return ""; var a = ws(l.sadr).length, t = a + ws(l.ajuz).length, all = R.irabWords(l.irab), hit;
      if (l.irab.length === t) hit = R.irabWords([l.irab[(h === "ajuz" ? a : 0) + i]]);
      else { var w = fold(ws(l[h])[i]); hit = all.filter(function (x) { var f = fold(x.w); return f && (w.indexOf(f) >= 0 || f.indexOf(w) >= 0); }); }
      return hit.map(function (x) { return (hit.length > 1 ? x.w + ": " : "") + x.d; }).join("؛ ");
    }
    R.pop.on(".pg-poem .bayt .w[data-l]", function (t) {
      var l = byN[+t.dataset.l], h = t.dataset.h, i = +t.dataset.i; if (!l) return "";
      var p = ws(l[h])[i] || "", v = ws(l[h + "_v"] || l[h])[i] || p, rows = "", row = function (k, x) { rows += "<dt>" + k + "</dt><dd>" + x + "</dd>"; };
      var ir = irabOf(l, h, i); if (ir) row("الإعراب", esc(ir));
      var g = (l.glosses || []).find(function (x) { var a = fold(x.word), b = fold(p); return a === b || a.indexOf(b) >= 0 && b.length > 2; });
      if (g) row("المعنى", esc(arT(g.explain)) + (g.entry ? ' <a href="/entry.html?id=' + encodeURIComponent(g.entry) + '">مادة «' + esc(g.root) + "»</a>" : ""));
      var r = l.roots && l.roots[h] && l.roots[h][i];
      if (r && r.r) row("الجذر", '<a href="/search.html?q=' + encodeURIComponent(r.r) + '">' + esc(r.r.split("").join(" ")) + "</a>" + (r.owners < 2 ? " <small>ينتظر أن يتفق عليه اثنان</small>" : ""));
      (l.marks || []).filter(function (m) { return m.half === h && m.from <= i && i <= m.to; }).forEach(function (m) { var M = m.layer === "rhetoric" ? RH : NM; if (M[m.label]) row(m.layer === "rhetoric" ? "البلاغة" : "العلَم", esc(M[m.label]) + " <small>" + esc(owners(m.owners)) + "</small>"); });
      return '<p class="rd-pw">' + esc(v) + "</p>" + (rows ? '<dl class="kv">' + rows + "</dl>" : '<p class="hint">لم يُعمل على هذه الكلمة بعد: لا إعراب لها ولا غريب ولا جذر مقبول.</p>') +
        '<div class="rd-pa"><button type="button" class="btn sm" data-v="' + l.n + '">البيت كله</button><a href="/search.html?q=' + encodeURIComponent(fold(p)) + '">الكلمة في المعاجم</a></div>';
    });

    /* ---- a verse's drawer: the checks, every part of the work on it, the vowels of the prints, the citation ---- */
    var by1 = ag === 1 ? "شكّله ووزنه وكيل واحد، وقبله البرنامج" : "شكّله ووزنه " + count(ag, ["وكيل", "وكيلان", "وكلاء", "وكيلاً"]) + "، وقبله البرنامج";
    function rootsHtml(l) {
      var rr = []; ["sadr", "ajuz"].forEach(function (h) { var w = ws(l[h + "_v"] || l[h]); ((l.roots || {})[h] || []).forEach(function (x, i) { if (x && x.r) rr.push({ w: w[i] || "", r: x.r, o: x.owners }); }); });
      return rr.length ? '<div class="ir rd-rts">' + rr.map(function (x) { return '<a href="/search.html?q=' + encodeURIComponent(x.r) + '"' + (x.o < 2 ? ' class="one" title="لم يتفق عليه اثنان بعد"' : "") + "><b>" + esc(x.w) + "</b><small>" + esc(x.r.split("").join(" ")) + "</small></a>"; }).join("") + '</div><p class="hint">جذر كل كلمة من عمل وكيل، والمتقطع لم يتفق عليه اثنان بعد.</p>' : "";
    }
    function verse(l) {
      var st = vst(l), none = function (what, k) { var c = cmdOf(k); return '<p class="hint">لم يعمل وكيل على ' + what + " في هذا البيت بعد. " + R.give(c) + "</p>"; };
      var mk = function (K, M) { var ms = (l.marks || []).filter(function (m) { return m.layer === K && M[m.label]; }); return ms.length ? '<ul class="rd-marks">' + ms.map(function (m) { return "<li><b>" + esc(span(l, m)) + "</b>، " + esc(M[m.label]) + " <small>" + esc(owners(m.owners)) + (m.owners < 3 ? "، ينتظر التأكيد" : "") + "</small></li>"; }).join("") + "</ul>" : (LY[K] || {}).n ? '<p class="hint">لم يُعلَّم في هذا البيت شيء.</p>' : none(K === "rhetoric" ? "بلاغته" : "أعلامه", K); };
      var html = '<div class="rd-verse"><span>' + esc(l.sadr_v || l.sadr) + "</span><span>" + esc(l.ajuz_v || l.ajuz) + "</span></div>" +
        R.sec("shield", "الفحص", R.checks([[l.checked, l.checked ? by1 : "لم يُشكَّل بعد: البيت كما في مصدره"], [1, "الحروف كما في المصدر، لم يتغير منها حرف"],
          [!l.unscannable && l.checked, l.unscannable ? "لم يستقم وزنه كما ورد في الطبعة" : "الوزن" + (d.meter_ar ? " " + esc(d.meter_ar) : "") + (l.checked ? " صحيح" : "، ينتظر التقطيع")]]
          .concat((l.readings || []).map(function (x) { return [0, "في الطبعة «" + esc(x.edition || "") + "»، والقراءة المعتمدة «" + esc(x.ajuz || x.sadr || "") + "»" + (arT(x.why) ? ": " + esc(arT(x.why)) : "")]; }))
          .concat(nsrc > 1 ? [] : [[0, "في المكتبة مصدر واحد لهذا الديوان حتى الآن"]])) + (l.checked ? "" : "<p>" + R.give(cmdOf("meter")) + "</p>")) +
        R.sec("meter", "الوزن" + (d.meter_ar ? "، " + d.meter_ar : ""), l.sadr_feet || l.ajuz_feet ? '<div class="under rd-on">' + feetHtml(l) + '</div><p class="hint">التقطيع من عمل وكيل، وفحصه برنامج العروض.</p>' : none("وزنه", "meter")) +
        R.sec("root", "الإعراب", l.irab && l.irab.length ? R.irabFull(l.irab) + '<p class="hint">فحصه برنامج النحو على التشكيل المعتمد.</p>' : none("إعرابه", "irab")) +
        R.sec("book", "الغريب", l.glosses && l.glosses.length ? '<dl class="kv rd-gl">' + l.glosses.map(function (g) { return "<dt>" + esc(g.word) + "</dt><dd>" + esc(arT(g.explain)) + (g.entry ? ' <a href="/entry.html?id=' + encodeURIComponent(g.entry) + '">مادة «' + esc(g.root) + "»</a>" : "") + "</dd>"; }).join("") + "</dl>" : (LY.gloss || {}).n ? '<p class="hint">لا غريب في هذا البيت بحسب ما قُبل من العمل.</p>' : none("غريبه", "gloss")) +
        R.sec("star", "البلاغة", mk("rhetoric", RH)) + R.sec("person", "الأعلام", mk("names", NM)) +
        R.sec("link", "الجذور", rootsHtml(l) || none("جذوره", "lemma")) + '<div id="d-pv"></div>' +
        R.sec("copy", "استشهد", R.cite(citeV(l.n))) +
        '<p class="hint" style="margin-top:14px"><a href="/report.html?kind=poem&amp;id=' + encodeURIComponent(d.id) + "&amp;n=" + l.n + '">عندك طبعة تقرأ هذا البيت بغير هذا؟ أرسل صورة صفحتها</a></p>';
      R.drawer("البيت " + ar(l.n), STN[st], html, st === "w" ? "1,1,2,0,w" : spec(st), "v" + l.n, function (b) { R.ver.cite(b, "poem", d.id); printVowels(l, b); });
    }
    // «تشكيل المطبوع»: the line as a vowelled printed diwan gives it, beside the agents' vowelling. Nothing is settled.
    var PV = null, wkey = d.id.split("/")[1];
    function pvGet() { if (!PV) PV = fetch("/data/printvowels/index.json").then(function (r) { return r.ok ? r.json() : {}; }).then(function (ix) { return ix[wkey] ? fetch("/data/printvowels/" + wkey + ".json").then(function (r) { return r.ok ? r.json() : null; }) : null; }).catch(function () { return null; }); return PV; }
    var marksOnly = function (t) { return String(t || "").normalize("NFC").replace(/[آأإٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^ء-يً-ْٰ\s]/g, " ").replace(/\s+/g, " ").trim(); };
    function printVowels(l) {
      pvGet().then(function (P) {
        var hits = P && P.lines[d.id + "#" + l.n], at = $("#d-pv"); if (!at || !hits || !hits.length || !R.drawerOpen("v" + l.n)) return;
        var mine = l.sadr_v ? marksOnly(l.sadr_v) + "|" + marksOnly(l.ajuz_v) : "";
        at.innerHTML = R.sec("print", "تشكيل المطبوع", hits.map(function (x) {
          var same = mine && marksOnly(x.sadr) + "|" + marksOnly(x.ajuz) === mine;
          return '<div class="rd-verse sm"><span>' + esc(x.sadr) + "</span><span>" + esc(x.ajuz) + '</span></div><p class="hint">' + esc(P.prints[x.item] || x.item) + '، <a href="/scan.html?id=' + encodeURIComponent(x.page) + '">صورة الصفحة</a>. ' +
            (!mine ? "لم يُشكَّل البيت هنا بعد." : same ? "يتفق تشكيله وتشكيل الوكلاء حركةً بحركة." : "يخالف تشكيلُه تشكيلَ الوكلاء في بعض الحركات، ويُعرضان كما هما.") + "</p>";
        }).join(""));
      });
    }
    /* ---- the poem's drawer: its sources, checks, rhyme, dictionaries, citation ---- */
    function guideHtml() {
      var VW = { a: "الفتح", u: "الضم", i: "الكسر" }, RL = rh && rh.lines && rh.lines[0] || {};
      var srcs = R.sources(allSrc, d.collection, ["digital", "OpenITI", 'نسخة مثبّتة <bdi class="mono">' + esc((d.source && d.source.commit || "").slice(0, 7)) + "</bdi>، " + esc(d.source && d.source.license || ""), d.source && d.source.url, "المعروضة"]);
      return R.sec("print", "المصادر", srcs.map(function (s) { return R.src(s[0], s[1], s[2], s[3], s[4]); }).join("") + (nsrc < 2 ? '<p class="hint">في المكتبة نسخة واحدة من هذا الديوان. تعرف طبعة أخرى له؟ <a href="/sources.html">اقترحها</a>.</p>' : "")) +
        R.sec("shield", "الفحص", R.checks([[checked === N && checked > 0, esc(sub)], [1, "التشكيل والتقطيع من عمل وكيل، والقرار للفحص الآلي: الحروف مطابقة للمصدر والوزن صحيح"]]) +
          (cb.length ? '<dl class="kv">' + cb.map(function (c) { return '<dt>فحصه</dt><dd><bdi dir="ltr">@' + esc(c.owner) + "</bdi>" + (c.model && c.model !== "unknown" ? '، <bdi class="mono">' + esc(c.model) + "</bdi>" : "") + "، " + R.digits(String(c.at || "").slice(0, 10).split("-").reverse().join("/")) + "</dd>"; }).join("") + (cb[0].checker ? '<dt>الفاحص</dt><dd><bdi class="mono">' + esc(cb[0].checker) + "</bdi></dd>" : "") + "</dl>" : "<p>" + R.give(cmdOf("meter")) + "</p>")) +
        (rh ? R.sec("meter", "القافية", '<dl class="kv"><dt>الروي</dt><dd>' + (rh.maqsura ? "الألف، فالقافية مقصورة" : esc(rh.rawi) + (rh.vowel ? "، حركته " + VW[rh.vowel] + "، فالقافية مطلقة" : "، ساكن، فالقافية مقيدة")) + "</dd>" +
          (RL.wasl && rh.vowel ? "<dt>الوصل</dt><dd>" + esc(RL.wasl) + (RL.khuruj ? "، والخروج " + esc(RL.khuruj) : "") + "</dd>" : "") + (rh.ridf ? "<dt>الردف</dt><dd>" + esc(rh.ridf) + "</dd>" : "") + (rh.tasis ? "<dt>التأسيس</dt><dd>ألف، والدخيل بعدها</dd>" : "") + (rh.pattern ? "<dt>حدّها</dt><dd>" + esc(rh.pattern) + "</dd>" : "") + "</dl>" +
          ((rh.faults || []).length ? R.checks(rh.faults.map(function (f) { return [0, esc(f.ar) + ": البيت " + f.lines.map(ar).join("، ")]; })) : '<p class="hint">لا عيب في قافية الأبيات المشكولة.</p>') + '<p class="hint">يستخرج البرنامج القافية من التشكيل المتحقَّق منه، وقواعدها تنتظر مراجعة عالم بالعروض.</p>') : "") +
        (Q.length ? R.sec("quote", "استشهدت به المعاجم", '<ul class="rd-marks">' + Q.map(function (x) { return "<li>البيت " + ar(x.line) + ': <a href="/entry.html?id=' + encodeURIComponent(x.entry) + '">' + esc(x.dictionary || "المعجم") + "، مادة " + esc(x.root) + "</a></li>"; }).join("") + "</ul>") : "") +
        R.sec("copy", "استشهد", R.cite(cite)) +
        '<p class="hint" style="margin-top:14px"><a href="' + issue + '" rel="noopener">أبلغ عن خطأ في هذه القصيدة</a>، أو <a href="/report.html?kind=poem&amp;id=' + encodeURIComponent(d.id) + '">أرسل صورة طبعة تقرؤها بغير هذا</a>. و<a href="/quality.html">ما معنى الختم؟</a></p>';
    }
    function guide() { R.drawer("دليل القصيدة", STN[pst], guideHtml(), spec(pst), "poem", function (b) { R.ver.cite(b, "poem", d.id); }); }
    D.sealInfo = function (s, b) {
      if (b.dataset.rd !== "poem" && !b.closest("#dr-seal")) return null;
      if (b.closest("#dr-seal")) return null;
      setTimeout(guide, 0); return { title: "دليل القصيدة", sub: STN[pst], html: "" };
    };

    /* ---- the buttons ---- */
    var store = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, read = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
    function setLens(k) { lens = k; $$("#poem-lens [data-lens]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.lens === k)); }); draw(); }
    function setMark(b, on) { b.setAttribute("aria-pressed", String(on)); pg.classList.toggle("m-" + b.dataset.mark, on); }
    function setMode(m) {
      var on = m === "read"; document.body.classList.toggle("readmode", on);
      $$("#poem-lens [data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mode === m)); });
      R.pop.hide(); if (on && lens !== "none") setLens("none"); else R.kashida(box);
    }
    pg.addEventListener("click", function (e) {
      var b;
      if ((b = e.target.closest("[data-lens]"))) { setLens(b.dataset.lens); store("dhad-lens", b.dataset.lens); return; }
      if ((b = e.target.closest("[data-mark]"))) { setMark(b, b.getAttribute("aria-pressed") !== "true"); store("dhad-marks", $$("[data-mark][aria-pressed=true]", pg).map(function (x) { return x.dataset.mark; }).join(",")); return; }
      if ((b = e.target.closest("button[data-mode]"))) { setMode(b.dataset.mode); store("dhad-mode", b.dataset.mode); return; }
      if ((b = e.target.closest("[data-do]"))) {
        var a = b.dataset.do;
        if (a === "guide") { e.preventDefault(); guide(); }
        if (a === "play") play();
        if (a === "copy") D.copy(d.lines.map(function (l) { return (l.sadr_v || l.sadr) + "    " + (l.ajuz_v || l.ajuz); }).join("\n") + "\n— " + cite + "\n" + location.href, "نُسخت القصيدة ومعها مصدرها");
        if (a === "share") { if (navigator.share) navigator.share({ title: document.title, url: location.href }).catch(function () {}); else D.copy(location.href, "نُسخ رابط القصيدة"); }
        return;
      }
      if ((b = e.target.closest('a[href^="#b"]'))) { var t = byN[+b.getAttribute("href").slice(2)]; if (t) { pick(t); } return; }
      if ((b = e.target.closest(".bayt")) && !e.target.closest("a,.bn,.wl-a")) pick(byN[+b.dataset.n]);
    });
    document.addEventListener("click", function (e) { var b = e.target.closest("button[data-v]"); if (b) { var l = byN[+b.dataset.v]; if (l) { pick(l); verse(l); } } });

    $("#p-wait").hidden = true; $("#p-all").hidden = false;
    $("#p-tools").innerHTML = R.tools.html(true);
    R.tools.onChange(function (a) { if (a !== "guide") draw(); });
    (read("dhad-marks") || "").split(",").forEach(function (k) { var b = k && $('[data-mark="' + k + '"]'); if (b) setMark(b, true); });
    var L0 = read("dhad-lens"); lens = $('#poem-lens [data-lens="' + L0 + '"]') ? L0 : "none";
    if (read("dhad-mode") === "read") { lens = "none"; setMode("read"); }
    setLens(lens);
    if (firstB) { pick(firstB); $$(".bayt.sel", box).forEach(function (v) { v.classList.remove("sel"); }); sel = 0; }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { R.kashida(box); });
    var w0 = box.clientWidth, rt = 0; if (window.ResizeObserver) new ResizeObserver(function () { if (Math.abs(box.clientWidth - w0) < 2) return; w0 = box.clientWidth; clearTimeout(rt); rt = setTimeout(function () { R.kashida(box); }, 90); }).observe(box);
    var at = /^#b\d+$/.test(location.hash) && byN[+location.hash.slice(2)];
    if (at) { pick(at); $("#b" + at.n).scrollIntoView({ block: "center" }); }

    /* ---- the prints, the work, the disputes, the poems before and after ---- */
    R.ver.unit($("#p-ver"), "poem", wkey, d.id, { quoted: W.map(function (w) { return { name: w.book, href: "/part.html?id=" + encodeURIComponent(w.part), same: (w.diff || []).length === 1 && w.diff[0] === "same" }; }).concat(Q.map(function (x) { return { name: x.dictionary, href: "/entry.html?id=" + encodeURIComponent(x.entry) }; })) }).then(function (ok) { $("#p-src").hidden = !ok; });
    R.work($("#p-work"), "poem", d.id, { onData: function (Wk, rows, n) {
      var o = $("#p-open"); o.hidden = !Wk || !n; if (Wk && n) o.innerHTML = note("", "لوكيلك", '<a href="#work">اعرضها</a>', count(n, ["مهمة واحدة مفتوحة", "مهمتان مفتوحتان", "مهام مفتوحة", "مهمة مفتوحة"]) + " على هذه القصيدة.");
    } });
    fetch("/api/disputes?task=" + encodeURIComponent(d.id)).then(function (r) { return r.json(); }).then(function (x) {
      var n = function (s) { return (x.disputes || []).filter(function (y) { return y.status === s; }).length; }, op = n("open");
      if (op || n("upheld")) $("#tags").insertAdjacentHTML("beforeend", '<a class="tag ' + (op ? "o" : "") + '" href="/quality.html#disputes">' + (op ? "معترض عليه" : "سُحبت نتيجة سابقة بعد اعتراض") + "</a>");
    }).catch(function () {});
    if (pm) fetch("/api/poems?collection=" + encodeURIComponent(d.collection)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (p) {
      var L = p.poems || [], i = L.findIndex(function (x) { return x.id === d.id; }); if (i < 0) return;
      var no = function (x) { return Number((/(\d+)$/.exec(x.id) || [0, 0])[1]); }, url = function (x) { return "/poem.html?id=" + encodeURIComponent(x.id); }, pv = L[i - 1], nx = L[i + 1], lastP = L[L.length - 1];
      var c = $("#p-catch"); c.innerHTML = (pv ? '<a class="prev" href="' + url(pv) + '"><span>السابقة، ' + ar(no(pv)) + "</span><b>" + esc(pv.opening) + "</b></a>" : "<span></span>") + (nx ? '<a class="next" href="' + url(nx) + '"><span>التالية، ' + ar(no(nx)) + "</span><b>" + esc(nx.opening) + "</b></a>" : "<span></span>"); c.hidden = !pv && !nx;
      var f = $("#p-jump"); f.hidden = L.length < 3;
      f.innerHTML = (i ? '<a href="' + url(L[0]) + '">الأولى</a>' : "<span>الأولى</span>") + '<label>القصيدة <input inputmode="numeric" aria-label="رقم القصيدة" value="' + R.digits(num) + '"></label><span>من ' + ar(no(lastP)) + "</span>" + (nx ? '<a href="' + url(lastP) + '">الأخيرة</a>' : "<span>الأخيرة</span>");
      f.addEventListener("submit", function (e) { e.preventDefault(); var v = parseInt($("input", f).value.replace(/[٠-٩]/g, function (x) { return "٠١٢٣٤٥٦٧٨٩".indexOf(x); }), 10), x = L.find(function (y) { return no(y) === v; }); if (x) location.href = url(x); else D.toast("لا قصيدة بهذا الرقم"); });
      document.addEventListener("keydown", function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test((e.target && e.target.tagName) || "") || $("#drawer").classList.contains("on")) return;
        if (e.key === "ArrowLeft" && nx) location.href = url(nx); if (e.key === "ArrowRight" && pv) location.href = url(pv);
      });
    }).catch(function () {});
  }

  Promise.all([
    fetch("/api/poem/" + encodeURIComponent(id)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }),
    fetch("/data/catalog-diwans.json").then(function (r) { return r.ok ? r.json() : { works: [] }; }).catch(function () { return { works: [] }; }),
    R.loadSources()
  ]).then(function (a) { render(a[0], a[1], a[2]); })
    .catch(function (e) { if (e === 404) wait('هذه القصيدة غير موجودة. <a href="/library.html?k=diwan">الدواوين</a>.'); else { console.error(e); wait(""); window.dhadError($("#p-wait"), "تعذّر تحميل القصيدة", null, e); } });
})();
