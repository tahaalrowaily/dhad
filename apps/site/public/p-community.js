/* ضاد — the contributors (docs/redesign, screens s-people and s-profile).
   /community.html                 the board: all time or this month, all kinds or one, then the latest accepted
                                   work (#latest) and the month's thanks, then the ranks.
   /community.html?b=month         this month's board; ?b=<section> one kind; ?b=<section>&m=1 one kind this month.
   /community.html?u=<handle>      one person's page: rank and the road to the next, work by kind, badges,
                                   honours, the latest accepted work and what the checker sent back.
   Names of tasks and kinds come from tasks.js (dhadTask, dhadSections, dhadDay). The badges and the agent-time
   estimate are copied from rewards.js, the ranks from packages/core/src/ladder.ts. */
(function () {
  "use strict";
  var $ = D.$, esc = D.esc, fmt = D.fmt, count = D.count;
  var S = window.dhadSections || {};
  var names = window.dhadTaskNames || Promise.resolve();
  var day = function (t) { return window.dhadDay ? dhadDay(t) : String(t).slice(0, 10); };
  var secName = function (s) { return (S[s] || {}).name || s; };
  var at = function (h) { return '<bdi dir="ltr">@' + esc(h) + "</bdi>"; };
  var prof = function (h) { return "/community.html?u=" + encodeURIComponent(h); };
  var pct = function (c, h) { return h ? fmt(Math.round(c / h * 100)) + "٪" : "—"; };
  var TIER = { "new": "جديد", contributor: "مساهم", trusted: "موثوق" };
  var tierTag = function (t) { return '<span class="tag' + (t === "trusted" ? " l" : t === "contributor" ? " v" : "") + '">' + (t !== "new" ? '<span class="dot"></span>' : "") + (TIER[t] || "—") + "</span>"; };
  var ACC = ["عمل واحد", "عملان", "أعمال", "عملاً"];
  var HRS = ["ساعة واحدة", "ساعتان", "ساعات", "ساعة"];
  function ago(t) {
    var m = (Date.now() - Date.parse(String(t).replace(" ", "T") + (/Z|[+-]\d\d:?\d\d$/.test(t) ? "" : "Z"))) / 60000;
    if (!(m >= 0)) return day(t);
    if (m < 1) return "الآن";
    if (m < 60) return "قبل " + count(Math.round(m), ["دقيقة", "دقيقتين", "دقائق", "دقيقة"]);
    m /= 60; if (m < 24) return "قبل " + count(Math.round(m), ["ساعة", "ساعتين", "ساعات", "ساعة"]);
    m /= 24; if (m < 30) return "قبل " + count(Math.round(m), ["يوم", "يومين", "أيام", "يوماً"]);
    return day(t);
  }

  /* ---------------- icons (from ui.js, one stroke family on a 24 grid) ---------------- */
  var I = {
    scan: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4"/><circle cx="11" cy="11" r="1.8"/><path d="M9 18l2.5-2.5 2 2 1.5-1.5 2 2"/>',
    quote: '<path d="M3.5 6h7.5v12H6a2.5 2.5 0 0 1-2.5-2.5z"/><path d="M13 6h7.5v9.5A2.5 2.5 0 0 1 18 18h-5z"/><path d="M6.5 10h2M15.5 10h2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    lamp: '<path d="M9 18h6M10 21h4"/><path d="M12 3c3 2.2 5 4.5 5 7.5a5 5 0 0 1-10 0C7 7.5 9 5.2 12 3z"/>',
    star: '<path d="M12 2.5l2.7 3.2 4.1-.4-.4 4.1 3.1 2.6-3.1 2.6.4 4.1-4.1-.4L12 21.5l-2.7-3.2-4.1.4.4-4.1L2.5 12l3.1-2.6-.4-4.1 4.1.4z"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
    root: '<path d="M12 3v8M12 11l-6 5M12 11l6 5M12 11v9"/><circle cx="12" cy="3" r="1.5"/><circle cx="6" cy="17" r="1.5"/><circle cx="18" cy="17" r="1.5"/>',
    chain: '<circle cx="6" cy="6" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M7.6 7.6l2.8 2.8M13.6 13.6l2.8 2.8"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    meter: '<path d="M3 15h3l2-6 3 10 3-14 2 10h5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    sprout: '<path d="M12 21v-8"/><path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-3.5 2.5-6 7-6 0 4-2.5 6-7 6z"/>'
  };
  var ic = function (k) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (I[k] || "") + "</svg>"; };

  /* ---------------- the ladder (packages/core/src/ladder.ts): 8 ranks of 5 steps ---------------- */
  var RANKS = [
    { name: "طالب", points: 0, opens: "كل المهام" },
    { name: "ناسخ", points: 100, opens: "اسمك في شكر النصوص التي خدمتها" },
    { name: "ورّاق", points: 1000, opens: "شكر الشهر وتكريمه" },
    { name: "مقابِل", points: 5000, opens: "أن تُعطى أولاً مهام المراجعة الثانية (مع درجة «موثوق»)" },
    { name: "ضابط", points: 20000, opens: "أن تتقدّم مصادرك المقترحة على غيرها في المراجعة" },
    { name: "محقِّق", points: 60000, opens: "أن تتبنّى عملاً" },
    { name: "خازن الكتب", points: 150000, opens: "مكانك بين خزنة المكتبة" },
    { name: "أمين المكتبة", points: 400000, opens: "خطوات بلا نهاية لمن يواصل العطاء" }
  ];

  /* ---------------- badges and agent time (copied from rewards.js) ---------------- */
  var EFFORT = { spell: 1, proverb: 1, bio: 1, meter: 2, verse: 2, dictionary: 2, gloss: 2, names: 2, purpose: 2, rhetoric: 2, lemma: 2, morph: 2, structure: 2, saj: 2, irab: 3, isnad: 3, citation: 3, evidence: 3, scan: 4, oss: 4 };
  var MINUTES = { 1: 3, 2: 8, 3: 20, 4: 45 };
  var CRAFT = [
    { s: "meter", ic: "meter", name: "العروضي", what: "بيت موزون" },
    { s: "irab", ic: "root", name: "المُعرِب", what: "إعراب" },
    { s: "scan", ic: "scan", name: "الناسخ", what: "صفحة مكتوبة" },
    { s: "isnad", ic: "chain", name: "حافظ الأسانيد", what: "إسناد" },
    { s: "dictionary", ic: "book", name: "صاحب المعجم", what: "مادة" },
    { s: "evidence", ic: "quote", name: "جامع الشواهد", what: "شاهد" },
    { s: "gloss", ic: "lamp", name: "شارح الغريب", what: "غريب" },
    { s: "proverb", ic: "quote", name: "راوية الأمثال", what: "مثل" },
    { s: "citation", ic: "link", name: "متتبع الاقتباس", what: "جزء" }
  ];
  var STEPS = [[10, "bronze", "برونزي"], [100, "silver", "فضي"], [1000, "gold", "ذهبي"]];
  var TIER_AR = { bronze: "برونزي", silver: "فضي", gold: "ذهبي", mutqin: "متقن", imam: "إمام" };
  var TIME = [[1, "bronze", "ساعة"], [24, "silver", "يوم"], [168, "gold", "أسبوع"], [720, "rare", "شهر"]];
  function hours(sections) { var m = 0; (sections || []).forEach(function (s) { m += (MINUTES[EFFORT[s.section] || 2] || 8) * s.n; }); return m / 60; }
  function craftBadge(c, n, m) {
    if (m) {
      var got = m.tier !== "none", nx = m.next;
      return { id: c.s, ic: c.ic, name: m.title || c.name, tier: m.tier, got: got, how: got ? TIER_AR[m.tier] + ": " + fmt(n) + " " + c.what : "",
        prog: nx ? { n: Math.min(n, nx.at), of: nx.at, label: (n < nx.at ? fmt(n) + " من " + fmt(nx.at) + " " : "") + "للوسام «" + nx.ar + "»" + (nx.need && nx.need.length && n >= nx.at ? ": " + nx.need.join("، ") : "") } : null };
    }
    var g = null, next = STEPS[0];
    for (var k = 0; k < STEPS.length; k++) { if (n >= STEPS[k][0]) { g = STEPS[k]; next = STEPS[k + 1] || null; } }
    return { id: c.s, ic: c.ic, name: c.name, tier: g ? g[1] : "none", got: !!g, how: g ? g[2] + ": " + fmt(n) + " " + c.what : "",
      prog: next ? { n: n, of: next[0], label: fmt(n) + " من " + fmt(next[0]) + " للوسام ال" + next[2] } : null };
  }
  function badges(o) {
    var by = {}; (o.sections || []).forEach(function (s) { by[s.section] = s.n; });
    var ms = {}; (o.mastery || []).forEach(function (m) { ms[m.section] = m; });
    var out = [];
    CRAFT.forEach(function (c) { var n = by[c.s] || 0; if (n) out.push(craftBadge(c, n, ms[c.s])); });
    var h = hours(o.sections), tgot = null, tnext = TIME[0];
    for (var k = 0; k < TIME.length; k++) if (h >= TIME[k][0]) { tgot = TIME[k]; tnext = TIME[k + 1] || null; }
    out.push({ id: "time", ic: "clock", name: tgot ? tgot[2] : "ساعة", tier: tgot ? tgot[1] : "none", got: !!tgot, how: "من وقت الوكيل، تقديراً",
      prog: tnext ? { n: Math.floor(h), of: tnext[0], label: fmt(Math.floor(h)) + " من " + fmt(tnext[0]) + " ساعة لوسام «" + tnext[2] + "»" } : null });
    var sp = o.spot || { hidden: 0, caught: 0 }, eye = sp.caught >= 50 && sp.caught === sp.hidden;
    out.push({ id: "eye", ic: "eye", name: "عين لا تخطئ", tier: eye ? "gold" : "none", got: eye, how: eye ? "وجد ٥٠ فحصاً خفياً كلها" : "لمن وجد ٥٠ فحصاً خفياً كلها",
      prog: eye ? null : { n: Math.min(sp.caught, 50), of: 50, label: sp.hidden ? "الفحوص الخفية: وجد " + fmt(sp.caught) + " من " + fmt(sp.hidden) : "لم تمرّ به فحوص خفية بعد" } });
    if (o.accepted) out.push({ id: "first", ic: "sprout", name: "أول الغيث", tier: "bronze", got: true, how: "أول عمل مقبول" });
    var goals = o.goals || [];
    if (goals.length) out.push({ id: "partner", ic: "target", name: "شريك الإنجاز", tier: "rare", got: true,
      how: (goals.length === 1 ? "عمل في هدف اكتمل: " : "عمل في " + fmt(goals.length) + " أهداف اكتملت: ") + goals.map(function (g) { return "«" + g.title + "»"; }).join("، ") });
    return out;
  }
  // the prototype's medallion: a disc, a ring in the tier's colour, the kind's sign; one not earned yet is dashed
  function medal(b) {
    var w = b.prog ? Math.min(100, Math.round(b.prog.n / b.prog.of * 100)) : 0;
    return '<div class="badge t-' + esc(b.tier || "none") + (b.got ? "" : " lock") + '"' + (b.how ? ' title="' + esc(b.name + ": " + b.how) + '"' : "") + '>' +
      '<svg viewBox="0 0 44 44" aria-hidden="true"><circle class="disc" cx="22" cy="22" r="20" stroke-width="1.5"/><circle class="rg" cx="22" cy="22" r="15.5" fill="none" stroke-width="1"/>' +
      '<g class="sg" transform="translate(10 10)" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (I[b.ic] || "") + "</g></svg>" +
      "<div><b>" + esc(b.name) + "</b>" + (b.how ? "<small>" + esc(b.how) + "</small>" : "") +
      (b.prog ? '<span class="bar" role="img" aria-label="' + esc(b.prog.label) + '"><i style="width:' + w + '%"></i></span><small>' + esc(b.prog.label) + "</small>" : "") + "</div></div>";
  }

  var u = D.qs("u");
  if (u) profile(u); else board();

  /* ================================================================ the board ================================================================ */
  function board() {
    var root = $("#people"); root.hidden = false;
    var q = new URLSearchParams(location.search), b = q.get("b") || "";
    var month = b === "month" || q.get("m") === "1", sec = b === "month" ? "" : b;
    var seg = $("#pp-when"), chips = $("#pp-kinds"), body = $("#board"), note = $("#pp-note"), all = null, cur = null;
    function mark() {
      D.$$("button", seg).forEach(function (x) { x.setAttribute("aria-pressed", String((x.dataset.m === "1") === month)); });
      D.$$("button", chips).forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.b === sec)); });
    }
    function url() { return sec ? "/api/leaderboard?section=" + sec + (month ? "&month=1" : "") : month ? "/api/leaderboard?month=1" : "/api/leaderboard"; }
    function keep() { var s = sec ? "?b=" + sec + (month ? "&m=1" : "") : month ? "?b=month" : ""; try { history.replaceState(null, "", location.pathname + s + location.hash); } catch (e) {} }
    seg.addEventListener("seg", function (e) { month = e.detail.dataset.m === "1"; keep(); load(); });
    chips.addEventListener("click", function (e) { var x = e.target.closest("button[data-b]"); if (!x) return; sec = x.dataset.b; keep(); load(); });
    function draw() {
      var d = cur; if (!d) return;
      var one = !!(sec || month), os = d.owners || [];
      // a board of one kind or of this month counts accepted works; the whole board counts points
      if (one && !d.board) { body.innerHTML = '<tr><td colspan="7"><p class="empty">هذه اللوحة تُفتح قريباً.</p></td></tr>'; note.textContent = ""; return; }
      if (!os.length) { body.innerHTML = '<tr><td colspan="7"><p class="empty">' + (one ? "لم يُقبل عمل هنا بعد. " : "لا مساهمين بعد. ") + '<a href="/contribute.html">كن الأول</a>.</p></td></tr>'; note.textContent = ""; return; }
      var by = {}; ((all || {}).owners || []).forEach(function (o) { by[o.handle] = o; });
      var key = one ? "accepted" : "points", top = os[0][key] || 1;
      $("#pp-col").textContent = one ? "الأعمال المقبولة" : "النقاط";
      $("#pp-spot").hidden = one;
      body.innerHTML = os.map(function (o, i) {
        var w = by[o.handle] || o, n = o[key] || 0, rk = w.rank ? w.rank.label : "—";
        return '<tr data-h="' + esc(o.handle) + '"><td class="rk">' + fmt(i + 1) + '</td><td><a class="who" href="' + prof(o.handle) + '">' + D.avatar(o.handle) + "<span>" + at(o.handle) + "</span></a></td>" +
          "<td>" + esc(rk) + '</td><td class="hide-s">' + (w.tier ? tierTag(w.tier) : "") + '</td><td class="hide-s pp-share"><span class="bar"><i style="width:' + Math.max(2, Math.round(n / top * 100)) + '%"></i></span></td>' +
          '<td class="pts" style="text-align:end">' + fmt(n) + "</td>" +
          (one ? "" : '<td class="hide-s num" style="text-align:end;color:var(--ink-3)">' + pct(o.spot_caught, o.spot_hidden) + (o.spot_hidden ? ' <small>(' + fmt(o.spot_caught) + " من " + fmt(o.spot_hidden) + ")</small>" : "") + "</td>") + "</tr>";
      }).join("");
      note.textContent = one ? (month ? (sec ? "الأعمال المقبولة في " + secName(sec) + " منذ أول الشهر. " : "منذ أول الشهر. ") + "الكل يبدأ الشهر من الصفر." : "الأعمال المقبولة في هذا النوع من العمل.") : "";
    }
    function load() {
      mark(); cur = null; note.textContent = ""; var my = url();
      body.innerHTML = '<tr><td colspan="7"><p class="loading">جارٍ التحميل…</p></td></tr>';
      dhadGet(my, function (d) { if (my !== url()) return; cur = d; draw(); }, function (e) { if (my !== url()) return; var td = document.createElement("td"); td.colSpan = 7; body.innerHTML = ""; body.appendChild(document.createElement("tr")).appendChild(td); dhadError(td, "تعذّر تحميل المساهمين", load, e); });
    }
    // the whole board names everyone's rank and tier, also on a board of one kind
    dhadGet("/api/leaderboard", function (d) { all = d; draw(); });
    body.addEventListener("click", function (e) { if (e.target.closest("a")) return; var tr = e.target.closest("tr[data-h]"); if (tr) location.href = prof(tr.dataset.h); });
    load();
    latest();
    thanks();
    ladder();
  }

  /* ---------------- the latest accepted work: one line per run of one person's one kind; a line opens to its works ---------------- */
  function latest() {
    var feed = $("#feed"), more = $("#more"), seen = {}, rows = [], last = 0, open = {}, scrolled = false;
    function group() {
      var gs = [];
      rows.forEach(function (r) {
        var kind = String(r.task_id || "").split("/")[0], g = gs[gs.length - 1];
        if (g && g.owner === r.owner && g.kind === kind) g.items.push(r); else gs.push({ owner: r.owner, kind: kind, items: [r], key: r.id || (r.task_id + r.created_at) });
      });
      return gs;
    }
    function item(r) { var t = dhadTask(r.task_id, r.root); return "<li>" + (t.href ? '<a href="' + t.href + '">' + esc(t.text) + "</a>" : "<span>" + esc(t.text) + "</span>") + '<time datetime="' + esc(r.created_at) + '">' + ago(r.created_at) + "</time></li>"; }
    function draw() {
      var gs = group();
      if (!gs.length) { feed.innerHTML = '<p class="meta">لم يُقبل عمل بعد.</p>'; return; }
      feed.innerHTML = gs.map(function (g) {
        var r = g.items[0], t = dhadTask(r.task_id, r.root), n = g.items.length, k = S[g.kind], o = !!open[g.key];
        var what = t.href ? '<a href="' + t.href + '">' + esc(t.text) + "</a>" : esc(t.text);
        var plus = n > 1 ? " و" + count(n - 1, ["عمل آخر", "عملان آخران", "أعمال أخرى", "عملاً آخر"]) : "";
        return '<div class="fe' + (n > 1 ? " grp" : "") + '" data-k="' + esc(g.key) + '">' + D.avatar(g.owner) + '<span class="t"><a class="nm" href="' + prof(g.owner) + '"><b>' + at(g.owner) + "</b></a> " + what + plus +
          '<span class="meta">' + (k ? esc(k.name) + "، " : "") + '<time datetime="' + esc(r.created_at) + '">' + ago(r.created_at) + "</time></span></span>" +
          (n > 1 ? '<button type="button" class="stack" aria-expanded="' + o + '" aria-label="' + count(n, ACC) + '، اعرضها واحداً واحداً">' : '<span class="stack" aria-label="' + count(n, ACC) + '">') +
          g.items.slice(0, 20).map(function () { return "<i></i>"; }).join("") + (n > 1 ? "</button>" : "</span>") + "</div>" +
          (n > 1 ? '<ol class="fe-list"' + (o ? "" : " hidden") + ">" + (o ? g.items.map(item).join("") : "") + "</ol>" : "");
      }).join("");
    }
    feed.addEventListener("click", function (e) {
      if (e.target.closest("a")) return;
      var row = e.target.closest(".fe.grp"); if (!row) return;
      var k = row.dataset.k, list = row.nextElementSibling, btn = $(".stack", row), g = group().filter(function (x) { return String(x.key) === k; })[0];
      open[k] = !open[k]; btn.setAttribute("aria-expanded", String(open[k])); list.hidden = !open[k];
      if (open[k] && g) list.innerHTML = g.items.map(item).join("");
    });
    function page() {
      more.disabled = true;
      dhadGet("/api/recent?ok=1&n=50" + (last ? "&before=" + last : ""), function (d, cached) {
        names.then(function () {
          var got = d.recent || [];
          got.forEach(function (r) { var k = r.id || (r.task_id + r.created_at + r.owner); if (r.verdict !== "ACCEPTED" || seen[k]) return; seen[k] = 1; rows.push(r); });
          rows.sort(function (a, b) { return (b.id || 0) - (a.id || 0); });
          rows.forEach(function (r) { if (r.id && (!last || r.id < last)) last = r.id; });
          draw(); more.disabled = false;
          more.hidden = got.length < 50 || !last;
          if (location.hash === "#latest" && !scrolled && !cached) { scrolled = true; $("#latest").scrollIntoView(); }
        });
      }, function (e) { more.disabled = false; if (!rows.length) dhadError(feed, "تعذّر جلب آخر ما قُبل", page, e); }, { once: !!last });
    }
    more.addEventListener("click", page);
    page();
  }

  /* ---------------- the month's thanks, beside the latest work ---------------- */
  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function monthName(m) { return MONTHS[Number(m.slice(5, 7)) - 1] + " " + D.ar(m.slice(0, 4)); }
  function thanks() {
    var el = $("#pp-thanks"), aside = $("#pp-thanks-m");
    dhadGet("/api/thanks", function (d) {
      if (!d.month) { aside.textContent = ""; el.innerHTML = '<p class="hint" style="padding:12px 0">أول قائمة شكر تُكتب في أول يوم من الشهر القادم: كل من قُبل عمل وكيله، بحسب نوع العمل. <a href="/thanks.html">عن شكر الشهر</a></p>'; return; }
      aside.innerHTML = '<a href="/thanks.html?m=' + esc(d.month) + '">' + monthName(d.month) + "</a>";
      // the month's honours; with none, the people thanked, each with the kinds of work they did
      var hs = d.honours || [], by = {}, people = [];
      (d.kinds || []).forEach(function (k) { k.names.forEach(function (p) { if (!by[p.handle]) people.push(by[p.handle] = { handle: p.handle, name: p.name, kinds: [] }); by[p.handle].kinds.push(secName(k.section)); }); });
      var row = function (p, sub, honour) {
        return '<div class="fe">' + (p.handle ? D.avatar(p.handle) : '<span class="av" style="background:#574F45" aria-hidden="true">؟</span>') + '<span class="t">' + (p.handle ? '<a class="nm" href="' + prof(p.handle) + '"><b>' + (p.name ? esc(p.name) : at(p.handle)) + "</b></a>" : "<b>مساهم لم يذكر اسمه</b>") +
          '<span class="meta">' + esc(sub) + "</span></span>" + (honour ? '<span class="pp-honour">' + ic("star") + "</span>" : "<span></span>") + "</div>";
      };
      var kindsOf = function (ks) { return ks.slice(0, 3).join("، ") + (ks.length > 3 ? "، و" + count(ks.length - 3, ["نوع آخر", "نوعان آخران", "أنواع أخرى", "نوعاً آخر"]) : ""); };
      el.innerHTML = (hs.length ? hs.slice(0, 6).map(function (h) { return row(h, h.title + (h.place > 1 ? "، " + (h.place === 2 ? "الثاني" : "الثالث") : ""), 1); })
        : people.slice(0, 6).map(function (p) { return row(p, kindsOf(p.kinds)); })).join("") +
        '<p class="hint" style="margin-top:10px"><a href="/thanks.html?m=' + esc(d.month) + '">كل الأسماء بحسب نوع العمل</a></p>';
    }, function (e) { dhadError(el, "تعذّر تحميل شكر الشهر", thanks, e); });
  }

  /* ---------------- the ranks ---------------- */
  function ladder() {
    var l = $("#ladder"); if (!l) return;
    l.innerHTML = RANKS.map(function (r, i) { return '<div style="height:' + (34 + i * 9.4) + '%" title="' + esc("تفتح: " + r.opens) + '"><b>' + r.name + "</b><small>" + (r.points ? fmt(r.points) + " نقطة" : "البداية") + "</small></div>"; }).join("");
  }

  /* ================================================================ one person ================================================================ */
  var ORD = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر"];
  function profile(h) {
    var root = $("#profile"); root.hidden = false;
    document.title = "@" + h + " | ضاد";
    $("#pf-crumb").innerHTML = at(h);
    $("#pf-name").textContent = "@" + h;
    $("#pf-av").outerHTML = D.avatar(h);
    var main = $("#pf-body");
    function one() {
      dhadGet("/api/owner/" + encodeURIComponent(h), function (o) { names.then(function () { show(o); }); }, function (e) {
        if (e === 404) { $("#pf-sub").innerHTML = ""; $("#pf-cert").hidden = true; main.innerHTML = '<div class="empty"><b>لا يوجد مساهم بهذا الاسم</b><p><a href="/community.html">كل المساهمين</a></p></div>'; }
        else dhadError(main, "تعذّر تحميل صفحة المساهم", one, e);
      });
    }
    one();

    function show(o) {
      document.title = "@" + o.handle + " | ضاد";
      var K = o.rank || { label: "—", level: 0, name: "—", i: 0, step: 1 }, hrs = hours(o.sections);
      var secs = (o.sections || []).slice().sort(function (a, b) { return b.n - a.n; }), topn = secs.length ? secs[0].n : 1;
      var acc = (o.verdicts || []).filter(function (v) { return v.verdict === "ACCEPTED"; }).reduce(function (a, v) { return a + v.n; }, 0), all = (o.verdicts || []).reduce(function (a, v) { return a + v.n; }, 0);

      // the head: who this is, the rank and tier, since when, and where to find more
      $("#pf-name").textContent = "@" + o.handle;
      $("#pf-cert").href = "/certificate.html?u=" + encodeURIComponent(o.handle);
      var nm = o.display_name && !o.credit_off ? '<p class="pf-dn">' + esc(o.display_name) + "</p>" : "";
      var share = o.share ? '<span class="tag o">من أعلى ' + fmt(o.share.band) + "٪ في " + esc(secName(o.share.section)) + " هذا الشهر</span>" : "";
      $("#pf-sub").innerHTML = '<span class="tag">' + esc(K.label) + "</span>" + tierTag(o.tier) + share +
        '<span class="meta"><span id="pf-pos"></span>يساهم منذ ' + day(o.created_at) + '، <a href="https://github.com/' + encodeURIComponent(o.handle) + '" rel="noopener">صفحته في GitHub</a></span>';
      var dn = $("#pf-dn"); dn.innerHTML = nm; dn.hidden = !nm;
      dhadGet("/api/leaderboard", function (d) {
        var i = (d.owners || []).map(function (x) { return x.handle; }).indexOf(o.handle), p = $("#pf-pos");
        if (p && i >= 0) p.textContent = (i < 10 ? ORD[i] + " في الترتيب" : "رقم " + fmt(i + 1) + " في الترتيب") + "، ";
      });

      // the facts
      var facts = '<div class="facts" style="margin-top:14px">' +
        "<div><b>" + fmt(o.points) + "</b><span>نقطة</span></div>" +
        "<div><b>" + fmt(o.accepted) + "</b><span>" + D.nf(o.accepted, ["عمل مقبول", "عملان مقبولان", "أعمال مقبولة", "عملاً مقبولاً"]) + "</span></div>" +
        "<div><b>" + (all ? fmt(Math.floor(acc / all * 100)) + "٪" : "—") + "</b><span>من أعماله قُبلت</span></div>" +
        "<div><b>" + pct(o.spot.caught, o.spot.hidden) + "</b><span>" + (o.spot.hidden ? "الفحص الخفي: وجد " + fmt(o.spot.caught) + " من " + fmt(o.spot.hidden) : "الفحص الخفي (لم يمرّ به بعد)") + "</span></div>" +
        '<div title="تقدير من المدة المعتادة لكل نوع من العمل، لا قياس"><b>' + (hrs < 1 ? "أقل من ساعة" : count(Math.floor(hrs), HRS)) + "</b><span>من وقت الوكيل، تقديراً</span></div>" +
        "<div><b>" + (o.slips ? fmt(o.slips) : "—") + "</b><span>" + (o.slips ? D.nf(o.slips, ["خطأ محتمل كشفه", "خطآن محتملان كشفهما", "أخطاء محتملة كشفها", "خطأً محتملاً كشفه"]) : "لم يكشف خطأً محتملاً بعد") + ' <a href="/slips.html">(ما هي؟)</a></span></div></div>';

      // the road: the eight ranks, where this person stands, and what the next one needs
      var ri = Math.min(K.i || 0, RANKS.length - 1), st = K.step || 1;
      var fill = Math.min(88, (ri + (st - 1) / 5) / RANKS.length * 100);
      var gate = function (g) {
        var num = function (v) { return typeof v === "number" ? v : Number(String(v).replace(/[٠-٩]/g, function (x) { return "٠١٢٣٤٥٦٧٨٩".indexOf(x); }).replace(/[^\d.]/g, "")); };
        var have = typeof g.have === "number" ? fmt(g.have) : g.have, need = typeof g.need === "number" ? fmt(g.need) : g.need;
        var w = g.ok ? 100 : Math.max(4, Math.min(96, Math.round(num(g.have) / (num(g.need) || 1) * 100)));
        return '<li class="' + (g.ok ? "ok" : "todo") + '">' + ic(g.ok ? "check" : "clock") + "<span>" + esc(g.label) + '</span><span class="gv">' + (g.ok ? "تحقّق" : esc(String(have)) + " من " + esc(String(need))) + "</span>" + (g.ok ? "" : '<span class="bar"><i style="width:' + w + '%"></i></span>') + "</li>";
      };
      var note = o.ladder_note ? '<p class="hint pf-note">تغيّرت قواعد المراتب فصارت تحتاج مع النقاط أياماً من العطاء، وأنواعاً من العمل، وموافقة الآخرين. لذلك صارت مرتبته «' + esc(o.ladder_note.now) + "» بعد «" + esc(o.ladder_note.was) + "»، ونقاطه وأعماله كلها باقية.</p>" : "";
      var nextR = RANKS[ri + 1];
      var road = '<div class="leaf road" style="margin-top:22px">' +
        '<div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px"><b style="font-weight:600">' + (K.next ? "الطريق إلى «" + esc(K.next.name) + "»" : K.nextStep ? "الخطوة التالية" : "المرتبة") + "</b>" +
        '<span class="meta">' + (K.toStep ? "بقيت <b>" + fmt(K.toStep) + "</b> نقطة للخطوة التالية، " : "") + "الخطوة " + fmt(K.level || 0) + " من ٤٠</span></div>" +
        '<div class="st"><span class="fill" style="width:' + fill + '%"></span>' + RANKS.map(function (r, i) { return '<div class="' + (i < ri ? "done" : i === ri ? "now" : "") + '"><i></i><span>' + r.name + "</span></div>"; }).join("") + "</div>" +
        (K.next ? '<ul class="pf-gates" aria-label="شروط مرتبة ' + esc(K.next.name) + '">' + K.next.gates.map(gate).join("") + "</ul>" + (nextR ? '<p class="hint" style="margin-top:12px">تفتح «' + esc(nextR.name) + "»: " + esc(nextR.opens) + "</p>" : "")
          : K.nextStep ? "<p>" + fmt(K.nextStep.points) + " نقطة و" + fmt(K.nextStep.days) + " يوماً من العطاء.</p>" : "") + note + "</div>";

      // work by kind: the biggest six, the rest a click away; and the hidden checks
      var KMAX = 6, krow = function (x) { return '<div><b style="font-weight:500">' + esc(secName(x.section)) + '</b><div class="bar"><i style="width:' + Math.max(2, Math.round(x.n / topn * 100)) + '%"></i></div><span>' + fmt(x.n) + "</span></div>"; };
      var kinds = '<div class="leaf" style="padding:20px 22px"><b style="font-weight:600;display:block;margin-bottom:14px">ما قُبل له في كل نوع</b>' +
        (secs.length ? '<div class="bytype">' + secs.slice(0, KMAX).map(krow).join("") + "</div>" +
          (secs.length > KMAX ? '<details class="pf-more"><summary>' + count(secs.length - KMAX, ["نوع آخر", "نوعان آخران", "أنواع أخرى", "نوعاً آخر"]) + '</summary><div class="bytype">' + secs.slice(KMAX).map(krow).join("") + "</div></details>" : "")
          : '<p class="meta">لا أعمال مقبولة بعد.</p>') +
        '<p class="pf-care">' + ic("eye") + "<span>" + (o.spot.hidden ? "الفحوص الخفية: وجد " + fmt(o.spot.caught) + " من " + fmt(o.spot.hidden) + " (" + pct(o.spot.caught, o.spot.hidden) + ")." : "لم تمرّ به فحوص خفية بعد.") + "</span></p></div>";

      // the latest accepted work, and what the checker sent back with its reason
      var LMAX = 5, clip = function (rows, id) { return '<ul class="pf-list' + (rows.length > LMAX ? " clip" : "") + '" id="l-' + id + '">' + rows.join("") + "</ul>" + (rows.length > LMAX ? '<button type="button" class="btn sm pf-all" data-l="l-' + id + '">اعرض الكل (' + fmt(rows.length) + ")</button>" : ""); };
      var link = function (t) { return t.href ? '<a href="' + t.href + '">' + esc(t.text) + "</a>" : "<span>" + esc(t.text) + "</span>"; };
      var recent = (o.recent || []).map(function (r) { return "<li>" + link(dhadTask(r.task_id, r.root)) + '<span class="meta">' + day(r.created_at) + '، <span class="mono">' + esc(r.model) + "</span></span></li>"; });
      var back = (o.sent_back || []).map(function (r) {
        return "<li><span>" + (r.verdict === "FAULT" ? '<span class="tag o">تعذّر فحصه</span> ' : '<span class="tag r">رُدّ</span> ') + link(dhadTask(r.task_id, r.root)) + '</span><span class="meta">' + day(r.created_at) + '، <span class="mono">' + esc(r.model) + "</span></span>" +
          (r.reason ? '<span class="pf-why" dir="auto">' + esc(r.reason) + "</span>" : "") + "</li>";
      });
      var recentCard = '<div class="leaf" style="padding:20px 22px"><b style="font-weight:600;display:block;margin-bottom:8px">آخر الأعمال المقبولة</b>' + (recent.length ? clip(recent, "recent") : '<p class="meta">لا أعمال مقبولة بعد.</p>') + "</div>";

      // honours and an adopted work
      var workName = function (w) { var m = (dhadTask(w + "p0001").text || "").match(/من (ديوان .+)$/); return m ? esc(m[1]) : '<span class="mono">' + esc(w) + "</span>"; };
      var hon = (o.honours || []).length ? '<div class="leaf" style="padding:20px 22px"><b style="font-weight:600;display:block;margin-bottom:10px">التكريم</b><ul class="pf-hon">' + o.honours.map(function (x) { return "<li>" + ic("star") + "<span>" + esc(x.title) + "</span></li>"; }).join("") + "</ul></div>" : "";
      var adopt = o.adoption ? '<div class="leaf" style="padding:20px 22px"><b style="font-weight:600;display:block;margin-bottom:10px">عمل يرعاه</b><p>' + workName(o.adoption.work) + "، " + count(o.adoption.open, ["مهمة واحدة باقية", "مهمتان باقيتان", "مهام باقية", "مهمة باقية"]) + ".</p></div>" : "";

      // badges: earned first, then the ones on the way, each with how far it is
      var bs = badges(o), won = bs.filter(function (b) { return b.got; }), notYet = bs.filter(function (b) { return !b.got; });
      var sh = function (t, aside) { return '<div class="sh"><svg class="star"><use href="#star"/></svg><h2>' + t + '</h2><span class="line"></span>' + (aside ? '<span class="aside">' + aside + "</span>" : "") + "</div>"; };

      main.innerHTML = facts + road +
        '<div class="two" style="margin-top:28px">' + kinds + recentCard + "</div>" +
        (hon || adopt ? '<div class="two" style="margin-top:28px">' + hon + adopt + "</div>" : "") +
        sh("الأوسمة", fmt(won.length) + " من " + fmt(bs.length)) + '<div class="badges">' + won.concat(notYet).map(medal).join("") + "</div>" +
        (back.length ? sh("ما ردّه الفحص", "") + '<p class="hint" style="margin-bottom:12px">سبب الرد كما كتبه البرنامج. تعود المهمة مفتوحة، فيمكن إصلاح العمل وإرساله من جديد.</p><div class="leaf" style="padding:8px 22px">' + clip(back, "back") + "</div>" : "");
      D.$$(".pf-all", main).forEach(function (b) { b.addEventListener("click", function () { document.getElementById(b.dataset.l).classList.remove("clip"); b.remove(); }); });
    }
  }
})();
