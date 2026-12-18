// Levels, agent time and badges, worked out from a person's public record (docs/PLAN-rewards.md). Nothing here is
// granted by anyone: each comes from accepted work, the hidden checks, and the time each kind of work takes.
//   dhadRewards.level(points)          → {i, name, at, next, nextName, pct, left}
//   dhadRewards.hours(sections)        → estimated hours of agent time, from accepted work by kind
//   dhadRewards.badges(owner)          → [{id, tier, ic, name, how, got, prog}] for a /api/owner record
//   dhadRewards.medal(b, opts)         → the drawn medallion
//   dhadRewards.LEVELS, EFFORT, CRAFT, TIME, RARE
(function () {
  var ar = window.dhadAr, esc = window.dhadEsc, icon = window.dhadIcon;
  // Levels go by points, named after the old book trades. A level opens work, never a different price.
  var LEVELS = [
    { name: "طالب", at: 0, opens: "المهام الخفيفة" },
    { name: "ناسخ", at: 50, opens: "كل المهام المتوسطة" },
    { name: "ورّاق", at: 300, opens: "المهام الثقيلة، واسمك في شكر النصوص التي خدمتها" },
    { name: "مقابِل", at: 1500, opens: "مقابلة المصادر ومهام الشواهد" },
    { name: "محقِّق", at: 6000, opens: "أن تتبنّى عملاً" },
    { name: "أمين المكتبة", at: 20000, opens: "أن تقترح مصادر جديدة مباشرة" }
  ];
  // How heavy each kind of work is (1 light, 2 medium, 3 heavy, 4 hard), and the minutes it usually takes an agent.
  // The minutes are a first estimate per kind; the program is to measure them from the CLI's session log.
  var EFFORT = { spell: 1, proverb: 1, bio: 1, meter: 2, verse: 2, dictionary: 2, gloss: 2, names: 2, purpose: 2, rhetoric: 2, lemma: 2, morph: 2, structure: 2, saj: 2,
    irab: 3, isnad: 3, citation: 3, evidence: 3, scan: 4, oss: 4 };
  var MINUTES = { 1: 3, 2: 8, 3: 20, 4: 45 };
  var EFFORT_NAME = ["", "خفيف", "متوسط", "ثقيل", "شاق"];
  // Craft badges: bronze at 10 accepted works of a kind, silver at 100, gold at 1,000.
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
  var TIME = [[1, "bronze", "ساعة"], [24, "silver", "يوم"], [168, "gold", "أسبوع"], [720, "rare", "شهر"]];
  // Rare deeds: given by the program from the record when the work it names is accepted.
  var RARE = [
    { ic: "lamp", name: "المنقِذ", how: "وجد مصدراً ثانياً لعمل له مصدر واحد" },
    { ic: "check", name: "خاتم الديوان", how: "أنهى آخر مهمة في ديوان" },
    { ic: "fork", name: "عين الفرق", how: "وجد فرقاً بين مصدرين وثبت" },
    { ic: "star", name: "أول الواصلين", how: "أول عمل مقبول في نوع جديد من المهام" },
    { ic: "target", name: "شريك الإنجاز", how: "عمل في هدف مشترك اكتمل" }
  ];

  function level(points) {
    points = points || 0;
    var i = 0; while (i + 1 < LEVELS.length && points >= LEVELS[i + 1].at) i++;
    var l = LEVELS[i], n = LEVELS[i + 1];
    return { i: i, name: l.name, at: l.at, next: n ? n.at : null, nextName: n ? n.name : null, pct: n ? Math.min(100, Math.round(((points - l.at) / (n.at - l.at)) * 100)) : 100, left: n ? n.at - points : 0 };
  }
  function hours(sections) {
    var m = 0; (sections || []).forEach(function (s) { m += (MINUTES[EFFORT[s.section] || 2] || 8) * s.n; });
    return m / 60;
  }
  function badges(o) {
    var by = {}; (o.sections || []).forEach(function (s) { by[s.section] = s.n; });
    var out = [];
    CRAFT.forEach(function (c) {
      var n = by[c.s] || 0, got = null, next = STEPS[0];
      for (var k = 0; k < STEPS.length; k++) { if (n >= STEPS[k][0]) { got = STEPS[k]; next = STEPS[k + 1] || null; } }
      if (!n) return;
      out.push({ id: c.s, ic: c.ic, name: c.name, tier: got ? got[1] : "none", got: !!got, how: got ? got[2] + ": " + ar(n) + " " + c.what : "",
        prog: next ? { n: n, of: next[0], label: ar(n) + " من " + ar(next[0]) + " للوسام ال" + next[2] } : null });
    });
    var h = hours(o.sections), tgot = null, tnext = TIME[0];
    for (var k = 0; k < TIME.length; k++) if (h >= TIME[k][0]) { tgot = TIME[k]; tnext = TIME[k + 1] || null; }
    out.push({ id: "time", ic: "clock", name: tgot ? tgot[2] : "ساعة", tier: tgot ? tgot[1] : "none", got: !!tgot, how: "من وقت الوكيل",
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
  window.dhadRewards = { LEVELS: LEVELS, EFFORT: EFFORT, EFFORT_NAME: EFFORT_NAME, MINUTES: MINUTES, CRAFT: CRAFT, STEPS: STEPS, TIME: TIME, RARE: RARE, level: level, hours: hours, badges: badges, medal: medal };
})();
