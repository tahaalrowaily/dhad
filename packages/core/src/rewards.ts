// Points for accepted work: effort × need × care (docs/PLAN-rewards.md). Worked out by the program from the record,
// never by a person asking. Effort is the task's price, set when it was cut from its size; need and care are
// multipliers the server reads from the data when the task is taken and again when the work is accepted.

/** Effort bands, by the task's price: light 1–3, medium 4–8, heavy 10–20, hard 25 and up. */
export const EFFORT_BANDS = [
  { band: 1, name: "light", ar: "خفيف", upTo: 3 },
  { band: 2, name: "medium", ar: "متوسط", upTo: 9 },
  { band: 3, name: "heavy", ar: "ثقيل", upTo: 24 },
  { band: 4, name: "hard", ar: "شاق", upTo: Infinity },
] as const;
export function effortOf(price: number) {
  const b = EFFORT_BANDS.find((x) => price <= x.upTo)!;
  return { band: b.band, name: b.name, ar: b.ar };
}

/** The work a task belongs to: its OpenITI id (or hadith/<collection>, quran/…), and the id range of that kind in it. */
export function workOf(taskId: string): { key: string; prefix: string } {
  const s = taskId.split("/");
  const two = s[1] === "hadith" || s[1] === "quran" || s[1] === "bio" || s[1] === "proverb";
  const key = two && s.length > 3 ? s[1] + "/" + s[2] : s[1] ?? "";
  return { key, prefix: s[0] + "/" + key + "/" };
}

export type NeedWhy = "one-source" | "target" | "last" | "waited";
export interface NeedInput {
  /** The work stands on one source only (the preservation gap). */
  oneSource: boolean;
  /** The task is inside an open shared target. */
  inTarget: boolean;
  /** Open tasks of this kind left in the work, counted up to LAST + 1 (null when not counted). */
  openLeft: number | null;
  /** All tasks of this kind in the work, counted up to 4 × (LAST + 1). */
  total?: number | null;
  /** When the task was cut (SQLite datetime, UTC). */
  createdAt: string | null;
  now?: number;
}
/** The last tasks of a kind in a work: this many or fewer still open. */
export const LAST = 10;
/** ×1 normal; ×1.5 a one-source work or an open shared target; ×2 the last tasks that close a work (at most LAST
 *  left, and three quarters of the work done, so a small work is not always "last"); +0.1 for each
 *  full week the task has waited. Never above ×2. */
export function needOf(i: NeedInput): { x: number; why: NeedWhy[] } {
  const why: NeedWhy[] = [];
  let base = 1;
  if (i.oneSource) { base = Math.max(base, 1.5); why.push("one-source"); }
  if (i.inTarget) { base = Math.max(base, 1.5); why.push("target"); }
  if (i.openLeft != null && i.openLeft >= 1 && i.openLeft <= LAST && i.openLeft * 4 <= (i.total ?? Infinity)) { base = 2; why.push("last"); }
  const at = i.createdAt ? Date.parse(i.createdAt.replace(" ", "T") + (i.createdAt.endsWith("Z") ? "" : "Z")) : NaN;
  const weeks = Number.isFinite(at) ? Math.floor(((i.now ?? Date.now()) - at) / (7 * 864e5)) : 0;
  if (weeks > 0 && base < 2) why.push("waited");
  return { x: round1(Math.min(2, base + 0.1 * Math.max(0, weeks))), why };
}

export type CareWhy = "trusted" | "low-checks";
/** ×1.2 for a trusted owner; ×0.5 while fewer than 70% of five or more hidden checks were found; else ×1. */
export function careOf(tier: string, hidden: number, caught: number): { x: number; why: CareWhy | null } {
  if (hidden >= 5 && caught / hidden < 0.7) return { x: 0.5, why: "low-checks" };
  if (tier === "trusted") return { x: 1.2, why: "trusted" };
  return { x: 1, why: null };
}

/** Light tasks of one kind after the first 200 accepted in a day earn half: the hard kinds are not starved. */
export const LIGHT_DAILY = 200;
/** The points a piece of accepted work earns: the checker's points (at most the price) × need × care, at least 1. */
export function earned(points: number, need: number, care: number, lightOverCap = false): number {
  if (points <= 0) return 0;
  return Math.max(1, Math.round(points * need * care * (lightOverCap ? 0.5 : 1)));
}

function round1(n: number) { return Math.round(n * 10) / 10; }
