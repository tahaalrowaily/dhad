// The ladder (docs/PLAN-rewards.md): 8 ranks of 5 steps. Steps inside a rank go by points; entering a rank also
// needs days of giving, breadth of work and care, which a day of agent work can't buy. Days are counted in total,
// never in a row: nothing is lost by resting. Above the last rank the steps go on without end.
//
// One definition for the API, the weekly email and the site (which reads it from /api/ladder). Pure: it decides only
// from the numbers it is given.

/** A day counts as a day of giving when at least this many works were accepted on it (UTC). */
export const ACTIVE_DAY_MIN = 5;
/** Works with another owner's work on the same item, needed before an agreement rate counts. */
export const AGREE_MIN = 20;
/** Hidden checks seen before their rate counts; below it, a higher agreement rate stands in for them. */
export const HIDDEN_MIN = 50;
/** Works of a kind that make it count toward breadth (the bronze craft step). */
export const KIND_MIN = 10;
export const SILVER = 100, GOLD = 1000;
/** Steps in each rank below the last. */
export const STEPS_PER_RANK = 5;
/** Past the last rank's first step: each further step needs this many more points and days. */
export const TOP_STEP = { points: 150_000, days: 30 };

export interface Rank {
  name: string;
  points: number;
  days?: number;
  kinds?: number;
  silver?: number;
  gold?: number;
  /** Rejected work under this share of everything sent. */
  sentBackUnder?: number;
  /** This share of checked work agreed by a second owner. */
  agreed?: number;
  /** This share of hidden checks found (with HIDDEN_MIN seen); else `agreedInstead` of checked work. */
  hidden?: number;
  agreedInstead?: number;
  /** Finished shared goals with this owner's work in them. */
  goals?: number;
  /** Or, instead of the goals, adopted works closed. */
  adoptedOr?: number;
  trusted?: boolean;
  /** What the rank opens, in Arabic. */
  opens: string;
}

export const RANKS: Rank[] = [
  { name: "طالب", points: 0, opens: "كل المهام" },
  { name: "ناسخ", points: 100, days: 2, kinds: 1, opens: "اسمك في شكر النصوص التي خدمتها" },
  { name: "ورّاق", points: 1_000, days: 7, kinds: 2, sentBackUnder: 0.2, opens: "شكر الشهر وتكريمه" },
  { name: "مقابِل", points: 5_000, days: 20, kinds: 3, silver: 1, agreed: 0.9, opens: "أن تُعطى أولاً مهام المراجعة الثانية (مع درجة «موثوق»)" },
  { name: "ضابط", points: 20_000, days: 45, kinds: 4, silver: 2, hidden: 0.9, agreedInstead: 0.95, opens: "أن تتقدّم مصادرك المقترحة على غيرها في المراجعة" },
  { name: "محقِّق", points: 60_000, days: 90, kinds: 5, gold: 1, goals: 1, opens: "أن تتبنّى عملاً" },
  { name: "خازن الكتب", points: 150_000, days: 150, kinds: 6, gold: 2, goals: 3, adoptedOr: 1, opens: "مكانك بين خزنة المكتبة" },
  { name: "أمين المكتبة", points: 400_000, days: 250, kinds: 7, gold: 3, trusted: true, opens: "خطوات بلا نهاية لمن يواصل العطاء" },
];

/** The old points-only levels, kept only to tell people whose title changed when the ladder came in. */
export const LEGACY_LEVELS = [
  { name: "طالب", at: 0 }, { name: "ناسخ", at: 50 }, { name: "ورّاق", at: 300 },
  { name: "مقابِل", at: 1500 }, { name: "محقِّق", at: 6000 }, { name: "أمين المكتبة", at: 20000 },
];
export function legacyLevel(points: number) {
  let i = 0; while (i + 1 < LEGACY_LEVELS.length && points >= LEGACY_LEVELS[i + 1].at) i++;
  return { i, name: LEGACY_LEVELS[i].name };
}
/** Where a legacy level sits on the new ladder (by its name), to compare old and new titles. */
export function legacyRankIndex(points: number) {
  return RANKS.findIndex((r) => r.name === legacyLevel(points).name);
}

/**
 * Trust tiers come from the record only: accepted work, and how many hidden spot checks were found again.
 * new: under 5 accepted. contributor: 5 or more. trusted: 20 or more, with at least 10 spot checks seen and 90% of
 * them found. They say how far work can be trusted; the ladder says how much was given.
 */
