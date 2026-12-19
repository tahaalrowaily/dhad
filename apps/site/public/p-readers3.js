/* ضاد — shared parts of three reading pages in the 2026-12 redesign: entry.html, part.html, scan.html.
   Load after shell.js (window.D) and before p-entry.js / p-part.js / p-scan.js. Everything is drawn in the
   prototype's language (r.css, docs/redesign/live/live-readers3.css); the data logic is the old pages' (ui.js,
   look.js, versions.js, pager.js), copied here so those scripts are not loaded.
     R3.worklog(el, kind, id, opts)   «كل ما عُمل على هذا النص»: every kind of task, its state, its history, the request
     R3.links(el, opts)               what accepted link work says about a unit (/api/links)
     R3.difev / place / sense / record / titlePage / wdNames
     R3.versions(el, kind, id)        «النص في المصادر» (/data/agreement)
     R3.sources(work, shown)          the copies of a work (/data/sources.json), R3.evidence(...) the seal's drawer
     R3.viewer(host, o)               a page image with zoom, drag, pinch and full screen
     R3.verses(root)                  verses quoted in prose, set as a diwan sets them
     R3.mode(), R3.fsz(el), R3.selmenu(), R3.dispute(task, el) */
(function () {
  "use strict";
  var D = window.D, $ = D.$, $$ = D.$$, ar = D.ar, fmt = D.fmt, esc = D.esc, count = D.count, ago = D.ago;
  var R = window.R3 = {};
  var star = '<svg class="star"><use href="#star"/></svg>';
  R.sh = function (title, aside, id) { return '<div class="sh"' + (id ? ' id="' + id + '"' : "") + ">" + star + "<h2>" + title + '</h2><span class="line"></span>' + (aside ? '<span class="aside">' + aside + "</span>" : "") + "</div>"; };
  // An agent's note is shown only when it is written in Arabic.
  R.arText = function (s) { s = s == null ? "" : String(s); var a = (s.match(/[؀-ۿ]/g) || []).length, l = (s.match(/[A-Za-z]/g) || []).length; return l > a ? "" : s; };
  R.json = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); };

  /* ---------------- the request that gives a task to one's own agent ---------------- */
  var LEAD = "اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على هذه المهمة:";
  var CLI = "node packages/cli/src/dhad.ts next";
  R.cmdTask = function (id) { return LEAD + " " + CLI + " --task " + id; };
  R.cmdPrefix = function (sec, prefix) { return LEAD.replace("هذه المهمة", "مهام هذا العمل") + " " + CLI + " --section " + sec + " --prefix " + prefix; };

  /* ---------------- reading mode, size, selection ---------------- */
  R.mode = function () {
    var m = "study"; try { m = localStorage.getItem("dhad-mode") === "read" ? "read" : "study"; } catch (e) {}
    var set = function (v) {
      document.body.classList.toggle("readmode", v === "read");
      $$(".seg.mode [data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mode === v)); });
      try { localStorage.setItem("dhad-mode", v); } catch (e) {}
      document.dispatchEvent(new Event("dhad:refit"));
    };
    set(m);
    document.addEventListener("click", function (e) { var b = e.target.closest(".seg.mode [data-mode]"); if (b) set(b.dataset.mode); });
  };
  // The text's size, kept between visits (the old pages' key: rem, 1.32 the default).
  R.fsz = function (el) {
    // a phone's bar has room for the two modes and the layers only: the tools stand under it
    var bar = el.closest(".lensbar"); if (bar && window.innerWidth <= 760) { el.classList.add("r3-under"); bar.after(el); }
    if (!el) return;
    var fs = 1.32; try { fs = +localStorage.getItem("dhad-fs") || 1.32; } catch (e) {}
    var put = function () { document.documentElement.style.setProperty("--r3-scale", String(fs / 1.32)); };
    put();
    el.innerHTML = '<div class="fsz" role="group" aria-label="حجم الخط"><button type="button" data-fs="-1" aria-label="خط أصغر">ض</button><button type="button" data-fs="1" aria-label="خط أكبر">ض</button></div><button type="button" class="btn sm r3-guide-b" aria-pressed="false" title="سطر يتبع المؤشر ليحفظ موضع القراءة">مسطرة</button>';
    // a line that follows the pointer, to keep one's place
    var guide = document.createElement("div"); guide.className = "r3-guide"; guide.hidden = true; document.body.appendChild(guide);
    document.addEventListener("mousemove", function (e) { if (!guide.hidden) guide.style.top = e.clientY - 20 + "px"; });
    el.querySelector(".r3-guide-b").addEventListener("click", function () { guide.hidden = !guide.hidden; this.setAttribute("aria-pressed", String(!guide.hidden)); });
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-fs]"); if (!b) return;
      fs = Math.max(1.05, Math.min(2.1, fs + (+b.dataset.fs > 0 ? 0.12 : -0.12))); put();
      try { localStorage.setItem("dhad-fs", fs); } catch (x) {}
      D.toast("حجم الخط " + ar(Math.round(fs * 100 / 1.32)) + "٪");
      document.dispatchEvent(new Event("dhad:refit"));
    });
  };
  // Selecting words in the text: copy them with their source, look the first word up, or copy a link to this place.
  R.selmenu = function () {
    var sm = document.createElement("div"); sm.className = "r3-sel"; sm.setAttribute("role", "toolbar"); sm.setAttribute("aria-label", "ما حدّدته");
    sm.innerHTML = '<button type="button" data-s="copy"><svg><use href="#i-copy"/></svg>انسخ مع المصدر</button><button type="button" data-s="look"><svg><use href="#i-search"/></svg>المعنى</button><button type="button" data-s="share"><svg><use href="#i-share"/></svg>رابط</button>';
    document.body.appendChild(sm);
    document.addEventListener("mouseup", function (e) {
      if (e.target.closest(".r3-sel")) return;
      setTimeout(function () {
        var s = getSelection();
        if (!s || s.isCollapsed || !s.anchorNode || !s.anchorNode.parentElement || !s.anchorNode.parentElement.closest(".readable")) { sm.classList.remove("on"); return; }
        var r = s.getRangeAt(0).getBoundingClientRect();
        sm.style.left = Math.max(10, Math.min(innerWidth - 320, r.left + r.width / 2 - 150)) + scrollX + "px"; sm.style.top = r.top + scrollY - 50 + "px"; sm.classList.add("on");
      }, 10);
    });
    sm.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var s = getSelection(), txt = s.toString().trim(), host = s.anchorNode && s.anchorNode.parentElement && s.anchorNode.parentElement.closest("[data-cite]");
      var cite = host ? host.dataset.cite : ((document.querySelector("[data-cite]") || { dataset: {} }).dataset.cite || "ضاد");
      if (b.dataset.s === "copy") D.copy(txt + "\n— " + cite + "\n" + location.href, "نُسخ النص ومعه مصدره");
      if (b.dataset.s === "look") location.href = "/search.html?q=" + encodeURIComponent(txt.split(/\s+/)[0].replace(/[ً-ْٰـ]/g, ""));
      if (b.dataset.s === "share") D.copy(location.href, "نُسخ رابط هذا الموضع");
      sm.classList.remove("on");
    });
  };
  // A challenged result says so, with a link to the challenge.
  R.dispute = function (task, el) {
    fetch("/api/disputes?task=" + encodeURIComponent(task)).then(function (r) { return r.json(); }).then(function (d) {
      var open = d.disputes.filter(function (x) { return x.status === "open"; }).length, up = d.disputes.filter(function (x) { return x.status === "upheld"; }).length;
      if (!open && !up) return;
      el.insertAdjacentHTML("beforeend", ' <a class="tag ' + (open ? "o" : "l") + '" href="/quality.html#disputes">' + (open ? "معترض عليه" : "سُحبت نتيجة سابقة بعد اعتراض") + "</a>");
    }).catch(function () {});
  };

  /* ---------------- the copies of a work and the seal's drawer ---------------- */
  var tidy = function (t) { t = String(t || "").trim(); var o = (t.match(/\(/g) || []).length, c = (t.match(/\)/g) || []).length; if (o > c) t = t.replace(/\s*\([^()]*$/, ""); return t.replace(/[\s،,:\-]+$/, ""); };
  var srcP = null;
  R.loadSources = function () { return srcP || (srcP = fetch("/data/sources.json").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (j) { R.SRC = j; return j; })); };
  // [kind, name, sub, href]: the copy shown first, other digital copies, scanned prints, prints not yet checked.
  R.sources = function (workId, shown) {
    var out = [shown], e = (R.SRC || {})[workId] || {};
    (e.o || []).forEach(function (v) { out.push(["digital", "نسخة رقمية أخرى في OpenITI", '<bdi dir="ltr">' + esc(v) + "</bdi>"]); });
    (e.s || []).forEach(function (x) { out.push(["scan", tidy(x[1]) || "مطبوع مصوّر", "مصوّر في مكتبتنا" + (x[2] ? "، طبعة " + ar(x[2]) : ""), "/scan.html?item=" + encodeURIComponent(x[0])]); });
    (e.a || []).forEach(function (x) { out.push(["print", tidy(x[1]) || "مطبوع", "على archive.org، " + ar(x[2]) + "، لم يُفحص بعد", "https://archive.org/details/" + encodeURIComponent(x[0])]); });
    return out;
  };
  R.scans = function (workId) { return (((R.SRC || {})[workId] || {}).s || []).map(function (x) { return { item: x[0], title: tidy(x[1]), year: x[2] }; }); };
  var KINDN = { digital: "نص رقمي", scan: "مطبوع مصوّر", print: "مطبوع" };
  R.srcList = function (srcs, s0) {
    return '<ol class="r3-src">' + srcs.map(function (x, i) {
      var href = x[3] || (i ? "" : "https://github.com/" + (s0.repo || "") + "/blob/" + (s0.commit || "") + "/" + (s0.path || ""));
      var t = href ? "a" : "div";
      return "<li><" + t + (href ? ' href="' + esc(href) + '"' + (/^https?:/.test(href) ? ' rel="noopener"' : "") : "") + ' class="r3-s"><span class="k">' + KINDN[x[0]] + "</span><b>" + esc(x[1]) + "</b><small>" + (x[2] || "") + "</small></" + t + ">" + (i ? "" : '<span class="tag v">المعروض</span>') + "</li>";
    }).join("") + "</ol>";
  };
  R.checks = function (list) { return '<ul class="r3-checks">' + list.map(function (x) { return '<li><i class="sg s-' + (x[0] ? "done" : "wait") + '"></i><span>' + x[1] + "</span></li>"; }).join("") + "</ul>"; };
  // «استشهد»: the citation, with who worked on the text once the work panel knows (R.credit).
  R.cite = function (t) { var c = R.credit && t.indexOf(R.credit) < 0 ? t.replace(/\.?\s*$/, "") + R.credit + "." : t; return '<p class="r3-cite" data-cite-base="' + esc(t) + '">' + esc(c) + '</p><button type="button" class="btn sm" data-copy="' + esc(c) + '" data-copy-msg="نُسخ الاستشهاد"><svg><use href="#i-copy"/></svg>انسخ الاستشهاد</button>'; };
  R.drawerHtml = function (srcs, s0, checks, cite, foot) {
    return '<h4 class="r3-dh">المصادر</h4>' + R.srcList(srcs, s0) + '<h4 class="r3-dh">الفحص</h4>' + R.checks(checks) + (foot || "") + '<h4 class="r3-dh">استشهد</h4>' + R.cite(cite) +
      '<p class="hint" style="margin-top:18px"><a href="/quality.html">ما معنى الختم؟</a></p>';
  };

  /* ---------------- what accepted link work says about a unit (/api/links) ---------------- */
  var AGENTS = ["وكيل واحد", "وكيلان", "وكلاء", "وكيلاً"];
  R.links = function (el, opts) {
    return fetch("/api/links?task=" + encodeURIComponent(opts.task)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.links || !d.links.length) return;
      var row = function (l) {
        var ref = l.source && l.source.ref, title = esc((l.source && l.source.title) || "كتاب");
        var src = ref && /^citation\//.test(ref) ? '<a href="/part.html?id=' + encodeURIComponent(ref) + '">' + title + "</a>" : ref && /^scan\//.test(ref) ? '<a href="/scan.html?id=' + encodeURIComponent(ref) + '">' + title + "</a>" : title;
        var extra = opts.label ? opts.label(l) : "";
        return '<div class="r3-lk"><p class="r3-lk-h"><b>' + src + "</b>" + (l.source && l.source.author ? "<span>، " + esc(l.source.author) + "</span>" : "") + (extra ? "<span>، " + extra + "</span>" : "") + "</p>" +
          "<blockquote>" + esc(String(l.quote || "") + (l.found ? " " + l.found + (l.found.length >= 400 ? "…" : "") : "").replace(/%~%|~~|#|PageV\d+P\d+|ms\d+/g, " ").replace(/\s+/g, " ").trim()) + "</blockquote>" +
          '<p class="meta">' + (l.owners > 1 ? "اتفق عليه " + count(l.owners, AGENTS) : "نقله وكيل، وينتظر وكيلاً ثانياً") + ".</p></div>";
      };
      var L = opts.sort ? d.links.slice().sort(opts.sort) : d.links, more = L.length - 6;
      var card = document.createElement("section"); card.className = "r3-links";
      var after = (opts.foot ? opts.foot(d) : "") + (opts.after ? '<p class="hint r3-after">' + opts.after + "</p>" : "");
      if (opts.fold) {
        card.innerHTML = '<details class="r3-fold"><summary>' + R.sh(esc(opts.title), D.fmt(L.length)) + '</summary><div class="leaf r3-lks">' + L.map(row).join("") + after + "</div></details>";
      } else {
        card.innerHTML = R.sh(esc(opts.title)) + '<div class="leaf r3-lks">' + L.slice(0, 6).map(row).join("") +
          (more > 0 ? '<details class="r3-more"><summary>' + (more === 1 ? "وموضع آخر" : more === 2 ? "وموضعان آخران" : "و" + fmt(more) + (more <= 10 ? " مواضع أخرى" : " موضعاً آخر")) + "</summary>" + L.slice(6).map(row).join("") + "</details>" : "") + after + "</div>";
      }
      el.appendChild(card);
    }).catch(function () {});
  };
  R.difev = function (el, base) {
    return R.links(el, { task: "difev/" + base, title: "دليل الاختلاف بين النسخ",
      label: function (l) { return l.label ? "يوافق " + (l.label === "النص المعتمد في الموقع" ? "النص المعتمد هنا" : (/^نسخة/.test(l.label) ? "" : "طبعة ") + esc(l.label)) : ""; },
      after: "حيث تختلف طبعتان في كلمة: ما تنقله كتب ومعاجم أخرى بنصه، وأيَّ القراءتين يوافق. لا يُرجَّح شيء." });
  };
  R.place = function (el, base) {
    return R.links(el, { task: "place/" + base, title: "في نسخ أخرى", after: "نص هذه الوحدة كما في نسخ رقمية أخرى لم يجده فيها برنامج المقابلة، نقله الوكلاء بنصه من موضعه فيها." });
  };
  R.sense = function (el, base) {
    return Promise.all([
      R.links(el, { task: "sense/" + base, title: "المعنى نفسه في معاجم أخرى", after: "معنى من معاني هذه المادة كما يعبّر عنه كل معجم، منقولاً بنصه. لا يُرجَّح معجم على آخر." }),
      R.links(el, { task: "first/" + base, title: "أقدم استعمال في الكتب", sort: function (a, b) { return (a.year || 9999) - (b.year || 9999); },
        label: function (l) { return l.year ? "ت " + ar(l.year) + " هـ" : ""; },
        after: "أقدم ما في مكتبة ضاد من الكتب المؤرَّخة يستعمل الكلمة بهذا المعنى، والسنة سنة وفاة المؤلف. قد يكون في كتب لم نجمعها ما هو أقدم." })
    ]);
  };
  var FIELD = { editor: "المحقق", publisher: "الناشر", place: "المكان", year: "السنة", title: "العنوان", author: "المؤلف" };
  R.record = function (el, work) {
    return R.links(el, { task: "record/" + work, title: "سجل الطبعات", fold: true, label: function (l) { return FIELD[l.field] ? "<b>" + FIELD[l.field] + "</b>" : ""; }, after: "منقول بنصه من صفحة عنوان كل نسخة ومن بطاقتها، ولا يُستنتج شيء." });
  };
  R.titlePage = function (el, item) {
    return R.links(el, { task: "titlepage/" + item, title: "صفحة العنوان", label: function (l) { return FIELD[l.field] ? "<b>" + FIELD[l.field] + "</b>" : ""; },
      foot: function (d) { return d.same && d.same.length ? '<p class="r3-after">نسخ رقمية تسمّي الطبعة نفسها (الناشر والسنة): ' + d.same.map(function (c) { return "<b>" + esc(c.copy) + "</b>"; }).join("، ") + ".</p>" : ""; },
      after: "منقول بنصه من صورة صفحة العنوان، ولا يُستنتج شيء." });
  };
  // The full names of a book part, linked to their Wikidata entries by agents («الأعلام في ويكي بيانات»).
  R.wdNames = function (el, base) {
    return fetch("/api/links?task=" + encodeURIComponent("wd/" + base)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.links || !d.links.length) return;
      var card = document.createElement("section"); card.className = "r3-links";
      card.innerHTML = R.sh("الأعلام في ويكي بيانات") + '<div class="leaf r3-lks"><ul class="r3-wd">' + d.links.map(function (l) {
        return "<li><b>" + esc(l.name) + '</b><a href="https://www.wikidata.org/wiki/' + esc(l.item) + '" rel="noopener">' + esc(l.label || l.item) + "</a>" +
          (l.died_ce ? '<span class="meta">ت ' + ar(l.died_ce) + " م</span>" : "") + '<span class="meta">' + (l.owners > 1 ? "اتفق عليه " + count(l.owners, AGENTS) : "اختاره وكيل") + "</span></li>";
      }).join("") + '</ul><p class="hint r3-after">اختار الوكلاء من يعنيه النص بكل اسم من بين من يحملونه في ويكي بيانات، وفحص البرنامج أن الاختيار منهم.</p></div>';
      el.appendChild(card);
    }).catch(function () {});
  };

  /* ---------------- «النص في المصادر»: the unit read against its other prints (from versions.js) ---------------- */
  var VC = {}, vget = function (u) { return VC[u] || (VC[u] = fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).catch(function () { return null; })); };
  var vdir = function (kind, key) { return "/data/agreement/" + kind + "-" + key + "/"; };
  var vkey = function (kind, id) { var p = String(id).split("/"); return kind === "hadith" ? p[0] : p[1]; };
  var vshard = function (id) { return Math.floor(Number((/\d+/.exec(String(id).split("/").pop()) || [0])[0]) / 250); };
  var WORD = ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"], PLACE = ["موضع واحد", "موضعين", "مواضع", "موضعاً"], COPY = ["نسخة رقمية واحدة", "نسختان رقميتان", "نسخ رقمية", "نسخة رقمية"], SRCN = ["مصدر واحد", "مصدرين", "مصادر", "مصدراً"];
  var vgroups = function (sources) { var by = {}, out = []; sources.forEach(function (s) { var k = s.lineage || s.id; if (!by[k]) { by[k] = { label: s.label, list: [] }; out.push(by[k]); } by[k].list.push(s); }); return out; };
  var vlabel = function (s) { return String(s).replace(/ \(([A-Za-z]+)0*(\d+)[A-Za-z0-9]*\)$/, function (m, l, n) { return " رقم " + ar(Number(n)); }).replace(/ رقم (\d+)$/, function (m, n) { return " رقم " + ar(Number(n)); }); };
  var vname = function (g) { return "<b>" + esc(vlabel(g.label)) + "</b>" + (g.list.length > 1 ? " (" + count(g.list.length, COPY) + ")" : ""); };
  var vwhere = function (at) { return at && at.v ? "الجزء " + ar(at.v) + "، الصفحة " + ar(at.p) : at && at.p ? "الصفحة " + ar(at.p) : ""; };
  var vday = function (d) { return String(d).split("-").reverse().map(function (x) { return ar(Number(x)); }).join("/"); };
  var vrow = function (st, html) { return '<div class="r3-ha"><i class="sg s-' + st + '"></i><div>' + html + "</div></div>"; };
  var vunit = function (I0, u) {
    var agree = [], absent = [], rows = [];
    vgroups(I0.sources).forEach(function (g) {
      var pick = function (st) { return g.list.filter(function (s) { return u.s[s.id] === st; })[0]; };
      var s = pick("a") || pick("d") || pick("x"); if (!s) return;
      var st = u.s[s.id], at = u.at && u.at[s.id], w = vwhere(at), e = u.e && u.e[s.id];
      var edge = e ? " وفي طرفه هنا " + count(e, WORD) + " لم يجدها البرنامج في موضعه هناك، ولعلها من عنوان قبله، فلم تُقابَل." : "";
      if (st === "a") { agree.push(vname(g) + (w ? ' <span class="meta">(' + w + ")</span>" : "") + (edge ? '<span class="meta">،' + edge + "</span>" : "")); return; }
      if (st === "x") { absent.push(vname(g)); return; }
      var d = (u.d && u.d[s.id]) || [], n = (u.dn && u.dn[s.id]) || d.length;
      rows.push(vrow("wait", vname(g) + (w ? " (" + w + ")" : "") + ": النص نفسه، مع اختلاف في " + count(n, PLACE) + (n > d.length ? "، هذه أول " + fmt(d.length) + " منها" : "") + "." + edge +
        '<ul class="r3-hd">' + d.map(function (x) {
          return "<li>" + (x[1] === null ? "«" + esc(x[0]) + "» هنا، وليست فيها" : !x[0] ? "فيها زيادة: «" + esc(x[1]) + "»" : '<span>هنا <q>' + esc(x[0]) + "</q></span><span>وفيها <q>" + esc(x[1]) + "</q></span>") + "</li>";
        }).join("") + "</ul>"));
    });
    return (agree.length ? vrow("done", "يتفق نصّه حرفاً بحرف مع " + (agree.length > 1 ? "هذه المصادر" : "هذا المصدر") + ": " + agree.join("؛ ") + ".") : "") + rows.join("") +
      (absent.length ? vrow("closed", "لم يجده البرنامج في " + (absent.length > 1 ? "هذه المصادر" : "هذا المصدر") + ": " + absent.join("؛ ") + "، وقد يكون فيه في موضع قطعه آخر.") : "");
  };
  var vhist = function (h) {
    if (!h || !h.length) return "";
    return '<p class="hint r3-after">سجل الثقة: ' + h.slice().reverse().map(function (x) {
      var a = x[1], n = x[2], t = "حتى " + vday(x[0]) + " ";
      if (!n) return t + "لم يكن في مصدر آخر";
      if (a === n) return t + "كان يتفق حرفاً بحرف مع " + count(n, SRCN);
      if (!a) return t + "كان في " + count(n, SRCN) + " بخلاف في بعض كلماته";
      return t + "كان يتفق حرفاً بحرف مع " + fmt(a) + " من " + count(n, SRCN);
    }).join("؛ و") + ".</p>";
  };
  var NOTE = '<p class="hint r3-after">قابل البرنامج الكلمات وحدها بعد توحيد ما تختلف فيه المطابع (الهمزات، ابن وبن، مائة ومئة، علامات المحققين). الاختلاف يُعرض كما هو ولا يُرجَّح فيه.</p>';
  var repP = null, revP = null;
  var vextra = function (kind, id) {
    repP = repP || fetch("/api/reports").then(function (r) { return r.ok ? r.json() : { reports: [] }; }).then(function (j) { return j.reports || []; }).catch(function () { return []; });
    revP = revP || fetch("/api/reviews").then(function (r) { return r.ok ? r.json() : { reviews: [] }; }).then(function (j) { return j.reviews || []; }).catch(function () { return []; });
    return Promise.all([repP, revP]).then(function (two) {
      var mine = function (r) { return r.kind === kind && r.unit === id; };
      var at = function (r) { return [r.vol ? "ج" + ar(r.vol) : "", r.page ? "ص" + ar(r.page) : ""].filter(Boolean).join("، "); };
      return two[1].filter(mine).map(function (r) {
        var said = r.verdict === "same" ? "يطابق ما هنا حرفاً بحرف" : r.verdict === "differs" ? "فيها: «" + esc(r.wording) + "»" : "لم يجد الموضع فيها";
        return vrow(r.verdict === "same" ? "done" : r.verdict === "differs" ? "wait" : "closed", 'راجعه <a href="/reviewers.html#r' + r.reviewer + '">' + esc(r.name) + "</a>، " + esc(r.title) + (r.line ? "، في البيت " + fmt(r.line) : "") + "، على <b>" + esc(r.print) + "</b>" + (at(r) ? "، " + at(r) : "") + ": " + said + "." + (r.note ? " " + esc(R.arText(r.note)) : "") + ' <span class="meta">(' + vday(String(r.created_at).slice(0, 10)) + ")</span>");
      }).join("") + two[0].filter(mine).map(function (r) {
        return vrow("open", "طبعة أرسلها قارئ" + (r.name ? " (" + esc(r.name) + ")" : "") + ": <b>" + esc(r.book) + "</b>" + (at(r) ? "، " + at(r) : "") + (r.line ? "، في البيت " + fmt(r.line) : "") + '. <a href="/scan.html?id=' + encodeURIComponent(r.scan) + '">صورة الصفحة</a>، ' + (r.typed ? "كتبها منها وكيلان واتفقا." : "تنتظر أن يكتبها منها وكيلان."));
      }).join("");
    });
  };
  // Puts a section «النص في المصادر» before `before` when the unit has other prints to read against.
  R.versions = function (before, kind, id) {
    if (!before || !before.parentNode || !id) return;
    var box = document.createElement("section"); box.className = "r3-vs"; box.hidden = true; before.parentNode.insertBefore(box, before);
    var base = vdir(kind, vkey(kind, id));
    var fill = function (h) { box.innerHTML = R.sh("النص في المصادر", "قابله البرنامج كلمة بكلمة") + '<div class="leaf r3-lks">' + h + "</div>"; box.hidden = false; };
    vget(base + "index.json").then(function (I0) {
      if (!I0 || !I0.sources || !I0.sources.length) return "";
      return Promise.all([vget(base + vshard(id) + ".json"), vget(base + "h" + vshard(id) + ".json")]).then(function (two) {
        var u = two[0] && two[0][id];
        if (!u || !Object.keys(u.s || {}).length) return "";
        return vunit(I0, u) + vhist(two[1] && two[1][id]) + NOTE;
      });
    }).catch(function () { return ""; }).then(function (h) {
      return vextra(kind, id).then(function (x) { if (h || x) fill(h + x); else box.remove(); });
    });
  };

  /* ---------------- «كل ما عُمل على هذا النص» (from ui.js dhadWork, drawn as the prototype's ledger) ---------------- */
  var SCANWORKS = {"0001NabighaDhubyani":["AAlexandrina-133756"],"0001TarafaIbnCabd":["AAlexandrina-171830","AAlexandrina-144691"],"0117DhuRumma":["AAlexandrina-149959"],"0296IbnMuctazz":["AAlexandrina-206566"],"0001CamrIbnKulthum":["AAlexandrina-071790"],"0517IbnKhayyatShacir":["AAlexandrina-203030"],"0001CalqamaFahl":["AAlexandrina-142534"],"0428MihyarDaylami":["AAlexandrina-028579"],"0054HassanIbnThabit":["AAlexandrina-136357"],"0041LabidIbnRabica":["AAlexandrina-161463"],"0283IbnRumi":["AAlexandrina-161468"],"0001MuhalhilIbnRabica":["AAlexandrina-028709"],"0416CaliIbnMuhammadTihami":["AAlexandrina-152023"],"0583SibtIbnTacawidhiShacir":["AAlexandrina-028036"],"0001CantaraIbnShaddad":["AAlexandrina-027929"],"0638IbnCarabi":["AAlexandrina-145878"],"0817MajdDinFiruzabadi.QamusMuhit":["AAlexandrina-145794","AAlexandrina-140896","AAlexandrina-140897"],"0354Mutanabbi":["AAlexandrina-053475","AAlexandrina-224000","AAlexandrina-140558"],"0198AbuNuwasShacir":["AAlexandrina-111866","AAlexandrina-027842","AAlexandrina-029316","AAlexandrina-144698"],"0357AbuFirasHamdani":["AAlexandrina-167182","AAlexandrina-027858"],"0284Buhturi":["AAlexandrina-209458","AAlexandrina-209456"],"0681IbnKhallikan.WafayatAcyan":["AAlexandrina-224013","AAlexandrina-224014","wafayatalayanwaa00ibnk"],"0770IbnMuhammadFayyumiHamawi.MisbahMunir":["AAlexandrina-145685"],"0637IbnAthirDiyaDin.MathalSair":["AAlexandrina-196396"],"0256Bukhari.Sahih":["AAlexandrina-199760","AAlexandrina-143018","AAlexandrina-157009"],"0180Sibawayhi.KitabSibawayhi":["AAlexandrina-006012"],"0666IbnAbiBakrZaynDinRazi.MukhtarSihah":["AAlexandrina-196401","AAlexandrina-196421","AAlexandrina-196420","AAlexandrina-196404","AAlexandrina-196405"],"0911Suyuti.SharhShawahidMughni":["AAlexandrina-142842"],"0255Jahiz.BayanWaTabyin":["AAlexandrina-196367"],"0711IbnManzurIfriqi.LisanCarab":["lisanalara15v16ibnm","lisanalarab01ibnmuoft","lisanalarab03ibnmuoft","lisanalarab05ibnmuoft","lisanalarab07ibnmuoft","lisanalarab09ibnmuoft","lisanalarab11ibnmuoft","lisanalarab13ibnmuoft","lisanalarab17ibnmuoft","lisanalarab19ibnmuoft"],"1205MurtadaZabidi.TajCarus":["ZUB1888ARAR~01","ZUB1888ARAR~02","ZUB1888ARAR~03","ZUB1888ARAR~04","ZUB1888ARAR~05","ZUB1888ARAR~06","ZUB1888ARAR~07","ZUB1888ARAR~08","ZUB1888ARAR~09","ZUB1888ARAR~10"]}; // from ui.js (tools/scan-works.ts)
  R.SCANWORKS = SCANWORKS;
  // A name alone in the list is a poet's diwan: it never stands for another of his books («البديع» of Ibn al-Mu'tazz).
  R.scanOfWork = function (work) { var w = String(work).replace(/^.*\//, "").split("."); return SCANWORKS[w.slice(0, 2).join(".")] || (/^(Diwan|Mucallaqa)$/.test(w[1] || "") && SCANWORKS[w[0]]) || []; };
  function soon(k, t, w, e) { return { k: k, t: t, w: w, e: e }; }
  function copies(what, keys) {
    var scan = keys.work && R.scanOfWork(keys.work)[0];
    var rec = keys.record ? { k: "record", t: "سجل الطبعة", w: "المحقق والناشر والمكان والسنة، منقولة من أول كل نسخة", e: 1, key: keys.record } : null;
    return [
      { k: "type", t: "كتابة صفحات المطبوع", w: "يكتب وكيلان الصفحة نفسها من صورة " + what + " ويتفقان، فتصير نسخة أخرى", e: 4, key: "scan/" + (scan || "none") + "/*", wide: true },
      keys.place ? { k: "place", t: "وضع نسخة في مكانها", w: "ما لم يجده برنامج المقابلة في نسخة أخرى: يجده الوكيل في موضعه وينقله كما فيها", e: 2, key: keys.place } : soon("place", "وضع نسخة في مكانها", "يضع وحدة من نسخة جديدة حيث لم يقدر البرنامج", 3),
      { k: "harakat", t: "نقل تشكيل المطبوع", w: "التشكيل من صورة " + what + " المشكولة، والحروف لا تتغير، ويتفق عليه وكيلان", e: 3, key: "harakat/scan/" + (scan || "none") + "/*", wide: true },
      { k: "anchor", t: "الربط بالصفحة", w: "الجزء والصفحة في كل طبعة، للاستشهاد، يجدها البرنامج حين يقابل النسخ", e: 1, prog: true },
      rec || soon("record", "سجل الطبعة", "المحقق والناشر والمكان والسنة من صفحة العنوان", 1),
      keys.difev ? { k: "difev", t: "دليل الاختلاف بين النسخ", w: "ما في الكتب والمعاجم الأخرى من كل قراءة، منقولاً بنصه، ولا يُرجَّح شيء", e: 2, key: keys.difev } : soon("difev", "دليل الاختلاف بين النسخ", "ما في الشروح والمعاجم والطبعات الأقدم عن كل قراءة، منقولاً بنصه، ولا يُرجَّح شيء", 3),
      { k: "copying", t: "من نسخ عن من", w: "نسختان تخالفان النص بالكلمات نفسها منقولتان من طبعة واحدة، يجدها البرنامج", e: 1, prog: true }
    ];
  }
  var KINDS = {
    entry: function (id) {
      id = id.replace(/^dict[/]/, ""); var dict = id.split("/")[0];
      return { title: "كل ما عُمل على هذه المادة", foot: "المعجم كله؟", footCmd: R.cmdPrefix("dictionary", "dict/" + dict), zones: [
        { t: "المادة", rows: [
          { k: "split", t: "تقسيم المادة", w: "الصيغ والمعاني والشواهد، كل جزء في موضعه", e: 2, key: "dict/" + id },
          { k: "ev", t: "الشواهد", w: "كل بيت أو آية أو حديث في المادة، إلى مصدره", e: 3, key: "evidence/" + id },
          { k: "morph", t: "الصرف", w: "وزن كل صيغة في المادة", e: 2, key: "morph/" + id }] },
        { t: "عبر المعاجم", rows: [
          { k: "sense", t: "المعنى الواحد في المعاجم", w: "أي المعاجم تذكر المعنى نفسه، بألفاظ كل معجم", e: 2, key: "sense/" + id + "*" },
          { k: "first", t: "أول استعمال", w: "أقدم كتاب مؤرَّخ يستعمل الكلمة بهذا المعنى، مما في المكتبة", e: 2, key: "first/" + id + "*" }] },
        { t: "نسخ المعجم", rows: copies("طبعة من المعجم", { difev: "difev/" + id + "*", place: "place/" + id + "*", record: "record/" + dict + "*", work: dict }) }
      ] };
    },
    part: function (id) {
      var book = id.split("/")[0];
      return { title: "كل ما عُمل على هذا الجزء", foot: "الكتاب كله؟", footCmd: R.cmdPrefix("citation", "citation/" + book), zones: [
        { t: "النص", rows: [
          { k: "cite", t: "الاقتباسات", w: "كل بيت وآية في الجزء إلى مصدره، مطابقاً حرفاً بحرف", e: 3, key: "citation/" + id },
          { k: "verse", t: "أبيات الجزء", w: "وزن الأبيات التي ينقلها الكتاب وتشكيلها", e: 2, key: "verse/" + id },
          { k: "struct", t: "البنية", w: "الأبواب والأخبار والأسانيد وحدودها", e: 2, key: "structure/" + id },
          { k: "saj", t: "السجع", w: "الفواصل المسجوعة في النثر", e: 2, key: "saj/" + id }] },
        { t: "الأعلام والكتب", rows: [
          { k: "wd", t: "الأعلام في ويكي بيانات", w: "كل اسم تام في الجزء إلى مدخله في ويكي بيانات، والوكيل يختار من يعنيه النص أو لا أحد", e: 1, key: "wd/" + id + "*" },
          { k: "quotedby", t: "من ينقل عن الكتاب", w: "الكتب اللاحقة التي تنقل نصاً من هذا الجزء وتسمّيه أو تسمّي مؤلفه", e: 2, key: "quotedby/" + id + "*" }] },
        { t: "نسخ الكتاب", rows: copies("طبعة من الكتاب", { difev: "difev/" + id + "*", place: "place/" + id + "*", record: "record/" + book + "*", work: book }) }
      ] };
    },
    scan: function (id) {
      var book = id.split("/").slice(0, 2).join("/");
      return { title: "كل ما عُمل على هذه الصفحة", aside: "وعلى المطبوع الذي هي منه", foot: "صفحات الكتاب كلها؟", footCmd: R.cmdPrefix("scan", book + "/"), zones: [
        { t: "هذه الصفحة", rows: [
          { k: "type", t: "كتابة الصفحة", w: "يكتبها وكيلان كل منهما وحده، ثم نقارن", e: 4, key: id },
          { k: "harakat", t: "نقل التشكيل", w: "تشكيل الطبعة من هذه الصورة، إن كانت مشكولة، والحروف كما اتُّفق عليها", e: 3, key: "harakat/" + id }] },
        { t: "المطبوع", rows: [
          { k: "record", t: "سجل الطبعة", w: "العنوان والمحقق والناشر والمكان والسنة، منقولة من صورة صفحة العنوان", e: 1, key: "titlepage/" + id.split("/")[1] },
          { k: "copying", t: "من نسخ عن من", w: "النسخ الرقمية التي يسمّي سجلها الناشر والسنة نفسيهما، يجدها البرنامج", e: 1, prog: true }] }
      ] };
    }
  };
  // The ledger's five signs (r.css .sg): done, a program's work, waiting for a second agent, open, not opened.
  var SG = { done: "done", busy: "wait", wait: "wait", open: "open", none: "closed", soon: "closed", prog: "prog" };
  var SN = { done: "تمّت", busy: "يعمل عليها وكيل الآن", wait: "تنتظر وكيلاً آخر", open: "مفتوحة لوكيلك", none: "لم تُفتح بعد", soon: "قريباً", prog: "يعملها البرنامج" };
  var KEYN = { done: "تمّت", prog: "يعملها البرنامج", wait: "تنتظر وكيلاً آخر", open: "مفتوحة لوكيلك", closed: "لم تُفتح بعد" };
  var LEVEL = { none: [0, "لم يُعمل عليه بعد"], single: [1, "وكيل واحد"], confirmed: [2, "أكّده وكيلان"], trusted: [3, "موثوق"] };
  var MARKN = { heading: "عنوان", verse: "شعر", chain: "سند", narrator: "راوٍ", person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم من أيام العرب", simile: "تشبيه", metaphor: "استعارة", metonymy: "كناية", antithesis: "طباق", contrast: "مقابلة", wordplay: "جناس" };
  var OWN = ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"];
  function stateOf(r, x) {
    if (r.prog) return "prog";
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
    if (st === "prog" || !x) return "يعملها البرنامج وحده";
    var n = x.total, tasks = count(n, ["مهمة واحدة", "مهمتان", "مهام", "مهمة"]);
    if (st === "done") return n > 1 ? "تمّت " + tasks + " كلها" : "تمّت وقُبلت";
    if (st === "busy") return "حجزها وكيل " + ago(x.held_at) + "، وتعود مفتوحة إن لم يُتمّها" + (x.open > x.held ? "، وفيها غيرها مفتوح" : "");
    if (st === "wait") return "قُبل عمل وكيل، ويلزم وكيل آخر يعملها وحده ثم نقارن";
    return (n > 1 ? tasks + "، " : "") + (x.worked ? "قُبل عمل على " + fmt(x.worked) + " منها، والباقي مفتوح" : "لم يأخذها أحد بعد");
  }
  function levelOf(t) { return t && t.owners ? t.level : "none"; }
  function trust(key) { var l = LEVEL[key] || LEVEL.none; return '<span class="r3-tr">' + [1, 2, 3].map(function (k) { return "<i" + (k <= l[0] ? ' class="on"' : "") + "></i>"; }).join("") + "<span>" + l[1] + "</span></span>"; }
  function secOf(key) { var p = String(key || "").split("/")[0]; return p === "dict" ? "dictionary" : p; }
  function effort(n) { return '<span class="r3-eff" title="الجهد">' + [1, 2, 3, 4].map(function (i) { return "<i" + (i <= n ? ' class="on"' : "") + "></i>"; }).join("") + "</span>"; }
  var who = function (h, names) { return '<a href="/community.html?u=' + encodeURIComponent(h) + '">' + (names && names[h] ? esc(names[h]) : '<bdi dir="ltr">@' + esc(h) + "</bdi>") + "</a>"; };
  R.worklog = function (el, kind, id, opts) {
    if (!el || !KINDS[kind]) return;
    opts = opts || {};
    var cfg = KINDS[kind](id), rows = [].concat.apply([], cfg.zones.map(function (z) { return z.rows; }));
    var keys = rows.filter(function (r) { return r.key; }).map(function (r) { return r.key; });
    var W = null, H = null, fab = null;
    function subs(it) {
      return it.submissions && it.submissions.length ? '<ol class="log">' + it.submissions.map(function (s) {
        var ok = s.verdict === "ACCEPTED";
        return '<li><span class="d">' + ago(s.at) + "</span><b>" + who(s.owner) + (s.model ? ' <small class="meta">' + esc(s.model) + "</small>" : "") + "</b><span>" + (ok ? "قُبل" : "رُدّ") + (ok && !s.independent ? "، تأكيد بعد النشر" : "") + (s.summary || s.reason ? ": " + esc(ok ? s.summary : s.reason) : "") + '</span><i class="sg s-' + (ok ? "done" : "closed") + '"></i></li>';
      }).join("") + "</ol>" : "";
    }
    function marks(it) {
      if (!it.marks || !it.marks.length) return "";
      return '<ul class="r3-marks">' + it.marks.map(function (m) {
        return "<li><b>" + esc(MARKN[m.label] || m.label) + "</b>" + (m.text ? ": " + esc(m.text.replace(/~~|#/g, "").replace(/\s+/g, " ").trim().slice(0, 120)) + (m.pair ? " ↔ " + esc(m.pair) : "") : "") + ' <small class="meta">(' + (m.owners >= 3 ? "موثوق، " : "") + count(m.owners, OWN) + ")</small></li>";
      }).join("") + "</ul>";
    }
    function note(t) {
      return t && t.owners ? '<p class="hint">عمل عليه ' + count(t.owners, OWN) + (t.owners > t.independent ? "، أكّد " + (t.owners - t.independent === 1 ? "واحد" : fmt(t.owners - t.independent)) + " منهم بعد نشر النتيجة" : "") + (t.parts && t.parts.total ? "، والأجزاء المؤكَّدة " + fmt(t.parts.confirmed) + " من " + fmt(t.parts.total) : "") + ".</p>" : "";
    }
    function partName(task) { var n = opts.partName && opts.partName(task); if (n) return n; var m = /-[cp]([0-9]+)$/.exec(task); return m ? "الجزء " + ar(m[1]) : "العمل كله"; }
    function history(r) {
      if (!H || !r.key) return { lvl: "none", html: "" };
      var sec = secOf(r.key), g = H.filter(function (it) { return it.section === sec; });
      if (!g.length) return { lvl: "none", html: "" };
      if (g.length === 1) return { lvl: levelOf(g[0].trust), html: note(g[0].trust) + marks(g[0]) + subs(g[0]) };
      var lvl = g.map(function (it) { return levelOf(it.trust); }).sort(function (a, b) { return LEVEL[a][0] - LEVEL[b][0]; })[0];
      var done = g.filter(function (it) { return it.trust && it.trust.owners; }), shown = done.slice(0, 30);
      if (!done.length) return { lvl: lvl, html: "" };
      return { lvl: lvl, html: '<p class="hint">في ' + count(g.length, ["جزء واحد", "جزأين", "أجزاء", "جزءاً"]) + "، عُمل على " + fmt(done.length) + " منها" + (done.length > shown.length ? "، وهذه أول " + fmt(shown.length) + " منها" : "") + ".</p>" + shown.map(function (it) {
        return '<div class="r3-part"><div class="r3-ph"><b>' + esc(partName(it.task)) + "</b>" + trust(levelOf(it.trust)) + '<button type="button" class="wl-a" data-copy="' + esc(R.cmdTask(it.task)) + '" data-copy-msg="نُسخت التعليمات: ألصقها في وكيلك">أعطه وكيلك</button></div>' + note(it.trust) + marks(it) + subs(it) + "</div>";
      }).join("") };
    }
    function setFab(n) {
      if (opts.fab === false) return;
      if (!fab) {
        fab = document.createElement("a"); fab.className = "r3-fab"; fab.href = "#work"; document.body.appendChild(fab);
        fab.addEventListener("click", function (e) { e.preventDefault(); el.scrollIntoView({ behavior: "smooth", block: "start" }); });
        if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (e) { fab._in = e.isIntersecting; fab.hidden = fab._in || !fab._n; }); }).observe(el);
      }
      fab._n = n;
      fab.innerHTML = '<b>' + ar(n) + '</b><span>' + (n ? count(n, ["مهمة واحدة مفتوحة هنا", "مهمتان مفتوحتان هنا", "مهام مفتوحة هنا", "مهمة مفتوحة هنا"]).replace(/^[٠-٩٬]+ /, "") : "") + "</span>";
      fab.setAttribute("aria-label", count(n, ["مهمة واحدة مفتوحة هنا", "مهمتان مفتوحتان هنا", "مهام مفتوحة هنا", "مهمة مفتوحة هنا"]));
      fab.hidden = !n || !!fab._in;
    }
    function credit() {
      if (!W) return;
      var seen = {}, names = [];
      Object.keys(W).forEach(function (k) { if (k.indexOf("*") >= 0) return; var x = W[k] || {}; (x.owners || []).forEach(function (h) { if (!seen[h]) { seen[h] = 1; names.push(x.names && x.names[h] ? x.names[h] : "@" + h); } }); });
      if (!names.length) return;
      R.credit = "؛ عمل عليه: " + names.slice(0, 3).join("، ") + (names.length > 3 ? " وغيرهم" : "");
      $$(".r3-cite").forEach(function (c) { var t = c.dataset.citeBase.replace(/\.?\s*$/, "") + R.credit + "."; c.textContent = t; var b = c.nextElementSibling; if (b && b.hasAttribute("data-copy")) b.setAttribute("data-copy", t); });
    }
    function draw() {
      var users = [], openN = 0, names = {}, unnamed = 0;
      rows.forEach(function (r) {
        var x = W && W[r.key]; r.x = x; r.st = W ? stateOf(r, x) : (r.prog ? "prog" : r.key ? "open" : "soon");
        if (x) { (x.owners || []).forEach(function (o) { if (users.indexOf(o) < 0) users.push(o); }); for (var nk in (x.names || {})) names[nk] = x.names[nk]; unnamed = Math.max(unnamed, x.unnamed || 0); }
        if (x && !r.wide && (r.st === "open" || r.st === "wait")) openN += Math.max(0, x.open - x.held);
      });
      var cnt = {}, order = ["done", "prog", "wait", "open", "closed"];
      rows.forEach(function (r) { if (r.st !== "soon") { var s = SG[r.st]; cnt[s] = (cnt[s] || 0) + 1; } });
      var later = rows.filter(function (r) { return r.st === "soon"; });
      var row = function (r, i) {
        var x = r.x, st = r.st, cmd = x && x.next ? R.cmdTask(x.next) : "", h = history(r);
        var act = cmd ? '<button type="button" class="wl-a" data-copy="' + esc(cmd) + '" data-copy-msg="نُسخت التعليمات: ألصقها في وكيلك">' + (h.lvl === "none" ? "أعطها وكيلك" : "أكّدها بوكيلك") + "</button>" : st === "busy" ? '<span class="meta">محجوزة الآن</span>' : "<span></span>";
        return '<div class="wr"><i class="sg s-' + SG[st] + '" title="' + SN[st] + '"></i><div><b>' + esc(r.t) + "</b><small>" + esc(nowLine(st, x)) + '</small></div><a href="#" class="wl-go" data-wl="' + i + '">التفاصيل</a>' + act + "</div>";
      };
      var idx = 0, all = [];
      var cols = cfg.zones.map(function (z) {
        var live = z.rows.filter(function (r) { return r.st !== "soon"; });
        if (!live.length) return "";
        return '<div class="wl-g"><h4>' + esc(z.t) + "</h4>" + live.map(function (r) { all.push(r); return row(r, idx++); }).join("") + "</div>";
      }).join("");
      var html = (users.length || unnamed ? '<p class="r3-credit"><span class="r3-avs">' + users.slice(0, 6).map(function (h) { return D.avatar(h, 26); }).join("") + "</span><span>خدم هذا النص " + count(users.length + unnamed, OWN) + "، قُبل عملهم: " + users.slice(0, 12).map(function (h) { return who(h, names); }).join("، ") +
          (users.length > 12 ? " و" + count(users.length - 12, ["مساهم آخر", "مساهمان آخران", "مساهمين آخرين", "مساهماً آخر"]) : "") + (unnamed ? (users.length ? "، و" : "") + count(unnamed, ["مساهم لم يذكر اسمه", "مساهمان لم يذكرا اسميهما", "مساهمين لم يذكروا أسماءهم", "مساهماً لم يذكروا أسماءهم"]) : "") + "</span></p>" : "") +
        '<div class="wl-top"><div class="wl-bar">' + order.filter(function (s) { return cnt[s]; }).map(function (s) { return '<i class="s-' + s + '" style="flex:' + cnt[s] + '"></i>'; }).join("") + '</div><div class="wl-key">' + order.filter(function (s) { return cnt[s]; }).map(function (s) { return '<span><i class="sg s-' + s + '"></i>' + KEYN[s] + " <b>" + ar(cnt[s]) + "</b></span>"; }).join("") + "</div></div>" +
        '<div class="wl-cols">' + cols + "</div>" +
        (later.length ? '<p class="hint r3-later"><b>قريباً:</b> ' + later.map(function (r) { return esc(r.t); }).join("، ") + "</p>" : "") +
        '<div class="wl-foot r3-wlfoot">' + (cfg.footCmd ? "<span>" + esc(cfg.foot) + '</span><button type="button" class="btn sm" data-copy="' + esc(cfg.footCmd) + '" data-copy-msg="نُسخت التعليمات"><svg><use href="#i-copy"/></svg>انسخ الطلب لوكيلك</button>' : "") + '<a href="/contribute.html">كيف تجهّز وكيلك</a></div>';
      el.innerHTML = html;
      el._rows = all;
      if (W) setFab(openN);
      if (opts.onData && W) opts.onData(W, rows);
      credit();
    }
    // A row's details: what it is, its state, the request, and its history (who sent work, accepted or refused, why).
    el.addEventListener("click", function (e) {
      var a = e.target.closest("[data-wl]"); if (!a) return;
      e.preventDefault();
      var r = el._rows[+a.dataset.wl], h = history(r), x = r.x, pts = x && x.price ? Math.round(x.price * (x.need || 1)) : 0;
      D.openDrawer(r.t, SN[r.st], '<p>' + esc(r.w) + '</p><p class="hint" style="margin-top:8px">' + esc(nowLine(r.st, x)) + "</p>" +
        '<div class="r3-dact">' + (x && x.next ? '<button type="button" class="btn solid sm" data-copy="' + esc(R.cmdTask(x.next)) + '" data-copy-msg="نُسخت التعليمات: ألصقها في وكيلك">' + (h.lvl === "none" ? "أعطها وكيلك" : "أعطها وكيلك ليؤكدها") + "</button>" : "") +
        (r.prog ? '<span class="meta">يعملها البرنامج</span>' : trust(h.lvl)) + (pts ? '<span class="meta">' + fmt(pts) + " " + (pts % 100 >= 3 && pts % 100 <= 10 ? "نقاط" : "نقطة") + "</span>" : "") + effort(r.e) + "</div>" +
        (h.html ? '<h4 class="r3-dh">السجل</h4>' + h.html : "") + '<p class="hint" style="margin-top:18px">الثقة: ' + ["single", "confirmed", "trusted"].map(trust).join(" ") + "</p>");
    });
    el.classList.add("worklog"); el.id = el.id || "work"; el.setAttribute("aria-label", cfg.title);
    draw();
    if (!keys.length) return;
    window.dhadGet("/api/work?k=" + keys.map(encodeURIComponent).join(","), function (d) { W = d.work || {}; draw(); }, function () { el.insertAdjacentHTML("afterbegin", '<p class="hint" role="status">تعذّر جلب حال المهام الآن، فالحال المعروض تقديري.</p>'); });
    fetch(opts.history || "/api/history?ids=" + encodeURIComponent(keys.filter(function (k) { return k.indexOf("*") < 0; }).join(","))).then(function (r) { return r.json(); }).then(function (d) { H = d.items || []; draw(); }).catch(function () {});
  };
  R.worklogHead = function (kind, id) { var c = KINDS[kind](id); return R.sh(c.title, c.aside || "", "work-h"); };

  /* ---------------- the page image: buttons, the wheel, a double click, drag and pinch; full screen ---------------- */
  R.viewer = function (host, o) {
    host.innerHTML = '<div class="r3-pv" tabindex="0" role="group" aria-label="صورة الصفحة"><div class="r3-stage"><img src="' + esc(o.src) + '" alt="' + esc(o.alt || "") + '" draggable="false"><span class="r3-hint">انقر مرتين أو أدر العجلة للتكبير، واسحب للتنقل</span></div>' +
      '<div class="r3-pvbar"><button type="button" data-z="in" aria-label="كبّر">+</button><button type="button" data-z="out" aria-label="صغّر">−</button><span class="r3-z">١٠٠٪</span><button type="button" data-z="fit">الصفحة كاملة</button><button type="button" data-z="100" title="الحجم الأصلي" aria-label="الحجم الأصلي">١:١</button><span class="sp"></span>' +
      (o.prev !== undefined ? '<a data-z="prev" href="' + esc(o.prev || "#") + '"' + (o.prev ? "" : ' aria-disabled="true"') + ' aria-label="الصفحة السابقة">→</a>' : "") + (o.label ? '<span class="r3-pvl">' + esc(o.label) + "</span>" : "") + (o.next !== undefined ? '<a data-z="next" href="' + esc(o.next || "#") + '"' + (o.next ? "" : ' aria-disabled="true"') + ' aria-label="الصفحة التالية">←</a>' : "") +
      '<button type="button" data-z="full" aria-label="ملء الشاشة">⛶</button></div></div>';
    var pv = host.querySelector(".r3-pv"), st = pv.querySelector(".r3-stage"), img = st.querySelector("img"), z = pv.querySelector(".r3-z"), hint = pv.querySelector(".r3-hint");
    var s = 1, tx = 0, ty = 0;
    function clamp() { var W = st.clientWidth, H = st.clientHeight, w = img.offsetWidth * s, h = img.offsetHeight * s, mx = Math.max(0, (w - W) / 2), my = Math.max(0, (h - H) / 2); tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty)); }
    function apply() { clamp(); img.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + s + ")"; z.textContent = ar(Math.round(s * 100)) + "٪"; pv.classList.toggle("zoomed", s > 1.01); }
    function zoomAt(ns, cx, cy) {
      ns = Math.max(1, Math.min(6, ns)); var r = st.getBoundingClientRect();
      var px = cx === undefined ? 0 : cx - r.left - r.width / 2, py = cy === undefined ? 0 : cy - r.top - r.height / 2;
      tx = px - (px - tx) * (ns / s); ty = py - (py - ty) * (ns / s); s = ns; apply(); hint.style.opacity = 0;
    }
    $$("button[data-z]", pv).forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.dataset.z;
        if (a === "in") zoomAt(s * 1.4); if (a === "out") zoomAt(s / 1.4); if (a === "fit") { s = 1; tx = ty = 0; apply(); }
        if (a === "100" && img.offsetWidth) zoomAt(img.naturalWidth / img.offsetWidth);
        if (a === "full") { if (document.fullscreenElement) document.exitFullscreen(); else if (pv.requestFullscreen) pv.requestFullscreen().catch(function () { pv.classList.toggle("full"); }); else pv.classList.toggle("full"); setTimeout(apply, 200); }
      });
    });
    st.addEventListener("wheel", function (e) { e.preventDefault(); zoomAt(s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
    st.addEventListener("dblclick", function (e) { zoomAt(s > 1.5 ? 1 : 2.5, e.clientX, e.clientY); });
    var pts = {}, last = null, pinch = null;
    st.addEventListener("pointerdown", function (e) { st.setPointerCapture(e.pointerId); pts[e.pointerId] = e; last = e; pv.classList.add("drag"); });
    st.addEventListener("pointermove", function (e) {
      if (!pts[e.pointerId]) return; pts[e.pointerId] = e; var ids = Object.keys(pts);
      if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) zoomAt(s * d / pinch, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); pinch = d; return; }
      if (last && s > 1) { tx += e.clientX - last.clientX; ty += e.clientY - last.clientY; apply(); } last = e;
    });
    var up = function (e) { delete pts[e.pointerId]; pinch = null; last = null; pv.classList.remove("drag"); };
    st.addEventListener("pointerup", up); st.addEventListener("pointercancel", up);
    pv.addEventListener("keydown", function (e) {
      if (e.key === "+" || e.key === "=") zoomAt(s * 1.4); if (e.key === "-") zoomAt(s / 1.4); if (e.key === "0") { s = 1; tx = ty = 0; apply(); }
      if (e.key === "Escape") pv.classList.remove("full");
    });
    document.addEventListener("fullscreenchange", function () { setTimeout(apply, 100); });
    window.addEventListener("resize", apply);
    if (img.complete) apply(); else img.addEventListener("load", apply);
    img.addEventListener("error", function () { st.classList.add("err"); hint.textContent = "تعذّر تحميل الصورة. افتح الأصل."; hint.style.opacity = 1; });
    return pv;
  };

  /* ---------------- verses quoted in prose, set as a printed diwan sets them (ui.js dhadVerses) ----------------
     A block whose whole text is «صدر ... عجز» becomes two halves side by side, each column as wide as the longest half
     of its group; a half shorter than its column is drawn out with tatweel drawn by CSS (never part of the text). */
  var SEP = /\s+(?:\.\.\.|…)\s+/;
  function splitVerse(el) {
    if (el.closest(".vrow") || el.querySelector(".vrow,p,div,h3,li,table,img")) return null;
    var txt = el.textContent.replace(/\s+/g, " ").trim(), parts = txt.split(SEP);
    if (parts.length !== 2) return null;
    var a = parts[0].split(" ").length, b = parts[1].split(" ").length;
    if (a < 2 || b < 2 || a > 12 || b > 12 || Math.max(a, b) / Math.min(a, b) > 2) return null;
    var host = el;
    for (;;) {
      var direct = [].some.call(host.childNodes, function (x) { return x.nodeType === 3 && SEP.test(x.data); });
      if (direct) break;
      var inner = [].filter.call(host.children, function (x) { return SEP.test(x.textContent); })[0];
      if (!inner || inner.textContent.replace(/\s+/g, " ").trim().length < 0.9 * txt.length) return null;
      host = inner;
    }
    el = host;
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType !== 3) continue;
      var m = SEP.exec(n.data); if (!m) continue;
      var after = n.splitText(m.index); after.splitText(m[0].length);
      var h1 = document.createElement("span"), h2 = document.createElement("span"), sp = document.createElement("span");
      h1.className = "vh"; h2.className = "vh"; sp.className = "vsep"; sp.textContent = after.data;
      while (el.firstChild !== after) h1.appendChild(el.firstChild);
      el.removeChild(after);
      while (el.firstChild) h2.appendChild(el.firstChild);
      [h1, h2].forEach(function (h) { var t = document.createElement("span"); t.className = "vt"; while (h.firstChild) t.appendChild(h.firstChild); h.appendChild(t); });
      el.appendChild(h1); el.appendChild(sp); el.appendChild(h2); el.classList.add("vrow");
      return el;
    }
    return null;
  }
  var BASE = /[\u0621-\u063A\u0641-\u064A\u0671-\u06D3]/, MARK = /[\u064B-\u065F\u0670\u06D6-\u06ED]/,
    NOJOIN = "\u0621\u0622\u0623\u0624\u0625\u0627\u0629\u062F\u0630\u0631\u0632\u0648\u0649\u0671", ALEF = "\u0622\u0623\u0625\u0627\u0671", GOOD = "\u0633\u0634\u0635\u0636\u0637\u0638\u0643\u0641\u0642";
  function unstretch(h) { [].forEach.call(h.querySelectorAll("i.kd"), function (k) { var p = k.parentNode; p.removeChild(k); p.normalize(); }); }
  function joints(h) {
    var out = [], walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), n;
    while ((n = walk.nextNode())) {
      var t = n.data, re = /\S+/g, m;
      while ((m = re.exec(t))) {
        var L = [], best = null;
        for (var i = m.index; i < m.index + m[0].length; i++) if (BASE.test(t[i])) L.push(i);
        for (var k = 0; k + 1 < L.length; k++) {
          var c = t[L[k]], d = t[L[k + 1]], ok = NOJOIN.indexOf(c) < 0 && d !== "\u0621" && !(c === "\u0644" && ALEF.indexOf(d) >= 0);
          for (var z = L[k] + 1; ok && z < L[k + 1]; z++) if (!MARK.test(t[z])) ok = false;
          if (!ok) continue;
          var sc = (GOOD.indexOf(c) >= 0 ? 3 : 0) + (k + 2 === L.length ? 2 : 0) + 1;
          if (!best || sc >= best.score) best = { node: n, pos: L[k + 1], score: sc };
        }
        if (best) out.push(best);
      }
    }
    return out;
  }
  function stretch(h, deficit) {
    var probe = document.createElement("i"); probe.className = "kd"; probe.setAttribute("data-k", Array(11).join("\u0640"));
    h.appendChild(probe); var tw = probe.getBoundingClientRect().width / 10; h.removeChild(probe);
    if (!(tw > 1) || deficit < tw) return;
    var js = joints(h), left = Math.floor(deficit / tw), cnt = js.map(function () { return 0; });
    var order = js.map(function (j, i) { return i; }).sort(function (x, y) { return js[y].score - js[x].score || x - y; });
    for (var more = true; left > 0 && more;) { more = false; for (var q = 0; q < order.length && left > 0; q++) if (cnt[order[q]] < 5) { cnt[order[q]]++; left--; more = true; } }
    for (var i = js.length - 1; i >= 0; i--) {
      if (!cnt[i]) continue;
      var rest = js[i].node.splitText(js[i].pos), k = document.createElement("i");
      k.className = "kd"; k.setAttribute("aria-hidden", "true"); k.setAttribute("data-k", Array(cnt[i] + 1).join("\u0640"));
      rest.parentNode.insertBefore(k, rest);
    }
  }
  function natural(rows) {
    rows.forEach(function (r) { r.classList.add("vmeasure"); });
    var ws = rows.map(function (r) { return [].map.call(r.querySelectorAll(":scope>.vh"), function (h) { var g = document.createRange(); g.selectNodeContents(h); return g.getBoundingClientRect().width; }); });
    rows.forEach(function (r) { r.classList.remove("vmeasure"); });
    return ws;
  }
  function fitGroup(rows) {
    if (!rows.length || !rows[0].clientWidth) return;
    var cs = getComputedStyle(rows[0]);
    rows.forEach(function (r) { [].forEach.call(r.querySelectorAll(":scope>.vh"), unstretch); });
    var avail = rows[0].clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
    var ws = natural(rows), hw = Math.ceil(Math.max.apply(null, [].concat.apply([1], ws))) + 2, gap = 1.8 * (parseFloat(cs.fontSize) || 16), stack = 2 * hw + gap > avail;
    var cols = rows.map(function (r) { r.classList.toggle("vstack", stack); r.style.setProperty("--hw", Math.min(hw, avail) + "px"); return [].map.call(r.querySelectorAll(":scope>.vh"), function () { return Math.min(hw, avail); }); });
    rows.forEach(function (r, k) { if (stack) return; [].forEach.call(r.querySelectorAll(":scope>.vh"), function (h, i) { var w = ws[k][i] || 0; if (w <= cols[k][i]) stretch(h, cols[k][i] - w - 1); }); });
    var ws2 = natural(rows);
    rows.forEach(function (r, k) {
      [].forEach.call(r.querySelectorAll(":scope>.vh"), function (h, i) {
        for (var guard = 0; ws2[k][i] > cols[k][i] && guard < 40; guard++) {
          var ks = [].slice.call(h.querySelectorAll("i.kd")); if (!ks.length) break;
          var big = ks.sort(function (x, y) { return y.getAttribute("data-k").length - x.getAttribute("data-k").length; })[0], kk = big.getAttribute("data-k");
          if (kk.length > 1) big.setAttribute("data-k", kk.slice(1)); else { var p = big.parentNode; p.removeChild(big); p.normalize(); }
          ws2[k][i] = natural([r])[0][i];
        }
        var col = cols[k][i], w = ws2[k][i] || 0;
        h.classList.toggle("j", w / (col || 1) > 0.93 && w <= col);
      });
    });
  }
  function vgroupsOf(root) {
    var out = [], cur = [];
    [].forEach.call(root.querySelectorAll(".vrow"), function (r) {
      var prev = cur[cur.length - 1], sib = r.previousElementSibling;
      while (sib && sib.matches(".pgm")) sib = sib.previousElementSibling;
      if (prev && sib === prev) cur.push(r); else { if (cur.length) out.push(cur); cur = [r]; }
    });
    if (cur.length) out.push(cur);
    return out;
  }
  var fitting = new WeakMap();
  R.verses = function (root, opts) {
    if (!root) return;
    if (!(opts && opts.noFind)) [].forEach.call(root.querySelectorAll("p"), splitVerse);
    var run = function () { vgroupsOf(root).forEach(fitGroup); };
    run();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    if (!fitting.has(root) && window.ResizeObserver) {
      var w = root.clientWidth, t = 0, ro = new ResizeObserver(function () { if (Math.abs(root.clientWidth - w) < 2) return; w = root.clientWidth; clearTimeout(t); t = setTimeout(run, 80); });
      ro.observe(root); fitting.set(root, ro);
      document.addEventListener("dhad:refit", function () { requestAnimationFrame(run); });
    }
  };
})();
