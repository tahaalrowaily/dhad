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
  // An agent's note shown to readers only when it is written in Arabic: some agents explain in English, and the site speaks Arabic.
  function arText(s) { s = s == null ? "" : String(s); var a = (s.match(/[؀-ۿ]/g) || []).length, l = (s.match(/[A-Za-z]/g) || []).length; return l > a ? "" : s; }
  window.dhadAr = ar; window.dhadEsc = esc; window.dhadCount = count; window.dhadArText = arText;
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
    // Hold the final number's width from the start: a count that widens moves everything beside it.
    el.textContent = ar(to); el.style.fontVariantNumeric = "tabular-nums";
    if (getComputedStyle(el).display === "inline") el.style.display = "inline-block";
    el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + "px";
    (function f(t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = ar(Math.round(to * e)); if (k < 1) requestAnimationFrame(f); })(t0);
  }
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
  }, { threshold: 0, rootMargin: "0px 0px -8% 0px" }) : null;  // its top 8% into the screen: a share of its height never comes for a block taller than the screen (a long table on a phone)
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

  // What accepted link work says about a unit (/api/links): a card of quoted passages, each with its book, or nothing
  // while no agent has found one. opts: { task: "<section>/<base>", title, icon, label(link) → extra words, after }.
  // The evidence for a difference between prints («دليل الاختلاف»), under the unit: which print each passage agrees with.
  // A unit the comparison program did not find in another copy, as agents found it there («وضع نسخة في مكانها»).
  // Verses the books give to the poet, not in his diwan, rhyming as this poem rhymes («أبيات ضائعة»).
  window.dhadLost = function (el, base) {
    dhadLinks(el, { task: "lost/" + base, title: "أبيات تنسبها الكتب إليه", icon: "lamp",
      label: function (l) { return (l.said ? "«" + esc(l.said) + "»" : "") + (l.meter ? "، من " + esc(l.meter) : ""); },
      after: "ليست في الديوان، وقافيتها قافية هذه القصيدة. نقلها الوكلاء من الكتب بنصها ووزنوها، ولا يُضاف شيء منها إلى الديوان." });
  };
  // «المعنى الواحد في المعاجم» and «أول استعمال», under a dictionary entry.
  window.dhadSense = function (el, base) {
    dhadLinks(el, { task: "sense/" + base, title: "المعنى نفسه في معاجم أخرى", icon: "map",
      after: "معنى من معاني هذه المادة كما يعبّر عنه كل معجم، منقولاً بنصه. لا يُرجَّح معجم على آخر." });
    dhadLinks(el, { task: "first/" + base, title: "أقدم استعمال في الكتب", icon: "clock", sort: function (a, b) { return (a.year || 9999) - (b.year || 9999); },
      label: function (l) { return l.year ? "ت " + ar(l.year) + " هـ" : ""; },
      after: "أقدم ما في مكتبة ضاد من الكتب المؤرَّخة يستعمل الكلمة بهذا المعنى، والسنة سنة وفاة المؤلف. قد يكون في كتب لم نجمعها ما هو أقدم." });
  };
  // What the reference books say: a narrator in al-Kashif and Tahdhib al-Kamal, a narration in the gharib books
  // and its commentary, a verse in its diwan's sharh, a Quran verse in the books of i'rab.
  window.dhadRef = function (el, kind, base) {
    var O = {
      across: { title: "في الكاشف وتهذيب الكمال", icon: "book", after: "ترجمته في كتابين آخرين، منقولة بنصها. لا يحكم وكيل على راوٍ: ينقل ما في الكتاب." },
      nihaya: { title: "في كتب غريب الحديث", icon: "root", after: "ما في النهاية لابن الأثير وغريب الحديث لأبي عبيد عن ألفاظ هذه الرواية، منقولاً بنصه." },
      sharh: { title: "في الشرح", icon: "link", after: "أول كلام الشارح على هذا الموضع، منقولاً بنصه." },
      books: { title: "في كتب الإعراب", icon: "book", after: "ما في إعراب القرآن للنحاس والتبيان للعكبري عن هذه الآية، منقولاً بنصه." }
    }[kind];
    dhadLinks(el, { task: kind + "/" + base, title: O.title, icon: O.icon, after: O.after, fold: kind === "books" ? false : undefined });
  };
  // The full names of a book part, linked to their Wikidata entries by agents («الأعلام في ويكي بيانات»).
  window.dhadWdNames = function (el, base) {
    fetch("/api/links?task=" + encodeURIComponent("wd/" + base)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.links || !d.links.length) return;
      var card = document.createElement("section");
      card.className = "m-card rv lks"; card.style.marginTop = "14px";
      card.innerHTML = '<h2 class="m-h2" style="margin-top:0">' + icon("globe") + " الأعلام في ويكي بيانات</h2>" +
        '<ul class="wdn">' + d.links.map(function (l) {
          return "<li><b>" + esc(l.name) + '</b> ← <a href="https://www.wikidata.org/wiki/' + esc(l.item) + '" rel="noopener">' + esc(l.label || l.item) + "</a>" +
            (l.died_ce ? ' <span class="m-muted m-small">(ت ' + ar(l.died_ce) + " م)</span>" : "") + ' <span class="m-muted m-small">' + (l.owners > 1 ? "اتفق عليه " + count(l.owners, ["وكيل واحد", "وكيلان", "وكلاء", "وكيلاً"]) : "اختاره وكيل") + "</span></li>";
        }).join("") + "</ul>" +
        '<p class="m-small m-muted" style="margin:10px 0 0">اختار الوكلاء من يعنيه النص بكل اسم من بين من يحملونه في ويكي بيانات، وفحص البرنامج أن الاختيار منهم.</p>';
      el.appendChild(card);
      if (window.dhadLook) dhadLook(card);
    }).catch(function () {});
  };
  window.dhadPlace = function (el, base) {
    dhadLinks(el, { task: "place/" + base, title: "في نسخ أخرى", icon: "layers",
      after: "نص هذه الوحدة كما في نسخ رقمية أخرى لم يجده فيها برنامج المقابلة، نقله الوكلاء بنصه من موضعه فيها." });
  };
  window.dhadDifev = function (el, base) {
    dhadLinks(el, { task: "difev/" + base, title: "دليل الاختلاف بين النسخ", icon: "fork",
      label: function (l) { return l.label ? "يوافق " + (l.label === "النص المعتمد في الموقع" ? "النص المعتمد هنا" : (/^نسخة/.test(l.label) ? "" : "طبعة ") + esc(l.label)) : ""; },
      after: "حيث تختلف طبعتان في كلمة: ما تنقله كتب ومعاجم أخرى بنصه، وأيَّ القراءتين يوافق. لا يُرجَّح شيء." });
  };
  // What the copies of a work say of themselves («سجل الطبعة»): editor, publisher, place, year, as each copy gives them.
  var FIELD = { editor: "المحقق", publisher: "الناشر", place: "المكان", year: "السنة", title: "العنوان", author: "المؤلف" };
  // A scanned print's title page, copied by agents; with the digital copies whose record names the same print.
  window.dhadTitlePage = function (el, item) {
    dhadLinks(el, { task: "titlepage/" + item, title: "صفحة العنوان", icon: "tag",
      label: function (l) { return FIELD[l.field] ? "<b>" + FIELD[l.field] + "</b>" : ""; },
      foot: function (d) { return d.same && d.same.length ? '<p class="m-small" style="margin:10px 0 0">' + icon("fork") + " نسخ رقمية تسمّي الطبعة نفسها (الناشر والسنة): " + d.same.map(function (c) { return "<b>" + esc(c.copy) + "</b>"; }).join("، ") + ".</p>" : ""; },
      after: "منقول بنصه من صورة صفحة العنوان، ولا يُستنتج شيء." });
  };
  window.dhadRecord = function (el, work) {
    dhadLinks(el, { task: "record/" + work, title: "سجل الطبعات", icon: "tag", fold: true,
      label: function (l) { return FIELD[l.field] ? "<b>" + FIELD[l.field] + "</b>" : ""; },
      after: "منقول بنصه من صفحة عنوان كل نسخة ومن بطاقتها، ولا يُستنتج شيء." });
  };
  window.dhadLinks = function (el, opts) {
    fetch("/api/links?task=" + encodeURIComponent(opts.task)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.links || !d.links.length) return;
      var row = function (l) {
        var ref = l.source && l.source.ref, title = esc((l.source && l.source.title) || "كتاب");
        var src = ref && /^citation\//.test(ref) ? '<a href="/part.html?id=' + encodeURIComponent(ref) + '">' + title + "</a>" : ref && /^scan\//.test(ref) ? '<a href="/scan.html?id=' + encodeURIComponent(ref) + '">' + title + "</a>" : title;
        var extra = opts.label ? opts.label(l) : "";
        return '<div class="lk"><p class="lk-h"><b>' + src + "</b>" + (l.source && l.source.author ? '<span class="m-muted">، ' + esc(l.source.author) + "</span>" : "") + (extra ? "، " + extra : "") + "</p>" +
          '<blockquote class="naskh">' + esc(String(l.quote || "") + (l.found ? " " + l.found + (l.found.length >= 400 ? "…" : "") : "").replace(/%~%|~~|#|PageV\d+P\d+|ms\d+/g, " ").replace(/\s+/g, " ").trim()) + "</blockquote>" +
          '<p class="m-small m-muted">' + (l.owners > 1 ? "اتفق عليه " + count(l.owners, ["وكيل واحد", "وكيلان", "وكلاء", "وكيلاً"]) : "نقله وكيل، وينتظر وكيلاً ثانياً") + ".</p></div>";
      };
      var L = opts.sort ? d.links.slice().sort(opts.sort) : d.links, more = L.length - 6;
      var card = document.createElement("section");
      card.className = "m-card rv lks";
      card.style.marginTop = "14px";
      var head = icon(opts.icon || "quote") + " " + esc(opts.title);
      if (opts.fold) {
        card.innerHTML = '<details class="lk-fold"><summary class="m-h2">' + head + ' <span class="m-muted m-small">(' + ar(L.length) + ")</span></summary>" + L.map(row).join("") + (opts.after ? '<p class="m-small m-muted" style="margin:10px 0 0">' + opts.after + "</p>" : "") + "</details>";
        el.appendChild(card); if (window.dhadLook) dhadLook(card); return;
      }
      card.innerHTML = '<h2 class="m-h2" style="margin-top:0">' + head + "</h2>" + L.slice(0, 6).map(row).join("") +
        (more > 0 ? '<details class="lk-more"><summary>' + (more === 1 ? "وموضع آخر" : more === 2 ? "وموضعان آخران" : "و" + ar(more) + (more <= 10 ? " مواضع أخرى" : " موضعاً آخر")) + "</summary>" + L.slice(6).map(row).join("") + "</details>" : "") +
        (opts.foot ? opts.foot(d) : "") + (opts.after ? '<p class="m-small m-muted" style="margin:10px 0 0">' + opts.after + "</p>" : "");
      el.appendChild(card);
      if (window.dhadLook) dhadLook(card);
    }).catch(function () {});
  };

  // ---- The work on one text. Each row: k, ic, t (name), w (what it is), e (effort 1–4), key (a task id, or a
  // prefix ending in *), prog (done by a program), wide (a key for a whole book: not counted on the floating button).
  // A row with no key is planned in docs/PLAN-sources.md and not open yet: «قريباً».
  var SN = { done: "تمّت", busy: "يعمل عليها وكيل الآن", wait: "تنتظر وكيلاً آخر", open: "مفتوحة", soon: "قريباً", none: "لم تُفتح بعد" };
  var AVC = ["#1E4C8F", "#8A6420", "#2E6A39", "#9A2D2B", "#5B3F6E", "#155E52"];
  // A person's GitHub photo over their letter: handles are GitHub logins. If the photo fails, the letter shows.
  window.dhadPhoto = function (h, px) { return h ? '<img class="gh" src="https://github.com/' + encodeURIComponent(h) + '.png?size=' + (px || 64) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : ""; };
  // «استشهد» names who worked on the text: the name each chose, else the account; never those who asked for no
  // public credit. Kept in window.dhadCiteCredit for citations drawn later (look.js), and added to those drawn already.
  function citeCredit(W) {
    var seen = {}, names = [];
    Object.keys(W).forEach(function (k) {
      if (k.indexOf("*") >= 0) return; // a whole work's key names everyone on the work, not on this text
      var x = W[k] || {};
      (x.owners || []).forEach(function (h) { if (!seen[h]) { seen[h] = 1; names.push(x.names && x.names[h] ? x.names[h] : "@" + h); } });
    });
    if (!names.length) return;
    var line = "؛ عمل عليه: " + names.slice(0, 3).join("، ") + (names.length > 3 ? " وغيرهم" : "");
    window.dhadCiteCredit = line;
    [].forEach.call(document.querySelectorAll(".cite"), function (c) {
      if (c.dataset.credit) return;
      c.dataset.credit = "1";
      var t = c.textContent.replace(/\.?\s*$/, "") + line + ".";
      c.textContent = t;
      var b = c.nextElementSibling;
      if (b && b.hasAttribute("data-copy-cite")) b.setAttribute("data-copy-cite", t);
    });
  }
  function creditNames(users, names, unnamed) {
    var one = function (h) { return '<a href="/community.html?u=' + encodeURIComponent(h) + '">' + (names[h] ? esc(names[h]) : '<bdi dir="ltr">@' + esc(h) + "</bdi>") + "</a>"; };
    var shown = users.slice(0, 12).map(one).join("، "), rest = users.slice(12);
    return '<p class="cw-users cw-names">' + shown + (rest.length ? ' <details><summary>و' + count(rest.length, ["مساهم آخر", "مساهمان آخران", "مساهمين آخرين", "مساهماً آخر"]) + "</summary>" + rest.map(one).join("، ") + "</details>" : "") +
      (unnamed ? (users.length ? "، و" : "") + count(unnamed, ["مساهم لم يذكر اسمه", "مساهمان لم يذكرا اسميهما", "مساهمين لم يذكروا أسماءهم", "مساهماً لم يذكروا أسماءهم"]) : "") + "</p>";
  }
  function av(h, i) { return '<a class="u-av" href="/community.html?u=' + encodeURIComponent(h) + '" style="background:' + AVC[i % AVC.length] + '" title="@' + esc(h) + '">' + esc((h[0] || "?").toUpperCase()) + dhadPhoto(h) + "</a>"; }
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

  function soon(k, ic, t, w, e) { return { k: k, ic: ic, t: t, w: w, e: e }; }
  // The copies of a text: planned for every kind of text (PLAN-sources.md, «For every kind of text»).
  // keys: the live kinds for this text ({ difev: "difev/<base>*" }); the rest are still planned.
  function copies(what, keys) {
    keys = keys || {};
    // The scanned print of this work, if the site has one (tools/scan-works.ts).
    var sc = keys.work && (SCANWORKS[keys.work.split(".").slice(0, 2).join(".")] || SCANWORKS[keys.work.split(".")[0]]);
    var scan = sc && sc[0];
    var rec = keys.record ? { k: "record", ic: "tag", t: "سجل الطبعة", w: "المحقق والناشر والمكان والسنة، منقولة من أول كل نسخة", e: 1, key: keys.record } : null;
    return [
      { k: "type", ic: "scan", t: "كتابة صفحات المطبوع", w: "يكتب وكيلان الصفحة نفسها من صورة " + what + " ويتفقان، فتصير نسخة أخرى", e: 4, key: "scan/" + (scan || "none") + "/*", wide: true },
      keys.place ? { k: "place", ic: "layers", t: "وضع نسخة في مكانها", w: "ما لم يجده برنامج المقابلة في نسخة أخرى: يجده الوكيل في موضعه وينقله كما فيها", e: 2, key: keys.place }
        : soon("place", "layers", "وضع نسخة في مكانها", "يضع وحدة من نسخة جديدة حيث لم يقدر البرنامج", 3),
      { k: "harakat", ic: "vowel", t: "نقل تشكيل المطبوع", w: "التشكيل من صورة " + what + " المشكولة، والحروف لا تتغير، ويتفق عليه وكيلان", e: 3, key: "harakat/scan/" + (scan || "none") + "/*", wide: true },
      { k: "anchor", ic: "pin", t: "الربط بالصفحة", w: "الجزء والصفحة في كل طبعة، للاستشهاد، يجدها البرنامج حين يقابل النسخ", e: 1, prog: true },
      rec || soon("record", "tag", "سجل الطبعة", "المحقق والناشر والمكان والسنة من صفحة العنوان", 1),
      keys.difev ? { k: "difev", ic: "fork", t: "دليل الاختلاف بين النسخ", w: "ما في الكتب والمعاجم الأخرى من كل قراءة، منقولاً بنصه، ولا يُرجَّح شيء", e: 2, key: keys.difev }
        : soon("difev", "fork", "دليل الاختلاف بين النسخ", "ما في الشروح والمعاجم والطبعات الأقدم عن كل قراءة، منقولاً بنصه، ولا يُرجَّح شيء", 3),
      { k: "copying", ic: "fork", t: "من نسخ عن من", w: "نسختان تخالفان النص بالكلمات نفسها منقولتان من طبعة واحدة، يجدها البرنامج", e: 1, prog: true }
    ];
  }
  // Each hadith collection's text on the site (its OpenITI work), for the kinds keyed by work.
  var HWORK = { bukhari: "0256Bukhari.Sahih.JK000110", muslim: "0261Muslim.Sahih.JK000109", abudawud: "0275AbuDawudSijistani.Sunan.JK000142", tirmidhi: "0279Tirmidhi.Sunan.JK000140", nasai: "0303Nasai.SunanSughra.JK000130", ibnmajah: "0273IbnMaja.Sunan.JK000141", malik: "0179MalikIbnAnas.Muwatta.JK000466", ahmad: "0241IbnHanbal.Musnad.JK000145" };
  window.dhadHadithWork = function (c) { return HWORK[c]; };
  var SCANWORKS = {"0001NabighaDhubyani":["AAlexandrina-133756"],"0001TarafaIbnCabd":["AAlexandrina-171830","AAlexandrina-144691"],"0117DhuRumma":["AAlexandrina-149959"],"0296IbnMuctazz":["AAlexandrina-206566"],"0001CamrIbnKulthum":["AAlexandrina-071790"],"0517IbnKhayyatShacir":["AAlexandrina-203030"],"0001CalqamaFahl":["AAlexandrina-142534"],"0428MihyarDaylami":["AAlexandrina-028579"],"0054HassanIbnThabit":["AAlexandrina-136357"],"0041LabidIbnRabica":["AAlexandrina-161463"],"0283IbnRumi":["AAlexandrina-161468"],"0001MuhalhilIbnRabica":["AAlexandrina-028709"],"0416CaliIbnMuhammadTihami":["AAlexandrina-152023"],"0583SibtIbnTacawidhiShacir":["AAlexandrina-028036"],"0001CantaraIbnShaddad":["AAlexandrina-027929"],"0638IbnCarabi":["AAlexandrina-145878"],"0817MajdDinFiruzabadi.QamusMuhit":["AAlexandrina-145794","AAlexandrina-140896","AAlexandrina-140897"],"0354Mutanabbi":["AAlexandrina-053475","AAlexandrina-224000","AAlexandrina-140558"],"0198AbuNuwasShacir":["AAlexandrina-111866","AAlexandrina-027842","AAlexandrina-029316","AAlexandrina-144698"],"0357AbuFirasHamdani":["AAlexandrina-167182","AAlexandrina-027858"],"0284Buhturi":["AAlexandrina-209458","AAlexandrina-209456"],"0681IbnKhallikan.WafayatAcyan":["AAlexandrina-224013","AAlexandrina-224014","wafayatalayanwaa00ibnk"],"0770IbnMuhammadFayyumiHamawi.MisbahMunir":["AAlexandrina-145685"],"0637IbnAthirDiyaDin.MathalSair":["AAlexandrina-196396"],"0256Bukhari.Sahih":["AAlexandrina-199760","AAlexandrina-143018","AAlexandrina-157009"],"0180Sibawayhi.KitabSibawayhi":["AAlexandrina-006012"],"0666IbnAbiBakrZaynDinRazi.MukhtarSihah":["AAlexandrina-196401","AAlexandrina-196421","AAlexandrina-196420","AAlexandrina-196404","AAlexandrina-196405"],"0911Suyuti.SharhShawahidMughni":["AAlexandrina-142842"],"0255Jahiz.BayanWaTabyin":["AAlexandrina-196367"],"0711IbnManzurIfriqi.LisanCarab":["lisanalara15v16ibnm","lisanalarab01ibnmuoft","lisanalarab03ibnmuoft","lisanalarab05ibnmuoft","lisanalarab07ibnmuoft","lisanalarab09ibnmuoft","lisanalarab11ibnmuoft","lisanalarab13ibnmuoft","lisanalarab17ibnmuoft","lisanalarab19ibnmuoft"],"1205MurtadaZabidi.TajCarus":["ZUB1888ARAR~01","ZUB1888ARAR~02","ZUB1888ARAR~03","ZUB1888ARAR~04","ZUB1888ARAR~05","ZUB1888ARAR~06","ZUB1888ARAR~07","ZUB1888ARAR~08","ZUB1888ARAR~09","ZUB1888ARAR~10"]}; // generated by tools/scan-works.ts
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
          { k: "occasion", ic: "quote", t: "مناسبة القصيدة", w: "القصة التي ترويها كتب الأدب عنها، بنصها", e: 3, key: "occasion/" + b + "*" },
          { k: "sharh", ic: "link", t: "الربط بالشروح", w: "كل بيت بموضع شرحه، في شرح الواحدي لديوان المتنبي وشرح التبريزي للقصائد العشر", e: 2, key: "sharh/" + b + "*" },
          { k: "lost", ic: "lamp", t: "أبيات ضائعة", w: "أبيات تنسبها الكتب للشاعر وليست في ديوانه، على قافية القصيدة، يزنها الوكيل ويفحصها برنامج العروض", e: 3, key: "lost/" + b + "*" }
        ] },
        { t: "في كتب الأدب", art: "books-lit", rows: [
          { k: "wit", ic: "quote", t: "شواهد البيت ومن قالها", w: "البيت كما يرويه كل كتاب، وإلى من ينسبه", e: 2, key: "wit/" + b + "*" }
        ] },
        { t: "نسخ الديوان", art: "books-copies", rows: copies("طبعة من الديوان", { difev: "difev/" + b + "*", place: "place/" + b + "*", record: "record/" + dw + "*", work: dw }) }
      ] };
    },
    // A narration: id "bukhari/473".
    hadith: function (id) {
      return { title: "العمل على هذه الرواية", never: "لا مهمة هنا تحكم على حديث، ولا يكتب وكيل حرفاً من نصه: النص والتشكيل من الطبعة.",
        foot: "أسانيد الكتاب كله؟", footCmd: cmdPrefix("isnad", "isnad/hadith/" + id.split("/")[0]), zones: [
        { t: "السند", art: "chain", rows: [
          { k: "isnad", ic: "chain", t: "تقطيع السند", w: "الرواة بترتيبهم، وصيغ الأداء بينهم", e: 3, key: "isnad/hadith/" + id },
          { k: "names", ic: "person", t: "الأعلام", w: "أسماء الأشخاص والأماكن في الرواية", e: 2, key: "names/hadith/" + id },
          { k: "narr", ic: "book", t: "الرواة في كتب التراجم", w: "ترجمة كل راوٍ في التقريب مربوطة بترجمته في الكاشف وتهذيب الكمال، وتظهر مع رواة السند حين يُقطَّع", e: 2, key: "across/taqrib/*", wide: true }
        ] },
        { t: "المتن", art: "lines", rows: [
          { k: "said", ic: "star", t: "كلام النبي ﷺ", w: "حدود كلامه ﷺ في المتن، يلوَّن حين يتفق عليه وكيلان", e: 2, key: "said/hadith/" + id, prog: !!window.dhadSaidByProgram },
          { k: "gloss", ic: "book", t: "الغريب", w: "معاني الكلمات الصعبة، من المعاجم", e: 2, key: "gloss/hadith/" + id },
          { k: "rhetoric", ic: "star", t: "البلاغة", w: "ما في المتن من تشبيه وكناية", e: 2, key: "rhetoric/hadith/" + id },
          { k: "nihaya", ic: "root", t: "من كتب غريب الحديث", w: "ما في النهاية لابن الأثير وغريب الحديث لأبي عبيد عن ألفاظ الرواية، منقولاً بنصه", e: 2, key: "nihaya/hadith/" + id },
          { k: "sharh", ic: "link", t: "الربط بالشروح", w: "موضع الرواية في شرح كتابها: فتح الباري، وشرح النووي، وعون المعبود، وتحفة الأحوذي", e: 2, key: "sharh/hadith/" + id }
        ] },
        { t: "الطبعات", art: "books-hadith", rows: [
          { k: "place", ic: "layers", t: "وضع النسخ الأخرى", w: "الرواية في النسخ الرقمية الأخرى للكتاب حيث لم يقدر البرنامج، منقولة كما فيها", e: 2, key: "place/hadith/" + id + "*" },
          { k: "record", ic: "tag", t: "سجل الطبعة", w: "المحقق والناشر والمكان والسنة، منقولة من أول كل نسخة", e: 1, key: "record/" + (HWORK[id.split("/")[0]] || id.split("/")[0]) + "*" },
          { k: "harakat", ic: "vowel", t: "نقل تشكيل الطبعة", w: "التشكيل من صورة الطبعة المصوَّرة، والحروف لا تتغير", e: 3, key: "harakat/scan/" + ((SCANWORKS[(HWORK[id.split("/")[0]] || "").split(".").slice(0, 2).join(".")] || ["none"])[0]) + "/*", wide: true },
          { k: "difev", ic: "fork", t: "دليل الاختلاف بين الطبعات", w: "حيث تختلف طبعتان في كلمة من المتن: ما ينقله شرح الكتاب منها، منقولاً بنصه، ولا يُرجَّح شيء", e: 2, key: "difev/hadith/" + id + "*" },
          { k: "anchor", ic: "pin", t: "الربط بالصفحة", w: "الجزء والصفحة في كل طبعة، يجدها البرنامج حين يقابل النسخ", e: 1, prog: true }
        ] },
        { t: "في كتب أخرى", art: "dots", rows: [
          { k: "takhrij", ic: "map", t: "الرواية في كتب أخرى", w: "يربطها البرنامج بالألفاظ، ويؤكد الوكيل أن السند ينتهي إلى الصحابي نفسه، ولا يُحكم على شيء", e: 2, key: "takhrij/" + id }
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
          { k: "lemma", ic: "root", t: "الجذور", w: "جذر كل كلمة، مربوطاً بمادته في المعاجم، فتصل كل كلمة بمعانيها", e: 2, key: "lemma/quran/" + s + "*" },
          { k: "books", ic: "book", t: "الإعراب في كتب الإعراب", w: "ما في إعراب القرآن للنحاس والتبيان للعكبري عن كل آية، منقولاً بنصه، بجانب الإعراب المفحوص", e: 2, key: "books/quran/" + s + "*" }
        ] },
        { t: "كل آية", art: "words-v", rows: [
          { k: "gloss", ic: "book", t: "الغريب", w: "معاني الألفاظ، من كتب الغريب والمعاجم", e: 2, key: "gloss/quran/" + s + "*" },
          { k: "names", ic: "person", t: "الأعلام", w: "الأنبياء والأقوام والأماكن والكتب في الآيات", e: 2, key: "names/quran/" + s + "*" },
          { k: "tafsir", ic: "layers", t: "التفاسير على الآيات", w: "ستة عشر تفسيراً مقسومة آية آية من مصادرها، تظهر مع كل آية", e: 1, prog: true }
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
          { k: "sense", ic: "map", t: "المعنى الواحد في المعاجم", w: "أي المعاجم تذكر المعنى نفسه، بألفاظ كل معجم", e: 2, key: "sense/" + id + "*" },
          { k: "first", ic: "clock", t: "أول استعمال", w: "أقدم كتاب مؤرَّخ يستعمل الكلمة بهذا المعنى، مما في المكتبة", e: 2, key: "first/" + id + "*" }
        ] },
        { t: "نسخ المعجم", art: "books-dict", rows: copies("طبعة من المعجم", { difev: "difev/" + id + "*", place: "place/" + id + "*", record: "record/" + dict + "*", work: dict }) }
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
        { t: "الأعلام والكتب", art: "dots", rows: [
          { k: "wd", ic: "globe", t: "الأعلام في ويكي بيانات", w: "كل اسم تام في الجزء إلى مدخله في ويكي بيانات، والوكيل يختار من يعنيه النص أو لا أحد", e: 1, key: "wd/" + id + "*" },
          { k: "quotedby", ic: "quote", t: "من ينقل عن الكتاب", w: "الكتب اللاحقة التي تنقل نصاً من هذا الجزء وتسمّيه أو تسمّي مؤلفه", e: 2, key: "quotedby/" + id + "*" }
        ] },
        { t: "نسخ الكتاب", art: "books-book", rows: copies("طبعة من الكتاب", { difev: "difev/" + id + "*", place: "place/" + id + "*", record: "record/" + book + "*", work: book }) }
      ] };
    },
    // A narrator's entry or a proverb: id "bio/taqrib/4616" or "proverb/maydani/3584".
    text: function (id) {
      if (/^bio\//.test(id)) return { title: "العمل على هذه الترجمة", foot: "تراجم الكتاب كلها؟", footCmd: cmdPrefix("bio", id.split("/").slice(0, 2).join("/") + "/"), zones: [
        { t: "الراوي", art: "person", artT: "تقريب التهذيب", rows: [
          { k: "bio", ic: "person", t: "الترجمة", w: "الاسم والطبقة وسنة الوفاة، من نص الكتاب", e: 1, key: id },
          { k: "across", ic: "book", t: "الراوي في كتب أخرى", w: "ترجمته في الكاشف وتهذيب الكمال، منقولة بنصها", e: 2, key: "across/" + id.slice(4) },
          { k: "wd", ic: "globe", t: "ويكي بيانات", w: "الربط بمدخله، والتواريخ توافق النص", e: 1, key: "wd/" + id.slice(4) }
        ] }
      ] };
      return { title: "العمل على هذا المثل", foot: "أمثال الكتاب كلها؟", footCmd: cmdPrefix("proverb", id.split("/").slice(0, 2).join("/") + "/"), zones: [
        { t: "المثل", art: "books-prov", rows: [
          { k: "prov", ic: "quote", t: "المثل وقصته", w: "المثل ومعناه ومضربه وقصته، من نص الكتاب", e: 1, key: id },
          { k: "pacross", ic: "map", t: "المثل في كتب الأمثال", w: "هل هو في جمهرة العسكري، وقصته فيها بنصها", e: 2, key: "pacross/" + id.split("/").slice(1).join("/") }
        ] }
      ] };
    },
    // A printed page: id "scan/<book>/n0309".
    scan: function (id) {
      var book = id.split("/").slice(0, 2).join("/");
      return { title: "العمل على هذه الصفحة", foot: "صفحات الكتاب كلها؟", footCmd: cmdPrefix("scan", book + "/"), zones: [
        { t: "هذه الصفحة", art: "page", rows: [
          { k: "type", ic: "scan", t: "كتابة الصفحة", w: "يكتبها وكيلان كل منهما وحده، ثم نقارن", e: 4, key: id },
          { k: "harakat", ic: "vowel", t: "نقل التشكيل", w: "تشكيل الطبعة من هذه الصورة، إن كانت مشكولة، والحروف كما اتُّفق عليها", e: 3, key: "harakat/" + id }
        ] },
        { t: "الكتاب", art: "books-scan", rows: [
          { k: "record", ic: "tag", t: "سجل الطبعة", w: "العنوان والمحقق والناشر والمكان والسنة، منقولة من صورة صفحة العنوان", e: 1, key: "titlepage/" + id.split("/")[1] },
          { k: "copying", ic: "fork", t: "من نسخ عن من", w: "النسخ الرقمية التي يسمّي سجلها الناشر والسنة نفسيهما، يجدها البرنامج", e: 1, prog: true }
        ] }
      ] };
    }
  };
  var fab;
  // «العمل على هذا النص», in the new design: one row per kind of work with its state now (from /api/work) and
  // its trust (from /api/history); a row opens to what it is, the request for one's own agent, and its history:
  // who sent work, accepted or refused, and why. Planned kinds are one line at the end. One section per page.
  var COLOR = { meter: "L-meter", irab: "L-irab", gloss: "L-gloss", rhetoric: "L-rhet", names: "L-rhet", lemma: "L-root", purpose: "L-sharh", isnad: "L-sharh", said: "L-sharh",
    split: "L-meter", ev: "L-root", morph: "L-irab", cite: "L-root", verse: "L-meter", struct: "L-sharh", saj: "L-gloss", bio: "L-sharh", prov: "L-sharh", type: "L-meter", next: "L-meter" };
  var LEVEL = { none: [0, "لم يُعمل عليه بعد"], single: [1, "وكيل واحد"], confirmed: [2, "أكّده وكيلان"], trusted: [3, "موثوق"] };
  var MARK = { heading: "عنوان", verse: "شعر", chain: "سند", narrator: "راوٍ", person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم من أيام العرب",
    simile: "تشبيه", metaphor: "استعارة", metonymy: "كناية", antithesis: "طباق", contrast: "مقابلة", wordplay: "جناس" };
  function owners(n) { return count(n, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]); }
  function levelOf(t) { return t && t.owners ? t.level : "none"; }
  function trust(key) { var l = LEVEL[key] || LEVEL.none; return '<span class="cw-tr t-' + key + '"><span class="d" aria-hidden="true">' + [1, 2, 3].map(function (k) { return "<i" + (k <= l[0] ? ' class="on"' : "") + "></i>"; }).join("") + "</span>" + l[1] + "</span>"; }
  function secOf(key) { var p = String(key || "").split("/")[0]; return p === "dict" ? "dictionary" : p; }
  window.dhadWork = function (el, kind, id, opts) {
    if (!el || !KINDS[kind]) return;
    opts = opts || {};
    var cfg = KINDS[kind](id), rows = [].concat.apply([], cfg.zones.map(function (z) { return z.rows; }));
    var keys = rows.filter(function (r) { return r.key; }).map(function (r) { return r.key; });
    var W = null, H = null;
    function subs(it) {
      return it.submissions && it.submissions.length ? '<ol class="cw-subs">' + it.submissions.map(function (s) {
        var ok = s.verdict === "ACCEPTED";
        return '<li><span class="v ' + (ok ? 'ok">قُبل' : 'no">رُدّ') + '</span><span><a href="/community.html?u=' + encodeURIComponent(s.owner) + '"><bdi dir="ltr">@' + esc(s.owner) + "</bdi></a> <small>" + esc(s.model || "") + "</small>" +
          (ok && !s.independent ? ' <small class="cw-after">تأكيد بعد النشر</small>' : "") + "</span><time>" + ago(s.at) + '</time><span class="why">' + esc(ok ? s.summary : s.reason) + "</span></li>";
      }).join("") + "</ol>" : "";
    }
    function marks(it) {
      if (!it.marks || !it.marks.length) return "";
      return '<ul class="cw-marks">' + it.marks.map(function (m) {
        return "<li><b>" + esc(MARK[m.label] || m.label) + "</b>" + (m.text ? ": " + esc(m.text.replace(/~~|#/g, "").replace(/\s+/g, " ").trim().slice(0, 120)) + (m.pair ? " ↔ " + esc(m.pair) : "") : "") +
          " <small>(" + (m.owners >= 3 ? "موثوق، " : "") + owners(m.owners) + ")</small></li>";
      }).join("") + "</ul>";
    }
    function note(t) {
      return t && t.owners ? '<p class="cw-note">عمل عليه ' + owners(t.owners) + (t.owners > t.independent ? "، أكّد " + (t.owners - t.independent === 1 ? "واحد" : ar(t.owners - t.independent)) + " منهم بعد نشر النتيجة" : "") +
        (t.parts && t.parts.total ? "، والأجزاء المؤكَّدة " + ar(t.parts.confirmed) + " من " + ar(t.parts.total) : "") + ".</p>" : "";
    }
    function partName(task) { var n = opts.partName && opts.partName(task); if (n) return n; var m = /-[cp]([0-9]+)$/.exec(task); return m ? "الجزء " + ar(m[1]) : "العمل كله"; }
    function history(r) {
      if (!H || !r.key) return { lvl: "none", html: "" };
      var sec = secOf(r.key), g = H.filter(function (it) { return it.section === sec; });
      if (!g.length) return { lvl: "none", html: "" };
      if (g.length === 1) return { lvl: levelOf(g[0].trust), html: note(g[0].trust) + marks(g[0]) + subs(g[0]) };
      var lvl = g.map(function (it) { return levelOf(it.trust); }).sort(function (a, b) { return LEVEL[a][0] - LEVEL[b][0]; })[0];
      var done = g.filter(function (it) { return it.trust && it.trust.owners; }), worked = done.length, shown = done.slice(0, 30);
      if (!worked) return { lvl: lvl, html: "" };
      return { lvl: lvl, html: '<p class="cw-note">في ' + count(g.length, ["جزء واحد", "جزأين", "أجزاء", "جزءاً"]) + (worked ? "، عُمل على " + ar(worked) + " منها" : "، لم يُعمل على شيء منها بعد") + (worked > shown.length ? "، وهذه أول " + ar(shown.length) + " منها" : "") + '.</p>' + (worked ? '<ul class="cw-parts">' : "") + shown.map(function (it) {
        return '<li><div class="ph"><b>' + esc(partName(it.task)) + "</b>" + trust(levelOf(it.trust)) + '<button type="button" class="give small" data-cmd="' + esc(cmdTask(it.task)) + '">أعطه وكيلك</button></div>' + note(it.trust) + marks(it) + subs(it) + "</li>";
      }).join("") + (worked ? "</ul>" : "") };
    }
    function draw() {
      var users = [], openN = 0, names = {}, unnamed = 0;
      rows.forEach(function (r) { var x = W && W[r.key]; r.x = x; r.st = W ? stateOf(r, x) : (r.key ? "open" : r.prog ? "done" : "soon"); if (x) { x.owners.forEach(function (o) { if (users.indexOf(o) < 0) users.push(o); }); for (var nk in (x.names || {})) names[nk] = x.names[nk]; unnamed = Math.max(unnamed, x.unnamed || 0); } if (x && !r.wide && (r.st === "open" || r.st === "wait")) openN += Math.max(0, x.open - x.held); });
      var live = rows.filter(function (r) { return r.st !== "soon"; }), later = rows.filter(function (r) { return r.st === "soon"; });
      var c = {}; live.forEach(function (r) { c[r.st] = (c[r.st] || 0) + 1; });
      var sumLabel = { done: "تمّت", busy: "تجري الآن", wait: "تنتظر وكيلاً آخر", open: "مفتوحة", none: "لم تُفتح" };
      var sum = ["done", "busy", "wait", "open", "none"].filter(function (s) { return c[s]; }).map(function (s) { return '<span class="cw-st st-' + s + '">' + ar(c[s]) + " " + sumLabel[s] + "</span>"; }).join("");
      var html = '<header class="cw-h girih"><div><h2>' + esc(cfg.title) + "</h2><p>" + esc(cfg.lead || "كل ما يعمله الوكلاء هنا، وحاله الآن، ومن عمل عليه. افتح عملاً لترى سجله، وأعطِ وكيلك ما تريد منه.") + '</p></div><div class="cw-sum">' + sum + "</div></header>" +
        (cfg.never ? '<p class="cw-never">' + icon("shield") + "<span>" + esc(cfg.never) + "</span></p>" : "") +
        // Visible credit (docs/PLAN-rewards.md): everyone whose work here was accepted, by name, most work first;
        // those who asked for no public credit are counted only.
        (users.length || unnamed ? '<p class="cw-users"><span class="u-avs">' + users.slice(0, 6).map(av).join("") + "</span>خدم هذا النص " + count(users.length + unnamed, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]) + "، قُبل عملهم</p>" + creditNames(users, names, unnamed) : "") +
        '<ol class="cw-list">' + live.map(function (r) {
          var x = r.x, st = r.st, cmd = x && x.next ? cmdTask(x.next) : "", pts = x && x.price ? Math.round(x.price * (x.need || 1)) : 0, h = history(r);
          var act = cmd ? '<button type="button" class="give" data-cmd="' + esc(cmd) + '">' + icon("agent") + " " + (h.lvl === "none" ? "أعطها وكيلك" : "أعطها وكيلك ليؤكدها") + "</button>"
            : st === "busy" ? '<span class="cw-held">' + icon("clock") + " محجوزة لوكيل الآن</span>" : "";
          return '<li class="cw-r ' + (COLOR[r.k] || "L-meter") + " s-" + st + '"><details><summary><i class="k" aria-hidden="true"></i><b>' + esc(r.t) + '</b><span class="cw-st st-' + st + '">' + SN[st] + "</span>" +
            (r.prog ? '<span class="cw-tr">يعملها البرنامج</span>' : trust(h.lvl)) + '<span class="cw-cv" aria-hidden="true"></span></summary><div class="cw-b">' +
            '<p class="what">' + esc(r.w) + '</p><p class="now">' + esc(nowLine(st, x)) + "</p>" +
            (act || pts ? '<div class="cw-act">' + act + (pts ? '<span class="cw-pts">' + ar(pts) + " " + (pts % 100 >= 3 && pts % 100 <= 10 ? "نقاط" : "نقطة") + "</span>" : "") + effort(r.e) + "</div>" : "") +
            (h.html ? '<div class="cw-hist"><h3>السجل</h3>' + h.html + "</div>" : "") +
            "</div></details></li>";
        }).join("") + "</ol>" +
        (later.length ? '<p class="cw-later"><b>قريباً:</b> ' + later.map(function (r) { return "<span>" + esc(r.t) + "</span>"; }).join("") + "</p>" : "") +
        '<div class="cw-foot">' + (cfg.footCmd ? "<span>" + esc(cfg.foot) + '</span><button type="button" class="btn small" data-copy="' + esc(cfg.footCmd) + '">' + icon("copy") + " انسخ الطلب لوكيلك</button>" : "") +
        '<span class="cw-key">الثقة: ' + ["single", "confirmed", "trusted"].map(trust).join("") + '</span><a class="more" href="/contribute.html">كيف تجهّز وكيلك</a></div>';
      var open = $$("details[open]", el).map(function (d) { return [].indexOf.call($$("details", el), d); });
      el.className = "cw"; el.id = el.id || "work"; el.setAttribute("aria-label", cfg.title); el.innerHTML = html;
      open.forEach(function (i) { var d = $$("details", el)[i]; if (d) d.open = true; });
      $$(".give[data-cmd]", el).forEach(function (b) { b.addEventListener("click", function () { copy(b.dataset.cmd, "نُسخت التعليمات: ألصقها في وكيلك"); }); });
      $$("[data-copy]", el).forEach(function (b) { b.addEventListener("click", function () { copy(b.dataset.copy, "نُسخت التعليمات"); }); });
      if (opts.fab !== false) setFab(openN, el);
      if (opts.onData && W) opts.onData(W, rows);
      if (W) citeCredit(W);
    }
    draw();
    if (!keys.length) return;
    var url = "/api/work?k=" + keys.map(encodeURIComponent).join(",");
    if (window.dhadGet) dhadGet(url, function (d) { W = d.work || {}; draw(); }, function () { var l = el.querySelector(".cw-h p"); if (l) l.insertAdjacentHTML("afterend", '<p role="status">تعذّر جلب حال المهام الآن، فالحال المعروض تقديري.</p>'); });
    var hurl = opts.history || "/api/history?ids=" + encodeURIComponent(keys.filter(function (k) { return k.indexOf("*") < 0; }).join(","));
    fetch(hurl).then(function (r) { return r.json(); }).then(function (d) { H = d.items || []; draw(); }).catch(function () {});
  };
  // The floating button: how many tasks are open on this text; hidden while the panel itself is in view.
  function setFab(n, panel) {
    if (!fab) {
      fab = document.createElement("a"); fab.className = "workfab"; fab.href = "#work";
      document.body.appendChild(fab);
      fab.addEventListener("click", function (e) { e.preventDefault(); var p = document.getElementById("work"); if (p) { p.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); } });
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (e) { fab._in = e.isIntersecting; fab.classList.toggle("gone", fab._in || !fab._n); }); }).observe(panel);
    }
    fab._n = n;
    // On a phone only the icon and the number show (the words stay for screen readers), so it covers no text.
    fab.innerHTML = icon("agent") + ' <span class="fl">' + (n ? count(n, ["مهمة واحدة مفتوحة هنا", "مهمتان مفتوحتان هنا", "مهام مفتوحة هنا", "مهمة مفتوحة هنا"]) : "العمل على هذا النص") + "</span>" + (n ? '<span class="fs" aria-hidden="true">' + ar(n) + "</span>" : "");
    fab.classList.toggle("gone", !n || !!fab._in);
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
        return '<section class="goal rv d' + Math.min(3, i) + '"><span class="gi">' + icon(t.ic || "target") + '</span><div><div class="gt"><b>' + esc(t.title) + "</b></div>" + partner(t) +
          '<div class="u-bar" role="img" aria-label="تمّ ' + ar(done) + " من " + ar(n) + '"><i class="o" style="--w:' + pd.toFixed(2) + '%"></i><i class="g" style="--w:' + pw.toFixed(2) + '%"></i></div>' +
          '<div class="gn">' + (done ? '<b>' + ar(done) + '</b> من ' + ar(n) + ' ' + esc(t.unit) + ' تمّت' : 'لم يتم بعد شيء من ' + ar(n) + ' ' + esc(t.unit)) + (w ? '، و' + (w === 1 ? 'واحدة تنتظر' : w === 2 ? 'اثنتان تنتظران' : ar(w) + ' تنتظر') + ' وكيلاً آخر يؤكدها' : '') + (done ? '، والباقي ' + ar(left) : '') + '. ' + esc(t.sub) + (t.owners ? "، وشارك فيه " + count(t.owners, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]) : "") + ".</div></div>" +
          '<button type="button" class="btn small" data-copy="' + esc(cmd) + '">' + icon("agent") + " أعطه وكيلك</button></section>";
      }).join("") + "</div>";
      $$("[data-copy]", el).forEach(function (b) { b.addEventListener("click", function () { copy(b.dataset.copy, "نُسخت التعليمات: مهام هذا الهدف لوكيلك"); }); });
      reveal(el);
      if (opts.finished) drawFinished(opts.finished, d.finished || [], opts);
    }
    if (window.dhadGet) dhadGet("/api/targets", draw, function (e) { if (window.dhadError) dhadError(el, "تعذّر جلب الأهداف", null, e); });
  };
  // A goal named with a partner (a library or a scholar who asked for it): its name, link and line, never a logo.
  function partner(t) {
    var p = t.partner; if (!p || !p.name) return "";
    return '<p class="m-small gp">بالتعاون مع ' + (p.url ? '<a href="' + esc(p.url) + '" rel="noopener">' + esc(p.name) + "</a>" : esc(p.name)) + (p.line ? "، " + esc(p.line) : "") + "</p>";
  }
  // ---- Finished targets stay on the site for good, each with the names of everyone whose work in it was accepted.
  //   opts.brief: one line with the count and a link (the home page); otherwise the full list.
  function drawFinished(el, fs, opts) {
    if (opts.brief) {
      el.innerHTML = fs.length ? '<p class="m-small fin-line">' + icon("check") + " " + (fs.length === 1 ? "اكتمل هدف: «" + esc(fs[0].title) + '». <a href="/contribute.html#done">من عملوا فيه</a>' : (fs.length === 2 ? "اكتمل هدفان" : "اكتمل " + count(fs.length, ["هدف", "هدفان", "أهداف", "هدفاً"])) + "، آخرها «" + esc(fs[0].title) + '». <a href="/contribute.html#done">من عملوا فيها</a>') + "</p>" : "";
      return;
    }
    if (!fs.length) { el.innerHTML = '<p class="muted">لم يكتمل هدف بعد. حين يكتمل أول هدف يُكتب هنا، وتُكتب معه أسماء من عملوا فيه.</p>'; return; }
    var day = function (at) { if (!at) return ""; var d = new Date(String(at).replace(" ", "T") + "Z"); return isNaN(d) ? "" : d.toLocaleDateString("ar-u-nu-arab", { year: "numeric", month: "long", day: "numeric" }); };
    el.innerHTML = '<div class="fin-list">' + fs.map(function (t) {
      var names = (t.names || []).map(function (p) { return '<a href="/community.html?u=' + encodeURIComponent(p.handle) + '" title="' + esc(ar(p.n) + " " + t.unit) + '">' + esc(p.name || p.handle) + "</a>"; }).join("، ") +
        (t.unnamed ? ((t.names || []).length ? "، و" : "") + count(t.unnamed, ["مساهم لم يذكر اسمه", "مساهمان لم يذكرا اسميهما", "مساهمين لم يذكروا أسماءهم", "مساهماً لم يذكروا أسماءهم"]) : "");
      return '<section class="fin"><span class="gi">' + icon("check") + '</span><div><b>' + esc(t.title) + "</b>" + partner(t) +
        '<p class="m-small">' + ar(t.done) + " " + esc(t.unit) + " اتفق عليها وكيلان أو أكثر" + (day(t.finished_at) ? "، واكتمل في " + day(t.finished_at) : "") + ". " +
        (t.owners ? "عمل فيه " + count(t.owners, ["مساهم واحد", "مساهمان", "مساهمين", "مساهماً"]) + "، ولكلٍّ منهم وسام «شريك الإنجاز»:" : "") + "</p>" +
        (names ? '<p class="fin-names">' + names + "</p>" : "") + "</div></section>";
    }).join("") + "</div>";
    reveal(el);
  }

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


  /* Verses set as a printed diwan sets them: the two halves side by side, each column as wide as the longest half
     of the group, a small gap between them, the outer edges straight. A half close to that width is justified
     (spaces only, never a letter or a kashida added); a short one keeps to its outer edge. Where two columns do
     not fit, the halves stack: the first to the right, the second to the left.
     dhadVerses(root) also finds verses quoted in prose: a block whose whole text is «صدر ... عجز» (or …) and whose
     separator sits in a plain text node of that block; the separator stays in the page, hidden, so copying keeps it. */
  var SEP = /\s+(?:\.\.\.|…)\s+/;
  function splitVerse(el) {
    if (el.closest(".vrow") || el.querySelector(".vrow,p,div,h3,li,table,img")) return null;
    var txt = el.textContent.replace(/\s+/g, " ").trim(), parts = txt.split(SEP);
    if (parts.length !== 2) return null;
    var a = parts[0].split(" ").length, b = parts[1].split(" ").length;
    if (a < 2 || b < 2 || a > 12 || b > 12 || Math.max(a, b) / Math.min(a, b) > 2) return null;
    // The separator may sit inside a mark that wraps (nearly) the whole verse: the verse is laid out in that mark.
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
      var after = n.splitText(m.index), rest = after.splitText(m[0].length);
      var h1 = document.createElement("span"), h2 = document.createElement("span"), sp = document.createElement("span");
      h1.className = "vh"; h2.className = "vh"; sp.className = "vsep"; sp.textContent = after.data;
      while (el.firstChild !== after) h1.appendChild(el.firstChild);
      el.removeChild(after);
      while (el.firstChild) h2.appendChild(el.firstChild);
      // Each half's words sit in an inline span, so a mark's highlight stays behind the words, not the whole column.
      [h1, h2].forEach(function (h) { var t = document.createElement("span"); t.className = "vt"; while (h.firstChild) t.appendChild(h.firstChild); h.appendChild(t); });
      el.appendChild(h1); el.appendChild(sp); el.appendChild(h2); el.classList.add("vrow");
      return el;
    }
    return null;
  }
  // Kashida: a half shorter than its column is drawn out with tatweel, as a printed diwan sets it, so both its edges
  // meet the column and the words keep their normal spaces. The tatweel is drawn by CSS (i.kd::before), so it is never
  // part of the text that is copied, searched or read aloud. One stretch per word, at the joint a printer would choose.
  var BASE = /[\u0621-\u063A\u0641-\u064A\u0671-\u06D3]/, MARK = /[\u064B-\u065F\u0670\u06D6-\u06ED]/,
    NOJOIN = "\u0621\u0622\u0623\u0624\u0625\u0627\u0629\u062F\u0630\u0631\u0632\u0648\u0649\u0671",
    ALEF = "\u0622\u0623\u0625\u0627\u0671", GOOD = "\u0633\u0634\u0635\u0636\u0637\u0638\u0643\u0641\u0642";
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
  // The rows of one group share the width of its longest half; adjacent rows form a group.
  function fitGroup(rows) {
    if (!rows.length) return;
    // Rows whose columns the page sets (the poem page shares them through a subgrid) are only measured; prose rows
    // get their columns here.
    var own = !rows[0].matches(".cv-t"), cs = getComputedStyle(rows[0]);
    rows.forEach(function (r) { [].forEach.call(r.querySelectorAll(":scope>.vh"), unstretch); });
    var avail = own ? rows[0].clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0) : 0;
    var ws = natural(rows);
    var hw = Math.ceil(Math.max.apply(null, [].concat.apply([1], ws))) + 2, gap = 1.8 * (parseFloat(cs.fontSize) || 16);
    var stack = own && 2 * hw + gap > avail;
    var cols = rows.map(function (r) {
      if (own) { r.classList.toggle("vstack", stack); r.style.setProperty("--hw", Math.min(hw, avail) + "px"); }
      return [].map.call(r.querySelectorAll(":scope>.vh"), function (h) { return own ? Math.min(hw, avail) : h.clientWidth; });
    });
    // Stretch only where the halves stand as two columns (or as the prose's staggered pair), not on a phone's stacked poem.
    rows.forEach(function (r, k) {
      var hs = r.querySelectorAll(":scope>.vh");
      var two = own || (hs.length === 2 && Math.abs(hs[0].getBoundingClientRect().top - hs[1].getBoundingClientRect().top) < 4);
      if (two) [].forEach.call(hs, function (h, i) { var w = ws[k][i] || 0; if (w <= cols[k][i]) stretch(h, cols[k][i] - w - 1); });
    });
    // A stretch that came out longer than its column (a broken ligature is wider) gives back tatweel until it fits.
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
        h.classList.toggle("j", w / (col || 1) > (own ? 0.93 : 0.86) && w <= col);
      });
    });
  }
  function groups(root) {
    var out = [], cur = [];
    [].forEach.call(root.querySelectorAll(".vrow"), function (r) {
      var prev = cur[cur.length - 1], sib = r.previousElementSibling;
      while (sib && sib.matches(".vgap,.pg,.why,.part-note") ) sib = sib.previousElementSibling;
      if (prev && (sib === prev || r.dataset.vg && r.dataset.vg === prev.dataset.vg)) cur.push(r); else { if (cur.length) out.push(cur); cur = [r]; }
    });
    if (cur.length) out.push(cur);
    return out;
  }
  var fitting = new WeakMap();
  window.dhadVerses = function (root, opts) {
    if (!root) return;
    if (!(opts && opts.noFind)) [].forEach.call(root.querySelectorAll("p,.verse,div.ln"), splitVerse);
    var run = function () { groups(root).forEach(fitGroup); };
    run();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    if (!fitting.has(root) && window.ResizeObserver) {
      var w = root.clientWidth, t = 0, ro = new ResizeObserver(function () { if (Math.abs(root.clientWidth - w) < 2) return; w = root.clientWidth; clearTimeout(t); t = setTimeout(run, 80); });
      ro.observe(root); fitting.set(root, ro);
      document.addEventListener("dhad:refit", function () { requestAnimationFrame(run); });
    }
  };

  function init() { sprite(); reveal(document); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