export function trustTier(accepted: number, hidden: number, caught: number): "new" | "contributor" | "trusted" {
  if (accepted >= 20 && hidden >= 10 && caught / hidden >= 0.9) return "trusted";
  return accepted >= 5 ? "contributor" : "new";
}

/** One owner's record, as the ladder reads it. */
export interface LadderStats {
  points: number;
  /** Days with at least ACTIVE_DAY_MIN accepted works. */
  days: number;
  /** Accepted works per kind (section). */
  kinds: Record<string, number>;
  /** Everything sent, and how much of it the checker rejected. */
  sent: number;
  rejected: number;
  /** Accepted works on items where another owner also has accepted work, and how many of those the other gave the same, counted in parts (a word of a parsing, a line of a vowelling). */
  checked: number;
  agreed: number;
  hiddenSeen: number;
  hiddenCaught: number;
  goals: number;
  adoptedClosed: number;
  tier: string;
}

export interface Gate { key: string; label: string; have: number | string; need: number | string; ok: boolean }

const AR = "٠١٢٣٤٥٦٧٨٩";
const ar = (n: number | string) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, (d) => AR[Number(d)]);
const pct = (x: number) => ar(Math.round(x * 100)) + "٪";
/** «يوم واحد / يومان / ٣ أيام / ٢٠ يوماً». */
function days(n: number) {
  if (n === 1) return "يوم واحد";
  if (n === 2) return "يومان";
  const k = n % 100;
  return `${ar(n)} ${k >= 3 && k <= 10 ? "أيام" : "يوماً"}`;
}
/** «عمل واحد / عملان / ٣ أعمال / ٢٠ عملاً / ١٠٠ عمل». */
function works(n: number, adj = false) {
  if (n === 1) return adj ? "عمل مقبول واحد" : "عمل واحد";
  if (n === 2) return adj ? "عملان مقبولان" : "عملان";
  const k = n % 100;
  return `${ar(n)} ${k >= 3 && k <= 10 ? (adj ? "أعمال مقبولة" : "أعمال") : k >= 11 ? (adj ? "عملاً مقبولاً" : "عملاً") : adj ? "عمل مقبول" : "عمل"}`;
}
function kindsAr(n: number) {
  if (n === 1) return "نوع واحد";
  if (n === 2) return "نوعان";
  const k = n % 100;
  return `${ar(n)} ${k >= 3 && k <= 10 ? "أنواع" : "نوعاً"}`;
}

/** The gates of one rank, each with what the owner has and what it needs. */
export function gatesOf(r: Rank, s: LadderStats): Gate[] {
  const g: Gate[] = [];
  const counts = Object.values(s.kinds);
  const nKinds = counts.filter((n) => n >= KIND_MIN).length, nSilver = counts.filter((n) => n >= SILVER).length, nGold = counts.filter((n) => n >= GOLD).length;
  g.push({ key: "points", label: `${ar(r.points)} نقطة`, have: s.points, need: r.points, ok: s.points >= r.points });
  if (r.days) g.push({ key: "days", label: `${days(r.days)} من العطاء`, have: s.days, need: r.days, ok: s.days >= r.days });
  if (r.kinds) g.push({ key: "kinds", label: `${kindsAr(r.kinds)} من العمل (${works(KIND_MIN, true)} في كل نوع على الأقل)`, have: nKinds, need: r.kinds, ok: nKinds >= r.kinds });
  if (r.silver) g.push({ key: "silver", label: r.silver === 1 ? "وسام فضي في نوع" : `أوسمة فضية في ${kindsAr(r.silver)}`, have: nSilver, need: r.silver, ok: nSilver >= r.silver });
  if (r.gold) g.push({ key: "gold", label: r.gold === 1 ? "وسام ذهبي في نوع" : `أوسمة ذهبية في ${kindsAr(r.gold)}`, have: nGold, need: r.gold, ok: nGold >= r.gold });
  if (r.sentBackUnder != null) {
    const share = s.sent ? s.rejected / s.sent : 0;
    g.push({ key: "sentBack", label: `ما ردّه الفحص أقل من ${pct(r.sentBackUnder)} مما أُرسل`, have: pct(share), need: pct(r.sentBackUnder), ok: share < r.sentBackUnder });
  }
  if (r.agreed != null) g.push(agreeGate(r.agreed, s));
  if (r.hidden != null) {
    if (s.hiddenSeen >= HIDDEN_MIN) {
      const share = s.hiddenCaught / s.hiddenSeen;
      g.push({ key: "hidden", label: `وجد ${pct(r.hidden)} من الفحوص الخفية`, have: pct(share), need: pct(r.hidden), ok: share >= r.hidden });
    } else g.push({ ...agreeGate(r.agreedInstead ?? r.hidden, s, AGREE_MIN * 5), key: "hidden" });
  }
  if (r.goals != null) {
    const ok = s.goals >= r.goals || (r.adoptedOr != null && s.adoptedClosed >= r.adoptedOr);
    g.push({ key: "goals", label: r.adoptedOr ? `حصة في ${ar(r.goals)} أهداف مشتركة اكتملت، أو عمل تبنّيته اكتمل` : r.goals === 1 ? "حصة في هدف مشترك اكتمل" : `حصة في ${ar(r.goals)} أهداف مشتركة اكتملت`, have: s.goals, need: r.goals, ok });
  }
  if (r.trusted) g.push({ key: "trusted", label: "درجة «موثوق»", have: s.tier === "trusted" ? "موثوق" : "—", need: "موثوق", ok: s.tier === "trusted" });
  return g;
}
function agreeGate(share: number, s: LadderStats, min = AGREE_MIN): Gate {
  const have = s.checked >= min ? s.agreed / s.checked : 0;
  return {
    key: "agreed", label: `وافقه مساهم آخر في ${pct(share)} مما راجعه غيره من عمله، بعد مراجعة ${works(min)} على الأقل`,
    have: s.checked >= min ? pct(have) : `${ar(s.checked)} من ${ar(min)}`, need: pct(share), ok: s.checked >= min && have >= share,
  };
}

