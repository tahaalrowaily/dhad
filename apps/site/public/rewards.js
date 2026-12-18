// Badges, agent time and the rank's drawing, from a person's public record (docs/PLAN-rewards.md). Nothing here is
// granted by anyone: each comes from accepted work, the hidden checks, and the time each kind of work takes. The rank
// itself is worked out by the server (packages/core/src/ladder.ts) and comes in the /api/owner record.
//   dhadRewards.hours(sections)        → estimated hours of agent time, from accepted work by kind
//   dhadRewards.badges(owner)          → [{id, tier, ic, name, how, got, prog}] for a /api/owner record
//   dhadRewards.medal(b, opts)         → the drawn medallion
//   dhadRewards.gates(next)            → the next rank's gates as a checklist
//   dhadRewards.EFFORT, CRAFT, STEPS, TIME
(function () {
  var ar = window.dhadAr, esc = window.dhadEsc, icon = window.dhadIcon;
  // How heavy each kind of work is (1 light, 2 medium, 3 heavy, 4 hard), and the minutes it usually takes an agent.
  // The minutes are a first estimate per kind; the program is to measure them from the CLI's session log.
  var EFFORT = { spell: 1, proverb: 1, bio: 1, meter: 2, verse: 2, dictionary: 2, gloss: 2, names: 2, purpose: 2, rhetoric: 2, lemma: 2, morph: 2, structure: 2, saj: 2,
    irab: 3, isnad: 3, citation: 3, evidence: 3, scan: 4, oss: 4 };
  var MINUTES = { 1: 3, 2: 8, 3: 20, 4: 45 };
  var EFFORT_NAME = ["", "خفيف", "متوسط", "ثقيل", "شاق"];
  // Craft badges: bronze at 10 accepted works of a kind, silver at 100, gold at 1,000; then «متقن» and «إمام», which
  // also need days of giving in the kind and other contributors agreeing (the server works those out).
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

  function hours(sections) {
    var m = 0; (sections || []).forEach(function (s) { m += (MINUTES[EFFORT[s.section] || 2] || 8) * s.n; });
    return m / 60;
  }
  function craftBadge(c, n, m) {
    // With the server's craft ladder (o.mastery): its step, title and what the next step needs.
    if (m) {
      var got = m.tier !== "none", nx = m.next;
      return { id: c.s, ic: c.ic, name: m.title || c.name, tier: m.tier, got: got, how: got ? TIER_AR[m.tier] + ": " + ar(n) + " " + c.what : "",
        prog: nx ? { n: Math.min(n, nx.at), of: nx.at, label: (n < nx.at ? ar(n) + " من " + ar(nx.at) + " " : "") + "للوسام «" + nx.ar + "»" + (nx.need && nx.need.length && n >= nx.at ? ": " + nx.need.join("، ") : "") } : null };
    }
    var g = null, next = STEPS[0];
    for (var k = 0; k < STEPS.length; k++) { if (n >= STEPS[k][0]) { g = STEPS[k]; next = STEPS[k + 1] || null; } }
    return { id: c.s, ic: c.ic, name: c.name, tier: g ? g[1] : "none", got: !!g, how: g ? g[2] + ": " + ar(n) + " " + c.what : "",
      prog: next ? { n: n, of: next[0], label: ar(n) + " من " + ar(next[0]) + " للوسام ال" + next[2] } : null };
  }
  function badges(o) {
    var by = {}; (o.sections || []).forEach(function (s) { by[s.section] = s.n; });
    var ms = {}; (o.mastery || []).forEach(function (m) { ms[m.section] = m; });
    var out = [];
    CRAFT.forEach(function (c) { var n = by[c.s] || 0; if (n) out.push(craftBadge(c, n, ms[c.s])); });
    var h = hours(o.sections), tgot = null, tnext = TIME[0];
    for (var k = 0; k < TIME.length; k++) if (h >= TIME[k][0]) { tgot = TIME[k]; tnext = TIME[k + 1] || null; }
    out.push({ id: "time", ic: "clock", name: tgot ? tgot[2] : "ساعة", tier: tgot ? tgot[1] : "none", got: !!tgot, how: "من وقت الوكيل، تقديراً",
      prog: tnext ? { n: Math.floor(h), of: tnext[0], label: ar(Math.floor(h)) + " من " + ar(tnext[0]) + " ساعة لوسام «" + tnext[2] + "»" } : null });
    var sp = o.spot || { hidden: 0, caught: 0 };
    out.push({ id: "eye", ic: "eye", name: "عين لا تخطئ", tier: sp.caught >= 50 && sp.caught === sp.hidden ? "gold" : "none", got: sp.caught >= 50 && sp.caught === sp.hidden, how: "وجد ٥٠ فحصاً خفياً كلها",
      prog: sp.caught >= 50 && sp.caught === sp.hidden ? null : { n: Math.min(sp.caught, 50), of: 50, label: "الفحوص الخفية: وجد " + ar(sp.caught) + " من " + ar(sp.hidden) } });
    if (o.accepted) out.push({ id: "first", ic: "sprout", name: "أول الغيث", tier: "bronze", got: true, how: "أول عمل مقبول" });
    // «شريك الإنجاز»: given by the program for each shared target that finished with this owner's work in it.
    var goals = o.goals || [];
    if (goals.length) out.push({ id: "partner", ic: "target", name: "شريك الإنجاز", tier: "rare", got: true,
      how: (goals.length === 1 ? "عمل في هدف اكتمل: " : "عمل في " + ar(goals.length) + " أهداف اكتملت: ") + goals.map(function (g) { return "«" + g.title + "»"; }).join("، ") });
    return out;
  }
  // A medallion: a ring in the tier's metal, the kind's sign in the middle, the name and how it was earned.
  function medal(b, opts) {
    opts = opts || {};
    var locked = !b.got && b.tier !== "rare-def";
    return '<figure class="medal ' + (b.tier || "none") + (locked ? " locked" : "") + (opts.small ? " sm" : "") + '"' + (b.how ? ' title="' + esc(b.name + ": " + (b.how || "")) + '"' : "") + '><span class="disc">' + icon(b.ic) + "</span>" +
      '<figcaption><b>' + esc(b.name) + "</b>" + (opts.small ? "" : (b.how ? "<span>" + esc(b.how) + "</span>" : "") +
      (b.prog ? '<span class="mp" role="img" aria-label="' + esc(b.prog.label) + '"><i style="--w:' + Math.min(100, Math.round((b.prog.n / b.prog.of) * 100)) + '%"></i></span><span class="ml">' + esc(b.prog.label) + "</span>" : "")) + "</figcaption></figure>";
  }
  // The next rank's gates, met or not, each with what the person has now.
  function gates(next) {
    if (!next) return "";
    return '<ul class="gates" aria-label="شروط مرتبة ' + esc(next.name) + '">' + next.gates.map(function (g) {
      var have = typeof g.have === "number" ? ar(g.have) : g.have;
      return '<li class="' + (g.ok ? "ok" : "todo") + '">' + icon(g.ok ? "check" : "clock") + "<span>" + esc(g.label) + (g.ok ? "" : ' <span class="muted">(الآن: ' + esc(have) + ")</span>") + "</span></li>";
    }).join("") + "</ul>";
  }
  window.dhadRewards = { EFFORT: EFFORT, EFFORT_NAME: EFFORT_NAME, MINUTES: MINUTES, CRAFT: CRAFT, STEPS: STEPS, TIME: TIME, TIER_AR: TIER_AR, hours: hours, badges: badges, medal: medal, gates: gates };
})();
