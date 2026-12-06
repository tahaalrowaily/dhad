// "The agents and this work": on every item page (a poem, a book part, a dictionary entry, a scanned page),
// one row per kind of work with its trust rank and latest result; a row opens to its history (accepted or
// refused, and why), its marks and its parts. Beside it, one box makes the prompt that puts a reader's own
// agent on this item or the whole book. Loaded after the page's own script.
(function () {
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); }
  function counted(n, one, two, few, many) { var m = n % 100; return n === 1 ? one : n === 2 ? two : (m >= 3 && m <= 10 ? ar(n) + " " + few : ar(n) + " " + many); }
  function owners(n) { return counted(n, "مالك واحد", "مالكان", "ملّاك", "مالكاً"); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; }
  function ago(t) { var m = Math.max(0, Math.round((Date.now() - Date.parse(String(t).replace(" ", "T") + "Z")) / 60000)); return m < 1 ? "الآن" : m < 60 ? "قبل " + ar(m) + " د" : m < 1440 ? "قبل " + ar(Math.round(m / 60)) + " س" : "قبل " + ar(Math.round(m / 1440)) + " يوم"; }

  var qs = new URLSearchParams(location.search), path = location.pathname.replace(/\.html$/, "");
  // A narration's page (hadith.html?h=bukhari/5): the work on it is its chain task.
  var id = qs.get("id") || (path === "/hadith" && qs.get("h") ? "isnad/hadith/" + qs.get("h") : null);
  // A page whose tasks are known only once its data is in (a sura: its groups of verses) calls
  // dhadAgents({ url, own, partName(task), whole: { label, say } }) itself.
  var ids = id ? [id] : [];
  // An entry also has the verses it quotes, and its root's word-engine task (when there is one).
  // A book part's rhymed prose; a poem's glosses (its parts' ids are joined by the server).
  if (id && path === "/part") ["saj", "structure", "isnad"].forEach(function (s) { ids.push(s + "/" + id.slice("citation/".length)); });
  if (id && path === "/poem") ["gloss", "purpose", "names", "rhetoric"].forEach(function (s) { ids.push(s + "/" + id.slice("meter/".length)); });
  // A narration: its chain, and the names, figures of speech and hard words of its text.
  if (id && path === "/hadith") ["names", "rhetoric", "gloss"].forEach(function (s) { ids.push(s + "/hadith/" + qs.get("h")); });
  if (id && path === "/entry") ids.push(id.replace(/^dict\//, "evidence/"), id.replace(/^dict\//, "morph/").replace(/-p\d+$/, ""));

  var css = document.createElement("style");
  css.textContent =
    ".agents{margin-top:36px;margin-bottom:36px;border-top:1.5px solid var(--gold);padding-top:18px}" +
    ".agents>header{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 16px;margin-bottom:14px}" +
    ".agents h2{font-size:1.3rem}.agents>header p{font-size:.88rem;color:var(--ink-2);max-width:46rem}" +
    ".agents .cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,22rem);gap:20px;align-items:start}" +
    ".agents .rows{background:var(--sheet);border:1px solid var(--rule);border-radius:var(--r,8px);overflow:hidden}" +
    // One row per kind of work: name, trust, latest result, time; opens to its history.
    ".agents .row{border-top:1px solid var(--rule)}.agents .row:first-child{border-top:0}" +
    ".agents .row>summary,.agents .row>.head{list-style:none;display:grid;grid-template-columns:minmax(0,1fr) auto 1em;grid-template-areas:'name lvl caret' 'last last last';gap:4px 12px;align-items:center;padding:12px 16px}" +
    ".agents .row>summary::-webkit-details-marker{display:none}.agents .row>summary{cursor:pointer;transition:background .15s var(--ease,ease)}" +
    ".agents .row>summary:hover{background:var(--paper)}.agents .row>summary:focus-visible{outline:2px solid var(--lapis);outline-offset:-2px}" +
    ".agents .row .name{grid-area:name;font-weight:600}.agents .row .lvl{grid-area:lvl}" +
    ".agents .row .last{grid-area:last;font-size:.85rem;color:var(--ink-2);display:flex;gap:4px 10px;flex-wrap:wrap;min-width:0}" +
    ".agents .row .last .what{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}" +
    ".agents .row .caret{grid-area:caret;justify-self:end;width:.45em;height:.45em;border:solid var(--ink-2);border-width:0 0 1.6px 1.6px;transform:rotate(-45deg) translate(1px,-1px);transition:transform .2s var(--ease,ease)}" +
    ".agents .row[open] .caret{transform:rotate(135deg) translate(-1px,1px)}" +
    ".agents .row.sel>summary,.agents .row.sel>.head{box-shadow:inset -3px 0 0 var(--lapis)}" +
    ".agents .body{padding:2px 16px 14px;display:grid;gap:10px;animation:agIn .2s var(--ease,ease)}" +
    "@keyframes agIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}" +
    "@media (prefers-reduced-motion:reduce){.agents .body{animation:none}.agents .row .caret{transition:none}}" +
    // Trust: a pill with three dots, filled one per rank.
    ".lvl{display:inline-flex;align-items:center;gap:6px;font-size:.78rem;font-weight:600;border-radius:999px;padding:2px 10px;white-space:nowrap}" +
    ".lvl .dots{display:inline-flex;gap:2px}.lvl .dots i{width:6px;height:6px;border-radius:50%;border:1px solid currentColor;opacity:.55}.lvl .dots i.on{background:currentColor;opacity:1}" +
    ".lvl.none{background:var(--paper);color:var(--ink-2);border:1px solid var(--rule)}.lvl.single{background:var(--gold-soft);color:var(--warn)}.lvl.confirmed{background:var(--lapis-soft);color:var(--lapis)}.lvl.trusted{background:var(--ok-soft);color:var(--ok)}" +
    ".agents .key{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;font-size:.78rem;color:var(--ink-2);padding:10px 16px;background:var(--paper);border-top:1px solid var(--rule)}" +
    ".agents .key .lvl{font-weight:500}" +
    ".agents .note{font-size:.85rem;color:var(--ink-2)}" +
    ".agents .subs{list-style:none;margin:0;padding:0;display:grid;gap:8px}" +
    ".agents .subs li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:2px 10px;align-items:baseline;font-size:.88rem}" +
    ".agents .subs .v{font-size:.72rem;font-weight:700;border-radius:4px;padding:1px 6px}.agents .subs .v.ok{background:var(--ok-soft);color:var(--ok)}.agents .subs .v.no{background:var(--bad-soft);color:var(--bad)}" +
    ".agents .subs .why{grid-column:2/4;color:var(--ink-2)}.agents .subs time{font-size:.8rem;color:var(--ink-2);white-space:nowrap}" +
    ".agents .tag{font-size:.72rem;color:var(--warn);margin-inline-start:6px}.agents .model{color:var(--ink-2);font-size:.82rem}" +
    ".agents .marks{list-style:none;margin:0;padding:10px 12px;font-size:.86rem;display:grid;gap:4px;background:var(--paper);border-radius:6px}.agents .marks li.trusted b{color:var(--ok)}" +
    ".agents .parts{list-style:none;margin:0;padding:0;display:grid;gap:0}.agents .parts>li{border-top:1px dashed var(--rule);padding:8px 0;display:grid;gap:6px}.agents .parts>li:first-child{border-top:0}" +
    ".agents .parts .ph{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.9rem}" +
    ".agents .mini{font:inherit;font-size:.78rem;border:1px solid var(--rule-2,var(--rule));color:var(--lapis);background:var(--sheet);border-radius:6px;padding:2px 10px;cursor:pointer;margin-inline-start:auto}.agents .mini:hover{border-color:var(--lapis)}" +
    // The one action box: pick the kind of work, copy the prompt.
    ".agents .ask{background:var(--sheet);border:1px solid var(--rule);border-radius:var(--r,8px);padding:16px;display:grid;gap:12px;position:sticky;top:88px}" +
    ".agents .ask h3{font-size:1.05rem}.agents .ask .lead{font-size:.85rem;color:var(--ink-2);margin-top:2px}" +
    ".agents .chips{display:flex;flex-wrap:wrap;gap:6px}" +
    ".agents .chips button{font:inherit;font-size:.8rem;border:1px solid var(--rule);background:var(--paper);color:var(--ink);border-radius:999px;padding:3px 11px;cursor:pointer;transition:background .15s,border-color .15s,color .15s}" +
    ".agents .chips button:hover{border-color:var(--lapis)}.agents .chips button[aria-pressed=true]{background:var(--lapis);border-color:var(--lapis);color:var(--sheet)}" +
    ".agents .why-now{font-size:.85rem;color:var(--ink-2);min-height:2.6em}" +
    ".agents .cmd{font-family:var(--f-mono,ui-monospace,Consolas,monospace);font-size:.74rem;direction:ltr;text-align:left;background:var(--paper);border:1px solid var(--rule);border-radius:6px;padding:8px 10px;word-break:break-all;color:var(--ink-2);max-height:6em;overflow:auto}" +
    ".agents .btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}" +
    ".agents .btns button{font:inherit;font-size:.86rem;font-weight:600;border-radius:6px;padding:9px 10px;cursor:pointer;border:1px solid var(--lapis);transition:filter .15s,background .15s}" +
    ".agents .btns .p{background:var(--lapis);color:var(--sheet)}.agents .btns .p:hover{filter:brightness(1.08)}.agents .btns .s{background:var(--sheet);color:var(--lapis)}.agents .btns .s:hover{background:var(--lapis-soft)}" +
    ".agents .btns button.done{background:var(--ok);border-color:var(--ok);color:var(--sheet)}" +
    ".agents .ask .how{font-size:.82rem}" +
    "@media (max-width:980px){.agents .cols{grid-template-columns:minmax(0,1fr)}.agents .ask{position:static}}" +
    "@media (max-width:520px){.agents .row>summary,.agents .row>.head{padding:12px}.agents .body{padding:2px 12px 12px}}";
  document.head.appendChild(css);
  window.dhadAgents = run;
  if (id) run({ url: "/api/history?ids=" + encodeURIComponent(ids.join(",")) });

  function run(o) {
  // Found when it runs: a page that calls it itself has drawn its <main> by then.
  var main = document.querySelector("main");
  if (!main) return;
  var box = document.createElement("section");
  box.className = "agents wrap";
  box.id = "agents";
  box.setAttribute("aria-label", "الوكلاء وهذا العمل");
  var HEAD = "<header><h2>الوكلاء وهذا العمل</h2>";
  box.innerHTML = HEAD + "</header><p class=\"muted loading\">جارٍ التحميل…</p>";
  main.after(box); // beside main: some pages redraw main once their data arrives

  // Rank 0 to 3: nobody yet, one agent, two agree, trusted (three or more agree).
  var LEVEL = { none: [0, "لم يُعمل عليه بعد"], single: [1, "وكيل واحد"], confirmed: [2, "أكّده وكيلان"], trusted: [3, "موثوق"] };
  var SECTION = { meter: "تقطيع الأبيات وتشكيلها", citation: "خريطة الاقتباسات", dictionary: "تقسيم المادة", evidence: "شواهد المادة من الشعر", irab: "الإعراب", verse: "أبيات الكتب", saj: "السجع", gloss: "شرح الغريب", morph: "الصرف", lemma: "جذور الكلمات",
    scan: "تفريغ الصفحة", bio: "الترجمة بيانات", oss: "إصلاح في البرنامج", proverb: "تقسيم المثل", structure: "بنية النص", isnad: "الأسانيد", names: "الأعلام", purpose: "غرض القصيدة", rhetoric: "البلاغة" };
  // The labels of the marked sections, as a reader says them.
  var MARK = { heading: "عنوان", verse: "شعر", chain: "سند", narrator: "راوٍ", person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم من أيام العرب",
    simile: "تشبيه", metaphor: "استعارة", metonymy: "كناية", antithesis: "طباق", contrast: "مقابلة", wordplay: "جناس" };
  var JOIN = "اقرأ https://dhadproject.org/join.txt واتبعه، ";
  var CLI = "node packages/cli/src/dhad.ts next ";

  function levelOf(t) { return t.owners ? t.level : "none"; }
  function pill(key) { var l = LEVEL[key]; return "<span class=\"lvl " + key + "\"><span class=\"dots\" aria-hidden=\"true\">" + [1, 2, 3].map(function (k) { return "<i" + (k <= l[0] ? " class=\"on\"" : "") + "></i>"; }).join("") + "</span>" + l[1] + "</span>"; }
  function marks(it) {
    if (!it.marks || !it.marks.length) return "";
    return "<ul class=\"marks\">" + it.marks.map(function (m) {
      return "<li" + (m.owners >= 3 ? " class=\"trusted\"" : "") + "><b>" + esc(MARK[m.label] || m.label) + "</b>" + (m.text ? ": " + esc(m.text.replace(/~~|#/g, "").replace(/\s+/g, " ").trim().slice(0, 120)) + (m.pair ? " ↔ " + esc(m.pair) : "") : "") +
        " <span class=\"muted\">(" + (m.owners >= 3 ? "موثوق، " : "") + owners(m.owners) + ")</span></li>";
    }).join("") + "</ul>";
  }
  function subs(it) {
    return it.submissions.length ? "<ol class=\"subs\">" + it.submissions.map(function (s) {
      var ok = s.verdict === "ACCEPTED";
      return "<li><span class=\"v " + (ok ? "ok\">قُبل" : "no\">رُدّ") + "</span><span><a href=\"/community.html?u=" + encodeURIComponent(s.owner) + "\"><bdi dir=\"ltr\">@" + esc(s.owner) + "</bdi></a> <span class=\"model\">" + esc(s.model) + "</span>" +
        (ok && !s.independent ? "<span class=\"tag\">تأكيد بعد النشر</span>" : "") + "</span><time>" + ago(s.at) + "</time>" +
        "<span class=\"why\">" + esc(ok ? s.summary : s.reason) + "</span></li>";
    }).join("") + "</ol>" : "";
  }
  function detail(t) {
    var top = t.groups[0] ? t.groups[0].length : 0;
    return t.owners ? "<p class=\"note\">عمل عليه " + owners(t.owners) + (t.owners > t.independent ? "، أكّد " + (t.owners - t.independent === 1 ? "واحد" : ar(t.owners - t.independent)) + " منهم بعد نشر النتيجة" : "") + (t.parts.total ? "، والأجزاء المؤكَّدة " + ar(t.parts.confirmed) + " من " + ar(t.parts.total) : "") + (top > 1 ? ". قدّم " + owners(top) + " النتيجة نفسها كاملةً" : "") + ".</p>" : "";
  }
  function partName(task) { var n = o.partName && o.partName(task); if (n) return n; var m = /-[cp]([0-9]+)$/.exec(task); return m ? "الجزء " + ar(m[1]) : "العمل كله"; }
  // The row shows the latest accepted result; a refusal only when nothing was accepted yet.
  function latest(list) { var s = null; list.forEach(function (it) { it.submissions.forEach(function (x) { var ok = x.verdict === "ACCEPTED", sok = s && s.verdict === "ACCEPTED"; if (!s || (ok && !sok) || (ok === sok && x.at > s.at)) s = x; }); }); return s; }

  fetch(o.url).then(function (r) { return r.json(); }).then(function (d) {
    // The page's own kind of work first (a poem's meter, a part's citations, an entry's split), then the rest.
    var own = o.own || { "/poem": "meter", "/part": "citation", "/entry": "dictionary", "/scan": "scan", "/text": id && id.split("/")[0] }[path];
    var items = (d.items || []).map(function (it, i) { return [it, i]; }).sort(function (a, b) { return ((b[0].section === own) - (a[0].section === own)) || a[1] - b[1]; }).map(function (x) { return x[0]; });
    var html = HEAD + "<p>كل ما قدّمه الوكلاء هنا، ما قُبل منه وما رُدّ ولماذا. كلما قدّم وكلاء أكثر النتيجة نفسها كلٌّ على حدة زادت الثقة بها.</p></header>";
    if (!items.length) { box.innerHTML = html + "<div class=\"rows\"><p class=\"note\" style=\"padding:14px 16px\">لا عمل عليه بعد.</p></div>"; return; }
    // A long poem is read in parts (…-c1, -c2), each its own task: one row per kind of work, the parts inside.
    var groups = [], bySection = {};
    items.forEach(function (it) { if (!bySection[it.section]) { bySection[it.section] = []; groups.push(bySection[it.section]); } bySection[it.section].push(it); });

    var rows = groups.map(function (g, gi) {
      var first = g[0], name = esc(SECTION[first.section] || first.section), last = latest(g), lvl, meta, body = "";
      if (g.length === 1) {
        lvl = levelOf(first.trust);
        body = detail(first.trust) + marks(first) + subs(first);
      } else {
        // The group stands at its weakest part's rank.
        lvl = g.map(function (it) { return levelOf(it.trust); }).sort(function (a, b) { return LEVEL[a][0] - LEVEL[b][0]; })[0];
        var worked = g.filter(function (it) { return it.trust.owners; }).length;
        body = "<p class=\"note\">في " + counted(g.length, "جزء واحد", "جزأين", "أجزاء", "جزءاً") + "، عُمل على " + ar(worked) + " منها.</p><ul class=\"parts\">" + g.map(function (it) {
          return "<li><div class=\"ph\"><b>" + partName(it.task) + "</b>" + pill(levelOf(it.trust)) +
            "<button type=\"button\" class=\"mini\" data-copy-text=\"" + esc(JOIN + "واعمل على هذه المهمة: " + CLI + "--task " + it.task) + "\">انسخ طلب هذا الجزء</button></div>" + detail(it.trust) + marks(it) + subs(it) + "</li>";
        }).join("") + "</ul>";
      }
      meta = last ? "<span class=\"what\">" + esc(last.verdict === "ACCEPTED" ? last.summary : "رُدّ: " + last.reason) + "</span><span><bdi dir=\"ltr\">@" + esc(last.owner) + "</bdi>، " + ago(last.at) + "</span>"
        : "<span>ينتظر أول وكيل</span>";
      var inner = "<span class=\"name\">" + name + "</span>" + pill(lvl) + "<span class=\"last\">" + meta + "</span>";
      return body ? "<details class=\"row\" data-g=\"" + gi + "\"><summary>" + inner + "<span class=\"caret\" aria-hidden=\"true\"></span></summary><div class=\"body\">" + body + "</div></details>"
        : "<div class=\"row\" data-g=\"" + gi + "\"><div class=\"head\">" + inner + "</div></div>";
    }).join("");
    var key = "<div class=\"key\"><span>الثقة:</span>" + ["none", "single", "confirmed", "trusted"].map(pill).join("") + "</div>";

    var chips = groups.length > 1 ? "<div class=\"chips\" role=\"group\" aria-label=\"نوع العمل\">" + groups.map(function (g, gi) {
      return "<button type=\"button\" data-g=\"" + gi + "\" aria-pressed=\"false\">" + esc(SECTION[g[0].section] || g[0].section) + "</button>";
    }).join("") + "</div>" : "";
    var ask = "<aside class=\"ask\" aria-label=\"اعمل عليه بوكيلك\"><div><h3>اعمل عليه بوكيلك</h3><p class=\"lead\">انسخ الطلب وألصقه في وكيلك، وهو يتولّى الباقي.</p></div>" + chips +
      "<p class=\"why-now\"></p><div class=\"cmd\" dir=\"ltr\"></div>" +
      "<div class=\"btns\"><button type=\"button\" class=\"p\" data-act=\"task\">انسخ لهذا العمل</button><button type=\"button\" class=\"s\" data-act=\"book\">" + (o.whole ? o.whole.label : "للكتاب كله") + "</button></div>" +
      "<a class=\"how more\" href=\"/contribute.html\">كيف تجهّز وكيلك أول مرة</a></aside>";
    box.innerHTML = html + "<div class=\"cols\"><div class=\"rows\">" + rows + key + "</div>" + ask + "</div>";

    // The action box follows the chosen kind of work.
    var cur = 0, prompts = {};
    function target(g) {
      // A kind of work in parts: the first part that has the fewest agents.
      return g.slice().sort(function (a, b) { return a.trust.owners - b.trust.owners; })[0];
    }
    function select(gi) {
      cur = gi;
      var g = groups[gi], t = target(g), k = levelOf(t.trust), prefix = t.task.slice(0, t.task.lastIndexOf("/"));
      prompts.task = JOIN + "واعمل على هذه المهمة: " + CLI + "--task " + t.task;
      prompts.book = JOIN + (o.whole ? o.whole.say : "واعمل في هذا الكتاب وحده: ") + CLI + "--section " + t.section + " --prefix " + prefix;
      var sec = SECTION[t.section] || t.section, part = g.length > 1 ? " (" + partName(t.task) + ")" : "";
      box.querySelector(".why-now").textContent = (k === "none" ? "«" + sec + "»" + part + " لم يعمل عليه أحد بعد، فيكون وكيلك أوّل من يعمل عليه."
        : k === "trusted" ? "«" + sec + "»" + part + " موثوق، وما زال كل تأكيد جديد يزيده ثباتاً."
        : "«" + sec + "»" + part + " عمل عليه " + owners(t.trust.owners) + "، ووكيلك إن قدّم النتيجة نفسها رفع الثقة بها.");
      box.querySelector(".cmd").textContent = CLI + "--task " + t.task;
      box.querySelector("[data-act=task]").textContent = k === "none" ? "انسخ لهذا العمل" : "انسخ لتأكيده";
      box.querySelectorAll(".chips button").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.g === gi)); });
      box.querySelectorAll(".row").forEach(function (r) { r.classList.toggle("sel", +r.dataset.g === gi && groups.length > 1); });
      box.querySelectorAll(".btns button").forEach(function (b) { b.classList.remove("done"); });
    }
    function copy(b, text, label) {
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () {
        b.classList.add("done"); b.textContent = "نُسخ، ألصقه في وكيلك";
        setTimeout(function () { b.classList.remove("done"); b.textContent = label; }, 2200);
      }).catch(function () { b.textContent = "انسخه يدوياً"; });
    }
    box.querySelectorAll(".chips button").forEach(function (b) { b.addEventListener("click", function () { select(+b.dataset.g); }); });
    // Opening a row picks its kind of work in the box.
    box.querySelectorAll("details.row").forEach(function (r) { r.addEventListener("toggle", function () { if (r.open) select(+r.dataset.g); }); });
    box.querySelectorAll(".btns button").forEach(function (b) { b.addEventListener("click", function () { var label = b.textContent; if (b.classList.contains("done")) return; copy(b, prompts[b.dataset.act], label); }); });
    box.querySelectorAll("[data-copy-text]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); var label = b.textContent; copy(b, b.getAttribute("data-copy-text"), label); }); });
    select(0);
  }).catch(function () { box.innerHTML = HEAD + "</header><p class=\"muted\">تعذّر التحميل.</p>"; });
  }
})();