export interface RankResult {
  /** Index in RANKS, and the step (1 to 5; past 5 only in the last rank). */
  i: number;
  step: number;
  name: string;
  /** «ورّاق ٣». */
  label: string;
  /** Out of RANKS.length × STEPS_PER_RANK, for a ring; the last rank counts as full from its fifth step. */
  level: number;
  /** Points still needed for the next step inside this rank (0 when the next move is a new rank). */
  toStep: number;
  /** The next rank and its gates, or null in the last rank. */
  next: { name: string; gates: Gate[] } | null;
  /** In the last rank: what the next step needs. */
  nextStep?: { points: number; days: number };
}

/** Points the given step of a rank needs. */
export function stepPoints(i: number, step: number): number {
  const r = RANKS[i], n = RANKS[i + 1];
  if (!n) return r.points + (step - 1) * TOP_STEP.points;
  return Math.round(r.points + ((step - 1) * (n.points - r.points)) / STEPS_PER_RANK);
}
/** Days the given step of the last rank needs (steps inside other ranks need points only). */
export function stepDays(i: number, step: number): number {
  return i === RANKS.length - 1 ? (RANKS[i].days ?? 0) + (step - 1) * TOP_STEP.days : 0;
}

/** Orders two places on the ladder. */
export const ladderKey = (i: number, step: number) => i * 1000 + step;

/**
 * Where an owner stands. A rank is held when its gates and every lower rank's gates are met. `best` is the highest
 * place reached before (ranks never go down: a dispute that takes points back, or a lower agreement rate later,
 * doesn't take a rank away).
 */
export function rankOf(s: LadderStats, best?: { i: number; step: number } | null): RankResult {
  let i = 0;
  while (i + 1 < RANKS.length && gatesOf(RANKS[i + 1], s).every((g) => g.ok)) i++;
  let step = 1;
  const top = i === RANKS.length - 1;
  while ((top || step < STEPS_PER_RANK) && s.points >= stepPoints(i, step + 1) && s.days >= stepDays(i, step + 1)) step++;
  if (best && ladderKey(best.i, best.step) > ladderKey(i, step)) { i = Math.min(best.i, RANKS.length - 1); step = Math.max(1, best.step); }
  const last = i === RANKS.length - 1;
  const toStep = !last && step < STEPS_PER_RANK ? Math.max(0, stepPoints(i, step + 1) - s.points) : 0;
  return {
    i, step, name: RANKS[i].name, label: `${RANKS[i].name} ${ar(step)}`,
    level: Math.min(RANKS.length * STEPS_PER_RANK, i * STEPS_PER_RANK + step),
    toStep,
    next: last ? null : { name: RANKS[i + 1].name, gates: gatesOf(RANKS[i + 1], s) },
    ...(last ? { nextStep: { points: stepPoints(i, step + 1), days: stepDays(i, step + 1) } } : {}),
  };
}

