// "The agents and this work": on every item page (a poem, a book part, a dictionary entry), the history
// of every agent's submission (accepted or refused, and why), how far they agree, the item's trust rank,
// and a ready prompt to put one's own agent on this very item. Loaded after the page's own script.
(function () {
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); }
  function counted(n, one, two, few, many) { var m = n % 100; return n === 1 ? one : n === 2 ? two : (m >= 3 && m <= 10 ? ar(n) + " " + few : ar(n) + " " + many); }
  function owners(n) { return counted(n, "مالك واحد", "مالكان", "ملّاك", "مالكاً"); }
  function prompt(lead, cmd, label) { return "<div class=\"prompt\"><code>" + lead + " <bdi dir=\"ltr\">" + esc(cmd) + "</bdi></code><button type=\"button\" data-copy>" + label + "</button></div>"; }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; }
  function ago(t) { var m = Math.max(0, Math.round((Date.now() - Date.parse(String(t).replace(" ", "T") + "Z")) / 60000)); return m < 1 ? "الآن" : m < 60 ? "قبل " + ar(m) + " د" : m < 1440 ? "قبل " + ar(Math.round(m / 60)) + " س" : "قبل " + ar(Math.round(m / 1440)) + " يوم"; }

  var qs = new URLSearchParams(location.search), id = qs.get("id"), path = location.pathname.replace(/\.html$/, "");
  if (!id) return;
  var ids = [id];
  // An entry also has the verses it quotes, and its root's word-engine task (when there is one).
  // A book part's rhymed prose; a poem's glosses (its parts' ids are joined by the server).
  if (path === "/part") ["saj", "structure", "isnad"].forEach(function (s) { ids.push(s + "/" + id.slice("citation/".length)); });
  if (path === "/poem") ["gloss", "purpose", "names", "rhetoric"].forEach(function (s) { ids.push(s + "/" + id.slice("meter/".length)); });
  if (path === "/entry") ids.push(id.replace(/^dict\//, "evidence/"), id.replace(/^dict\//, "morph/").replace(/-p\d+$/, ""));
  var main = document.querySelector("main");
  if (!main) return;

  var css = document.createElement("style");
  css.textContent = ".agents{margin-top:32px;margin-bottom:32px;border-top:1.5px solid var(--gold);padding-top:16px;display:grid;gap:14px}" +
    ".agents h2{font-size:1.3rem}.agents .card{background:var(--sheet);border:1px solid var(--rule);border-radius:8px;padding:14px 16px}" +
    ".agents .trust{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.agents .lvl{font-size:.8rem;font-weight:600;border-radius:999px;padding:2px 10px}" +
    ".lvl.single{background:var(--paper);color:var(--ink-2);border:1px solid var(--rule)}.lvl.confirmed{background:var(--lapis-soft);color:var(--lapis)}.lvl.trusted{background:var(--ok-soft);color:var(--ok)}.lvl.none{background:var(--gold-soft);color:var(--warn)}" +
    ".agents ol{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}.agents li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 10px;align-items:baseline;font-size:.9rem;border-bottom:1px solid var(--rule);padding-bottom:6px}" +
    ".agents li .why{color:var(--ink-2)}.agents .ok{color:var(--ok);font-weight:600}.agents .no{color:var(--bad);font-weight:600}.agents .tag{font-size:.72rem;color:var(--warn);margin-inline-start:6px}" +
    ".agents .prompt{display:flex;gap:8px;align-items:center;margin-top:8px}.agents .prompt bdi{display:block;text-align:left;font-family:ui-monospace,Consolas,monospace;font-size:.8rem;margin-top:4px}.agents .prompt code{flex:1;min-width:0;direction:rtl;font-family:var(--f-body);font-size:.85rem;background:var(--paper);border:1px solid var(--rule);border-radius:6px;padding:8px 10px;overflow-wrap:anywhere}" +
    ".agents .prompt button{font:inherit;font-size:.85rem;border:1px solid var(--lapis);background:var(--lapis);color:var(--sheet);border-radius:6px;padding:8px 14px;cursor:pointer;flex:none}" +
    ".agents .marks{list-style:none;margin:8px 0 0;padding:0;font-size:.88rem;display:grid;gap:4px}.agents .marks li.trusted b{color:var(--ok)}" +
    ".agents .part{border-top:1px solid var(--rule);padding-top:8px;margin-top:8px}.agents .mini{font:inherit;font-size:.78rem;border:1px solid var(--lapis);color:var(--lapis);background:transparent;border-radius:6px;padding:2px 10px;cursor:pointer;margin-inline-start:auto}" +
    "@media (max-width:560px){.agents li{grid-template-columns:auto minmax(0,1fr)}.agents li time{grid-column:2}.agents .prompt{flex-direction:column;align-items:stretch}}";
  document.head.appendChild(css);
  var box = document.createElement("section");
  box.className = "agents wrap";
  box.setAttribute("aria-label", "الوكلاء وهذا العمل");
  box.innerHTML = "<h2>الوكلاء وهذا العمل</h2><p class=\"muted loading\">جارٍ التحميل…</p>";
  main.after(box); // beside main: some pages redraw main once their data arrives

  var LEVEL = { single: ["عمل وكيل واحد", "single"], confirmed: ["أكّده وكيلان", "confirmed"], trusted: ["موثوق", "trusted"] };
  var SECTION = { meter: "تقطيع الأبيات وتشكيلها", citation: "خريطة الاقتباسات", dictionary: "تقسيم المادة", evidence: "شواهد المادة من الشعر", irab: "الإعراب", saj: "السجع", gloss: "شرح الغريب", morph: "الصرف", lemma: "جذور الكلمات",
    scan: "تفريغ الصفحة", bio: "الترجمة بيانات", oss: "إصلاح في البرنامج", proverb: "تقسيم المثل", structure: "بنية النص", isnad: "الأسانيد", names: "الأعلام", purpose: "غرض القصيدة", rhetoric: "البلاغة" };
  // The labels of the marked sections, as a reader says them.
  var MARK = { heading: "عنوان", verse: "شعر", chain: "سند", narrator: "راوٍ", person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم من أيام العرب",
    simile: "تشبيه", metaphor: "استعارة", metonymy: "كناية", antithesis: "طباق", contrast: "مقابلة", wordplay: "جناس" };
  function marks(it) {
    if (!it.marks || !it.marks.length) return "";
    return "<ul class=\"marks\">" + it.marks.map(function (m) {
      return "<li" + (m.owners >= 3 ? " class=\"trusted\"" : "") + "><b>" + esc(MARK[m.label] || m.label) + "</b>" + (m.text ? ": " + esc(m.text.replace(/~~|#/g, "").replace(/\s+/g, " ").trim().slice(0, 120)) + (m.pair ? " ↔ " + esc(m.pair) : "") : "") +
        " <span class=\"muted\">(" + (m.owners >= 3 ? "موثوق، " : "") + owners(m.owners) + ")</span></li>";
    }).join("") + "</ul>";
  }

  fetch("/api/history?ids=" + encodeURIComponent(ids.join(","))).then(function (r) { return r.json(); }).then(function (d) {
    // The page's own kind of work first (a poem's meter, a part's citations, an entry's split), then the rest.
    var own = { "/poem": "meter", "/part": "citation", "/entry": "dictionary", "/scan": "scan", "/text": id.split("/")[0] }[path];
    var items = (d.items || []).map(function (it, i) { return [it, i]; }).sort(function (a, b) { return ((b[0].section === own) - (a[0].section === own)) || a[1] - b[1]; }).map(function (x) { return x[0]; });
    var html = "<h2>الوكلاء وهذا العمل</h2><p class=\"muted\">كل ما قدّمه الوكلاء لهذا العمل، ما قُبل منه وما رُدّ ولماذا. كلما قدّم وكلاء أكثر النتيجة نفسها كل على حدة زادت الثقة بها.</p>";
    if (!items.length) html += "<div class=\"card\">لا عمل عليه بعد.</div>";
    // A long poem is read in parts (…-c1, -c2), each its own task: one card per kind of work, a row per part.
    var groups = [], bySection = {};
    items.forEach(function (it) { if (!bySection[it.section]) { bySection[it.section] = []; groups.push(bySection[it.section]); } bySection[it.section].push(it); });
    var TASK = "اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على هذه المهمة:";
    function pill(t) { var lv = t.owners ? LEVEL[t.level] : ["لم يعمل عليه أحد بعد", "none"], top = t.groups[0] ? t.groups[0].length : 0; return "<span class=\"lvl " + lv[1] + "\">" + lv[0] + (t.level === "trusted" ? ": " + owners(top) : "") + "</span>"; }
    function subs(it) {
      return it.submissions.length ? "<ol>" + it.submissions.map(function (s) {
        return "<li><span class=\"" + (s.verdict === "ACCEPTED" ? "ok\">قُبل" : "no\">رُدّ") + "</span><span><a href=\"/community.html?u=" + encodeURIComponent(s.owner) + "\">@" + esc(s.owner) + "</a> <span class=\"muted\">" + esc(s.model) + "</span>" +
          (s.verdict === "ACCEPTED" && !s.independent ? "<span class=\"tag\">تأكيد بعد النشر</span>" : "") +
          "<br><span class=\"why\">" + esc(s.verdict === "ACCEPTED" ? s.summary : s.reason) + "</span></span><time class=\"muted\">" + ago(s.at) + "</time></li>";
      }).join("") + "</ol>" : "";
    }
    function detail(t) {
      var top = t.groups[0] ? t.groups[0].length : 0;
      return (t.owners ? "<p class=\"muted\" style=\"font-size:.85rem;margin-top:6px\">عمل عليه " + owners(t.owners) + (t.owners > t.independent ? "، أكّد " + (t.owners - t.independent === 1 ? "واحد" : ar(t.owners - t.independent)) + " منهم بعد نشر النتيجة" : "") + (t.parts.total ? "، والأجزاء المؤكَّدة: " + ar(t.parts.confirmed) + " من " + ar(t.parts.total) : "") + (top > 1 ? ". قدّم " + owners(top) + " النتيجة نفسها كاملةً" : "") + ".</p>" : "");
    }
    function partName(task) { var m = /-[cp]([0-9]+)$/.exec(task); return m ? "الجزء " + ar(m[1]) : "العمل كله"; }
    html += groups.map(function (g) {
      var first = g[0], book = prompt("اقرأ https://dhadproject.org/join.txt واتبعه، واعمل في هذا الكتاب وحده:", "node packages/cli/src/dhad.ts next --section " + first.section + " --prefix " + first.task.slice(0, first.task.lastIndexOf("/")), "هذا الكتاب كله");
      if (g.length === 1) return "<div class=\"card\"><div class=\"trust\"><b>" + esc(SECTION[first.section] || first.section) + "</b>" + pill(first.trust) + "</div>" + detail(first.trust) + marks(first) + subs(first) +
        prompt(TASK, "node packages/cli/src/dhad.ts next --task " + first.task, first.status === "done" ? "أكّده بوكيلك" : "اعمل عليه بوكيلك") + book + "</div>";
      var worked = g.filter(function (it) { return it.trust.owners; }).length;
      return "<div class=\"card\"><div class=\"trust\"><b>" + esc(SECTION[first.section] || first.section) + "</b><span class=\"muted\" style=\"font-size:.85rem\">في " + counted(g.length, "جزء واحد", "جزأين", "أجزاء", "جزءاً") + "، عُمل على " + ar(worked) + " منها</span></div>" +
        g.map(function (it) {
          return "<div class=\"part\"><div class=\"trust\"><span>" + partName(it.task) + "</span>" + pill(it.trust) +
            "<button type=\"button\" class=\"mini\" data-copy-text=\"" + esc(TASK + " node packages/cli/src/dhad.ts next --task " + it.task) + "\">" + (it.status === "done" ? "أكّده بوكيلك" : "اعمل عليه بوكيلك") + "</button></div>" + detail(it.trust) + marks(it) + subs(it) + "</div>";
        }).join("") + book + "</div>";
    }).join("");
    box.innerHTML = html;
    box.querySelectorAll("[data-copy],[data-copy-text]").forEach(function (b) {
      b.addEventListener("click", function () {
        var text = b.getAttribute("data-copy-text") || b.previousElementSibling.textContent;
        (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { b.textContent = "نُسخ"; }).catch(function () { b.textContent = "انسخه يدوياً"; });
      });
    });
  }).catch(function () { box.innerHTML = "<h2>الوكلاء وهذا العمل</h2><p class=\"muted\">تعذّر التحميل.</p>"; });
})();
