// Compares two editions of the same book word by word and lists the places where one word differs by a
// letter or two: in one of the two editions there is probably a typo. Offsets are given in the parts of
// the citation tasks cut from the first edition, so the differences show up on the site.
//
//   node tools/edition-compare.ts <edition A file> <edition B file> --tasks data/citation/<A>.citation-tasks.json
//        --b-repo OpenITI/0400AH --b-commit <sha> --b-path data/.../file > diffs.json
//
// The first edition must be the file the tasks were cut from (same pinned commit).

import { readFileSync } from "node:fs";
import { words, editDistance, classify, type Word } from "../packages/core/src/index.ts";

const K = 5; // anchor length in words

/** Word pairs that line up: runs of K words found once in each text, kept in order (longest increasing run). */
export function anchorPairs(a: string[], b: string[]): [number, number][] {
  const grams = new Map<string, { ca: number; pa: number; cb: number; pb: number }>();
  const add = (w: string[], side: "a" | "b") => {
    for (let i = 0; i + K <= w.length; i++) {
      const g = w.slice(i, i + K).join(" ");
      const e = grams.get(g) ?? { ca: 0, pa: -1, cb: 0, pb: -1 };
      if (side === "a") { e.ca++; e.pa = i; } else { e.cb++; e.pb = i; }
      grams.set(g, e);
    }
  };
  add(a, "a"); add(b, "b");
  const pairs = [...grams.values()].filter((e) => e.ca === 1 && e.cb === 1).map((e) => [e.pa, e.pb] as [number, number]).sort((x, y) => x[0] - y[0]);
  // Longest increasing subsequence on the B positions.
  const tails: number[] = [], prev = new Array(pairs.length).fill(-1), idx: number[] = [];
  pairs.forEach(([, pb], i) => {
    let lo = 0, hi = tails.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (pairs[tails[mid]][1] < pb) lo = mid + 1; else hi = mid; }
    if (lo > 0) prev[i] = tails[lo - 1];
    tails[lo] = i; idx[lo] = i;
  });
  const chain: [number, number][] = [];
  for (let i = tails.length ? tails[tails.length - 1] : -1; i >= 0; i = prev[i]) chain.push(pairs[i]);
  chain.reverse();
  // Every word of every anchor is a matched pair.
  const out: [number, number][] = [];
  let la = -1, lb = -1;
  for (const [pa, pb] of chain) for (let k = 0; k < K; k++) {
    if (pa + k > la && pb + k > lb) { out.push([pa + k, pb + k]); la = pa + k; lb = pb + k; }
  }
  return out;
}

export interface EditionDiff { a: number; b: number; aKey: string; bKey: string }

/** One-for-one word differences between matched pairs, where the gap is the same small size on both sides. */
export function wordDiffs(a: string[], b: string[], maxGap = 3): EditionDiff[] {
  const pairs = anchorPairs(a, b), out: EditionDiff[] = [];
  for (let i = 1; i < pairs.length; i++) {
    const [a0, b0] = pairs[i - 1], [a1, b1] = pairs[i];
    const ga = a1 - a0 - 1, gb = b1 - b0 - 1;
    if (ga < 1 || ga !== gb || ga > maxGap) continue;
    for (let k = 1; k <= ga; k++) {
      const x = a[a0 + k], y = b[b0 + k];
      if (x !== y) out.push({ a: a0 + k, b: b0 + k, aKey: x, bKey: y });
    }
  }
  return out;
}

