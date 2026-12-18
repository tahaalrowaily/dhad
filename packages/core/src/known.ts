// Known-answer checks (docs/PLAN-rewards.md, «الفحص الخفي»): now and then an agent is given an item whose answer
// two or more owners already agreed on, without being told. Its work is compared with that answer part by part
// (a line of a vowelling and the meter, a word of a parsing, a line of a typed page, a mark in a chain), and the
// result is recorded like a citation's hidden quotations: one check seen, one caught when the work agrees.

import { partsOf } from "./consensus.ts";

/** The kinds of work that get known-answer checks: those that count most on the ladder, and that close only when
 *  owners agree, so an agreed answer exists to compare with. */
export const KNOWN_SECTIONS = new Set(["irab", "meter", "scan", "isnad"]);
/** About one task in this many, of those kinds, is a known-answer check. */
export const KNOWN_EVERY = 12;
/** The share of the agreed parts the work must give the same to count as caught. */
export const KNOWN_PASS = 0.9;
/** Fewer agreed parts than this make no check: too little to tell care from luck. */
export const KNOWN_MIN_PARTS = 3;

export interface Worked { owner: string; result: any; output: any }

/**
 * The agreed answer of an item: the parts that at least two different owners gave the same. `group` maps an owner
 * to the person behind it, so linked accounts (linked.ts) count once; each person's latest work counts once.
 */
export function agreedParts(section: string, items: Worked[], group: (owner: string) => string = (o) => o): string[] {
  const latest = new Map<string, Worked>();
  for (const w of items) latest.set(group(w.owner), w);
  if (latest.size < 2) return [];
  const votes = new Map<string, number>();
  for (const w of latest.values()) for (const p of new Set(partsOf(section, w.result, w.output))) votes.set(p, (votes.get(p) ?? 0) + 1);
  return [...votes].filter(([, n]) => n >= 2).map(([p]) => p).sort();
}

/** How the work compares with the agreed answer: the share of agreed parts it gives the same, and whether it passes. */
export function compareKnown(section: string, known: string[], result: any, output: any): { share: number; caught: boolean } {
  if (!known.length) return { share: 0, caught: false };
  const mine = new Set(partsOf(section, result, output));
  const same = known.filter((p) => mine.has(p)).length;
  const share = same / known.length;
  // A vowelling's meter is the heart of it: the wrong meter fails the check, however many lines agree.
  const meterOk = section !== "meter" || known.filter((p) => p.startsWith("meter:")).every((p) => mine.has(p));
  return { share, caught: meterOk && share >= KNOWN_PASS };
}
