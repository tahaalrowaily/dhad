/* ضاد — part.html: a part of a book, with the verses and ayat it quotes, its other layers, its other editions, and
   the scanned print of the book beside it when the library has one.
   ?id=citation/<book>/part000 [&at=start-end] [&ed=<edition>] ; data: /api/part, /api/scans, /data/sources.json */
(function () {
  "use strict";
  var D = window.D, R = window.R3, $ = D.$, $$ = D.$$, ar = D.ar, fmt = D.fmt, esc = D.esc, count = D.count;
  var id = D.qs("id"), text = $("#text"), at = /^(\d+)-(\d+)$/.exec(D.qs("at") || ""), ed = D.qs("ed");
  R.mode(); R.selmenu();
  if (!id) { text.innerHTML = '<div class="empty"><b>لم يُحدَّد جزء</b><p><a href="/books.html">اختر من الكتب</a></p></div>'; $(".runhead").hidden = true; $("#pnav").hidden = true; return; }
  // The hadith collections live in the hadith section only (one page a narration): an old link to a part goes to
  // its first narration there, in its chapter.
  var hp = /^citation\/(\d{4}(?:Bukhari|Muslim|AbuDawudSijistani|Tirmidhi|Nasai|IbnMaja|MalikIbnAnas|IbnHanbal)\.[^/]+)\/part(\d+)$/.exec(id);
  if (hp) {
    R.json("/data/hadith-parts.json").then(function (m) { var b = m[hp[1]], n = b && b.n[Number(hp[2]) - 1]; location.replace(!b ? "/hadith.html" : "/hadith.html?c=" + b.c + (n ? "&n=" + n : "")); }).catch(function () { location.replace("/hadith.html"); });
    return;
  }
  var unit = id.replace(/^citation[/]/, ""), book = unit.split("/")[0];
  // Highlighted stretches of the text: the place asked for (?at=), or the words that differ in another edition.
  var HL = at && !ed ? [{ s: +at[1], e: +at[2], cls: "focus" }] : [];

  // The part is OpenITI mARkdown: "# " opens a paragraph, "~~" continues one, "### |" is a heading,
  // PageV01P004 marks a printed page, ms007 a milestone. Quotations are offsets into this exact text.
  var pages = [];
  function render(src, found, extra) {
    var RG = HL.concat(extra || []), marks = found, mi = 0, cur = null, out = [];
    function open() { out.push('<span class="cite ' + (marks[cur].kind === "quran" ? "quran" : "poem") + (marks[cur].label === "near" ? " near" : "") + '" data-i="' + cur + '">'); }
    // A stretch of plain text, cut wherever a highlighted range (?at=, another edition's word, a layer) starts
    // or ends; ranges may overlap (a narrator inside a chain), so each piece is wrapped in every range over it.
    function put(a, e) {
      var rs = RG.filter(function (r) { return r.s < e && r.e > a; });
      if (!rs.length) { out.push(esc(src.slice(a, e))); return; }
      var pts = [a, e]; rs.forEach(function (r) { if (r.s > a && r.s < e) pts.push(r.s); if (r.e > a && r.e < e) pts.push(r.e); });
      pts = pts.sort(function (x, y) { return x - y; }).filter(function (x, i, l) { return !i || x !== l[i - 1]; });
      for (var k = 0; k < pts.length - 1; k++) {
        var x = pts[k], y = pts[k + 1], cov = rs.filter(function (r) { return r.s <= x && r.e >= y; });
        out.push(cov.map(function (h) { return '<span class="' + h.cls + (h.e === y ? " end" : "") + '"' + (h.title ? ' title="' + esc(h.title) + '" data-say="' + esc(h.title) + '"' : "") + ">"; }).join("") + esc(src.slice(x, y)) + cov.map(function () { return "</span>"; }).join(""));
      }
    }
    function plain(a, b) {
      while (a < b) {
        if (cur !== null) { var e = Math.min(b, marks[cur].end); put(a, e); a = e; if (a === marks[cur].end) { out.push("<sup>" + ar(cur + 1) + "</sup></span>"); cur = null; mi++; } }
        else {
          // A quotation that began inside a heading (already shown) opens here, never before where we are.
          while (mi < marks.length && marks[mi].end <= a) mi++;
          var nx = mi < marks.length ? Math.max(a, marks[mi].start) : Infinity, e2 = Math.min(b, nx); put(a, e2); a = e2; if (a === nx && a < b) { cur = mi; open(); }
        }
      }
    }
    function brk(html) { if (cur !== null) { out.push("</span>" + html); open(); } else out.push(html); }
    // Also: "# |" headings (al-Shamela and JK hadith books), @QB@ … @QE@ around a Quran quotation, "\ 12 \" the end
    // of a numbered hadith and " * " between its chain and its text: shown as headings, ﴿ ﴾, nothing and a space.
    var tok = /(^|\n)#{1,3} \|+([^\n]*)|(^|\n)### \|*([^\n]*)|(^|\n)# |\n~~|%~%|PageV(\d+)P(\d+)|\bms\d+\b|#META#[^\n]*|@QB@|@QE@|\\(?:\s|~~|ms\d+|PageV\d+P\d+)*\d+(?:\s|~~|ms\d+|PageV\d+P\d+)*\\|(?<=\s|~~)\*(?=\s)/g, i = 0, m;
    function heading(s) { return esc(s.replace(/PageV\d+P\d+|\bms\d+\b/g, " ").replace(/\s+/g, " ").trim()).replace(/@QB@\s*([\s\S]*?)\s*@QE@/g, "﴿$1﴾").replace(/@Q[BE]@/g, ""); }
    out.push("<p>");
    while ((m = tok.exec(src))) {
      plain(i, m.index); i = m.index + m[0].length;
      if (m[2] !== undefined || m[4] !== undefined) brk("</p><h3>" + heading(m[2] !== undefined ? m[2] : m[4]) + "</h3><p>");
      else if (m[0] === "@QB@") brk("﴿");
      else if (m[0] === "@QE@") brk("﴾");
      else if (m[0] === "*" || /^\\/.test(m[0])) continue;
      else if (/# $/.test(m[0])) brk("</p><p>");
      else if (m[0] === "\n~~") brk(" ");
      else if (m[0] === "%~%") brk('<span class="gapv"></span>'); // the gap between the two halves of a verse
      else if (m[6]) { pages.push([+m[6], +m[7]]); brk('<button type="button" class="pgm" data-vol="' + +m[6] + '" data-p="' + +m[7] + '" title="رقم الصفحة في الطبعة المنقول عنها">ص ' + ar(+m[7]) + "</button>"); }
    }
    plain(i, src.length);
    if (cur !== null) out.push("</span>");
    out.push("</p>");
    return out.join("").replace(/<p>\s*<\/p>/g, "");
  }
  // A paragraph that is one verse («صدر %~% عجز») is set as a diwan sets it, its halves side by side.
  function setVerses() {
    $$("p", text).forEach(function (p) {
      var g = $$(".gapv", p); if (g.length !== 1 || g[0].parentNode !== p) return;
      var a = [], b = [], side = a, tail = [];
      [].slice.call(p.childNodes).forEach(function (n) { if (n === g[0]) { side = b; return; } if (n.nodeType === 1 && n.matches(".pgm")) { tail.push(n); return; } side.push(n); });
      var words = function (l) { return l.map(function (n) { return n.textContent; }).join("").trim().split(/\s+/).length; };
      if (words(a) > 13 || words(b) > 13 || words(a) < 2 || words(b) < 2) return;
      var half = function (l) { var h = document.createElement("span"), t = document.createElement("span"); h.className = "vh"; t.className = "vt"; l.forEach(function (n) { t.appendChild(n); }); h.appendChild(t); return h; };
      var sp = document.createElement("span"); sp.className = "vsep"; sp.textContent = " … ";
      p.textContent = ""; p.classList.add("vrow"); p.appendChild(half(a)); p.appendChild(sp); p.appendChild(half(b));
      tail.reverse().forEach(function (n) { p.after(n); });
    });
    R.verses(text);
  }

  function cut(x) { return x.split("~~").join("").replace(/PageV\d+P\d+|\bms\d+\b|%~%|#/g, " ").replace(/\s+/g, " ").trim(); }
  function note(cls, title, html, go) { return '<div class="mnote ' + cls + '"><div class="mt"><span>' + title + "</span>" + (go || "") + "</div>" + html + "</div>"; }
  var SUR = {}, refs = {};
  function refLine(ref) {
    var r = refs[ref] || {};
    if (ref.indexOf("quran/") === 0) {
      var sa = ref.slice(6), sv = sa.split(":");
      return '<div class="r3-ref"><p class="t q">﴿' + esc(r.display) + '﴾</p><p class="meta">' + (SUR[sv[0]] ? "سورة " + esc(SUR[sv[0]]) : "السورة " + ar(sv[0])) + "، الآية " + ar(sv[1]) + '، <a href="/quran.html?s=' + esc(sa.replace(":", "#v")) + '">افتحها في المصحف</a></p></div>';
    }
    var pid = ref.replace(/^poem\//, "meter/").replace(/#\d+$/, ""), m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(r.source || ""), lic = m ? m[2] : "";
    return '<div class="r3-ref"><p class="t">' + esc(r.display) + '</p><p class="meta">' + esc(m ? m[1] : r.source) + '، <a href="/poem.html?id=' + encodeURIComponent(pid) + '">القصيدة</a>' + (lic ? '، <bdi dir="ltr" title="' + esc(lic) + '">' + esc(lic.replace(/^(OpenITI)\s+[^،,\s]+[،,]?\s*/, "$1 ")) + "</bdi>" : "") + "</p></div>";
  }
  var pad = function (n) { return ("00" + n).slice(-3); }, base = id.replace(/part\d+$/, "");
  var go = function (n, e) { return "/part.html?id=" + encodeURIComponent(base + "part" + pad(n)) + (e ? "&ed=" + encodeURIComponent(e) : ""); };
  // Moving through the parts: the neighbours under the text, a number to jump to, and the arrow keys.
  function pager(b, e) {
    var near = function (n, cls, label) { return n >= 1 && n <= b.parts ? '<a class="' + cls + '" href="' + go(n, e) + '"><span>' + label + "</span><b>الجزء " + ar(n) + "</b></a>" : "<span></span>"; };
    $("#pnav").innerHTML = near(b.part - 1, "next", "→ السابق") + near(b.part + 1, "prev", "التالي ←");
    var j = $("#jump");
    j.innerHTML = '<a class="btn sm quiet" href="' + go(1, e) + '"' + (b.part === 1 ? " hidden" : "") + '>الأول</a><label for="jn">الجزء</label><input id="jn" inputmode="numeric" autocomplete="off" value="' + ar(b.part) + '"><span>من ' + fmt(b.parts) + '</span><button class="btn sm">اذهب</button><a class="btn sm quiet" href="' + go(b.parts, e) + '"' + (b.part === b.parts ? " hidden" : "") + ">الأخير</a>";
    j.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var n = parseInt(String($("#jn").value).replace(/[٠-٩]/g, function (c) { return "٠١٢٣٤٥٦٧٨٩".indexOf(c); }), 10);
      if (!n || n < 1 || n > b.parts) { D.toast("الأجزاء من ١ إلى " + fmt(b.parts)); return; }
      location.href = go(n, e);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) || ev.target.closest(".r3-pv,[role=dialog]")) return;
      var n = ev.key === "ArrowLeft" ? b.part + 1 : ev.key === "ArrowRight" ? b.part - 1 : 0;
      if (n >= 1 && n <= b.parts) location.href = go(n, e);
    });
    $("#sub").hidden = false; $("#part-lens").hidden = false;
  }

  Promise.all([R.json("/api/part/" + encodeURIComponent(id) + (ed ? "?edition=" + encodeURIComponent(ed) : "")), R.json("/data/suras.json").catch(function () { return []; })]).then(function (two) {
    var d = two[0], b = d.book || {}, found = (d.found || []).slice().sort(function (a, c) { return a.start - c.start; }), view = d.view;
    two[1].forEach(function (x) { SUR[x.n] = x.name; }); refs = d.refs || {};
    var link = function (extra) { return "/part.html?id=" + encodeURIComponent(id) + (extra || ""); };
    document.title = "الجزء " + ar(b.part) + " من " + b.title + (view ? "، " + view.label : "") + " | ضاد";
    $("#title").textContent = b.title; $("#crumb").textContent = b.title; $("#crumb").href = "/books.html?b=" + encodeURIComponent("citation/" + book);
    $("#where").textContent = "الجزء " + ar(b.part);
    $("#by").textContent = b.author + "، الجزء " + ar(b.part) + " من " + fmt(b.parts) + (view ? "، " + view.label : "");
    $("#rh1").textContent = b.title + "، " + b.author; $("#rh2").textContent = "الجزء " + ar(b.part) + " من " + fmt(b.parts);
    R.dispute(id, $("#by"));
    R.fsz($("#tools"));
    var cite = b.author + "، " + b.title + "، الجزء " + ar(b.part) + "، في ضاد: dhadproject.org/part.html?id=" + id;
    $("#read").setAttribute("data-cite", cite);
    $("#tools").insertAdjacentHTML("beforeend", '<button type="button" class="btn sm" data-copy="' + esc(cite) + '" data-copy-msg="نُسخ المصدر"><svg><use href="#i-copy"/></svg>انسخ المصدر</button>');
    pager(b, view && view.edition);
    // The edition switch: the task's own edition (quotations marked) and any other edition of this part.
    if ((d.editions || []).length) {
      var own = ((d.source && d.source.path) || "").split("/").pop().replace(/\.(completed|mARkdown)$/, "").replace(/-ara\d+$/, "").split(".").pop();
      $("#eds").innerHTML = '<span class="lab">النسخة</span><a class="chip" href="' + link() + '"' + (view ? "" : ' aria-pressed="true" aria-current="true"') + ">المعتمدة <small>" + esc(own) + "</small></a>" +
        d.editions.map(function (e) { return '<a class="chip" href="' + link("&ed=" + encodeURIComponent(e.id)) + '"' + (view && view.edition === e.id ? ' aria-pressed="true" aria-current="true"' : "") + ">" + esc(e.label) + "</a>"; }).join("");
      $("#eds").hidden = false;
    }
    var side = $("#side");
    if (view) {
      HL = view.diffs.map(function (x) { return { s: x.start, e: x.end, cls: "dif", title: "في النسخة المعتمدة: " + x.other }; });
      $("#facts").textContent = "كلمات تختلف عن النسخة المعتمدة: " + fmt(view.diffs.length);
      text.innerHTML = render(view.text, []); setVerses();
      side.innerHTML = note("o", "بين النسختين", "<p>هذا نص الجزء كما في " + esc(view.label) + '. الكلمات المعلَّمة تختلف عن <a href="' + link() + '">النسخة المعتمدة</a>، والاقتباسات معلَّمة هناك.</p><ul class="r3-n plain">' +
        view.diffs.map(function (x) { return "<li>هنا «" + esc(view.text.slice(x.start, x.end)) + "»، وفي المعتمدة «" + esc(x.other) + "»</li>"; }).join("") + "</ul>");
      var vs = view.source || {};
      $("#cr").innerHTML = 'النص من <a href="https://github.com/' + esc(vs.repo) + "/blob/" + esc(vs.commit) + "/" + esc(vs.path) + '" rel="noopener">OpenITI</a> بترخيص <bdi dir="ltr">' + esc(vs.license) + "</bdi>.";
      R.loadSources().then(function () { print(b); });
      return;
    }
    $("#facts").textContent = count(b.words, ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"]) + "، والاقتباسات المعلَّمة " + fmt(found.length);

    /* ---- the layers over this text: quotations, possible slips, other editions, rhymed prose, and what agents
       marked (headings and verses inside the prose, chains of narrators), solid once three owners agree ---- */
    var LY = d.layers || {}, slips = (d.slips || []).filter(function (s) { return s.kind !== "edition"; }), edSlips = (d.slips || []).filter(function (s) { return s.kind === "edition"; });
    var runs = (d.saj || {}).runs || [], ST = { heading: "عنوان", verse: "شعر" }, IS = { chain: "سند", narrator: "راوٍ" };
    var ownN = function (n) { return "علّمه " + count(n, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]); };
    var marked = function (layer, M) { return ((LY[layer] || {}).marks || []).filter(function (m) { return M[m.label]; }).map(function (m) { return { s: m.start, e: m.end, cls: "ly ly-" + layer + (m.label === "narrator" ? " b" : "") + (m.owners < 3 ? " pend" : ""), title: M[m.label] + "، " + ownN(m.owners) }; }); };
    var VS = (LY.verse || {}).verses || [];
    var extra = [].concat(
      slips.map(function (s) { return { s: s.start, e: s.end, cls: "ly ly-slips", title: "في المصدر «" + (s.ref_words || "لا شيء") + "»" }; }),
      edSlips.map(function (s) { return { s: s.start, e: s.end, cls: "ly ly-editions", title: "في نسخة أخرى «" + (s.ref_words || "لا شيء") + "»" }; }),
      [].concat.apply([], runs.map(function (r) { return r.clauses.map(function (c) { return { s: c[0], e: c[1], cls: "ly ly-saj", title: "سجع على حرف «" + r.letter + "»" }; }); })),
      marked("structure", ST), marked("isnad", IS),
      VS.map(function (v, k) { return { s: v.at[0], e: v.at[1], cls: "vs" + k }; }));
    text.innerHTML = render(d.text, found, extra);
    // Each verse is set as a verse; one the agents vowelled keeps both forms, swapped by the «الشعر» button.
    var swaps = VS.map(function (v, k) {
      var f = $(".vs" + k, text), p = f && f.closest("p"); if (!p) return null;
      if (!$(".gapv", p) && !p.classList.contains("r3-one") && p.textContent.trim().split(/\s+/).length <= 13) p.classList.add("r3-one");
      if (!v.sadr_v) return null;
      var q = document.createElement("p"); q.className = "vrow";
      q.innerHTML = '<span class="vh"><span class="vt">' + esc(v.sadr_v) + '</span></span><span class="vsep"> … </span><span class="vh"><span class="vt">' + esc(v.ajuz_v) + "</span></span>";
      var w = document.createElement("p"); w.className = "r3-vf"; w.innerHTML = "<b>البحر " + esc(v.meter_ar) + "</b>، " + esc(v.sadr_feet) + " / " + esc(v.ajuz_feet);
      return { p: p, q: q, w: w };
    }).filter(Boolean);
    var verses = function (on) { swaps.forEach(function (x) { if (on && x.p.parentNode) { x.p.replaceWith(x.q); x.q.after(x.w); } else if (!on && x.q.parentNode) { x.w.remove(); x.q.replaceWith(x.p); } }); document.dispatchEvent(new Event("dhad:refit")); };
    setVerses();
    var todo = function (x) { return x && x.task && x.status !== "done" ? [x.task] : []; };
    var has = function (layer, l) { return ((LY[layer] || {}).marks || []).some(function (m) { return m.label === l; }); };
    var items = [
      { k: "quotes", c: "lapis", name: "الاقتباسات", n: found.length, on: true, tasks: d.status !== "done" ? [id] : [] },
      { k: "slips", c: "rubric", name: "أخطاء محتملة", n: slips.length, on: true, tasks: [] },
      { k: "editions", c: "ochre", name: "اختلاف النسخ", n: edSlips.length, on: true, tasks: [] },
      { k: "verse", c: "verd", name: "تشكيل الشعر", n: (LY.verse || {}).n, on: true, tasks: (LY.verse || {}).tasks || [], toggle: verses },
      { k: "saj", c: "rubric", name: "السجع", n: runs.length, on: true, tasks: todo(LY.saj) },
      { k: "structure", c: "lapis", name: "العناوين والشعر", n: ((LY.structure || {}).marks || []).length, on: false, agree: true, tasks: todo(LY.structure) },
      { k: "isnad", c: "ochre", name: "الأسانيد", n: ((LY.isnad || {}).marks || []).length, on: false, agree: true, tasks: todo(LY.isnad) }
    ].filter(function (it) { return it.n || it.tasks.length; });
    var on = items.filter(function (it) { return it.n; }), zero = items.filter(function (it) { return !it.n; });
    var key = function () {
      var act = function (k) { return document.body.classList.contains("L-" + k); }, h = "";
      if (act("quotes") && found.length) h += "<span>" + (found.some(function (c) { return c.kind === "quran"; }) ? '<i style="--c:var(--verd)"></i>آية' : "") + (found.some(function (c) { return c.kind !== "quran"; }) ? '<i style="--c:var(--lapis)"></i>بيت مقتبس' : "") + "، اضغطه ليظهر مصدره</span>";
      if (act("isnad")) h += '<span><i style="--c:var(--ochre)"></i>سند' + (has("isnad", "narrator") ? '<i style="--c:var(--verd)"></i>راوٍ' : "") + "</span>";
      if (act("structure")) h += '<span><i style="--c:var(--lapis)"></i>عنوان أو شعر</span>';
      if (act("structure") || act("isnad")) h += '<span><i></i>اتفق عليه ثلاثة<i class="d"></i>علّمه أقل من ثلاثة</span>';
      if (zero.length) h += '<div class="r3-zero">لم يُعمل عليه بعد هنا: ' + zero.map(function (it) { return '<button type="button" data-copy="' + esc(R.cmdTask(it.tasks[0])) + '" data-copy-msg="نُسخ الطلب، الصقه عند وكيلك" title="انسخ الطلب لوكيلك">' + it.name + "</button>"; }).join("") + "</div>";
      $("#key").innerHTML = h;
    };
    if (on.length) {
      $("#layers").innerHTML = '<span class="lab">علّم في النص</span><div class="marks" role="group" aria-label="ما يُعلَّم في النص">' + on.map(function (it) { return '<button type="button" data-k="' + it.k + '" aria-pressed="' + it.on + '" style="--c:var(--' + it.c + ')"><i></i>' + it.name + "<small>" + fmt(it.n) + "</small></button>"; }).join("") + "</div>";
      $("#layers").hidden = false;
      on.forEach(function (it) { document.body.classList.toggle("L-" + it.k, it.on); if (it.toggle) it.toggle(it.on); });
      $("#layers").addEventListener("click", function (e) {
        var x = e.target.closest("[data-k]"); if (!x) return;
        var it = on.filter(function (y) { return y.k === x.dataset.k; })[0], v = x.getAttribute("aria-pressed") !== "true";
        x.setAttribute("aria-pressed", String(v)); document.body.classList.toggle("L-" + it.k, v); if (it.toggle) it.toggle(v); key();
      });
    }
    key();

    /* ---- the margin: the source of each quotation, the rhymed prose, what other editions have ---- */
    var slipsIn = function (c) { return (d.slips || []).filter(function (s) { return s.start >= c.start && s.end <= c.end; }).map(function (s) { return '<p class="r3-slip">في الكتاب «' + esc(s.book_words || "لا شيء") + "»، وفي المصدر «" + esc(s.ref_words || "لا شيء") + "»</p>"; }).join(""); };
    var by = function (c) { return c.by === "baseline" ? "وجده البحث الآلي" : 'وجده <bdi dir="ltr">@' + esc(c.by) + "</bdi>"; };
    side.innerHTML = '<div id="pnote" hidden></div>' +
      note("l", "الحواشي، مصادر الاقتباسات", found.length ? '<ol class="r3-n" id="notes">' + found.map(function (c, i) {
        return '<li id="n' + i + '" data-i="' + i + '"><span class="num">' + ar(i + 1) + '</span><span class="meta">' + by(c) + (c.label === "near" ? "، مطابقة قريبة" : "") + "</span>" + c.refs.map(refLine).join("") + slipsIn(c) + "</li>";
      }).join("") + "</ol>" : "<p>لا اقتباسات معلَّمة بعد.</p>") +
      (runs.length ? note("", "السجع في هذا الجزء", '<ul class="r3-n plain">' + runs.map(function (r) {
        return '<li><a class="go" href="' + link("&at=" + r.clauses[0][0] + "-" + r.clauses[r.clauses.length - 1][1]) + '">الموضع</a><div class="r3-ref"><p class="t">' + r.clauses.map(function (c) { return esc(cut(d.text.slice(c[0], c[1]))); }).join(" / ") + '</p><p class="meta">على حرف «' + esc(r.letter) + "»</p></div></li>";
      }).join("") + '</ul><p class="meta">علّمه ' + count(d.saj.owners, ["وكيل واحد", "وكيلان", "وكلاء", "وكيلاً"]) + "، وفحص البرنامج أن الفقرات متتابعة وأنها تنتهي على حرف واحد.</p>") : "") +
      (edSlips.length ? note("o", "اختلاف النسخ", '<ul class="r3-n plain">' + edSlips.map(function (s) {
        return '<li><a class="go" href="' + link("&at=" + s.start + "-" + s.end) + '">الموضع</a><div class="r3-ref"><p class="t">…' + esc(s.before.slice(-30)) + " <b>" + esc(s.book_words) + "</b> " + esc(s.after.slice(0, 30)) + '…</p><p class="meta">في نسخة أخرى «' + esc(s.ref_words) + "»" + (s.likely === "ref" ? "، وهو الأرجح" : s.likely === "book" ? "، وما هنا هو الأرجح" : "") + "</p></div></li>";
      }).join("") + "</ul>", '<a href="/slips.html">كلها</a>') : "") +
      (d.status !== "done" ? note("", "قد يبقى فيه اقتباس", "آية بخطأ مطبعي أو بيت مقطّع قد يفوت البحث الآلي. يكمله وكيلك.", '<a href="/contribute.html">ساهم</a>') : "");

    function pick(i, jump) {
      $$(".cite.on,.r3-n li.on").forEach(function (x) { x.classList.remove("on"); });
      var mk = $$('.cite[data-i="' + i + '"]', text), nt = $("#n" + i), still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      mk.forEach(function (x) { x.classList.add("on"); });
      if (nt) { nt.classList.add("on"); if (!jump && side.scrollHeight > side.clientHeight + 4) side.scrollTop += nt.getBoundingClientRect().top - side.getBoundingClientRect().top - 60; }
      if (jump && mk[0]) mk[0].scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    }
    var showQuote = function (i) {
      var c = found[i]; if (!c) return; pick(i);
      D.openDrawer(c.kind === "quran" ? "آية في هذا الموضع" : "بيت في هذا الموضع", "الاقتباس " + ar(i + 1) + " في الجزء " + ar(b.part),
        '<p class="r3-dact"><span class="tag ' + (c.label === "near" ? "o" : "v") + '">' + (c.label === "near" ? "مطابقة قريبة" : "مطابق حرفاً بحرف") + '</span><span class="hint">' + by(c) + "</span></p>" + c.refs.map(refLine).join("") + slipsIn(c));
    };
    $$(".cite[data-i]", text).forEach(function (x, k, all) { if (k && all[k - 1].dataset.i === x.dataset.i) return; x.tabIndex = 0; x.setAttribute("role", "button"); });
    var act = function (e) {
      if (document.body.classList.contains("readmode") || String(window.getSelection())) return;
      var c = e.target.closest(".cite[data-i]"), l = e.target.closest("[data-say]");
      if (c && document.body.classList.contains("L-quotes")) { e.preventDefault(); showQuote(+c.dataset.i); }
      else if (l && /ly-(\w+)/.test(l.className) && document.body.classList.contains("L-" + /ly-(\w+)/.exec(l.className)[1])) D.toast(l.dataset.say);
    };
    text.addEventListener("click", act);
    text.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.matches(".cite")) act(e); });
    side.addEventListener("click", function (e) { if (e.target.closest("a,button")) return; var li = e.target.closest("li[data-i]"); if (li) pick(+li.dataset.i, true); });

    // ?at=: go to the place once the Arabic fonts have loaded, so the layout no longer moves under the scroll
    var fx = $(".focus", text);
    if (fx) { try { history.scrollRestoration = "manual"; } catch (e) {} (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(function () { fx.scrollIntoView({ block: "center" }); }, 120); }); }

    /* ---- the seal: the copies of this book found (the one shown, other digital copies, scans), and the agents' work ---- */
    var s0 = d.source || {};
    $("#cr").innerHTML = 'النص من <a href="https://github.com/' + esc(s0.repo) + "/blob/" + esc(s0.commit) + "/" + esc(s0.path) + '" rel="noopener">OpenITI</a> بترخيص <bdi dir="ltr">' + esc(s0.license) + '</bdi>، ونص القرآن الكريم من <a href="https://tanzil.net">مشروع تنزيل</a>.';
    R.loadSources().then(function () {
      var srcs = R.sources(book, ["digital", b.title + " في OpenITI", "النص المعروض هنا، نسخة مثبّتة"]), n = srcs.filter(function (x) { return x[0] !== "print"; }).length;
      var G = d.status === "done" ? 2 : found.some(function (c) { return c.by !== "baseline"; }) ? 1 : 0;
      var copies = n > 1 ? count(n, ["نسخة واحدة", "نسختان", "نسخ", "نسخة"]) + " من الكتاب" : "نسخة واحدة من الكتاب", said = d.status === "done" ? "اتفق وكيلان على اقتباساته" : "اقتباساته من البحث الآلي، تنتظر الوكلاء";
      $("#sealbox").innerHTML = D.seal(n + "," + n + "," + (G ? 2 : 0) + "," + G + "," + (n > 1 ? "v" : "r"), 72) + "<div><b>" + copies + "</b><span>" + said + "</span></div>";
      D.sealInfo = function () {
        return { title: "دليل الجزء", sub: copies + "، " + said, html: R.drawerHtml(srcs, s0, [[1, "كل اقتباس معلَّم يطابق مصدره في المصحف أو الديوان، ويفحص البرنامج ذلك حرفاً بحرف، إلا ما عُلّم «مطابقة قريبة»"], [d.status === "done", d.status === "done" ? "علّم الاقتباسات وكيلان كلٌّ على حدة واتفقا" : "لم يعلّم الوكلاء هذا الجزء بعد، فقد يكون فيه اقتباس فات البحث الآلي"]], cite) };
      };
      print(b);
    });

    /* ---- what agents found about the part, its other prints, and the ledger ---- */
    var lk = $("#linked");
    R.difev(lk, unit); R.place(lk, unit); R.wdNames(lk, unit); R.record(lk, book);
    R.links(lk, { task: "quotedby/" + unit, title: "من ينقل عن هذا الجزء", after: "كتب لاحقة تنقل كلاماً من هذا الجزء وتسمّيه أو تسمّي مؤلفه، والمنقول هنا ما قبل النص من تسميتها." });
    $("#workh").innerHTML = R.worklogHead("part", unit);
    R.versions($("#workh"), "part", id);
    R.worklog($("#work"), "part", unit);
  }).catch(function (e) {
    $(".runhead").hidden = true; $("#pnav").hidden = true;
    if (e === 404) text.innerHTML = '<div class="empty"><b>لا جزء بهذا الرقم</b><p><a href="/books.html">الكتب</a></p></div>';
    else { if (typeof e !== "number") console.error(e); window.dhadError(text, "تعذّر تحميل هذا الجزء", null, e); }
  });

  /* ---------------- the scanned print of the book, beside the text ----------------
     Nothing in the data says which photographed page a printed page number falls on, and the print may be another
     edition than the one typed. So the panel opens at the printed number, says so, and lets the reader turn to the
     place and fix it: the difference is kept on this device, and from then on the page numbers in the text turn it. */
  function print(b) {
    var list = R.scans(book).slice(); R.scanOfWork(book).forEach(function (x) { if (!list.some(function (y) { return y.item === x; })) list.push({ item: x, title: b.title, year: "" }); });
    var box = $("#print"), reader = $("#reader"), first = pages[0] || [1, 1];
    if (!list.length) { $$(".pgm", text).forEach(function (x) { x.tabIndex = -1; x.style.cursor = "default"; }); return; }
    var it = list[0], n = 0, P = first[1], total = 0, img = null, KEY = function () { return "dhad-print-" + it.item; };
    var off = function () { try { var v = localStorage.getItem(KEY()); return v === null ? null : +v; } catch (e) { return null; } };
    var src = {}, image = function (k) { var i = "scan/" + it.item + "/n" + ("000" + k).slice(-4); return src[i] || (src[i] = R.json("/api/scan/" + encodeURIComponent(i)).then(function (d) { return d.task; })); };
    var say = function () { var f = off(); return f === null ? "فُتح على رقم الصفحة في النص، وترقيم هذا المطبوع قد يخالفه. قلّب حتى تجد موضعك، ثم ثبّته." : "ثبّتَّ الموضع، فأرقام الصفحات في النص تقلّب هذا المطبوع معها."; };
    function show(k) {
      n = Math.max(0, Math.min(total ? total - 1 : k, k));
      var mine = n;
      image(n).then(function (t) {
        if (mine !== n) return;
        var name = "مصوّرة " + ar(n + 1) + (total ? " من " + fmt(total) : "");
        if (!img) {
          R.viewer($(".r3-here", box), { src: t.image, alt: "صورة صفحة من " + it.title, label: name, prev: "#", next: "#" });
          img = $(".r3-stage img", box);
          $('[data-z="prev"]', box).addEventListener("click", function (e) { e.preventDefault(); show(n - 1); });
          $('[data-z="next"]', box).addEventListener("click", function (e) { e.preventDefault(); show(n + 1); });
        } else { $(".r3-stage", box).classList.remove("err"); $('[data-z="fit"]', box).click(); img.src = t.image; $(".r3-pvl", box).textContent = name; }
        $(".r3-open", box).href = "/scan.html?id=" + encodeURIComponent("scan/" + it.item + "/n" + ("000" + n).slice(-4));
      }).catch(function () { $(".r3-here", box).innerHTML = '<div class="empty"><p>تعذّر تحميل صورة هذه الصفحة.</p></div>'; img = null; });
    }
    function at2(p) { P = p; $(".r3-pp", box).textContent = "ص " + ar(p); show(p + (off() === null ? 0 : off())); }
    function choose(x) {
      it = x; total = 0; img = null;
      $(".r3-here", box).innerHTML = '<p class="loading">جارٍ تحميل الصورة…</p>'; $(".r3-say", box).textContent = say();
      R.json("/api/scans?item=" + encodeURIComponent(it.item)).then(function (d) { total = (d.item && d.item.pages) || (d.pages || []).length; }).catch(function () {}).then(function () { at2(P); });
    }
    function open(p) {
      if (p) P = p;
      if (!box.innerHTML) {
        box.innerHTML = '<div class="r3-pin-in"><div class="r3-ph2 top"><b>في المطبوع</b>' + (list.length > 1 ? '<select aria-label="المطبوع">' + list.map(function (x, i) { return '<option value="' + i + '">' + esc(x.title || b.title) + (x.year ? "، " + ar(x.year) : "") + "</option>"; }).join("") + "</select>" : "<span>" + esc(it.title || b.title) + (it.year ? "، طبعة " + ar(it.year) : "") + "</span>") + '<button type="button" class="btn sm x">أغلقه</button></div>' +
          '<div class="r3-here"></div><p class="hint r3-say"></p><div class="r3-ph2"><button type="button" class="btn sm r3-pin">ثبّت: هنا <span class="r3-pp"></span> من النص</button><a class="btn sm quiet r3-open" href="#">افتح الصفحة المصوّرة</a></div></div>';
        $(".x", box).addEventListener("click", close);
        $(".r3-pin", box).addEventListener("click", function () { try { localStorage.setItem(KEY(), String(n - P)); } catch (e) {} $(".r3-say", box).textContent = say(); D.toast("ثُبّت الموضع على هذا الجهاز"); });
        if ($("select", box)) $("select", box).addEventListener("change", function () { choose(list[+this.value]); });
        box.hidden = false; reader.classList.add("with-print"); choose(it);
      } else { box.hidden = false; reader.classList.add("with-print"); at2(P); }
      $$(".r3-print-b").forEach(function (x) { x.setAttribute("aria-pressed", "true"); });
      document.dispatchEvent(new Event("dhad:refit"));
    }
    function close() { box.hidden = true; reader.classList.remove("with-print"); $$(".r3-print-b").forEach(function (x) { x.setAttribute("aria-pressed", "false"); }); document.dispatchEvent(new Event("dhad:refit")); }
    $("#tools").insertAdjacentHTML("afterbegin", '<button type="button" class="btn sm r3-print-b r3-guide-b" style="display:inline-flex" aria-pressed="false">المطبوع بجانب النص</button>');
    $(".r3-print-b").addEventListener("click", function () { if (box.hidden) open(); else close(); });
    text.addEventListener("click", function (e) { var x = e.target.closest(".pgm"); if (x) { open(+x.dataset.p); if (box.getBoundingClientRect().top < 0 || innerWidth < 1000) box.scrollIntoView({ block: "start" }); } });
    $$(".pgm", text).forEach(function (x) { x.title = "افتح هذه الصفحة في المطبوع"; });
    var pn = $("#pnote");
    if (pn) { pn.innerHTML = note("o", "في المطبوع", "<p>" + esc(it.title || b.title) + (it.year ? "، طبعة " + ar(it.year) : "") + (list.length > 1 ? "، ومعه " + count(list.length - 1, ["مطبوع آخر", "مطبوعان آخران", "مطبوعات أخرى", "مطبوعاً آخر"]) : "") + '. اضغط رقم صفحة في النص لتفتحه عندها.</p><button type="button" class="btn sm" style="margin-top:8px">اعرضه بجانب النص</button>'); pn.hidden = false; $("button", pn).addEventListener("click", function () { open(); reader.scrollIntoView({ block: "start" }); }); }
  }
})();