if (import.meta.main) {
  const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
  const [fa, fb] = process.argv.slice(2, 4);
  const tasksFile = arg("--tasks");
  if (!fa || !fb || !tasksFile) { console.error("usage: node tools/edition-compare.ts <A> <B> --tasks <A tasks.json> --b-repo --b-commit --b-path"); process.exit(1); }
  const ta = readFileSync(fa, "utf8"), tb = readFileSync(fb, "utf8");
  const body = (t: string) => { const h = t.indexOf("#META#Header#End#"); return h >= 0 ? t.indexOf("\n", h) + 1 : 0; };
  const wa: Word[] = words(ta.slice(body(ta))).map((w) => ({ ...w, start: w.start + body(ta), end: w.end + body(ta) }));
  const wb: Word[] = words(tb.slice(body(tb)));
  const diffs = wordDiffs(wa.map((w) => w.key), wb.map((w) => w.key));
  const tasks = JSON.parse(readFileSync(tasksFile, "utf8")).tasks as { id: string; source: { range: [number, number]; path: string }; text: string }[];
  const bPath = arg("--b-path") ?? fb, bBase = bPath.split("/").pop()!.replace(/\.(completed|mARkdown|inProgress)$/, "").replace(/-ara\d+$/, "");
  // How often each form occurs in the two editions: a form found once, against one found often, is the likely slip.
  const freq = new Map<string, number>();
  for (const w of [...wa, ...wb]) freq.set(w.key, (freq.get(w.key) ?? 0) + 1);
  const likelyOf = (x: string, y: string) => {
    const fx = freq.get(x) ?? 0, fy = freq.get(y) ?? 0;
    return fx === 1 && fy >= 5 ? "ref" : fy === 1 && fx >= 5 ? "book" : null;
  };
  const out = [];
  const counts: Record<string, number> = {};
  for (const d of diffs) {
    // Typos are small: a letter or two, in words of two letters or more.
    if (d.aKey.length < 2 || d.bKey.length < 2 || editDistance(d.aKey, d.bKey) > 2) continue;
    const w = wa[d.a], t = tasks.find((x) => x.source.range[0] <= w.start && w.end <= x.source.range[1]);
    if (!t) continue;
    const cls = classify(d.aKey, d.bKey);
    counts[cls] = (counts[cls] ?? 0) + 1;
    out.push({ task: t.id, start: w.start - t.source.range[0], end: w.end - t.source.range[0], a: ta.slice(w.start, w.end), b: tb.slice(body(tb) + wb[d.b].start, body(tb) + wb[d.b].end), class: cls, likely: likelyOf(d.aKey, d.bKey) });
  }
  console.error(`${wa.length} / ${wb.length} words, ${diffs.length} one-for-one differences, kept ${out.length}: ${JSON.stringify(counts)}`);
  if (process.argv.includes("--parts")) {
    // Each part as the other edition has it: the stretch between the words that line up with the part's
    // first and last words, widened to whole paragraphs. Differing words are given in the slice's offsets.
    const pairs = anchorPairs(wa.map((w) => w.key), wb.map((w) => w.key));
    const toB = (i: number) => {
      let lo = 0, hi = pairs.length - 1, best = -1;
      while (lo <= hi) { const m = (lo + hi) >> 1; if (pairs[m][0] <= i) { best = m; lo = m + 1; } else hi = m - 1; }
      return best < 0 ? -1 : pairs[best][1] + (i - pairs[best][0]);
    };
    const bodyB = body(tb), parts = [];
    for (const t of tasks) {
      const [r0, r1] = t.source.range;
      const ia = wa.findIndex((w) => w.start >= r0);
      let ja = -1;
      for (let k = wa.length - 1; k >= 0; k--) if (wa[k].end <= r1) { ja = k; break; }
      if (ia < 0 || ja < ia) continue;
      const b0 = toB(ia), b1 = toB(ja);
      if (b0 < 0 || b1 < b0 || b1 >= wb.length) continue;
      const ratio = (b1 - b0 + 1) / (ja - ia + 1);
      if (ratio < 0.5 || ratio > 3) continue; // the other edition does not have this stretch in the same shape
      const from = tb.lastIndexOf("\n", bodyB + wb[b0].start) + 1;
      const next = tb.slice(bodyB + wb[b1].end).search(/\n(# |###)/);
      const to = next < 0 ? tb.length : bodyB + wb[b1].end + next + 1;
      const diffsHere = [];
      for (const d of diffs) {
        if (d.a < ia || d.a > ja) continue;
        if (d.aKey.length < 2 || d.bKey.length < 2 || editDistance(d.aKey, d.bKey) > 2) continue;
        const w = wb[d.b];
        diffsHere.push({ start: bodyB + w.start - from, end: bodyB + w.end - from, other: ta.slice(wa[d.a].start, wa[d.a].end) });
      }
      parts.push({ task: t.id, range: [from, to], text: tb.slice(from, to), diffs: diffsHere });
    }
    const label = arg("--b-label") ?? bBase;
    console.error(parts.length + " of " + tasks.length + " parts found in the other edition");
    process.stdout.write(JSON.stringify({ edition: { id: "edition/" + bBase, label, repo: arg("--b-repo"), commit: arg("--b-commit"), path: bPath, license: "CC BY-NC-SA 4.0" }, parts }, null, 1));
    process.exit(0);
  }
  if (process.argv.includes("--sql")) {
    // Rows for the slips table: the first edition's words, the other edition's words, and the context.
    const q = (v: unknown) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
    const plain = (t: string) => t.replace(/PageV\d+P\d+|\bms\d+\b|#META#[^\n]*|#+ ?\|?|~~/g, " ").replace(/\s+/g, " ").trim();
    for (const o of out) {
      const text = tasks.find((t) => t.id === o.task)!.text;
      const before = plain(text.slice(Math.max(0, o.start - 90), o.start)).slice(-70), after = plain(text.slice(o.end, o.end + 90)).slice(0, 70);
      console.log(`INSERT OR IGNORE INTO slips (task_id, owner, ref, kind, start, end, book_words, ref_words, class, before, after, likely) VALUES (${[o.task, "edition-compare", `edition/${bBase}`, "edition", o.start, o.end, o.a, o.b, o.class, before, after, o.likely].map(q).join(", ")});`);
    }
    process.exit(0);
  }
  process.stdout.write(JSON.stringify({ edition_b: { repo: arg("--b-repo"), commit: arg("--b-commit"), path: bPath, id: `edition/${bBase}` }, diffs: out }, null, 1));
}
