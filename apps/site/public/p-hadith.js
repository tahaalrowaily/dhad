/* ضاد — the hadith page in the 2026-12 redesign (prototype screen s-hadith). The logic is hadith.js's (which stays
   for nothing else now, unedited): the collections, a collection's books and chapters, and one narration with its
   chain, the same text in the other collections, a partner's explanation, and the work on it. The texts are the
   editions' own; only their markup is shown differently (a Quran quotation, @QB@ … @QE@, as ﴿ … ﴾). No grading of
   any hadith anywhere.
   Addresses: ?c=bukhari (a collection), ?c=bukhari&ch=4[&p=1] (a chapter: its first narration opens), ?h=bukhari/1
   (a narration), ?c=malik&n=115 (an old book part's link: narration 115 of the Muwatta). */
(function () {
  "use strict";
  var D = window.D, R = window.R2, $ = D.$, $$ = D.$$, ar = D.ar, fmt = D.fmt, esc = D.esc, count = D.count;
  var view = $("#view"), intro = $("#intro"), pg = $("#pg");
  /** The edition's text for reading: Quran quotations marked, leftover page marks dropped. */
  function show(s) {
    return esc(String(s || "").replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/\s+/g, " ").trim())
      .replace(/@QB@\s*([\s\S]*?)\s*@QE@/g, '<span class="q">﴿$1﴾</span>').replace(/@Q[BE]@/g, "");
  }
  // The narration set as a printed hadith book sets it: the words of transmission (حدثنا، عن…) quieter so the men
  // stand out between them; the prayer on the Prophet after his name kept on one line. Only marks are added: every
  // letter stays as the edition has it.
  var F = function (s) { return String(s || "").replace(/[ً-ٰٟـۖ-ۭ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^ء-ي0-9]/g, ""); };
  var TW = {}; "حدثنا حدثني حدثه حدثهم حدثناه اخبرنا اخبرني اخبره انبانا انباني ثنا نا انا سمعت سمعنا عن ان قال قالا قالوا يقول يحدث".split(" ").forEach(function (w) { TW[w] = 1; });
  var SLM = (function () {
    var hk = "[\\u064B-\\u0652\\u0670]*", word = function (w) { return w.split("").map(function (ch) { return (ch === "ى" ? "[ىي]" : ch) + hk; }).join(""); };
    return new RegExp(["صلى", "الله", "عليه", "وسلم"].map(word).join("\\s+"), "g");
  })();
  var fmtText = function (html, isn) {
    return String(html || "").split(/(<[^>]*>)/).map(function (seg, i) {
      if (i % 2) return seg;
      if (isn) seg = seg.replace(/[^\s<>]+/g, function (t) { return TW[F(t)] ? '<span class="tw">' + t + "</span>" : t; });
      return seg.replace(SLM, '<span class="slm">$&</span>');
    }).join("");
  };
  var plain = function (s) { return String(s || "").replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/@Q[BE]@/g, "").replace(/\s+/g, " ").trim(); };
  var COLS = [
    { key: "bukhari", work: "0256Bukhari.Sahih.JK000110", title: "صحيح البخاري", short: "البخاري", author: "البخاري", died: 256 },
    { key: "muslim", work: "0261Muslim.Sahih.JK000109", title: "صحيح مسلم", short: "مسلم", author: "مسلم بن الحجاج", died: 261 },
    { key: "abudawud", work: "0275AbuDawudSijistani.Sunan.JK000142", title: "سنن أبي داود", short: "أبو داود", author: "أبو داود السجستاني", died: 275 },
    { key: "tirmidhi", work: "0279Tirmidhi.Sunan.JK000140", title: "سنن الترمذي", short: "الترمذي", author: "الترمذي", died: 279 },
    { key: "nasai", work: "0303Nasai.SunanSughra.JK000130", title: "سنن النسائي", short: "النسائي", author: "النسائي", died: 303 },
    { key: "ibnmajah", work: "0273IbnMaja.Sunan.JK000141", title: "سنن ابن ماجه", short: "ابن ماجه", author: "ابن ماجه", died: 273 },
    { key: "malik", work: "0179MalikIbnAnas.Muwatta.JK000466", title: "الموطأ", short: "الموطأ", author: "مالك بن أنس", died: 179 },
    { key: "ahmad", work: "0241IbnHanbal.Musnad.JK000145", title: "مسند أحمد", short: "أحمد", author: "أحمد بن حنبل", died: 241 }
  ];
  var byKey = {}; COLS.forEach(function (c) { byKey[c.key] = c; });
  var qs = new URLSearchParams(location.search);
  var col = qs.get("c"), ch = Number(qs.get("ch")) || 0, hid = qs.get("h"), page = Math.max(0, Number(qs.get("p")) || 0), at = Number(qs.get("n")) || 0;
  var GEN = ["", "الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة"];
  var bio = function (who) { return "/text.html?id=" + encodeURIComponent(who); };
  var NARR = ["رواية واحدة", "روايتان", "روايات", "رواية"], COPIES = ["نسخة واحدة", "نسختان", "نسخ", "نسخة"];
  /** The path line: ضاد / المكتبة / … */
  var path = function (items) {
    return '<div class="path"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a>' + items.map(function (x) {
      return "<i>/</i>" + (x[1] ? '<a href="' + x[1] + '">' + x[0] + "</a>" : "<span>" + x[0] + "</span>");
    }).join("") + "</div>";
  };
  var fail = function (e) { dhadError(view, "تعذّر التحميل", null, e); };
  var empty = function (msg, link) { view.innerHTML = path([["الحديث", "/hadith.html"]]) + '<div class="empty" style="padding:60px 0"><b>' + msg + "</b>" + (link ? "<p>" + link + "</p>" : "") + "</div>"; };
  // The seal: sources found and agreeing (the edition's other prints), the agents who cut the chain.
  var sealSpec = function (S, A, owners, differs) {
    S = Math.max(1, S || 1); A = Math.min(S, Math.max(1, A || 1));
    return S + "," + A + ",2," + Math.min(2, owners || 0) + "," + (S === 1 ? "r" : differs ? "o" : A >= S ? "v" : "w");
  };
  var getJson = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); };
  var srcP = R.loadSources();

  /* ---------------- the chain ---------------- */
  var keep = function (s) { return esc(String(s).replace(/PageV\d+P\d+/g, " ").replace(/\s+/g, " ")).replace(/@Q[BE]@/g, ""); };
  /** The chain as the edition gives it, each man marked (data-n, for the chart and the list) and linked to his entry. */
  var chainHtml = function (c) {
    var t = c.text, pos = 0, out = "";
    c.men.forEach(function (m, i) {
      if (m.start < pos) return;
      out += keep(t.slice(pos, m.start));
      var l = m.links[0], span = esc(t.slice(m.start, m.end));
      out += l ? '<a class="nm' + (l.owners >= 3 ? " t" : "") + '" data-n="' + i + '" href="' + bio(l.who) + '" title="' + esc((l.name || l.who) + "، ربطه " + ar(l.owners) + " من المالكين") + '">' + span + "</a>"
        : '<span class="nm u" data-n="' + i + '" title="' + (m.label === "unnamed" ? "مبهم" : "لم يُربط بترجمة") + '">' + span + "</span>";
      pos = m.end;
    });
    return out + keep(t.slice(pos));
  };
  var trustOf = function (l) { return l.owners >= 3 ? "اتفق عليه ثلاثة" : l.owners === 2 ? "ربطه وكيلان" : "ربطه وكيل واحد"; };
  /** The chain on the generations of Taqrib: a node per man in his generation, a dashed line where two are far apart. */
  var chainChart = function (h) {
    var men = (h.chain.men || []).map(function (m, i) { return { m: m, i: i, l: m.links[0] }; }).filter(function (x) { return x.l && x.l.tabaqa; });
    if (!men.length) return "";
    var ys = [36, 60, 44, 66, 32, 56], cols = "", axis = "", lines = "";
    for (var i = 1; i <= 12; i++) { cols += "<i></i>"; axis += "<span>" + (i === 1 ? "الصحابة" : ar(i)) + "</span>"; }
    var x = function (t) { return (t - .5) / 12 * 100; };
    // the chain runs from the compiler's teacher (latest generation) to the Companion: drawn in its own order
    men.forEach(function (c, k) {
      if (!k) return;
      var a = men[k - 1], jump = Math.abs(a.l.tabaqa - c.l.tabaqa) > 2;
      lines += '<line x1="' + (100 - x(a.l.tabaqa)) + '%" y1="' + ys[(k - 1) % 6] + '%" x2="' + (100 - x(c.l.tabaqa)) + '%" y2="' + ys[k % 6] + '%" stroke="' + (jump ? "var(--ochre)" : "var(--ink)") + '" stroke-width="1.5"' + (jump ? ' stroke-dasharray="4 4"' : "") + "/>";
    });
    var off = h.chain.men.filter(function (m) { return !(m.links[0] && m.links[0].tabaqa); }).map(function (m) { return esc(m.text); });
    return '<div class="leaf chain"><div class="chain-grid" id="chain-grid"><div class="chain-cols">' + cols + '</div><svg class="links" preserveAspectRatio="none" aria-hidden="true">' + lines + '</svg><div class="chain-axis">' + axis + "</div>" +
      men.map(function (c, k) {
        return '<a class="node' + (c.i === h.chain.men.length - 1 ? " p" : "") + (k % 2 ? "" : " up") + '" data-n="' + c.i + '" href="' + bio(c.l.who) + '" style="right:' + x(c.l.tabaqa) + "%;top:calc(" + ys[k % 6] + '% * (100% - 28px) / 100%)"><i></i><b>' + esc(c.m.text) + "</b><small>" + (c.l.tabaqa === 1 ? "صحابي" : "الطبقة " + ar(c.l.tabaqa)) + (c.l.death ? "، ت " + ar(c.l.death) : "") + "</small></a>";
      }).join("") + "</div></div>" + (off.length ? '<p class="hint" style="margin-top:10px">ليس في الرسم من لا نعرف طبقته من ترجمته: ' + off.join("، ") + ".</p>" : "");
  };
  /** The men of the chain, in its order: his words in the chain, his entry's name, generation and death, the trust. */
  var rijalHtml = function (h) {
    return '<div class="rijal" id="rijal">' + h.chain.men.map(function (m, i) {
      var l = m.links[0];
      if (!l) return '<div class="rj" data-n="' + i + '"><span class="n">' + ar(i + 1) + "</span><div><b>" + esc(m.text) + "</b><small>" + (m.label === "unnamed" ? "مبهم، لا يُسمّى في السند" : "لم يُربط بترجمة بعد") + '</small></div><span class="tq"></span><span class="bk"></span><span class="ag"><i class="sg s-open"></i>' + (m.label === "unnamed" ? "مبهم" : "ينتظر وكيلاً") + "</span></div>";
      return '<a class="rj" data-n="' + i + '" href="' + bio(l.who) + '"><span class="n">' + ar(i + 1) + "</span><div><b>" + esc(m.text) + "</b>" + (l.name && l.name !== m.text ? "<small>" + esc(l.name) + "</small>" : "") + "</div>" +
        '<span class="tq">' + (l.tabaqa ? (l.tabaqa === 1 ? "صحابي" : "الطبقة " + ar(l.tabaqa)) : "") + (l.death ? (l.tabaqa ? "، " : "") + "ت " + ar(l.death) + " هـ" : "") + "</span>" +
        '<span class="bk"><span class="on">تقريب التهذيب</span></span>' +
        '<span class="ag' + (l.owners >= 2 ? " ok" : "") + '"><i class="sg s-' + (l.owners >= 2 ? "done" : "wait") + '"></i>' + trustOf(l) + (m.links.length > 1 ? "، وربطه غيرهم بغيره" : "") + "</span></a>";
    }).join("") + "</div>";
  };

  /* ---------------- what agents did on the matn: names, figures of speech, hard words ---------------- */
  var NM = { person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم من أيام العرب" };
  var RH = { simile: "تشبيه", metaphor: "استعارة", metonymy: "كناية", antithesis: "طباق", contrast: "مقابلة", wordplay: "جناس" };
  var owned = function (n) { return n === 1 ? "علّمه وكيل واحد" : n === 2 ? "علّمه وكيلان" : "اتفق عليه " + ar(n) + (n <= 10 ? " وكلاء" : " وكيلاً"); };
  var marksOf = function (w) {
    var out = [];
    ["names", "rhetoric"].forEach(function (K) {
      ((w[K] || {}).marks || []).forEach(function (m) {
        out.push({ L: K, label: m.label, start: m.start, end: m.end, owners: m.owners });
        if (m.at) out.push({ L: K, label: m.label, start: m.at[0], end: m.at[1], owners: m.owners });
      });
    });
    return out;
  };
  // WORDS: each marked word with its rows [label, text, gloss]; k: its kinds (gh gloss, nm names, rh rhetoric).
  var WORDS = [], SAID_MARKED = false;
  var markedText = function (w) {
    var marks = marksOf(w), gl = {}, gi = 0, out = [], re = /\S+/g, m;
    WORDS = [];
    // «كلام النبي ﷺ»: the spans two or more owners marked the same, set apart as his words.
    var said = ((w.said || {}).marks || []).filter(function (k) { return k.owners >= 2; }), inSaid = false;
    SAID_MARKED = said.length > 0;
    ((w.gloss || {}).list || []).forEach(function (g) { gl[g.i] = g; });
    var best = function (list, K) { return list.filter(function (k) { return k.L === K; }).sort(function (a, b) { return b.owners - a.owners; })[0]; };
    while ((m = re.exec(w.text))) {
      var s0 = m.index, e0 = s0 + m[0].length, cov = marks.filter(function (k) { return k.start < e0 && k.end > s0; });
      var nm = best(cov, "names"), rh = best(cov, "rhetoric"), g = /[ء-يٱ]/.test(m[0]) ? gl[gi++] : null, rows = [], k = [];
      if (nm && NM[nm.label]) { rows.push(["العلَم", NM[nm.label] + "، " + owned(nm.owners)]); k.push("nm"); }
      if (rh && RH[rh.label]) { rows.push(["البلاغة", RH[rh.label] + "، " + owned(rh.owners)]); k.push("rh"); }
      if (g) { rows.push(["المعنى", g.explain, g]); k.push("gh"); }
      var sk = said.filter(function (q) { return q.start < e0 && q.end > s0; })[0];
      if (!sk && inSaid) { out[out.length - 1] += "</span>"; inSaid = false; }
      var pre = sk && !inSaid ? '<span class="r2-said" title="كلام النبي ﷺ، ' + owned(sk.owners) + '">' : "";
      if (sk) inSaid = true;
      if (rows.length) {
        WORDS.push({ w: m[0], rows: rows, k: k });
        out.push(pre + '<span class="mk ' + k.join(" ") + '" data-wi="' + (WORDS.length - 1) + '" tabindex="0">' + show(m[0]) + "</span>");
      } else out.push(pre + show(m[0]));
    }
    if (inSaid && out.length) out[out.length - 1] += "</span>";
    return out.join(" ");
  };
  // Words from the partner's glossary not marked by agents: found in the matn and marked as gloss (parts.js markHtml).
  var markHtml = function (html, items) {
    var P = (items || []).map(function (it) { return { it: it, f: String(it.p || "").split(/\s+/).map(F).filter(Boolean) }; })
      .filter(function (x) { return x.f.length && x.f.length <= 6; }).sort(function (a, b) { return b.f.length - a.f.length; });
    if (!P.length) return html;
    var done = {}, segs = String(html).split(/(<[^>]*>)/), depth = 0;
    var same = function (tok, f, first) { var t = F(tok); return t === f || (first && t.length === f.length + 1 && /^[وفبلك]/.test(t) && t.slice(1) === f) || (first && t === "ال" + f) || (t.length > 3 && (t === "و" + "ال" + f || t === "ف" + "ال" + f || t === "ب" + "ال" + f)); };
    return segs.map(function (seg, si) {
      if (si % 2) { if (/^<span\b[^>]*class="[^"]*\bmk\b/.test(seg)) depth++; else if (depth && /^<\/span>/.test(seg)) depth--; return seg; }
      if (depth || !seg.trim()) return seg;
      var tk = seg.split(/(\s+)/), out = [];
      for (var i = 0; i < tk.length; i += 2) {
        var hit = null;
        for (var q = 0; q < P.length && !hit; q++) {
          var x = P[q], key = x.f.join(" ");
          if (done[key] || i + 2 * (x.f.length - 1) >= tk.length) continue;
          var ok = true;
          for (var j = 0; j < x.f.length && ok; j++) ok = same(tk[i + 2 * j], x.f[j], j === 0) || (j > 0 && F(tk[i + 2 * j]) === x.f[j]);
          if (ok) { hit = x; done[key] = 1; }
        }
        if (hit) {
          WORDS.push({ w: hit.it.p, rows: hit.it.rows, k: ["gh"], src: hit.it.src });
          out.push('<span class="mk gh" data-wi="' + (WORDS.length - 1) + '" tabindex="0">' + tk.slice(i, i + 2 * hit.f.length - 1).join("") + "</span>");
          if (i + 2 * hit.f.length - 1 < tk.length) out.push(tk[i + 2 * hit.f.length - 1]);
          i += 2 * (hit.f.length - 1);
        } else { out.push(tk[i]); if (i + 1 < tk.length) out.push(tk[i + 1]); }
      }
      return out.join("");
    }).join("");
  };
  var wordInfo = function (x) {
    return '<dl class="facts sm">' + x.rows.map(function (r) {
      return "<div><dt>" + r[0] + '</dt><dd style="font:400 16px/1.8 var(--f-ui)">' + esc(r[1]) + (r[2] && r[2].entry ? ' <a href="/entry.html?id=' + encodeURIComponent(r[2].entry) + '">مادة «' + esc(r[2].root) + "»</a>" : "") + "</dd></div>";
    }).join("") + "</dl>" + (x.src ? '<p class="hint" style="margin-top:10px">' + esc(x.src) + "</p>" : "") +
      '<p class="hint" style="margin-top:16px;display:flex;gap:16px;flex-wrap:wrap"><a href="#work" data-close>العمل على هذه الرواية</a><a href="/search.html?q=' + encodeURIComponent(x.w.replace(/[ً-ْٰـ]/g, "")) + '">الكلمة في المعاجم</a></p>';
  };

  /* ---------------- the same text in the other collections ---------------- */
  var fold = function (w) { return String(w).replace(/[ً-ْٰـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه"); };
  /** The other text with the words not in this one marked (a word-level common subsequence; long texts unmarked). */
  var differ = function (mine, other) {
    var a = String(mine || "").split(/\s+/).filter(Boolean), b = String(other || "").split(/\s+/).filter(Boolean);
    if (!a.length || !b.length || a.length * b.length > 250000) return show(other);
    var fa = a.map(fold), fb = b.map(fold), n = a.length, m = b.length, T = [];
    for (var i = 0; i <= n; i++) T.push(new Uint16Array(m + 1));
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) T[i][j] = fa[i] === fb[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    var kept = {}, x = 0, y = 0;
    while (x < n && y < m) { if (fa[x] === fb[y]) { kept[y] = 1; x++; y++; } else if (T[x + 1][y] >= T[x][y + 1]) x++; else y++; }
    return b.map(function (w, k) { return kept[k] ? show(w) : '<ins title="ليست في رواية هذه الصفحة">' + show(w) + "</ins>"; }).join(" ");
  };
  var SHOWN = 5;
  // Chips over the text: this collection's first and on; a chip puts that collection's narration in the reading place.
  var edsHtml = function (h, c) {
    if (!h.links.length) return "";
    var many = h.links.length > SHOWN + 1;
    return '<div class="r2-eds-row" role="group" aria-label="النص في الكتب الأخرى"><span class="meta">النص في:</span>' +
      '<a class="chip" href="#" aria-current="true" data-i="-1">' + esc(c.title) + " <b>" + ar(h.n) + "</b></a>" +
      h.links.map(function (l, i) {
        var lc = byKey[l.col] || { title: l.col };
        return '<a class="chip" href="/hadith.html?h=' + encodeURIComponent(l.id) + '" data-i="' + i + '"' + (many && i >= SHOWN ? " hidden" : "") + ' title="' + (l.label === "same" ? "النص نفسه تقريباً" : "نص قريب") + '">' + esc(lc.title) + " <b>" + ar(l.n) + "</b> " + ar(Math.round(l.score * 100)) + "٪</a>";
      }).join("") + (many ? '<button type="button" class="chip r2-eds-more">و' + count(h.links.length - SHOWN, ["موضع آخر", "موضعان آخران", "مواضع أخرى", "موضعاً آخر"]) + "</button>" : "") + "</div>";
  };
  var wireEds = function (root, h) {
    var row = $(".r2-eds-row", root); if (!row) return;
    var isn = $("#isnad", root), mt = $("#matn", root), note = $(".r2-ednote", root), own = { isnad: isn.innerHTML, matn: mt.innerHTML };
    var put = function (i) {
      $$("a[data-i]", row).forEach(function (x) { if (+x.dataset.i === i) x.setAttribute("aria-current", "true"); else x.removeAttribute("aria-current"); });
      // the compiler's own comment belongs to his text only
      var comment = function (hide) { var c = $(".pg-hadith .r2-cmt"); if (c) c.hidden = hide; };
      if (i < 0) { isn.innerHTML = own.isnad; mt.innerHTML = own.matn; note.hidden = true; mt.classList.remove("other"); comment(false); return; }
      var l = h.links[i], lc = byKey[l.col] || { title: l.col };
      isn.innerHTML = fmtText(show(l.isnad || ""), true);
      mt.innerHTML = fmtText(differ(h.matn, l.matn));
      mt.classList.add("other"); comment(true);
      note.hidden = false;
      note.innerHTML = "هذا نص " + esc(lc.title) + "، رقم " + ar(l.n) + (l.chapter || l.book ? " (" + show(l.chapter || l.book) + ")" : "") + "، " + (l.label === "same" ? "وهو النص نفسه تقريباً" : "وهو نص قريب") + " بنسبة " + ar(Math.round(l.score * 100)) + "٪. " +
        "الملوّن كلمات ليست في رواية هذه الصفحة. يقارن البرنامج كلمات النص وحدها، وليس في هذا حكم على الحديث. " + '<a href="/hadith.html?h=' + encodeURIComponent(l.id) + '">افتح الرواية في بابها ←</a> <button type="button" class="btn quiet sm" data-back>عُد إلى نص هذه الصفحة</button>';
    };
    row.addEventListener("click", function (e) {
      var more = e.target.closest(".r2-eds-more");
      if (more) { $$("a[hidden]", row).forEach(function (a) { a.hidden = false; }); more.remove(); return; }
      var a = e.target.closest("a[data-i]");
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); put(+a.dataset.i);
    });
    note.addEventListener("click", function (e) { if (e.target.closest("[data-back]")) put(-1); });
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-read]"); if (!b) return;
      put(+b.dataset.read); $(".sheet", root).scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };
  var parallelsHtml = function (h) {
    if (!h.links.length) return '<p class="hint">لم يجد البرنامج هذا النص في الكتب السبعة الأخرى. يقارن البرنامج ألفاظ المتون وحدها.</p>';
    var row = function (l, i) {
      var lc = byKey[l.col] || { title: l.col };
      return '<div class="par"><div class="src"><b><a href="/hadith.html?h=' + encodeURIComponent(l.id) + '">' + esc(lc.title) + "</a></b><small>رقم " + ar(l.n) + (l.book || l.chapter ? "، " + show(l.book || l.chapter) : "") + '</small><button type="button" class="btn quiet sm" data-read="' + i + '">اقرأها مكان هذه</button></div><p class="tx">' + differ(h.matn, l.matn) + '</p><div class="sim"><b>' + ar(Math.round(l.score * 100)) + "٪</b>" + (l.label === "same" ? "النص نفسه تقريباً" : "تشابه") + "</div></div>";
    };
    var more = h.links.length - SHOWN;
    return '<div class="parallels" id="parallels">' + h.links.slice(0, SHOWN).map(row).join("") + "</div>" +
      (more > 0 ? '<details class="r2-more"><summary>و' + count(more, ["رواية أخرى", "روايتان أخريان", "روايات أخرى", "رواية أخرى"]) + '</summary><div class="parallels">' + h.links.slice(SHOWN).map(function (l, k) { return row(l, k + SHOWN); }).join("") + "</div></details>" : "") +
      '<p class="hint" style="margin-top:10px">روايات قريبة وجدها البرنامج بألفاظ متونها. الملوّن ما يخالف لفظ هذه الرواية، والنسبة قوة التشابه، وليس في هذا حكم على حديث.</p>';
  };

  /* ---------------- a partner's explanation (HadeethEnc.com), exactly as published ---------------- */
  var paras = function (s) { return String(s || "").split(/\n+/).filter(function (x) { return x.trim(); }).map(function (x) { return "<p>" + esc(x.trim()) + "</p>"; }).join(""); };
  var explainHtml = function (list) {
    if (!list || !list.length) return '<section class="sharh"><div class="sharh-h"><b>شرح الحديث</b><span>لا شرح لهذه الرواية في موسوعة الأحاديث النبوية بعد. يُعرض هنا حين يكون للحديث شرح فيها.</span></div></section>';
    return list.map(function (e, i) {
      var words = (e.words_meanings || []).map(function (w) {
        return typeof w === "string" ? "<div><dd>" + esc(w) + "</dd></div>" : "<div><dt>" + esc(w.word) + "</dt><dd>" + esc(String(w.meaning || "").trim()) + "</dd></div>";
      }).join("");
      var hints = (e.hints || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
      return '<section class="sharh" aria-label="شرح الحديث"><div class="sharh-h"><b>شرح الحديث' + (list.length > 1 ? " " + ar(i + 1) + " من " + ar(list.length) : "") + '</b><span>من <a href="' + esc(e.url) + '" rel="noopener">موسوعة الأحاديث النبوية</a>، شريك ضاد</span>' +
        '<a class="r2-src" href="' + esc(e.url) + '" rel="noopener" title="اقرأه في موسوعة الأحاديث النبوية"><img src="/partners/hadeethenc.webp" alt="موسوعة الأحاديث النبوية" width="476" height="160"></a></div>' +
        '<div class="r2-sharh-body">' + paras(e.explanation) + '</div><button type="button" class="btn quiet sm r2-sharh-more" hidden>اقرأ الشرح كاملاً</button>' +
        (words ? '<details class="r2-gloss"' + (matchMedia("(min-width: 900px)").matches ? " open" : "") + "><summary>معاني الكلمات <span>" + ar((e.words_meanings || []).length) + "</span></summary><dl>" + words + "</dl></details>" : "") +
        (hints ? '<h4>من فوائد الحديث</h4><ol class="fawaid">' + hints + "</ol>" : "") +
        '<p class="hint r2-sharh-foot">من <a href="' + esc(e.url) + '" rel="noopener">موسوعة الأحاديث النبوية (HadeethEnc.com)</a> لجمعية خدمة المحتوى الإسلامي باللغات، شريك ضاد، نقلناه بنصه' +
        (e.fetched ? " في " + new Date(e.fetched + "T12:00:00Z").toLocaleDateString("ar-u-ca-gregory-nu-arab", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) + "م" : "") +
        ". ربطه البرنامج بهذه الرواية لأن " + ar(Math.round(e.score * 100)) + "٪ من لفظ الحديث فيها.</p></section>";
    }).join("");
  };
  var foldExplain = function (root) {
    $$(".sharh", root).forEach(function (c) {
      var body = $(".r2-sharh-body", c), btn = $(".r2-sharh-more", c);
      if (!body || body.scrollHeight < 620) return;
      body.classList.add("folded"); btn.hidden = false;
      btn.addEventListener("click", function () { body.classList.remove("folded"); btn.hidden = true; });
    });
  };

  /* ---------------- one narration in full ---------------- */
  var drawNarration = function (h, x, list, nav, total) {
    var c = byKey[h.col] || { title: h.col, short: h.col, work: "", author: "", died: 0 }, n = R.nSources(c.work);
    var ev = h.evidence || {}, held = (ev.prints || []).filter(function (p) { return p.text !== "not found"; }).length, A = 1 + (ev.prints || []).filter(function (p) { return p.text === "agrees"; }).length, S = held ? 1 + held : n;
    var owners = (h.chain && h.chain.owners) || 0, spec = sealSpec(S, A, owners, held && A < S);
    var bab = x ? plain(x.chapter || x.book || "") : "";
    var citeBase = c.title + "، " + (x && x.book ? plain(x.book) + "، " : "") + (x && x.chapter ? plain(x.chapter) + "، " : "") + "رقم " + ar(h.n) + "، نص OpenITI، في ضاد: dhadproject.org/hadith.html?h=" + h.id;
    var citeAdd = "";
    document.title = c.title + "، الحديث " + ar(h.n) + " | ضاد";
    var crumbs = [["الحديث", "/hadith.html"], [esc(c.title), "/hadith.html?c=" + h.col]];
    if (x && x.book && x.chapter) crumbs.push([show(x.book), "/hadith.html?c=" + h.col + "#k" + x.ch]);
    crumbs.push(["رقم " + ar(h.n), ""]);
    var meta = [c.author ? c.author + "، ت " + ar(c.died) + " هـ" : "", x && x.chapter && x.book ? show(x.book) : "", x && x.count > 1 ? "في الباب " + count(x.count, NARR) : ""].filter(Boolean).join("، ");
    var matnHtml = h.work && h.work.text ? markedText(h.work) : show(h.matn);
    // The text set off in «» (drawn by CSS, never part of the copied text) after its chain. It is coloured as the
    // Prophet's own words only when that is certain: the chain ends with «قال رسول الله ﷺ» (or يقول) and the text
    // carries no narrator's words.
    var SAID_END = /(?:رسول الله|النبي|نبي الله)\s*صلى الله عليه وسلم\s*(?:أنه\s*)?(?:قال|يقول|فقال|وقال|كان يقول)\s*:?\s*$/;
    var NARRATOR = /(^|\s)(قال|قالت|فقال|فقالت|قلت|فقلت|قالوا|فقالوا|قلنا|سألت|فسألت|يا رسول الله|ثم قال|وقال|يعني|تعني|تابعه|حدثنا|حدثني|أخبرنا|أخبرني)(?=\s|$|[،.:])/;
    var quoted = !!(h.isnad && h.isnad.trim()), said = quoted && SAID_END.test(h.isnad.trim()) && !NARRATOR.test(h.matn || "");
    var saidByProgram = said;
    if (SAID_MARKED && h.work && h.work.text) said = false;
    var ex = h.explained || [], items = [];
    ex.forEach(function (e) {
      (e.words_meanings || []).forEach(function (w) {
        if (!w || typeof w !== "object" || !w.word || !w.meaning) return;
        var m = String(w.meaning).trim(), f = F(w.word), hit = WORDS.filter(function (y) { return F(y.w) === f; })[0];
        if (hit) hit.rows.unshift(["في الشرح", m]);
        else items.push({ p: w.word, rows: [["المعنى", m]], src: "من شرح موسوعة الأحاديث النبوية" });
      });
    });
    matnHtml = markHtml(matnHtml, items);
    var kinds = { gh: 0, rh: 0, nm: 0 };
    WORDS.forEach(function (y) { y.k.forEach(function (k) { kinds[k]++; }); });
    var MK = [["gh", "الغريب", "var(--lapis)"], ["nm", "الأعلام", "var(--verd)"], ["rh", "البلاغة", "var(--ochre)"]].filter(function (k) { return kinds[k[0]]; });
    var marksBar = MK.length ? '<div class="lgrp"><span class="lab">علّم في المتن</span><div class="marks" role="group" aria-label="ما يُعلَّم في المتن">' + MK.map(function (k) {
      return '<button type="button" aria-pressed="' + (k[0] === "gh" || MK.length === 1) + '" data-mark="' + k[0] + '" style="--c:' + k[2] + '"><i></i>' + k[1] + "<small>" + ar(kinds[k[0]]) + "</small></button>";
    }).join("") + "</div></div>" : "";
    var copyText = "«" + plain(h.matn) + "» (" + c.title + "، رقم " + ar(h.n) + ")";
    // the margin: what is said about the text, beside it
    var note = function (cls, t, a, body, show2) { return '<div class="mnote' + (cls ? " " + cls : "") + '"' + (show2 ? ' data-show="' + show2 + '"' : "") + '><div class="mt"><span>' + t + "</span>" + (a || "") + "</div>" + body + "</div>"; };
    var wordsNote = function (k, t, cls) {
      var ws = WORDS.filter(function (y) { return y.k.indexOf(k) >= 0; });
      if (!ws.length) return "";
      return note(cls, t, "", ws.slice(0, 8).map(function (y) { var r = y.rows.filter(function (q) { return k === "gh" ? q[0] === "المعنى" || q[0] === "في الشرح" : k === "nm" ? q[0] === "العلَم" : q[0] === "البلاغة"; })[0]; return "<b>" + esc(y.w) + "</b>" + (r ? ": " + esc(r[1]) : ""); }).join("<br>") + (ws.length > 8 ? "<br>وغيرها في النص." : ""), k);
    };
    var prints = (ev.prints || []).map(function (p) { return { print: R.versions.label(p.print), text: p.text }; });
    var printsLine = function (ps) {
      var by = function (t) { return ps.filter(function (p) { return p.text === t; }); }, names = function (xs) { return xs.slice(0, 2).map(function (p) { return "<b>" + esc(p.print) + "</b>"; }).join("؛ ") + (xs.length > 2 ? "؛ و" + count(xs.length - 2, ["طبعة أخرى", "طبعتين أخريين", "طبعات أخرى", "طبعة أخرى"]) : ""); };
      var a = by("agrees"), d = by("differs"), x = by("not found");
      return [a.length ? "يتفق حرفاً بحرف مع: " + names(a) + "." : "", d.length ? "وفي بعض كلماته خلاف مع: " + names(d) + "." : "", x.length ? "ولم يجده البرنامج في " + count(x.length, ["طبعة واحدة", "طبعتين", "طبعات", "طبعة"]) + "." : ""].filter(Boolean).join("<br>").replace(/^و/, "");
    };
    var margin = wordsNote("gh", "الغريب", "l") + wordsNote("nm", "الأعلام", "v") + wordsNote("rh", "البلاغة", "o") +
      (WORDS.length ? "" : note("o", "الغريب والأعلام والبلاغة", "", "لم يعلّمها وكيل بعد. يعلّم الوكيل الكلمات الغريبة بموادها في المعاجم، والأعلام، وصور البلاغة، فتظهر على كلماتها في النص." + '<div style="margin-top:8px">' + R.give(R.cmdTask("gloss/hadith/" + h.id)) + "</div>")) +
      note(A > 1 ? "v" : held ? "o" : "", "النص في المصادر", '<a href="#editions" data-r2go="#editions">التفصيل</a>', prints.length ? printsLine(prints) : n > 1 ? "في المكتبة " + count(n, COPIES) + " من الكتاب، لم يُقابَل النص بها بعد." : "نسخة واحدة في المكتبة حتى الآن.") +
      '<div id="m-sharh" hidden></div>' +
      note(owners ? (owners >= 2 ? "v" : "o") : "o", "السند", '<a href="#chain-sec" data-r2go="#chain-sec">اعرضه</a>', owners ? "قطّعه " + count(owners, ["وكيل واحد", "وكيلان", "وكلاء", "وكيلاً"]) + " إلى " + count(h.chain.men.length, ["راوٍ واحد", "راويين", "رواة", "راوياً"]) + (owners < 2 ? "، وينتظر وكيلاً ثانياً يؤكد التقطيع." : ".") : "لم يقطّعه وكيل بعد.") +
      note("", "في الكتب الأخرى", h.links.length ? '<a href="#par-sec" data-r2go="#par-sec">اعرضها</a>' : "", h.links.length ? count(h.links.length, NARR) + " قريبة: " + Object.keys(h.links.reduce(function (o, l) { o[l.col] = 1; return o; }, {})).map(function (k) { return (byKey[k] || { short: k }).short; }).join("، ") + "." : "لم يجده البرنامج في الكتب الأخرى.");
    // previous and next: in the chapter's list, else the chapter's other pages or the next chapter
    var i0 = (list || []).map(function (y) { return y.id; }).indexOf(h.id), pv = i0 > 0 ? list[i0 - 1] : null, nx = i0 >= 0 && i0 < list.length - 1 ? list[i0 + 1] : null;
    var catchA = function (cls, y, fb) {
      if (y) return '<a class="' + cls + '" href="/hadith.html?h=' + encodeURIComponent(y.id) + '" rel="' + cls + '"><span>' + (cls === "prev" ? "السابقة، " : "التالية، ") + ar(y.n) + "</span><b>" + show(y.matn) + "</b></a>";
      if (fb) return '<a class="' + cls + '" href="' + fb[0] + '"><span>' + fb[1] + "</span><b>&nbsp;</b></a>";
      return '<a class="' + cls + '" aria-disabled="true"><span>' + (cls === "prev" ? "أول الباب" : "آخر الباب") + "</span><b>&nbsp;</b></a>";
    };
    var others = (list || []).filter(function (y) { return y.id !== h.id; });
    var chList = others.length ? R.sh("روايات الباب", count(list.length, NARR) + (x && x.count > list.length ? " من " + ar(x.count) : "")) + '<div class="r2-blist">' + list.map(function (y) {
      var cur = y.id === h.id;
      return '<a href="/hadith.html?h=' + encodeURIComponent(y.id) + '"' + (cur ? ' aria-current="page"' : "") + '><span class="no">' + ar(y.n) + '</span><span class="mt">' + show(y.matn) + '</span><span class="tg">' + (y.explained ? '<span class="tag l">شرح</span>' : "") + (y.links ? '<span class="tag">في الكتب الأخرى ' + ar(y.links) + "</span>" : "") + "</span></a>";
    }).join("") + "</div>" : "";
    var chainSec = h.chain && h.chain.owners && (h.chain.men || []).length
      ? R.sh("السند على طبقات الرواة", "طبقات تقريب التهذيب، من الصحابة إلى شيوخ " + esc(c.short), "chain-sec") + chainChart(h) +
        '<p class="hint" style="margin-top:10px">كل راوٍ في طبقته من تقريب التهذيب. القفزة بين طبقتين متباعدتين تُعلَّم ليُنظر فيها، ولا يُحكم بها على الحديث. يصير الربط موثوقاً إذا اتفق عليه ثلاثة.</p>' +
        R.sh("رجال السند", "كل اسم مربوط بترجمته") + rijalHtml(h)
      : R.sh("السند", "", "chain-sec") + '<div class="leaf r2-pad" id="chain"><p>لم يقطّع وكيل هذا السند بعد. يعلّم الوكيل رجاله بالترتيب، ويربط كل راوٍ بترجمته في تقريب التهذيب، ويفحص البرنامج أن كل راوٍ وشيخه من طبقتين متتاليتين.</p><p style="margin-top:10px">' + R.give(R.cmdTask("isnad/hadith/" + h.id)) + "</p></div>";
    view.innerHTML = path(crumbs) +
      '<div class="work-head hadith-head"><div><h1>' + esc(c.title) + "، رقم " + ar(h.n) + "</h1>" + (bab ? '<p class="bab">' + show(x.chapter || x.book) + "</p>" : "") + (meta ? '<p class="meta" style="margin-top:6px">' + meta + "</p>" : "") + "</div>" +
        '<span data-seal="' + spec + '" data-seal-size="80"></span></div>' +
      '<div class="lensbar" id="hadith-lens"><div class="seg mode" role="group" aria-label="طريقة العرض"><button type="button" data-own aria-pressed="false" data-mode="read">قراءة</button><button type="button" data-own aria-pressed="true" data-mode="study">دراسة</button></div>' + marksBar +
        '<div class="tools">' + R.toolsHtml() + '<button class="btn sm" type="button" data-copy="' + esc(copyText) + '" data-copy-msg="نُسخ النص مع مصدره"><svg><use href="#i-copy"/></svg>انسخ مع مصدره</button></div></div>' +
      '<div class="reader"><article class="sheet"><div class="runhead"><span>' + esc(c.title) + (x && x.book ? "، " + show(x.book) : "") + "</span><span>الرواية " + ar(h.n) + (total ? " من " + fmt(total) : "") + "</span></div>" +
        edsHtml(h, c) +
        '<p class="isnad-text" id="isnad">' + fmtText(owners ? chainHtml(h.chain) : show(h.isnad), true) + "</p>" +
        '<div class="matn' + (said ? " said" : "") + '" id="matn"' + (said ? ' title="من كلام النبي ﷺ"' : "") + ">" + (quoted ? '<span class="r2-q">' + fmtText(matnHtml) + "</span>" : fmtText(matnHtml)) + ' <span class="r2-hno" title="رقم الرواية في ' + esc(c.title) + '">' + ar(h.n) + "</span></div>" +
        (h.comment ? '<p class="r2-cmt">' + show(h.comment) + "</p>" : "") +
        '<p class="r2-ednote" hidden></p>' +
        '<p class="hint">النص من طبعة الكتاب كما في OpenITI. لا يكتب الوكلاء حديثاً، ولا يحكم الموقع على حديث.</p>' +
        explainHtml(ex) +
        (nav || list ? '<div class="catch">' + catchA("prev", pv, nav && nav.prev) + catchA("next", nx, nav && nav.next) + "</div>" : "") +
      '</article><aside class="margin">' + margin + "</aside></div>" +
      '<div class="study">' + chainSec +
        R.sh("في الكتب الأخرى", "ما يخالف لفظ " + esc(c.short) + " ملوّن", "par-sec") + parallelsHtml(h) +
        '<div id="takhrij"></div>' +
        '<section id="editions-sec" hidden>' + R.sh("الحديث في طبعات الكتاب", "كل طبعة، وما تخالف فيه", "editions") + '<div class="r2-vin"></div></section><div id="eds-more"></div>' +
        '<div id="refs"></div>' + chList +
        R.sh("كل ما عُمل على هذه الرواية") + '<div class="worklog" id="work"></div></div>';
    D.drawSeals(view);
    foldExplain(view);
    wireEds(view, h);
    R.lens(pg);
    // hovering a man lights him in the chain, the chart and the list
    view.addEventListener("mouseover", function (e) { var t = e.target.closest("[data-n]"); if (t) $$('#view [data-n="' + t.dataset.n + '"]').forEach(function (q) { q.classList.add("hot"); }); });
    view.addEventListener("mouseout", function (e) { var t = e.target.closest("[data-n]"); if (t) $$('#view [data-n="' + t.dataset.n + '"]').forEach(function (q) { q.classList.remove("hot"); }); });
    // a marked word opens its card in the drawer (not while reading)
    var openWord = function (el) {
      if (document.body.classList.contains("readmode")) return;
      var y = WORDS[+el.dataset.wi]; if (!y) return;
      var on = y.k.filter(function (k) { return pg.classList.contains("m-" + k); });
      if (!on.length) return;
      D.openDrawer(y.w, y.k.map(function (k) { return { gh: "الغريب", nm: "علَم", rh: "البلاغة" }[k]; }).join("، "), wordInfo(y));
    };
    view.addEventListener("click", function (e) {
      var w = e.target.closest(".mk[data-wi]"); if (w) { openWord(w); return; }
      var g = e.target.closest("[data-r2go]"); if (g && !g.closest(".worklog")) { e.preventDefault(); R.goTo(g.dataset.r2go); }
    });
    view.addEventListener("keydown", function (e) { if (e.key === "Enter") { var w = e.target.closest(".mk[data-wi]"); if (w) openWord(w); } });
    // ← and → turn to the next and previous narration
    document.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test((e.target && e.target.tagName) || "")) return;
      var a = e.key === "ArrowLeft" ? $(".catch a.next[href]") : e.key === "ArrowRight" ? $(".catch a.prev[href]") : null;
      if (a) location.href = a.href;
    });
    // the evidence behind the seal: where the text is from, what was checked, how to cite it
    var sources = function () { return R.sources(c.work, ["digital", c.title + " في OpenITI", "النص المعروض هنا، كما في هذا الإصدار"]); };
    D.sealInfo = function () {
      var cite = citeBase.replace(/\.?\s*$/, "") + citeAdd;
      return { title: "دليل الرواية", sub: c.title + "، رقم " + ar(h.n), html:
        R.dsec("المصادر") + R.dsources(sources()) + prints.map(function (p) { return R.drow(esc(p.print), p.text === "agrees" ? '<span class="tag v">يتفق حرفاً بحرف</span>' : p.text === "differs" ? '<span class="tag o">يخالف في كلمات</span>' : '<span class="tag">لم يوجد فيها</span>'); }).join("") +
        R.dsec("الفحص") + R.dchecks([[1, "حروف الرواية منقولة من الطبعة كما هي، لا يكتب وكيل منها حرفاً"], [1, "لا حكم على حديث في الموقع، ولا درجة إلا ما نصّ عليه الكتاب نفسه"],
          [!!owners, owners ? "رجال السند علّمهم " + count(owners, ["وكيل واحد", "وكيلان", "وكلاء", "وكيلاً"]) + "، وفحص البرنامج الطبقات" : "لم يقطّع وكيل السند بعد"]].concat(prints.length ? [[1, "قابل البرنامج النص كلمة بكلمة بما وجده من طبعات الكتاب"]] : n > 1 ? [[0, "في المكتبة نسخ أخرى من الكتاب لم يُقابَل النص بها بعد"]] : [[0, "في المكتبة نسخة واحدة من الكتاب حتى الآن"]])) +
        R.dsec("استشهد") + R.cite(cite) +
        '<p class="hint" style="margin-top:18px"><a href="/report.html?kind=hadith&amp;id=' + encodeURIComponent(h.id) + '">عندك طبعة تروي هذا الحديث بلفظ آخر؟ أرسل صورة صفحتها</a></p><p class="hint"><a href="/quality.html">ما معنى الختم؟</a></p>' };
    };
    R.versions.cite("hadith", h.id).then(function (add) { citeAdd = add || ""; }).catch(function () {});
    // what other prints say about this narration's text; the commentaries that quote it are witnesses to its wording
    var edSec = $("#editions-sec"), edBox = $("#editions-sec .r2-vin");
    fetch("/api/links?task=" + encodeURIComponent("sharh/" + h.id)).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (d) {
      var ls = (d && d.links) || [];
      var q = ls.map(function (l) { return { name: (l.source && (l.source.title || l.source.book)) || "شرح" }; });
      if (ls.length) {
        var names = {}; ls.forEach(function (l) { names[(l.source && (l.source.title || l.source.book)) || "شرح"] = 1; });
        $("#m-sharh").outerHTML = note("", "في الشروح", '<a href="#refs" data-r2go="#refs">اعرضها</a>', '<div class="srcs">' + Object.keys(names).map(function (k) { return "<b>«" + esc(k) + "»</b>"; }).join("") + "</div>" + R.owned(Math.max.apply(null, ls.map(function (l) { return l.owners || 1; }))) + ".");
      }
      R.versions.unit(edBox, "hadith", h.col, h.id, { quoted: q }).then(function (ok) { if (ok) edSec.hidden = false; });
    });
    // «الرواية في كتب أخرى»: the same narration in the other collections, through the same Companion
    fetch("/api/links?task=" + encodeURIComponent("takhrij/" + h.id)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.links || !d.links.length) return;
      $("#takhrij").innerHTML = R.sh("في كتب أخرى عن الصحابي نفسه") + '<div class="leaf r2-lk-box">' + d.links.map(function (l) {
        var p = String(l.ref).split("/"), lc = byKey[p[0]];
        return '<div class="r2-dr"><span><a href="/hadith.html?h=' + encodeURIComponent(l.ref) + '"><b>' + esc(lc ? lc.title : p[0]) + " " + ar(p[1]) + "</b></a>" + (l.companion ? "، عن " + esc(l.companion) : "") + '</span><span class="meta">' + (l.owners > 1 ? "اتفق عليه " + (l.owners === 2 ? "وكيلان" : ar(l.owners) + (l.owners <= 10 ? " وكلاء" : " وكيلاً")) : "ينتظر وكيلاً ثانياً") + "</span></div>";
      }).join("") + '<p class="hint" style="margin-top:10px">وجدها البرنامج بألفاظ متنها، وأكّد الوكلاء أن سندها ينتهي إلى الصحابي نفسه. لا حكم هنا على حديث ولا على سند.</p></div>';
    }).catch(function () {});
    // the narration in copies the comparison program did not line up, and the evidence for a difference
    var em = $("#eds-more"); R.place(em, "hadith/" + h.id); R.difev(em, "hadith/" + h.id);
    var refs = $("#refs"); R.ref(refs, "sharh", "hadith/" + h.id); R.ref(refs, "nihaya", "hadith/" + h.id);
    R.work($("#work"), "hadith", h.id, { saidByProgram: saidByProgram });
  };

  /* ---------------- the shelf: the collections ---------------- */
  if (!col && !hid) {
    intro.hidden = false; view.hidden = true;
    var list = function (works) {
      var size = function (c) { var w = works.filter(function (y) { return y.href === "/hadith.html?c=" + c.key; })[0]; return w ? w.size : 0; };
      $("#books").innerHTML = COLS.map(function (c) {
        var s = size(c), n = R.nSources(c.work);
        return '<a class="door-row" href="/hadith.html?c=' + c.key + '"><span class="dn">' + esc(c.title) + '</span><span class="dc">' + esc(c.author) + "، ت " + ar(c.died) + ' هـ</span><svg class="arr" width="18" height="18"><use href="#i-arrow"/></svg>' +
          '<span class="ds r2-ds">' + (s ? fmt(s) + " رواية، " : "") + (n > 1 ? "في المكتبة " + count(n, COPIES) : "نسخة واحدة") + "</span></a>";
      }).join("");
    };
    var works = [];
    list(works);
    dhadGet("/data/catalog.json", function (d) { works = d.works || []; list(works); });
    srcP.then(function () { list(works); });
    R.goals($("#goal"), { max: 1, filter: function (t) { return /hadith|isnad|bukhari|muslim/.test((t.id || "") + " " + (t.section || "") + " " + (t.prefix || "")); } });
    return;
  }
  intro.hidden = true;
  if (col && at && !hid) { location.replace("/hadith.html?h=" + encodeURIComponent(col + "/" + at)); return; }
  view.innerHTML = '<p class="loading" style="padding-top:40px">جارٍ التحميل…</p>';

  /** A chapter's narrations (a hundred to a page), with `focus` (the narration in full) as the page's subject. */
  var chapter = function (k, chs, x, pgn, focus) {
    var from = x.first + pgn * 100, to = Math.min(x.last, from + 99), i = chs.indexOf(x);
    var total = chs.reduce(function (t, y) { return t + (y.count || 0); }, 0);
    return getJson("/api/hadith?col=" + k + "&from=" + from + "&to=" + to).then(function (r) {
      var lst = r.hadiths || [];
      var nav = {
        prev: pgn > 0 ? ["/hadith.html?c=" + k + "&ch=" + x.ch + "&p=" + (pgn - 1), "ما قبله من الباب"] : i > 0 ? ["/hadith.html?c=" + k + "&ch=" + chs[i - 1].ch, "الباب السابق"] : null,
        next: to < x.last ? ["/hadith.html?c=" + k + "&ch=" + x.ch + "&p=" + (pgn + 1), "تتمة الباب"] : i < chs.length - 1 ? ["/hadith.html?c=" + k + "&ch=" + chs[i + 1].ch, "الباب التالي"] : null
      };
      if (focus) return srcP.then(function () { drawNarration(focus, x, lst, nav, total); });
      // The chapter's own address: its first narration opens, and the address becomes that narration's.
      if (!lst.length) { empty("لا روايات في هذا الباب."); return; }
      return getJson("/api/hadith?id=" + encodeURIComponent(lst[0].id)).then(function (h) {
        history.replaceState(null, "", "/hadith.html?h=" + encodeURIComponent(h.id));
        return srcP.then(function () { drawNarration(h, x, lst, nav, total); });
      });
    });
  };

  if (hid) {
    getJson("/api/hadith?id=" + encodeURIComponent(hid)).then(function (h) {
      if (h.error) { empty("لا حديث بهذا الرقم.", '<a href="/hadith.html">كتب الحديث</a>'); return; }
      return getJson("/api/hadith?col=" + h.col).then(function (d) {
        var chs = d.chapters || [], x = chs.filter(function (y) { return y.ch === h.ch; })[0];
        if (!x) return srcP.then(function () { drawNarration(h, null, [], null, 0); });
        return chapter(h.col, chs, x, Math.max(0, Math.floor((h.pos - x.first) / 100)), h);
      });
    }).catch(function (e) { if (e === 404 || e === 400) empty("لا حديث بهذا الرقم.", '<a href="/hadith.html">كتب الحديث</a>'); else fail(e); });
    return;
  }

  /* ---------------- a collection: its books and chapters ---------------- */
  var c = byKey[col];
  if (!c) { empty("لا كتاب بهذا الاسم.", '<a href="/hadith.html">كتب الحديث</a>'); return; }
  document.title = c.title + " | ضاد";
  Promise.all([getJson("/api/hadith?col=" + col), srcP]).then(function (res) {
    var chs = res[0].chapters || [];
    if (ch) {
      var x = chs.filter(function (y) { return y.ch === ch; })[0];
      if (!x) { empty("لا باب بهذا الرقم.", '<a href="/hadith.html?c=' + col + '">' + esc(c.title) + "</a>"); return; }
      return chapter(col, chs, x, page, null);
    }
    // the books («كتب») as an index: each opens to its chapters, one at a time
    var BAB = ["باب واحد", "بابان", "أبواب", "باباً"], books = [], total = 0;
    chs.forEach(function (y) {
      total += y.count || 0;
      var k = books[books.length - 1];
      if (!k || k.name !== y.book) { k = { name: y.book, id: "k" + y.ch, chs: [], n: 0 }; books.push(k); }
      k.chs.push(y); k.n += y.count || 0;
    });
    var nb = books.length, html = books.map(function (k) {
      return '<details class="r2-ktb" name="r2-kitab" id="' + k.id + '"' + (nb === 1 ? " open" : "") + '><summary><span class="kt">' + show(k.name || c.title) + '</span><span class="m">' + count(k.chs.length, BAB) + "، " + count(k.n, NARR) + '</span></summary><div class="r2-chs">' + k.chs.map(function (y) {
        return '<a class="pr" href="/hadith.html?c=' + col + "&ch=" + y.ch + '"><span class="no">' + ar(y.from_n || y.first) + '</span><span class="fl">' + show(y.chapter || y.book || "—") + '</span><span class="m">' + count(y.count, NARR) + "</span></a>";
      }).join("") + "</div></details>";
    }).join("");
    var n = R.nSources(c.work), spec = sealSpec(n, 1, 0);
    D.sealInfo = function () {
      return { title: "دليل الكتاب", sub: c.title, html: R.dsec("المصادر") + R.dsources(R.sources(c.work, ["digital", c.title + " في OpenITI", "النص المعروض هنا"])) +
        R.dsec("الفحص") + R.dchecks([[1, "النص منقول من الطبعة كما هو"], [1, "لا حكم على حديث في الموقع"]].concat(n > 1 ? [[0, "نسخ الكتاب الأخرى لم يُقابَل النص بها بعد"]] : [])) + '<p class="hint" style="margin-top:18px"><a href="/quality.html">ما معنى الختم؟</a></p>' };
    };
    view.innerHTML = path([["الحديث", "/hadith.html"], [esc(c.title), ""]]) +
      '<div class="work-head"><div><h1>' + esc(c.title) + '</h1><p class="by">' + esc(c.author) + "، ت " + ar(c.died) + " هـ</p></div>" + '<span data-seal="' + spec + '" data-seal-size="86"></span></div>' +
      '<div class="facts r2-facts"><div><b>' + fmt(total) + "</b><span>" + D.nf(total, NARR) + "</span></div><div><b>" + fmt(chs.length) + "</b><span>" + D.nf(chs.length, ["باب", "بابان", "أبواب", "باباً"]) + "</span></div><div><b>" + fmt(nb) + "</b><span>" + D.nf(nb, ["كتاب", "كتابان", "كتب", "كتاباً"]) + "</span></div><div><b>" + fmt(n) + "</b><span>" + D.nf(n, COPIES) + " في المكتبة</span></div></div>" +
      '<div class="anatomy r2-anat"><div class="leaf r2-vwork" hidden></div><div class="r2-rec"></div></div>' +
      R.sh("الكتب والأبواب", "بترتيب الطبعة") + '<div class="r2-kitabs">' + html + "</div>";
    D.drawSeals(view);
    // the collection read against its other editions, and what each copy says of its print («سجل الطبعة»)
    R.versions.work($(".r2-vwork", view), "hadith", c.key);
    R.record($(".r2-rec", view), R.hadithWork(c.key));
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) { if (t.tagName === "DETAILS") t.open = true; t.scrollIntoView({ block: "start" }); } }
  }).catch(fail);
})();