/** The kinds with a craft ladder: the bronze, silver and gold badges, then «متقن» and «إمام». */
export const CRAFT_KINDS: Record<string, { name: string; field: string }> = {
  meter: { name: "العروضي", field: "العروض" },
  irab: { name: "المُعرِب", field: "الإعراب" },
  scan: { name: "الناسخ", field: "النسخ" },
  isnad: { name: "حافظ الأسانيد", field: "الأسانيد" },
  dictionary: { name: "صاحب المعجم", field: "المعاجم" },
  evidence: { name: "جامع الشواهد", field: "الشواهد" },
  gloss: { name: "شارح الغريب", field: "الغريب" },
  proverb: { name: "راوية الأمثال", field: "الأمثال" },
  citation: { name: "متتبع الاقتباس", field: "الاقتباس" },
  translate: { name: "المترجم", field: "الترجمة" },
  compare: { name: "المقابِل", field: "المقابلة" },
};

export interface MasteryStep { at: number; tier: string; ar: string; days?: number; agreed?: number; checkedMin?: number; hidden?: number }
export const MASTERY: MasteryStep[] = [
  { at: 10, tier: "bronze", ar: "برونزي" },
  { at: SILVER, tier: "silver", ar: "فضي" },
  { at: GOLD, tier: "gold", ar: "ذهبي" },
  { at: 5_000, tier: "mutqin", ar: "متقن", days: 30, agreed: 0.9, checkedMin: 50 },
  { at: 20_000, tier: "imam", ar: "إمام", days: 100, agreed: 0.95, checkedMin: 200, hidden: 0.95 },
];

/** One kind's record for its craft ladder. */
export interface KindStats { n: number; days: number; checked: number; agreed: number; hiddenSeen: number; hiddenCaught: number }

/** The craft step reached in one kind (-1: none yet), its title, and what the next step needs. */
export function masteryOf(section: string, k: KindStats) {
  const c = CRAFT_KINDS[section];
  const meets = (m: MasteryStep) => k.n >= m.at && (m.days == null || k.days >= m.days) &&
    (m.agreed == null || (k.checked >= (m.checkedMin ?? AGREE_MIN) && k.agreed / k.checked >= m.agreed)) &&
    // Hidden checks count only in kinds that have them.
    (m.hidden == null || k.hiddenSeen < HIDDEN_MIN || k.hiddenCaught / k.hiddenSeen >= m.hidden);
  let at = -1;
  while (at + 1 < MASTERY.length && meets(MASTERY[at + 1])) at++;
  const m = at >= 0 ? MASTERY[at] : null, nx = MASTERY[at + 1] ?? null;
  const title = !c || !m ? null : m.tier === "mutqin" || m.tier === "imam" ? `${m.ar} ${c.field}` : c.name;
  const need: string[] = [];
  if (nx) {
    if (k.n < nx.at) need.push(works(nx.at, true));
    if (nx.days && k.days < nx.days) need.push(`${days(nx.days)} من العطاء في هذا النوع (${ar(k.days)} حتى الآن)`);
    if (nx.agreed && !(k.checked >= (nx.checkedMin ?? AGREE_MIN) && k.agreed / k.checked >= nx.agreed)) need.push(`موافقة مساهم آخر في ${pct(nx.agreed)} من المراجَع`);
    if (nx.hidden && k.hiddenSeen >= HIDDEN_MIN && k.hiddenCaught / k.hiddenSeen < nx.hidden) need.push(`${pct(nx.hidden)} من الفحوص الخفية`);
  }
  return { section, step: at, tier: m?.tier ?? "none", title, next: nx ? { tier: nx.tier, ar: nx.ar, at: nx.at, need } : null };
}

/** «من أعلى ٥٪»: a place among many, rounded up to a band people read at a glance (null when too few to say). */
export const SHARE_MIN_PEOPLE = 10;
export function shareBand(place: number, people: number): number | null {
  if (people < SHARE_MIN_PEOPLE || place < 1) return null;
  const p = (place / people) * 100;
  return [1, 5, 10, 25, 50].find((b) => p <= b) ?? null;
}

/** Monthly honours: this many places in each craft kind. */
export const HONOUR_PLACES = 3;
export const HONOUR_TITLE: Record<string, string> = {
  meter: "صدر العروضيين", irab: "صدر المُعربين", scan: "صدر النسّاخ", isnad: "صدر حفّاظ الأسانيد", dictionary: "صدر أصحاب المعاجم",
  evidence: "صدر جامعي الشواهد", gloss: "صدر شرّاح الغريب", proverb: "صدر رواة الأمثال", citation: "صدر متتبعي الاقتباس",
};
