/* ضاد — entry.html: one entry of a dictionary, and its root across the dictionaries by century.
   ?id=dict/<dictionary>/e00000 ; data: /api/entry, /api/lookup, /api/morph, /api/poems, /api/links, /data/sources.json */
(function () {
  "use strict";
  var D = window.D, R = window.R3, $ = D.$, ar = D.ar, fmt = D.fmt, esc = D.esc, count = D.count;
  var id = D.qs("id"), text = $("#text");
  R.mode(); R.selmenu();
  // nothing to show: the bar of tools and the dictionary's link go away with it
  var none = function () { $("#root-lens").hidden = true; var a = $("#dlink"); a.nextElementSibling.remove(); a.remove(); $(".pg-entry .runhead").hidden = true; $("#pager").hidden = true; };
  if (!id) { text.innerHTML = '<div class="empty"><b>لم تُحدَّد مادة</b><p><a href="/dictionaries.html">افتح المعاجم</a></p></div>'; none(); return; }
  var url = function (x) { return "/entry.html?id=" + encodeURIComponent(x); };
  var death = function (x) { var m = /^(?:dict\/)?(\d{4})/.exec(x); return m ? +m[1] : 0; };
  var NTH = ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر", "الثالث عشر", "الرابع عشر"];
  var cent = function (y) { return NTH[Math.ceil(y / 100)] || ""; };
  var letters = function (s) { return String(s).match(/[^\u064B-\u065F\u0670\s][\u064B-\u065F\u0670]*/g) || []; };
  var lam = function (name) { return /^ال/.test(name) ? "لل" + name.slice(2) : "ل" + name; };

  // The entry's own text, with the editions' markup shown as what it means (the letters are untouched):
  // % … % a verse, @QB@ … @QE@ the Quran, ? < … > ? a hadith; ] and [ mark the head and end of an entry.
  function half(t) { return '<span class="vh"><span class="vt">' + t + "</span></span>"; }
  function rawHtml(t) {
    return t.split("\n").map(function (line) {
      var h = esc(line)
        .replace(/@QB@([\s\S]*?)@QE@/g, '<span class="q">﴿$1﴾</span>')
        .replace(/\? &lt; ([\s\S]*?) &gt; \?/g, '<span class="hd">«$1»</span>')
        .replace(/% ([^%]+?) % % ([^%]+?) %(?: %)?/g, function (m, a, b) { return '</p><p class="vrow">' + half(a) + half(b) + "</p><p>"; })
        .replace(/% ([^%]+?) %(?: %)?/g, '</p><p class="r3-one">$1</p><p>')
        .replace(/@(\d+)@/g, function (m, n) { return '<span class="pgm" title="رقم الصفحة في الطبعة">ص ' + ar(n) + "</span>"; })
        .replace(/^\] /, "").replace(/ \[$/, "")
        .replace(/^\s*\|\s*/, "").replace(/\s+\|\s+/g, "</p><p>").replace(/\s*\|\s*$/, "");
      return "<p>" + h + "</p>";
    }).join("").replace(/<p>\s*<\/p>/g, "");
  }
  // A split: each piece as a printed dictionary would set it.
  function splitHtml(segs) {
    var n = 0;
    return ("<p>" + segs.map(function (s) {
      var t = esc(s.text.replace(/@QB@|@QE@/g, "").replace(/@\d+@/g, "").replace(/\s*\|\s*/g, " ").replace(/^\] |\s\[$/g, ""));
      switch (s.type) {
        case "headword": return '<span class="hw">' + t + "</span>";
        case "sense": n++; return '<span class="sense" data-n="' + ar(n) + '">' + t + "</span>";
        case "form": return '<span class="form">' + t + "</span>";
        case "verse":
          var v = t.replace(/^%\s*|\s*%$/g, "").split(/\s*%\s*%\s*/);
          return '</p><p class="' + (v.length === 2 ? 'vrow">' + half(v[0]) + half(v[1]) : 'r3-one">' + v.join(" … ")) + "</p><p>";
        case "quran": return '<span class="q">﴿' + t + "﴾" + (s.ref ? '<a href="https://tanzil.net/#' + esc(s.ref.slice(6)) + '" rel="noopener">' + ar(esc(s.ref.slice(6))) + "</a>" : "") + "</span>";
        case "hadith": return '<span class="hd">«' + t.replace(/^\?\s*&lt;\s*|\s*&gt;\s*\?$/g, "") + "»</span>";
        case "authority": return '<span class="auth">' + t + "</span>";
        case "see": return '<span class="see">' + t + "</span>";
        default: return t;
      }
    }).join(" ") + "</p>").replace(/<p>\s*<\/p>/g, "");
  }
  function plain(t) { return String(t || "").replace(/@QB@|@QE@/g, "").replace(/@\d+@/g, "").replace(/\? <\s|\s> \?/g, "").replace(/\s*[%|]\s*/g, " ").replace(/^\]\s*|\s*\[$/g, "").replace(/\s{2,}/g, " ").trim(); }
  function note(cls, title, html, go) { return '<div class="mnote ' + cls + '"><div class="mt"><span>' + title + "</span>" + (go || "") + "</div>" + html + "</div>"; }

  R.json("/api/entry/" + encodeURIComponent(id)).then(function (d) {
    var dict = d.dictionary || {}, unit = id.replace(/^dict[/]/, ""), base = unit.split("/")[0], src = d.source || {}, y = death(id), died = y ? "ت " + ar(y) + " هـ" : "";
    var L = letters(d.root);
    document.title = d.root + " في " + dict.title + " | ضاد";
    $("#root").innerHTML = L.map(function (c) { return "<span>" + esc(c) + "</span>"; }).join("");
    $("#root").setAttribute("role", "img"); $("#root").setAttribute("aria-label", "مادة " + d.root);
    if (L.length > 4) $("#root").classList.add("long");
    $("#crumb").textContent = d.root;
    $("#dlink").textContent = dict.title; $("#dlink").href = "/dictionaries.html?d=" + encodeURIComponent(base);
    $("#title").textContent = "المادة في «" + dict.title + "»";
    $("#lead").textContent = dict.author + (died ? "، " + died : "");
    $("#dict-name").textContent = dict.title + "، " + lam(dict.author);
    $("#dict-death").textContent = d.part ? "الجزء " + ar(d.part) + " من " + ar(d.parts.length) : died;
    var near = function (x, cls, label) { return x ? '<a class="' + cls + '" href="' + url(x.id) + '"><span>' + label + "</span><b>" + esc(x.root) + "</b></a>" : "<span></span>"; };
    $("#pager").innerHTML = near(d.prev, "next", "→ المادة السابقة") + near(d.next, "prev", "المادة التالية ←");
    var cite = dict.author + "، " + dict.title + "، مادة (" + d.root + ")، في ضاد: dhadproject.org/entry.html?id=" + id;
    $("#read").setAttribute("data-cite", cite);
    R.fsz($("#tools"));
    $("#tools").insertAdjacentHTML("beforeend", '<button type="button" class="btn sm" data-copy="' + esc(plain(d.text) + "\n— " + cite) + '" data-copy-msg="نُسخت المادة ومعها مصدرها"><svg><use href="#i-copy"/></svg>انسخ مع مصدرها</button>');
    $("#cr").innerHTML = 'نص المعجم من OpenITI بترخيص <bdi dir="ltr">' + esc(src.license || "") + "</bdi>.";

    // the parts of a long entry
    if (d.parts && d.parts.length) {
      $("#partsrow").innerHTML = '<span class="lab">أجزاء المادة</span>' + d.parts.map(function (p) { return p.id === id ? '<span class="chip" aria-pressed="true" aria-current="page">' + ar(p.part) + "</span>" : '<a class="chip" href="' + url(p.id) + '">' + ar(p.part) + "</a>"; }).join("");
      $("#partsrow").hidden = false;
    }
    // the entry as it is, or divided as each of the two agents divided it
    var show = function (k) {
      var on = d.splits[k];
      text.innerHTML = on ? splitHtml(on.segments) : rawHtml(d.text);
      $("#legend").hidden = !on;
      R.verses(text);
    };
    if (d.splits.length) {
      $("#split").innerHTML = '<span class="lab">' + (d.agreed ? "اتفق الوكيلان على القسمة" : "اختلف الوكيلان، اختر قسمة") + '</span><div class="seg" role="group" aria-label="عرض المادة">' +
        d.splits.map(function (s, i) { return '<button type="button" data-v="' + i + '" aria-pressed="' + (i === 0) + '"><bdi dir="ltr">@' + esc(s.owner) + "</bdi></button>"; }).join("") + '<button type="button" data-v="-1" aria-pressed="false">المادة كما هي</button></div>';
      $("#split").hidden = false;
      $("#split .seg").addEventListener("seg", function (e) { show(+e.detail.dataset.v); });
    }
    show(0);

    /* ---- the margin ---- */
    $("#side").innerHTML = '<div id="forms" hidden></div><div id="sarf">' + note("l", "الصرف", '<span class="loading">جارٍ التحميل…</span>') + "</div>" + (d.evidence ? '<div id="shawahid"></div>' : "") + '<div id="print" hidden></div>' +
      (d.splits.length ? "" : "<div>" + note("", d.owners ? "قسّمها وكيل، وتنتظر الثاني" : "تنتظر من يقسّمها", "يقسّم كل مادةٍ وكيلان لا يرى أحدهما عمل الآخر: الكلمة المشروحة، والمعنى، والصيغ، والشواهد. ثم تُعرض القسمتان هنا ويُذكر هل اتفقتا.", '<a href="/contribute.html">ساهم</a>') + "</div>");

    // The root's verb forms: the forms agents found in the dictionaries, and the conjugation the program gives for them.
    var FORM = { I: "فَعَلَ", II: "فَعَّلَ", III: "فَاعَلَ", IV: "أَفْعَلَ", V: "تَفَعَّلَ", VI: "تَفَاعَلَ", VII: "اِنْفَعَلَ", VIII: "اِفْتَعَلَ", IX: "اِفْعَلَّ", X: "اِسْتَفْعَلَ" };
    var SLOT = { past: "الماضي", present: "المضارع", imperative: "الأمر", active: "اسم الفاعل", passive: "اسم المفعول", masdar: "المصدر" };
    var BAB = { "نصر": "فَعَلَ يَفْعُلُ", "ضرب": "فَعَلَ يَفْعِلُ", "فتح": "فَعَلَ يَفْعَلُ", "علم": "فَعِلَ يَفْعَلُ", "كرم": "فَعُلَ يَفْعُلُ", "حسب": "فَعِلَ يَفْعِلُ" };
    R.json("/api/morph/" + encodeURIComponent(d.root)).then(function (m) {
      if (!m.forms.length && !m.bab) { $("#sarf").innerHTML = note("l", "الصرف", "لم يقرأ وكيلٌ هذا الجذر لصرفه بعد."); return; }
      if (m.forms.length) {
        $("#forms").innerHTML = note("", "ألفاظ الجذر", '<div class="family" style="margin-top:6px">' + m.forms.map(function (f) { return "<b>" + esc(f.word) + "<small>" + esc(SLOT[f.slot]) + "، " + FORM[f.form] + "</small></b>"; }).join("") + '</div><p class="meta" style="margin-top:8px">وجدها وكلاء في نص المعجم، وبجانب كل لفظ نوعه ووزنه.</p>');
        $("#forms").hidden = false;
      }
      $("#sarf").innerHTML = note("l", "الصرف", (m.bab ? "<p>الفعل الثلاثي من باب <b>" + esc(m.bab) + "</b>: " + esc(BAB[m.bab] || "") + "</p>" : "") +
        m.tables.map(function (t) { var p = t.paradigm; return '<table class="sarf"><caption>' + esc(FORM[t.form]) + "</caption>" + ["past", "present", "imperative", "active", "passive", "masdar"].filter(function (k) { return p[k]; }).map(function (k) { return "<tr><th>" + SLOT[k] + "</th><td>" + esc(p[k]) + "</td></tr>"; }).join("") + "</table>"; }).join("") +
        (!m.tables.length && m.kind === "other" ? "<p>في هذا الجذر علّتان أو علّة وهمزة، وتصريف مثله لم يُكتب بعد.</p>" : "") +
        (m.tables.length ? '<p class="meta" style="margin-top:6px">يولّده البرنامج من الجذر والوزن.</p>' : ""));
    }).catch(function () { $("#sarf").innerHTML = note("l", "الصرف", "تعذّر التحميل."); });

    // The verses the entry quotes: vowelled and scanned by agents, with the poet and the diwan's line when the site has it.
    if (d.evidence) R.json("/api/poems").catch(function () { return { collections: [] }; }).then(function (pl) {
      var ev = d.evidence, names = {}, h = "";
      (pl.collections || []).forEach(function (c) { names[c.id] = c.title; });
      var link = function (ref) { var m = /^poem\/([^/]+)\/([^#]+)#(\d+)$/.exec(ref); return m ? '<a href="/poem.html?id=' + encodeURIComponent("meter/" + m[1] + "/" + m[2]) + '">' + esc(names[m[1]] || "الديوان") + "، البيت " + ar(m[3]) + "</a>" : ""; };
      var poems = ev.found.filter(function (f) { return f.kind === "poem"; }), q = ev.found.filter(function (f) { return f.kind === "quran"; });
      if (ev.verses.length) h = ev.verses.map(function (v) {
        return '<div class="r3-ev"><p class="t">' + (v.unscannable ? esc(plain(d.text.slice(v.start, v.end))) : "<span>" + esc(v.sadr) + "</span>" + (v.ajuz ? "<span>" + esc(v.ajuz) + "</span>" : "")) + '</p><p class="meta">' +
          (v.poet ? esc(v.poet) + "، " : "") + (v.meter ? "البحر " + esc(v.meter) : "خارج الوزن كما رُوي هنا") + (v.owners > 1 ? "، واتفق عليه " + count(v.owners, ["وكيل", "وكيلان", "وكلاء", "وكيلاً"]) : "") +
          (v.refs.length ? "<br>في " + v.refs.map(link).join("، ") : "") + "</p></div>";
      }).join("");
      else h = "<p>لم يزن وكيلٌ شواهد هذه المادة بعد" + (poems.length ? ". ووجد البحث الآلي فيها " + (poems.length === 1 ? "بيتاً من الدواوين" : fmt(poems.length) + " من أبيات الدواوين") + ":</p><p>" + poems.map(function (f) { return link(f.refs[0]); }).join("<br>") : ".") + "</p>";
      if (q.length) h += '<p class="meta" style="margin-top:8px">آيات ربطها البحث الآلي بالمصحف: ' + q.map(function (f) { var r = f.refs[0].slice(6); return '<a href="https://tanzil.net/#' + esc(r) + '" rel="noopener">' + ar(esc(r)) + "</a>"; }).join("، ") + "</p>";
      $("#shawahid").innerHTML = note("v", "الشواهد في المادة", h);
    });

    /* ---- the seal: copies of this dictionary found, and the agents who divided this entry ---- */
    R.loadSources().then(function () {
      var srcs = R.sources(base, ["digital", dict.title + " في OpenITI", "النص المعروض هنا، نسخة مثبّتة"]), n = srcs.filter(function (x) { return x[0] !== "print"; }).length;
      var G = d.splits.length ? (d.agreed ? 2 : 1) : d.owners ? 1 : 0;
      var said = d.splits.length ? (d.agreed ? "قسّمها وكيلان واتفقا" : "قسّمها وكيلان واختلفا") : d.owners ? "قسّمها وكيل، وتنتظر الثاني" : "لم يقسّمها وكيل بعد";
      var copies = n > 1 ? count(n, ["نسخة واحدة", "نسختان", "نسخ", "نسخة"]) + " من المعجم" : "نسخة واحدة من المعجم";
      $("#sealbox").innerHTML = D.seal(n + "," + n + "," + (G ? 2 : 0) + "," + G + "," + (n > 1 ? "v" : "r"), 72) + "<div><b>" + copies + "</b><span>" + said + "</span></div>";
      D.sealInfo = function () {
        return { title: "دليل المادة", sub: copies + "، " + said, html: R.drawerHtml(srcs, src,
          [[1, "نص المادة منقول من المعجم كما هو، لا يُغيَّر حرف"], [d.splits.length > 1 && d.agreed, d.splits.length > 1 ? (d.agreed ? "قسّمها وكيلان كلٌّ على حدة فجاءت القسمتان واحدة" : "قسّمها وكيلان واختلفا في حدود الأجزاء أو أنواعها") : d.owners ? "قسّمها وكيل واحد، وتنتظر وكيلاً ثانياً" : "لم يقسّمها وكيل بعد"]].concat(d.root_from === "headword" ? [[0, "لا يكتب القاموس الجذر عند كل مادة، فاستُخرج من بابها وفصلها وأول كلمة فيها"]] : []),
          cite, '<p class="hint" style="margin-top:8px">من OpenITI، نسخة مثبّتة <bdi dir="ltr">' + esc((src.commit || "").slice(0, 7)) + '</bdi>، بترخيص <bdi dir="ltr">' + esc(src.license || "") + "</bdi>.</p>") };
      };
      var scans = srcs.filter(function (x) { return x[0] === "scan"; });
      if (scans.length) {
        $("#print").innerHTML = note("o", "في المطبوع", "<p>طبعات مصوّرة من المعجم في ضاد:</p>" + '<ul class="r3-links-l">' + scans.slice(0, 4).map(function (x) { return '<li><a href="' + esc(x[3]) + '">' + esc(x[1]) + "</a><small>" + x[2].replace(/^مصوّر في مكتبتنا(، )?/, "") + "</small></li>"; }).join("") + "</ul>" + (scans.length > 4 ? '<p class="meta">والباقي في دليل الختم أعلى الصفحة.</p>' : ""));
        $("#print").hidden = false;
      }
    });

    /* ---- the same root in the other dictionaries: the timeline by their authors' deaths, then their entries ---- */
    Promise.all([R.json("/api/lookup?word=" + encodeURIComponent(d.root)), R.json("/data/dictionaries.json").catch(function () { return {}; })]).then(function (two) {
      var work = function (x) { return x.replace(/^dict\//, "").split("/")[0].split(".").slice(0, 2).join("."); };
      var by = {}, me = work(id);
      (two[0].entries || []).forEach(function (e) { if (e.root === d.root && !by[work(e.id)]) by[work(e.id)] = e; });
      if (!by[me]) by[me] = { id: id, dictionary: dict.title, root: d.root, text: d.text };
      var all = Object.keys(Object.assign({}, two[1], by)).map(function (k) { return { k: k, e: by[k], y: death(k), name: by[k] ? by[k].dictionary : two[1][k].replace(/ (لل|لابن ).*$/, "") }; }).filter(function (x) { return x.y; }).sort(function (a, b) { return a.y - b.y; });
      var has = all.filter(function (x) { return x.e; }), c0 = has.length ? cent(has[0].y) : "", c1 = has.length ? cent(has[has.length - 1].y) : "";
      if (has.length > 1) {
        $("#title").textContent = "الجذر في " + count(has.length, ["معجم واحد", "معجمين", "معاجم", "معجماً"]) + (c0 !== c1 ? "، من القرن " + c0 + " إلى " + c1 : "");
        $("#lead").textContent = "تقرأ الآن «" + dict.title + "» " + lam(dict.author) + (died ? "، " + died : "") + ". اضغط معجماً لتقرأ مادته.";
      }
      var tl = $("#tl"), x0 = 280, x1 = 1240, X = function (v) { return (v - x0) / (x1 - x0) * 100; };
      $("#tlbox").hidden = false;
      var draw = function () {
        var W = Math.max(620, tl.clientWidth), ends = [], top = 0, h = '<div class="ax"></div>';
        for (var c = 300; c <= 1200; c += 100) h += '<span class="tick" style="right:' + X(c) + '%">' + ar(c) + "</span>";
        all.forEach(function (w) {
          // labels never touch: each takes the lowest step where the one before it on that step has ended
          var at = X(w.y) / 100 * W, half = w.name.length * 4.2 + 8, k = 0;
          while (k < 4 && ends[k] !== undefined && ends[k] > at - half) k++;
          ends[k] = at + half; top = Math.max(top, k);
          var inner = '<span class="lbl">' + esc(w.name) + '</span><span class="bub"></span><span class="stem" style="height:' + (12 + k * 46) + 'px"></span>', pos = ' style="right:' + X(w.y) + '%;z-index:' + (9 - k) + '" title="' + esc(w.name) + "، ت " + ar(w.y) + " هـ" + (w.e ? "" : "، ليس فيه هذا الجذر في نسختنا") + '"';
          h += w.e ? '<a class="dk" href="' + url(w.e.id) + '"' + (w.k === me ? ' aria-current="page"' : "") + pos + ">" + inner + "</a>" : '<span class="dk miss"' + pos + ">" + inner + "</span>";
        });
        tl.style.height = 100 + top * 46 + "px";
        tl.innerHTML = h;
      };
      draw(); addEventListener("resize", draw);
      var here = $("[aria-current]", tl), box = $("#tlbox");
      if (here && box.scrollWidth > box.clientWidth) box.scrollLeft += here.getBoundingClientRect().left - box.getBoundingClientRect().left - box.clientWidth / 2;
      var rest = has.filter(function (x) { return x.k !== me; });
      if (rest.length) $("#others").innerHTML = R.sh("المادة نفسها في المعاجم الأخرى", "من الأقدم") + '<div class="r3-others">' + rest.map(function (x) { return '<a class="leaf" href="' + url(x.e.id) + '"><small>ت ' + ar(x.y) + " هـ</small><b>" + esc(x.name) + "</b><p>" + esc(plain(x.e.text)) + "…</p></a>"; }).join("") + "</div>";
    }).catch(function () {});

    /* ---- what agents found about the entry, its other prints, and the ledger ---- */
    var lk = $("#linked");
    R.difev(lk, unit); R.place(lk, unit); R.sense(lk, unit); R.record(lk, base);
    $("#workh").innerHTML = R.worklogHead("entry", id);
    R.versions($("#workh"), "entry", id);
    R.worklog($("#work"), "entry", id);
  }).catch(function (e) {
    if (!$("#root").innerHTML) none();
    if (e === 404) text.innerHTML = '<div class="empty"><b>لا مادة بهذا الرقم</b><p><a href="/dictionaries.html">المعاجم</a></p></div>';
    else { if (typeof e !== "number") console.error(e); window.dhadError(text, "تعذّر تحميل هذه المادة", null, e); }
  });
})();
