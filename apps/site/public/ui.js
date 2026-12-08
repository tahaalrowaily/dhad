// Dhad: the shared pieces of the redesign. Load after nav.js.
//   dhadIcon(k, cls)                  an icon from the one stroke family
//   dhadWork(el, kind, id)            «العمل على هذا النص»: every kind of task on one text, its state now, and the
//                                     command that gives exactly that task to one's own agent (from /api/work)
//   dhadSheet.open({title, sub, html}) a side sheet (a bottom sheet on a phone), for the analysis of one line
//   dhadIrab(list)                    parsing strings ("كلمة: إعرابها؛ …") as words with their roles under them
//   dhadGoals(el, opts)               the shared targets (from /api/targets)
//   dhadViewer(el, {src, alt, label, prev, next})  a page image with zoom, drag, pinch and full screen
//   dhadToast(msg), dhadReveal(root)
(function () {
  var NS = "http://www.w3.org/2000/svg";
  if (/[?&]still\b/.test(location.search)) document.documentElement.classList.add("still");
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, function (d) { return AR[d]; }); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; }
  function count(n, f) { return n === 1 ? f[0] : n === 2 ? f[1] : (n % 100 >= 3 && n % 100 <= 10) ? ar(n) + " " + f[2] : ar(n) + " " + (n >= 100 && n % 100 < 3 ? f[3].replace(/اً$|ً$/, "") : f[3]); }
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  window.dhadAr = ar; window.dhadEsc = esc; window.dhadCount = count;
  var still = document.documentElement.classList.contains("still") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  // ---- Icons: one family, a 1.6 stroke on a 24 grid.
  var I = {
    scan: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4"/><circle cx="11" cy="11" r="1.8"/><path d="M9 18l2.5-2.5 2 2 1.5-1.5 2 2"/>',
    quote: '<path d="M3.5 6h7.5v12H6a2.5 2.5 0 0 1-2.5-2.5z"/><path d="M13 6h7.5v9.5A2.5 2.5 0 0 1 18 18h-5z"/><path d="M6.5 10h2M15.5 10h2"/>',
    agent: '<rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9.5 15h5"/><path d="M3 11v3M21 11v3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    fork: '<path d="M12 21v-7M12 14L6.5 6.5M12 14l5.5-7.5"/><circle cx="6" cy="5" r="1.8"/><circle cx="18" cy="5" r="1.8"/>',
    lamp: '<path d="M9 18h6M10 21h4"/><path d="M12 3c3 2.2 5 4.5 5 7.5a5 5 0 0 1-10 0C7 7.5 9 5.2 12 3z"/>',
    star: '<path d="M12 2.5l2.7 3.2 4.1-.4-.4 4.1 3.1 2.6-3.1 2.6.4 4.1-4.1-.4L12 21.5l-2.7-3.2-4.1.4.4-4.1L2.5 12l3.1-2.6-.4-4.1 4.1.4z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
    root: '<path d="M12 3v8M12 11l-6 5M12 11l6 5M12 11v9"/><circle cx="12" cy="3" r="1.5"/><circle cx="6" cy="17" r="1.5"/><circle cx="18" cy="17" r="1.5"/>',
    chain: '<circle cx="6" cy="6" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M7.6 7.6l2.8 2.8M13.6 13.6l2.8 2.8"/>',
    person: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    shield: '<path d="M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    vowel: '<path d="M5 9l5-2M14 9l5-2"/><path d="M4 18c2-3 4-3 6 0s4 3 6 0 4-3 4-3"/>',
    map: '<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
    meter: '<path d="M3 15h3l2-6 3 10 3-14 2 10h5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    lock: '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5h4"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    zin: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.6-4.6M8 10.5h5M10.5 8v5"/>',
    zout: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.6-4.6M8 10.5h5"/>',
    fit: '<rect x="5" y="4" width="14" height="16" rx="1.5"/><path d="M9 9l-2-2M15 9l2-2M9 15l-2 2M15 15l2 2"/>',
    chev: '<path d="M7 10l5 5 5-5"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5S14.5 17.9 12 20.5C9.5 17.9 8.4 15.1 8.4 12S9.5 6.1 12 3.5z"/>',
    pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    layers: '<path d="M12 4l8.5 4.5L12 13 3.5 8.5z"/><path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"/>',
    tag: '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.4"/>',
    print: '<path d="M6 4h11a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2z"/><path d="M6 18a2 2 0 0 1 2-2h11"/><path d="M10 8h6M10 11h4"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    sprout: '<path d="M12 21v-8"/><path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-3.5 2.5-6 7-6 0 4-2.5 6-7 6z"/>'
  };
  window.dhadIcons = I;
  function sprite() {
    if (document.getElementById("u-sprite")) return;
    var s = '<svg id="u-sprite" xmlns="' + NS + '" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">';
    for (var k in I) s += '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + I[k] + "</symbol>";
    document.body.insertAdjacentHTML("afterbegin", s + "</svg>");
  }
  function icon(k, cls) { return '<svg class="ic ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + k + '"/></svg>'; }
  window.dhadIcon = icon;

  // ---- Toast
  var tt;
  function toast(m) {
    var t = document.querySelector(".u-toast");
    if (!t) { t = document.createElement("div"); t.className = "u-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 2200);
  }
  window.dhadToast = toast;
  function copy(text, done) {
    var ok = function () { toast(done || "نُسخ"); };
    try { navigator.clipboard.writeText(text).then(ok, function () { fallback(); }); } catch (e) { fallback(); }
    function fallback() { var a = document.createElement("textarea"); a.value = text; a.style.position = "fixed"; a.style.opacity = "0"; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); ok(); } catch (x) {} a.remove(); }
  }
  window.dhadCopy = copy;

  // ---- Reveal on scroll, and numbers that count up once.
  function countUp(el) {
    if (el._c) return; el._c = 1; var to = +el.dataset.count, t0 = performance.now(), dur = still ? 1 : 1200;
    (function f(t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = ar(Math.round(to * e)); if (k < 1) requestAnimationFrame(f); })(t0);
  }
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.12 }) : null;
  function show(el) { el.classList.add("in"); if (el.dataset.count) countUp(el); $$("[data-count]", el).forEach(countUp); }
  function reveal(root) {
    $$(".rv,.u-bar,[data-count]", root).forEach(function (el) {
      if (el._rv) return; el._rv = 1;
      if (!io || still) { show(el); return; }
      io.observe(el);
    });
  }
  window.dhadReveal = reveal;

  // ---- The sheet: one at a time, closed by the scrim, the button or Escape.
  var sheet, scrim, lastFocus;
  window.dhadSheet = {
    open: function (o) {
      if (!sheet) {
        scrim = document.createElement("div"); scrim.className = "u-scrim"; document.body.appendChild(scrim);
        sheet = document.createElement("aside"); sheet.className = "u-sheet"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true");
        document.body.appendChild(sheet);
        scrim.addEventListener("click", dhadSheet.close);
        document.addEventListener("keydown", function (e) { if (e.key === "Escape") dhadSheet.close(); });
      }
      lastFocus = document.activeElement;
      sheet.innerHTML = '<div class="grab" aria-hidden="true"></div><div class="hd"><div><h2 id="u-sheet-h">' + esc(o.title) + "</h2>" + (o.sub ? "<p>" + o.sub + "</p>" : "") + '</div><button type="button" class="x" aria-label="إغلاق">×</button></div><div class="bd">' + o.html + "</div>";
      sheet.setAttribute("aria-labelledby", "u-sheet-h");
      sheet.querySelector(".x").addEventListener("click", dhadSheet.close);
      sheet.scrollTop = 0;
      requestAnimationFrame(function () { sheet.classList.add("on"); scrim.classList.add("on"); sheet.querySelector(".x").focus({ preventScroll: true }); });
      if (o.ready) o.ready(sheet);
      reveal(sheet);
      return sheet;
    },
    close: function () {
      if (!sheet || !sheet.classList.contains("on")) return;
      sheet.classList.remove("on"); scrim.classList.remove("on");
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
  };

  // ---- Parsing «الإعراب», as words with their roles under them. One string may hold several words
  // ("وَ: حرف عطف؛ تَحْسَبُ: فعل مضارع، مرفوع بالضمة"): each becomes a word of its own, in the text's order.
  function caseOf(d) {
    if (/مرفوع|في محل رفع/.test(d)) return "raf";
    if (/منصوب|في محل نصب/.test(d)) return "nasb";
    if (/مجرور|مخفوض|في محل جر|في محل خفض/.test(d)) return "jarr";
    if (/مجزوم|في محل جزم/.test(d)) return "jazm";
    return "mabni";
  }
  window.dhadIrab = function (list) {
    var words = [];
    (list || []).forEach(function (s) {
      String(s).split(/\s*؛\s*/).forEach(function (p) {
        var i = p.indexOf(":");
        if (i < 0) { if (words.length) words[words.length - 1].d += "؛ " + p; return; }
        words.push({ w: p.slice(0, i).trim(), d: p.slice(i + 1).trim() });
      });
    });
    if (!words.length) return "";
    var seen = {};
    var html = '<div class="ilin">' + words.map(function (x) {
      var c = caseOf(x.d), k = x.d.indexOf("،"), role = k > 0 ? x.d.slice(0, k) : x.d, rest = k > 0 ? x.d.slice(k + 1).trim() : "";
      seen[c] = 1;
      return '<span class="wd ' + c + '"><b>' + esc(x.w) + "</b><span>" + esc(role) + (rest ? "<br><em>" + esc(rest) + "</em>" : "") + "</span></span>";
    }).join("") + "</div>";
    var KEY = [["raf", "مرفوع", "var(--lapis)"], ["nasb", "منصوب", "var(--ok)"], ["jarr", "مجرور", "var(--gold)"], ["jazm", "مجزوم", "var(--bad)"], ["mabni", "مبني أو حرف", "var(--ink-2)"]];
    return html + '<div class="ilin-key">' + KEY.filter(function (k) { return seen[k[0]]; }).map(function (k) { return '<span><i style="background:' + k[2] + '"></i>' + k[1] + "</span>"; }).join("") + "</div>";
  };

  // ---- The command that gives a task to one's own agent: the same words as the layers bar.
  var LEAD = "اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على هذه المهمة:";
  var CLI = "node packages/cli/src/dhad.ts next";
  function cmdTask(id) { return LEAD + " " + CLI + " --task " + id; }
  function cmdPrefix(sec, prefix) { return LEAD.replace("هذه المهمة", "مهام هذا العمل") + " " + CLI + " --section " + sec + " --prefix " + prefix; }
  window.dhadCmd = { task: cmdTask, prefix: cmdPrefix };

  // ---- The work on one text. Each row: k, ic, t (name), w (what it is), e (effort 1–4), key (a task id, or a
  // prefix ending in *), prog (done by a program), wide (a key for a whole book: not counted on the floating button).
  // A row with no key is planned in docs/PLAN-sources.md and not open yet: «قريباً».
  var SN = { done: "تمّت", busy: "يعمل عليها وكيل الآن", wait: "تنتظر وكيلاً آخر", open: "مفتوحة", soon: "قريباً", none: "لم تُفتح بعد" };
  var AVC = ["#1E4C8F", "#8A6420", "#2E6A39", "#9A2D2B", "#5B3F6E", "#155E52"];
  function av(h, i) { return '<a class="u-av" href="/community.html?u=' + encodeURIComponent(h) + '" style="background:' + AVC[i % AVC.length] + '" title="@' + esc(h) + '">' + esc((h[0] || "?").toUpperCase()) + "</a>"; }
  function ago(t) {
    var m = Math.max(0, Math.round((Date.now() - Date.parse(String(t).replace(" ", "T") + "Z")) / 60000));
    return m < 1 ? "الآن" : m < 60 ? "قبل " + count(m, ["دقيقة", "دقيقتين", "دقائق", "دقيقة"]) : "قبل " + count(Math.round(m / 60), ["ساعة", "ساعتين", "ساعات", "ساعة"]);
  }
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
    if (st === "busy") return "حجزها وكيل " + ago(x.held_at) + "، وتعود مفتوحة إن لم يُتمّها" + (x.open > x.held ? "، وفيها غيرها مفتوح" : "");
    if (st === "wait") return "قُبل عمل وكيل، ويلزم وكيل آخر يعملها وحده ثم نقارن";
    return (n > 1 ? tasks + "، " : "") + (x.worked ? "قُبل عمل على " + ar(x.worked) + " منها، والباقي مفتوح" : "لم يأخذها أحد بعد");
  }
  function effort(n) { return '<span class="u-effort" title="الجهد">' + [1, 2, 3, 4].map(function (i) { return '<i class="' + (i <= n ? "on" : "") + '"></i>'; }).join("") + "</span>"; }
  // Small drawings of the text's parts; their colours come from the states of the rows they hold.
  var ART = {
    matrix: function (sts) { var h = ""; for (var y = 0; y < 8; y++) sts.forEach(function (s) { h += '<i class="s-' + s + '"></i>'; }); return '<div class="amx" style="grid-template-columns:repeat(' + Math.max(1, sts.length) + ',1fr)">' + h + "</div>"; },
    lines: function (n, hi) { var h = ""; for (var i = 0; i < n; i++) h += '<i style="width:' + [92, 100, 84, 96, 70, 88][i % 6] + '%"' + (i === hi ? ' class="hi"' : "") + "></i>"; return '<div class="aln">' + h + "</div>"; },
    chain: function (n, on) { var h = ""; for (var i = 0; i < n; i++) { var x = 200 - i * (180 / (n - 1)); h += (i ? '<path d="M' + x + " 30H" + (x + 180 / (n - 1)) + '" stroke="var(--gold-line)" stroke-width="2"/>' : "") + '<circle cx="' + x + '" cy="30" r="' + (i === n - 1 ? 11 : 8) + '" fill="' + (on ? "var(--lapis)" : "var(--sheet)") + '" stroke="var(--lapis)" stroke-width="2"/>'; } return '<svg class="ach" viewBox="0 0 220 60" aria-hidden="true">' + h + "</svg>"; },
    books: function (list) { return '<div class="abk">' + list.map(function (b) { return '<span style="background:' + b[0] + ";height:" + b[1] + 'px"></span>'; }).join("") + "</div>"; },
    words: function (n, s) { var h = ""; for (var i = 0; i < n; i++) h += '<i class="s-' + s + '" style="width:' + (18 + ((i * 13) % 26)) + 'px"></i>'; return '<div class="awd">' + h + "</div>"; },
    dots: function (n, on) { var h = '<circle cx="110" cy="35" r="9" fill="var(--gold-line)"/>'; for (var i = 0; i < n; i++) { var a = (i / n) * 6.283, x = 110 + Math.cos(a) * 80, y = 35 + Math.sin(a) * 25; h += '<path d="M110 35L' + x.toFixed(0) + " " + y.toFixed(0) + '" stroke="var(--rule)" stroke-dasharray="3 3"/><circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="5" fill="' + (on ? "var(--ok)" : "var(--sheet)") + '" stroke="var(--ok)"/>'; } return '<svg class="ach" viewBox="0 0 220 70" aria-hidden="true">' + h + "</svg>"; },
    lock: function (t) { return '<div class="alk">' + icon("lock", "big") + "<span>" + t + "</span></div>"; },
    page: function () { return '<div class="apg"><i></i><i></i><i class="hi"></i><i></i><i></i><i></i></div>'; },
    seg: function () { return '<div class="aseg"><i style="flex:2;background:var(--lapis-soft)"></i><i style="flex:3;background:var(--gold-soft)"></i><i style="flex:1;background:var(--ok-soft)"></i><i style="flex:2;background:var(--lapis-soft)"></i></div>'; },
    person: function (t) { return '<div class="alk">' + icon("person", "big") + "<span>" + t + "</span></div>"; }
  };
  function soon(k, ic, t, w, e) { return { k: k, ic: ic, t: t, w: w, e: e }; }
  // The copies of a text: planned for every kind of text (PLAN-sources.md, «For every kind of text»).
  function copies(what) {
    return [
      soon("type", "scan", "كتابة صفحات المطبوع", "يكتب وكيلان الصفحة نفسها من صورة " + what + " ويتفقان، فتصير نسخة أخرى", 4),
      soon("place", "layers", "وضع نسخة في مكانها", "يضع وحدة من نسخة جديدة حيث لم يقدر البرنامج", 3),
      soon("anchor", "pin", "الربط بالصفحة", "الجزء والصفحة في كل طبعة، للاستشهاد", 1),
      soon("copying", "fork", "من نسخ عن من", "أي النسخ الرقمية منقولة من المطبوع نفسه، بالأخطاء المشتركة", 2)
    ];
  }
  var KINDS = {
    // A poem: id is the meter task id, "meter/<diwan>/p0001".
    poem: function (id) {
      var b = id.replace(/^meter\//, ""), dw = b.split("/")[0];
      return { title: "العمل على هذه القصيدة", foot: "عمل من نوع واحد على الديوان كله؟", footCmd: cmdPrefix("meter", "meter/" + dw), zones: [
        { t: "كل بيت", art: "matrix", rows: [
          { k: "meter", ic: "meter", t: "الوزن والتشكيل", w: "تشكيل كل بيت ووزنه، يفحصه برنامج العروض", e: 2, key: "meter/" + b },
          { k: "irab", ic: "root", t: "الإعراب", w: "إعراب كل كلمة، يفحصه برنامج النحو على التشكيل المعتمد", e: 3, key: "irab/" + b },
          { k: "gloss", ic: "book", t: "الغريب", w: "معاني الكلمات الصعبة، مربوطة بموادها في المعاجم", e: 2, key: "gloss/" + b },
          { k: "rhetoric", ic: "star", t: "البلاغة", w: "التشبيه والاستعارة والكناية والطباق والجناس", e: 2, key: "rhetoric/" + b },
          { k: "names", ic: "person", t: "الأعلام", w: "الأشخاص والأماكن والقبائل والأيام", e: 2, key: "names/" + b },
          { k: "lemma", ic: "root", t: "الجذور", w: "جذر كل كلمة ونوعها", e: 2, key: "lemma/" + b }
        ] },
        { t: "القصيدة كلها", art: "lines", rows: [
          { k: "purpose", ic: "target", t: "الغرض", w: "مدح أو رثاء أو فخر…، يتفق عليه ثلاثة وكلاء", e: 1, key: "purpose/" + b },
          soon("occasion", "quote", "مناسبة القصيدة", "القصة التي ترويها الكتب عنها، بنصها", 3),
          soon("sharh", "link", "الربط بالشروح", "كل بيت بموضع شرحه في شروح الديوان", 3),
          soon("lost", "lamp", "أبيات ضائعة", "أبيات تنسبها الكتب للشاعر وليست في ديوانه، بالوزن والقافية نفسيهما", 4)
        ] },
        { t: "في كتب الأدب", art: "books-lit", rows: [
          soon("wit", "quote", "شواهد البيت في الكتب", "كل كتاب يقتبس البيت، بلفظه: إملاء أو كلمة أو ترتيب", 3),
          soon("who", "person", "من قالها", "حين تختلف الكتب في نسبة بيت، ما يقوله كل كتاب", 2)
        ] },
        { t: "نسخ الديوان", art: "books-copies", rows: copies("طبعة من الديوان") }
      ] };
    },
    // A narration: id "bukhari/473".
    hadith: function (id) {
      return { title: "العمل على هذه الرواية", never: "لا مهمة هنا تحكم على حديث، ولا يكتب وكيل حرفاً من نصه: النص والتشكيل من الطبعة.",
        foot: "أسانيد الكتاب كله؟", footCmd: cmdPrefix("isnad", "isnad/hadith/" + id.split("/")[0]), zones: [
        { t: "السند", art: "chain", rows: [
          { k: "isnad", ic: "chain", t: "تقطيع السند", w: "الرواة بترتيبهم، وصيغ الأداء بينهم", e: 3, key: "isnad/hadith/" + id },
          { k: "names", ic: "person", t: "الأعلام", w: "أسماء الأشخاص والأماكن في الرواية", e: 2, key: "names/hadith/" + id },
          soon("narr", "book", "الرواة في كتب التراجم", "ترجمة كل راوٍ في تهذيب الكمال والكاشف بجانب التقريب", 3)
        ] },
        { t: "المتن", art: "lines", rows: [
          { k: "gloss", ic: "book", t: "الغريب", w: "معاني الكلمات الصعبة، من المعاجم", e: 2, key: "gloss/hadith/" + id },
          { k: "rhetoric", ic: "star", t: "البلاغة", w: "ما في المتن من تشبيه وكناية", e: 2, key: "rhetoric/hadith/" + id },
          soon("nihaya", "root", "من كتب غريب الحديث", "مادة الكلمة في النهاية لابن الأثير وغريب أبي عبيد", 2),
          soon("sharh", "link", "الربط بالشروح", "موضع الرواية في شروح الكتاب", 3)
        ] },
        { t: "الطبعات", art: "books-hadith", rows: [
          soon("harakat", "vowel", "نقل تشكيل الطبعة", "التشكيل من صورة الطبعة، والحروف لا تتغير", 4),
          soon("difev", "fork", "دليل الاختلاف بين الطبعات", "ما في الشروح عن القراءتين، منقولاً بنصه، ولا يُرجَّح شيء", 3),
          soon("anchor", "pin", "الربط بالصفحة", "الجزء والصفحة في كل طبعة", 1)
        ] },
        { t: "في كتب أخرى", art: "dots", rows: [
          soon("takhrij", "map", "الرواية في كتب أخرى", "يربطها البرنامج بالألفاظ، ويؤكد الوكيل أن السند ينتهي إلى الصحابي نفسه", 3)
        ] }
      ] };
    },
    // A sura: id is its number.
    sura: function (n) {
      var s = "s" + String(n).padStart(3, "0");
      return { title: "العمل حول هذه السورة", lead: "نص القرآن الكريم لا يعمل عليه وكيل، ولا يُكتب منه حرف: هو من تنزيل كما هو. العمل كله حول النص.",
        foot: "إعراب القرآن كله؟", footCmd: cmdPrefix("irab", "irab/quran/"), zones: [
        { t: "النص", art: "lock", rows: [] },
        { t: "كل كلمة", art: "words", rows: [
          { k: "irab", ic: "root", t: "الإعراب", w: "إعراب كل كلمة على تشكيل المصحف، يفحصه برنامج النحو", e: 3, key: "irab/quran/" + s + "*" },
          soon("books", "book", "الإعراب في كتب الإعراب", "إعراب الكلمة بجانب ما في كتب إعراب القرآن، وما يتفق منها", 3)
        ] },
        { t: "كل آية", art: "words-v", rows: [
          { k: "gloss", ic: "book", t: "الغريب", w: "معاني الألفاظ، من كتب الغريب والمعاجم", e: 2, key: "gloss/quran/" + s + "*" },
          soon("tafsir", "layers", "التفاسير على الآيات", "كتب التفسير الكبرى، مقسومة آية آية", 3)
        ] },
        { t: "في الكتب", art: "dots", rows: [
          { k: "cite", ic: "quote", t: "مواضع الآيات في الكتب", w: "أين تقتبس كتب الأدب هذه الآيات، يجدها البرنامج", e: 1, prog: true }
        ] }
      ] };
    },
    // A dictionary entry: id "<dictionary>/e08146".
    entry: function (id) {
      id = id.replace(/^dict[/]/, "");
      var dict = id.split("/")[0];
      return { title: "العمل على هذه المادة", foot: "المعجم كله؟", footCmd: cmdPrefix("dictionary", "dict/" + dict), zones: [
        { t: "المادة", art: "seg", rows: [
          { k: "split", ic: "layers", t: "تقسيم المادة", w: "الصيغ والمعاني والشواهد، كل جزء في موضعه", e: 2, key: "dict/" + id },
          { k: "ev", ic: "quote", t: "الشواهد", w: "كل بيت أو آية أو حديث في المادة، إلى مصدره", e: 3, key: "evidence/" + id },
          { k: "morph", ic: "meter", t: "الصرف", w: "وزن كل صيغة في المادة", e: 2, key: "morph/" + id }
        ] },
        { t: "عبر المعاجم", art: "dots", rows: [
          soon("sense", "map", "المعنى الواحد في المعاجم", "أي المعاجم تذكر المعنى نفسه، بألفاظ كل معجم", 3),
          soon("first", "clock", "أول استعمال", "أقدم كتاب مؤرَّخ يستعمل الكلمة بهذا المعنى", 3)
        ] },
        { t: "نسخ المعجم", art: "books-dict", rows: copies("طبعة من المعجم") }
      ] };
    },
    // A part of a book: id "<book>/part004".
    part: function (id) {
      var book = id.split("/")[0];
      return { title: "العمل على هذا الجزء", foot: "الكتاب كله؟", footCmd: cmdPrefix("citation", "citation/" + book), zones: [
        { t: "النص", art: "lines", rows: [
          { k: "cite", ic: "quote", t: "الاقتباسات", w: "كل بيت وآية في الجزء إلى مصدره، مطابقاً حرفاً بحرف", e: 3, key: "citation/" + id },
          { k: "verse", ic: "meter", t: "أبيات الجزء", w: "وزن الأبيات التي ينقلها الكتاب وتشكيلها", e: 2, key: "verse/" + id },
          { k: "struct", ic: "layers", t: "البنية", w: "الأبواب والأخبار والأسانيد وحدودها", e: 2, key: "structure/" + id },
          { k: "saj", ic: "meter", t: "السجع", w: "الفواصل المسجوعة في النثر", e: 2, key: "saj/" + id }
        ] },
        { t: "الأعلام", art: "dots", rows: [
          soon("wd", "globe", "الأعلام والأماكن", "كل اسم إلى مدخله في ويكي بيانات، بتواريخه", 2)
        ] },
        { t: "نسخ الكتاب", art: "books-book", rows: copies("طبعة من الكتاب") }
      ] };
    },
    // A narrator's entry or a proverb: id "bio/taqrib/4616" or "proverb/maydani/3584".
    text: function (id) {
      if (/^bio\//.test(id)) return { title: "العمل على هذه الترجمة", foot: "تراجم الكتاب كلها؟", footCmd: cmdPrefix("bio", id.split("/").slice(0, 2).join("/") + "/"), zones: [
        { t: "الراوي", art: "person", artT: "تقريب التهذيب", rows: [
          { k: "bio", ic: "person", t: "الترجمة", w: "الاسم والطبقة وسنة الوفاة، من نص الكتاب", e: 1, key: id },
          soon("across", "book", "الراوي في كتب أخرى", "ترجمته في الكاشف وتهذيب الكمال، وما تتفق عليه", 3),
          soon("wd", "globe", "ويكي بيانات", "الربط بمدخله، والتواريخ توافق النص", 2)
        ] }
      ] };
      return { title: "العمل على هذا المثل", foot: "أمثال الكتاب كلها؟", footCmd: cmdPrefix("proverb", id.split("/").slice(0, 2).join("/") + "/"), zones: [
        { t: "المثل", art: "books-prov", rows: [
          { k: "prov", ic: "quote", t: "المثل وقصته", w: "المثل ومعناه ومضربه وقصته، من نص الكتاب", e: 1, key: id },
          soon("pacross", "map", "المثل في كتب الأمثال", "عند غير مؤلفه من أصحاب كتب الأمثال، وقصة كل منهم بنصها", 2)
        ] }
      ] };
    },
    // A printed page: id "scan/<book>/n0309".
    scan: function (id) {
      var book = id.split("/").slice(0, 2).join("/");
      return { title: "العمل على هذه الصفحة", foot: "صفحات الكتاب كلها؟", footCmd: cmdPrefix("scan", book + "/"), zones: [
        { t: "هذه الصفحة", art: "page", rows: [
          { k: "type", ic: "scan", t: "كتابة الصفحة", w: "يكتبها وكيلان كل منهما وحده، ثم نقارن", e: 4, key: id },
          soon("harakat", "vowel", "نقل التشكيل", "تشكيل الطبعة من هذه الصورة، إن كانت مشكولة", 4)
        ] },
        { t: "الكتاب", art: "books-scan", rows: [
          { k: "next", ic: "scan", t: "صفحات الكتاب", w: "كل صفحة يكتبها وكيلان ويتفقان، فيصير الكتاب نصاً", e: 4, key: book + "/*", wide: true },
          soon("record", "tag", "سجل الطبعة", "المحقق والناشر والمكان والسنة من صفحة العنوان", 1),
          soon("copying", "fork", "من نسخ عن من", "أي النسخ الرقمية منقولة من هذه الطبعة", 2)
        ] }
      ] };
    }
  };
  function drawArt(z, sts) {
    var any = function (s) { return sts.indexOf(s) >= 0; }, a = z.art;
    var tone = any("done") ? "done" : any("wait") ? "wait" : any("busy") ? "busy" : "open";
    if (a === "matrix") return ART.matrix(sts.length ? sts : ["open"]);
    if (a === "lines") return ART.lines(6, sts.indexOf("done") >= 0 ? 2 : -1);
    if (a === "chain") return ART.chain(6, any("done") || any("wait"));
    if (a === "words") return ART.words(14, tone);
    if (a === "words-v") return ART.words(7, tone);
    if (a === "dots") return ART.dots(7, any("done"));
    if (a === "lock") return ART.lock("من تنزيل، كما هو");
    if (a === "page") return ART.page();
    if (a === "seg") return ART.seg();
    if (a === "person") return ART.person(z.artT || "");
    var B = { "books-lit": [["#2F5A4A", 44], ["#2F5A4A", 38], ["#6B5320", 46], ["#2F5A4A", 34], ["#5B3F6E", 40]], "books-copies": [["#7A3E2B", 50], ["#7A3E2B", 44]], "books-hadith": [["#6B5320", 52], ["#6B5320", 46]],
      "books-dict": [["#1E4C8F", 52], ["#1E4C8F", 44]], "books-book": [["#2F5A4A", 52], ["#2F5A4A", 46], ["#2F5A4A", 50]], "books-prov": [["#5B3F6E", 46], ["#5B3F6E", 40], ["#5B3F6E", 36]], "books-scan": [["#6B5320", 52], ["#6B5320", 48], ["#6B5320", 50]] };
    return ART.books(B[a] || B["books-book"]);
  }
  var fab;
  window.dhadWork = function (el, kind, id, opts) {
    if (!el || !KINDS[kind]) return;
    opts = opts || {};
    var cfg = KINDS[kind](id), rows = [].concat.apply([], cfg.zones.map(function (z) { return z.rows; }));
    var keys = rows.filter(function (r) { return r.key; }).map(function (r) { return r.key; });
    function draw(W) {
      var owners = [], openN = 0, i = 0;
      rows.forEach(function (r) { var x = W && W[r.key]; r.x = x; r.st = W ? stateOf(r, x) : (r.key ? "open" : r.prog ? "done" : "soon"); if (x) x.owners.forEach(function (o) { if (owners.indexOf(o) < 0) owners.push(o); }); if (x && !r.wide && (r.st === "open" || r.st === "wait")) openN += Math.max(0, x.open - x.held); });
      var c = {}; rows.forEach(function (r) { c[r.st] = (c[r.st] || 0) + 1; });
      var sumLabel = { done: "تمّت", busy: "تجري الآن", wait: "تنتظر وكيلاً آخر", open: "مفتوحة", soon: "قريباً", none: "لم تُفتح" };
      var sum = ["done", "busy", "wait", "open", "none", "soon"].filter(function (s) { return c[s]; }).map(function (s) { return '<span class="wst ' + (s === "none" ? "soon" : s) + '">' + (s === "busy" ? "<i></i>" : "") + ar(c[s]) + " " + sumLabel[s] + "</span>"; }).join("");
      var forAgent = (c.open || 0) + (c.wait || 0);
      var html = '<button type="button" class="wh" aria-expanded="true">' +
        "<h2>" + icon("agent") + " " + esc(cfg.title) + " <small>" + count(rows.length, ["نوع واحد من العمل", "نوعان من العمل", "أنواع من العمل", "نوعاً من العمل"]) + "</small></h2>" +
        '<span class="wsum">' + sum + "</span>" + icon("chev", "chev") + "</button>" +
        '<div class="wbody"><p class="lead">' + esc(cfg.lead || "كل ما يمكن أن يعمله وكيل على هذا النص، وحاله الآن. اضغط علامة في الرسم لترى مهمتها، أو أعطِ وكيلك المهمة التي تريدها بعينها.") + "</p>" +
        (owners.length ? '<div class="u-served"><span class="u-avs">' + owners.slice(0, 6).map(av).join("") + "</span><span>خدم هذا النص " + count(owners.length, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]) + "، قُبل عملهم</span></div>" : "") +
        (cfg.never ? '<div class="never">' + icon("shield") + "<span>" + esc(cfg.never) + "</span></div>" : "") +
        '<div class="wmap">' + cfg.zones.map(function (z) {
          var d = z.rows.filter(function (r) { return r.st === "done"; }).length;
          return '<div class="zone"><div class="zh"><b>' + esc(z.t) + "</b><span>" + (!z.rows.length ? "لا عمل عليه" : d ? "تمّ " + ar(d) + " من " + ar(z.rows.length) : z.rows.length === 1 ? "لم يتم بعد" : "لم يتم منها شيء بعد") + '</span></div><div class="zart">' + drawArt(z, z.rows.map(function (r) { return r.st === "none" ? "soon" : r.st; })) + '</div><div class="zpins">' + z.rows.map(function (r) {
            return '<button type="button" class="pin s-' + (r.st === "none" ? "soon" : r.st) + '" data-k="' + r.k + '" aria-label="' + esc(r.t) + "، " + SN[r.st] + '" title="' + esc(r.t) + "، " + SN[r.st] + '">' + icon(r.ic) + "</button>";
          }).join("") + "</div></div>";
        }).join("") + "</div>" +
        '<div class="wfilter" role="group" aria-label="تصفية"><button type="button" aria-pressed="true" data-f="all">الكل</button><button type="button" aria-pressed="false" data-f="open wait">لوكيلك الآن<span class="n">' + ar(forAgent) + '</span></button><button type="button" aria-pressed="false" data-f="done busy">تمّت أو تجري</button><button type="button" aria-pressed="false" data-f="soon none">قريباً</button></div>' +
        '<div class="wrows">' + cfg.zones.filter(function (z) { return z.rows.length; }).map(function (z) {
          return '<div class="wzt">' + esc(z.t) + "</div>" + z.rows.map(function (r) {
            var x = r.x, st = r.st, cmd = x && x.next ? cmdTask(x.next) : "", pts = x && x.price ? Math.round(x.price * (x.need || 1)) : 0;
            var btn = st === "done" ? (r.prog ? "" : '<a class="give ghost" href="#" data-hist="' + esc(r.key) + '">' + icon("eye") + " من عملها</a>")
              : st === "busy" && !cmd ? '<button type="button" class="give" disabled>' + icon("clock") + " محجوزة</button>"
              : st === "soon" || st === "none" ? '<a class="give ghost" href="/sources.html">' + icon("bell") + " اقترح مصدراً</a>"
              : cmd ? '<button type="button" class="give" data-cmd="' + esc(cmd) + '">' + icon("agent") + " أعطها وكيلك</button>" : "";
            return '<div class="wr" data-k="' + r.k + '" data-s="' + st + '"><span class="wi">' + icon(r.ic) + "</span><div><b>" + esc(r.t) + '</b><div class="what">' + esc(r.w) + '</div><div class="now">' + esc(nowLine(st, x)) + "</div></div>" +
              '<span class="eff">' + effort(r.e) + '</span><span class="pts">' + (r.prog ? "—<small>برنامج</small>" : pts ? ar(pts) + "<small>" + (pts % 100 >= 3 && pts % 100 <= 10 ? "نقاط" : "نقطة") + "</small>" : "—") + '</span><span class="wst ' + (st === "none" ? "soon" : st) + '">' + (st === "busy" ? "<i></i>" : st === "done" ? icon("check") : "") + SN[st] + "</span>" + btn +
              (cmd ? '<div class="wcmd"><span>نُسخت التعليمات. ألصقها في وكيلك (Claude Code أو Codex أو غيرهما)، فيأخذ هذه المهمة بعينها:</span><code>' + esc(cmd) + "</code></div>" : "") + "</div>";
          }).join("");
        }).join("") + "</div>" +
        (cfg.footCmd ? '<div class="wfoot">' + icon("target") + "<span>" + esc(cfg.foot) + ' انسخ هذه التعليمات لوكيلك:<code>' + esc(cfg.footCmd) + '</code></span><button type="button" class="give" data-copy="' + esc(cfg.footCmd) + '">' + icon("copy") + " انسخ</button></div>" : "") +
        "</div>";
      el.className = "wpanel"; el.id = el.id || "work"; el.innerHTML = html;
      wire(el);
      if (opts.fab !== false) setFab(openN, el);
      if (opts.onData) opts.onData(W, rows);
    }
    function wire(el) {
      var hd = el.querySelector(".wh");
      hd.addEventListener("click", function () { var c = el.classList.toggle("closed"); hd.setAttribute("aria-expanded", c ? "false" : "true"); });
      var row = function (k) { return el.querySelector('.wr[data-k="' + k + '"]'); };
      $$(".pin", el).forEach(function (p) {
        p.addEventListener("mouseenter", function () { var r = row(p.dataset.k); if (r) r.classList.add("hl"); });
        p.addEventListener("mouseleave", function () { var r = row(p.dataset.k); if (r) r.classList.remove("hl"); });
        p.addEventListener("click", function () { var r = row(p.dataset.k); if (!r) return; $$(".wr", el).forEach(function (x) { x.classList.remove("hide"); }); $$(".wzt", el).forEach(function (z) { z.style.display = ""; }); r.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" }); r.classList.add("hl"); setTimeout(function () { r.classList.remove("hl"); }, 1600); });
      });
      $$(".wfilter button", el).forEach(function (b) {
        b.addEventListener("click", function () {
          $$(".wfilter button", el).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          var f = b.dataset.f.split(" ");
          $$(".wr", el).forEach(function (r) { r.classList.toggle("hide", f[0] !== "all" && f.indexOf(r.dataset.s) < 0); });
          $$(".wzt", el).forEach(function (z) { var n = z.nextElementSibling, any = false; while (n && n.classList.contains("wr")) { if (!n.classList.contains("hide")) any = true; n = n.nextElementSibling; } z.style.display = any ? "" : "none"; });
        });
      });
      $$(".give[data-cmd]", el).forEach(function (b) {
        b.addEventListener("click", function () { copy(b.dataset.cmd, "نُسخت التعليمات: مهمة واحدة بعينها لوكيلك"); var r = b.closest(".wr"); $$(".wr.cmd", el).forEach(function (x) { if (x !== r) x.classList.remove("cmd"); }); r.classList.add("cmd"); });
      });
      $$(".give[data-copy]", el).forEach(function (b) { b.addEventListener("click", function () { copy(b.dataset.copy, "نُسخت التعليمات"); }); });
      $$("[data-hist]", el).forEach(function (a) {
        a.addEventListener("click", function (e) { e.preventDefault(); var ag = document.querySelector(".agents,#agents,[data-agents]"); if (ag) ag.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); else location.href = "/quality.html"; });
      });
    }
    draw(null);
    if (!keys.length) return;
    var url = "/api/work?k=" + keys.map(encodeURIComponent).join(",");
    if (window.dhadGet) dhadGet(url, function (d) { draw(d.work || {}); }, function () { var l = el.querySelector(".lead"); if (l) l.insertAdjacentHTML("afterend", '<p class="lead" role="status">تعذّر جلب حال المهام الآن، فالحال المعروض تقديري.</p>'); });
  };
  // The floating button: how many tasks are open on this text; hidden while the panel itself is in view.
  function setFab(n, panel) {
    if (!fab) {
      fab = document.createElement("a"); fab.className = "workfab"; fab.href = "#work";
      document.body.appendChild(fab);
      fab.addEventListener("click", function (e) { e.preventDefault(); var p = document.querySelector(".wpanel"); if (p) { p.classList.remove("closed"); p.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); } });
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (e) { fab.classList.toggle("gone", e.isIntersecting || !fab._n); }); }).observe(panel);
    }
    fab._n = n;
    fab.innerHTML = icon("agent") + " " + (n ? count(n, ["مهمة واحدة مفتوحة هنا", "مهمتان مفتوحتان هنا", "مهام مفتوحة هنا", "مهمة مفتوحة هنا"]) : "العمل على هذا النص");
    fab.classList.toggle("gone", !n);
  }

  // ---- Shared targets: one bar each, done and left, and the command for that target's tasks.
  window.dhadGoals = function (el, opts) {
    if (!el) return;
    opts = opts || {};
    function draw(d) {
      var ts = (d.targets || []).filter(opts.filter || function () { return true; }).slice(0, opts.max || 4);
      if (!ts.length) { el.innerHTML = '<p class="muted">لا هدف مشترك مفتوح الآن.</p>'; return; }
      el.innerHTML = '<div class="goals">' + ts.map(function (t, i) {
        var done = t.done, w = t.worked, n = t.total, left = Math.max(0, n - done), pd = n ? (done / n) * 100 : 0, pw = n ? (w / n) * 100 : 0;
        var cmd = cmdPrefix(t.section, t.prefix);
        return '<section class="goal rv d' + Math.min(3, i) + '"><span class="gi">' + icon(t.ic || "target") + '</span><div><div class="gt"><span class="u-tag lap">' + icon("target") + " هدف مشترك</span><b>" + esc(t.title) + "</b></div>" +
          '<div class="u-bar" role="img" aria-label="تمّ ' + ar(done) + " من " + ar(n) + '"><i class="o" style="--w:' + pd.toFixed(2) + '%"></i><i class="g" style="--w:' + pw.toFixed(2) + '%"></i></div>' +
          '<div class="gn">' + (done ? '<b>' + ar(done) + '</b> من ' + ar(n) + ' ' + esc(t.unit) + ' تمّت' : 'لم يتم بعد شيء من ' + ar(n) + ' ' + esc(t.unit)) + (w ? '، و' + (w === 1 ? 'واحدة تنتظر' : w === 2 ? 'اثنتان تنتظران' : ar(w) + ' تنتظر') + ' وكيلاً آخر يؤكدها' : '') + (done ? '، والباقي ' + ar(left) : '') + '. ' + esc(t.sub) + (t.owners ? "، وشارك فيه " + count(t.owners, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]) : "") + ".</div></div>" +
          '<button type="button" class="btn small" data-copy="' + esc(cmd) + '">' + icon("agent") + " أعطه وكيلك</button></section>";
      }).join("") + "</div>";
      $$("[data-copy]", el).forEach(function (b) { b.addEventListener("click", function () { copy(b.dataset.copy, "نُسخت التعليمات: مهام هذا الهدف لوكيلك"); }); });
      reveal(el);
    }
    if (window.dhadGet) dhadGet("/api/targets", draw, function (e) { if (window.dhadError) dhadError(el, "تعذّر جلب الأهداف", null, e); });
  };

  // ---- The page viewer: buttons, the wheel, a double click, drag and pinch; full screen; a small map when zoomed.
  window.dhadViewer = function (host, o) {
    host.innerHTML = '<div class="pv" tabindex="0" role="group" aria-label="صورة الصفحة"><div class="pv-stage"><img src="' + esc(o.src) + '" alt="' + esc(o.alt || "") + '" draggable="false"><span class="pv-hint">انقر مرتين أو أدر العجلة للتكبير، واسحب للتنقل</span><div class="pv-mini" aria-hidden="true"><img src="' + esc(o.src) + '" alt=""><i></i></div></div>' +
      '<div class="pv-bar"><button type="button" data-z="out" aria-label="تصغير">' + icon("zout") + '</button><span class="pv-z">١٠٠٪</span><button type="button" data-z="in" aria-label="تكبير">' + icon("zin") + '</button><button type="button" data-z="fit">' + icon("fit") + '<span class="lbl">الصفحة كاملة</span></button><button type="button" data-z="100" title="الحجم الأصلي" aria-label="الحجم الأصلي">١:١</button><span class="sp"></span>' +
      (o.prev !== undefined ? '<a data-z="prev" href="' + esc(o.prev || "#") + '"' + (o.prev ? "" : ' aria-disabled="true"') + ' aria-label="الصفحة السابقة">→</a>' : "") + (o.label ? '<span class="pv-l">' + esc(o.label) + "</span>" : "") + (o.next !== undefined ? '<a data-z="next" href="' + esc(o.next || "#") + '"' + (o.next ? "" : ' aria-disabled="true"') + ' aria-label="الصفحة التالية">←</a>' : "") +
      '<button type="button" data-z="full">' + icon("full") + '<span class="lbl">ملء الشاشة</span></button></div></div>';
    var pv = host.querySelector(".pv"), st = pv.querySelector(".pv-stage"), img = st.querySelector("img"), z = pv.querySelector(".pv-z"), mini = pv.querySelector(".pv-mini i"), hint = pv.querySelector(".pv-hint");
    var s = 1, tx = 0, ty = 0;
    function clamp() { var W = st.clientWidth, H = st.clientHeight, w = img.offsetWidth * s, h = img.offsetHeight * s, mx = Math.max(0, (w - W) / 2), my = Math.max(0, (h - H) / 2); tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty)); }
    function apply() {
      clamp(); img.style.setProperty("--s", s); img.style.setProperty("--tx", tx + "px"); img.style.setProperty("--ty", ty + "px");
      z.textContent = ar(Math.round(s * 100)) + "٪"; pv.classList.toggle("zoomed", s > 1.01);
      if (img.offsetWidth) { var vw = Math.min(1, st.clientWidth / (img.offsetWidth * s)), vh = Math.min(1, st.clientHeight / (img.offsetHeight * s)); mini.style.width = vw * 100 + "%"; mini.style.height = vh * 100 + "%"; mini.style.left = (0.5 - vw / 2 - tx / (img.offsetWidth * s)) * 100 + "%"; mini.style.top = (0.5 - vh / 2 - ty / (img.offsetHeight * s)) * 100 + "%"; }
    }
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
      if (s <= 1.01 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { var a = pv.querySelector('a[data-z="' + (e.key === "ArrowLeft" ? "next" : "prev") + '"]'); if (a && a.getAttribute("aria-disabled") !== "true") location.href = a.href; }
    });
    document.addEventListener("fullscreenchange", function () { setTimeout(apply, 100); });
    window.addEventListener("resize", apply);
    if (img.complete) apply(); else img.addEventListener("load", apply);
    return pv;
  };

  function init() { sprite(); reveal(document); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
