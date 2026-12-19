/* ضاد — what the library pages share (library, browse, books, dictionaries): a work's sources by name, what stands
   behind its seal, its author's date and age, and counted nouns. Loaded after shell.js. */
(function () {
  "use strict";
  var esc = D.esc, fmt = D.fmt, ar = D.ar;
  // 1 and 2 have their own forms, 3 to 10 the plural, 11 up the singular (100, 200… without tanwin)
  function count(n, f) { return n === 1 ? f[0] : n === 2 ? f[1] : (n % 100 >= 3 && n % 100 <= 10) ? fmt(n) + " " + f[2] : fmt(n) + " " + (n >= 100 && n % 100 < 3 ? f[3].replace(/اً$|ً$/, "") : f[3]); }
  var LANGS = { en: "الإنجليزية", fr: "الفرنسية", de: "الألمانية", it: "الإيطالية", es: "الإسبانية", pt: "البرتغالية", nl: "الهولندية", ru: "الروسية", la: "اللاتينية", el: "اليونانية", fa: "الفارسية", tr: "التركية", ur: "الأردية", hi: "الهندية", zh: "الصينية", ja: "اليابانية", sv: "السويدية", da: "الدنماركية", no: "النرويجية", fi: "الفنلندية", pl: "البولندية", cs: "التشيكية", hu: "المجرية", he: "العبرية", eo: "الإسبرانتو", ca: "القطلانية", tl: "التاغالوغية", cy: "الويلزية", fy: "الفريزية", af: "الأفريقانية", ro: "الرومانية", gl: "الجليقية", mi: "الماورية", bg: "البلغارية", ga: "الأيرلندية", et: "الإستونية", sr: "الصربية", hr: "الكرواتية", myn: "لغات المايا", is: "الآيسلندية", oc: "الأوكسيتانية", sl: "السلوفينية", sk: "السلوفاكية", nah: "الناواتل", nap: "النابولية", fur: "الفريولية", gla: "الغيلية الاسكتلندية", gd: "الغيلية الاسكتلندية", br: "البريتانية", eu: "الباسكية", grc: "اليونانية القديمة", ang: "الإنجليزية القديمة", enm: "الإنجليزية الوسطى", fro: "الفرنسية القديمة", sa: "السنسكريتية", bn: "البنغالية", ta: "التاميلية", te: "التيلوغوية", ml: "المالايالامية", kn: "الكنادية", mr: "الماراثية", gu: "الغوجاراتية", pa: "البنجابية", ko: "الكورية", vi: "الفيتنامية", th: "التايلندية", id: "الإندونيسية", ms: "الملايوية", uk: "الأوكرانية", be: "البيلاروسية", lt: "الليتوانية", lv: "اللاتفية", mk: "المقدونية", sq: "الألبانية", hy: "الأرمنية", ka: "الجورجية", az: "الأذربيجانية", yi: "اليديشية", ku: "الكردية", syr: "السريانية", sw: "السواحلية", mul: "لغات متعددة" };
  var ERAS = [[40, "الجاهلية وصدر الإسلام"], [132, "العصر الأموي"], [334, "العصر العباسي الأول"], [656, "العصر العباسي الثاني"], [1213, "المماليك والعثمانيون"], [99999, "عصر النهضة"]];
  // OpenITI names a work by its author's death year (AH): 0231AbuTamam.Diwan…, «0001» for a poet of the Jahiliyya
  // (the catalog corrects a few: pass its year, a number, where there is one)
  function year(id) { if (typeof id === "number") return id; var m = /(?:^|\/)0*(\d{1,4})[A-Z]/.exec(id || ""); return m ? +m[1] : 0; }
  function died(id) { var y = year(id); return !y ? "" : y <= 1 ? "جاهلي" : "ت " + ar(y) + " هـ"; }
  function era(id) { var y = year(id); if (!y) return ""; for (var i = 0; i < ERAS.length; i++) if (y <= ERAS[i][0]) return ERAS[i][1]; return ""; }
  // A title cut mid-way (an unclosed bracket at its end) loses the dangling part.
  function tidy(t) { t = String(t || "").trim(); var o = (t.match(/\(/g) || []).length, c = (t.match(/\)/g) || []).length; if (o > c) t = t.replace(/\s*\([^()]*$/, ""); return t.replace(/[\s،,:\-]+$/, ""); }
  // Names of a work's sources, from /data/sources.json: the copy shown first, then the others found.
  // Each is {k: shown|digital|scan|print, n: name, s: line under it, h: link}.
  var srcP = null, SJ = {};
  function load() { if (!srcP) srcP = fetch("/data/sources.json").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (j) { SJ = j || {}; return SJ; }); return srcP; }
  function sources(workId, shownName) {
    var id = String(workId || "").replace("citation/", ""), e = SJ[id] || {};
    var out = [{ k: "shown", n: shownName || "النسخة المعروضة", s: "النص المعروض هنا، من OpenITI، نسخة مثبّتة" }];
    (e.o || []).forEach(function (v) { out.push({ k: "digital", n: "نسخة رقمية أخرى في OpenITI", s: '<bdi dir="ltr">' + esc(v) + "</bdi>" }); });
    (e.s || []).forEach(function (x) { out.push({ k: "scan", n: tidy(x[1]) || "مطبوع مصوّر", s: "مصوّر في مكتبتنا" + (x[2] ? "، طبعة " + ar(x[2]) : ""), h: "/scan.html?item=" + encodeURIComponent(x[0]) }); });
    (e.a || []).forEach(function (x) { out.push({ k: "print", n: tidy(x[1]) || "مطبوع", s: "على archive.org" + (x[2] ? "، " + ar(x[2]) : "") + "، لم يُفحص بعد", h: "https://archive.org/details/" + encodeURIComponent(x[0]) }); });
    return out;
  }
  var known = function (list) { return list.filter(function (s) { return s.k !== "print"; }).length; };
  var TAG = { shown: ["l", "المعروضة"], digital: ["", "رقمية"], scan: ["", "مصوّرة"], print: ["o", "لم تُفحص"] };
  function eds(list) {
    return list.map(function (s) {
      var name = s.h ? '<a href="' + esc(s.h) + '"' + (/^https?:/.test(s.h) ? ' rel="noopener"' : "") + "><b>" + esc(s.n) + "</b></a>" : "<b>" + esc(s.n) + "</b>";
      return '<div class="ed kit"><div>' + name + "<small>" + s.s + '</small></div><span class="tag ' + TAG[s.k][0] + '">' + TAG[s.k][1] + "</span></div>";
    }).join("");
  }
  function checks(list) { return '<ul class="kit-checks">' + list.map(function (x) { return '<li class="' + (x[0] ? "y" : "") + '"><i class="sg s-' + (x[0] ? "done" : "open") + '"></i><span>' + x[1] + "</span></li>"; }).join("") + "</ul>"; }
  function cite(t) { return '<p class="kit-cite">' + esc(t) + '</p><button type="button" class="btn sm" data-copy="' + esc(t) + '" data-copy-msg="نُسخ الاستشهاد"><svg><use href="#i-copy"/></svg>انسخ</button>'; }
  // The drawer behind a work's seal. o: {title, list, checks, cite}
  function info(spec, o) {
    var st = spec.split(",")[4], h = "";
    if (o.list && o.list.length) h += '<h4 class="kit-h">المصادر</h4><div class="editions">' + eds(o.list) + "</div>";
    if (o.checks) h += '<h4 class="kit-h">الفحص</h4>' + checks(o.checks);
    if (o.cite) h += '<h4 class="kit-h">استشهد</h4>' + cite(o.cite);
    return { title: o.title, sub: o.sub || { v: "موثّق", r: "مصدر واحد", w: "لم يُفحص بعد", o: "تختلف المصادر" }[st] || "", html: h + '<p class="hint" style="margin-top:18px"><a href="/quality.html">ما معنى الختم؟</a></p>' };
  }
  window.LK = { LANGS: LANGS, count: count, year: year, died: died, era: era, tidy: tidy, load: load, sources: sources, known: known, eds: eds, checks: checks, cite: cite, info: info,
    SRC: ["مصدر واحد", "مصدران", "مصادر", "مصدراً"], COPY: ["نسخة واحدة", "نسختان", "نسخ", "نسخة"] };
})();
