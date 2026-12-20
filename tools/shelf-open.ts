// Books under an open licence for the translated books section (docs/PLAN-more-books.md, step 4): the English books of
// the Directory of Open Access Books under CC BY or CC BY-SA, from the public data set common-pile/doab, whose makers
// checked each licence twice (the directory's record, and the notice in the book). Their text is markdown made from
// the printed page; here it becomes the plain text that tools/shelf-many.ts cuts and packs like Project Gutenberg's.
//
//   node tools/shelf-open.ts text --work <dir> [--ids <file>]    → <dir>/txt-open/<n>.txt, <dir>/open-left.tsv
//   node tools/shelf-open.ts list --work <dir> --out <books.json> → the titled books whose text is there
//
// <dir>/open-works.json lists the books as the directory has them now, <dir>/raw/<n>/*.md holds their text in parts.
// Titles: data/translated/open.tsv (number in the directory, Arabic title, shelf, Arabic authors).
// The licence asks for the author, the source, the licence and what was changed: the first lines of every text say so.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { wc } from "./shelf-books.ts";
import { HEADING, VERSE } from "./shelf-wikisource.ts";
import type { Book } from "./shelf-many.ts";

export interface Open { n: number; id: string; title: string; alt?: string; a: string[]; e: string[]; y?: string; pub: string; lic: string; uri: string; c: number }

export const licence = (lic: string) => { const m = /licenses\/(by(?:-sa)?)\/([\d.]+)/.exec(lic); return m ? `CC ${m[1].toUpperCase()} ${m[2]}` : ""; };
const person = (n: string) => { const m = /^([^,]+), (.+)$/.exec(n.replace(/\s*\((?:Author|Editor|Translator)\)/gi, "").trim()); return (m ? `${m[2]} ${m[1]}` : n).replace(/\s+/g, " ").replace(/[ ,;]+$/, "").trim(); };
const full = (o: Open) => (o.alt && !o.title.includes(o.alt) ? `${o.title}: ${o.alt}` : o.title).replace(/\s+/g, " ").trim();
/** Who made the book, as the shelf shows it: its authors, or the editors of a book of many hands. */
export const makers = (o: Open) => { const l = (o.a.length ? o.a : o.e).map(person).filter(Boolean), s = l.slice(0, 4).join(", ") + (l.length > 4 ? " and others" : ""); return o.a.length ? s : s ? `${s} (ed${l.length > 1 ? "s" : ""}.)` : "Various"; };
export function notice(o: Open): string {
  const who = makers(o).replace(/ \(eds?\.\)$/, ""), by = o.a.length ? `by ${who}` : who === "Various" ? "by several authors" : `edited by ${who}`;
  return `This text is the book “${full(o)}”, ${by}${o.pub ? `, published by ${o.pub}` : ""}${o.y ? ` in ${o.y}` : ""}. It is free to read, copy and translate under the licence ${licence(o.lic)} (${/https:\S+/.exec(o.lic)![0]}). The original is at ${o.uri} on the publisher's terms. Here the pictures, notes, lists of references and indexes were left out, and the pages were joined into running text.`;
}

/* ---------------- formulas ---------------- */
const GREEK: Record<string, string> = { alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", vartheta: "θ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", upsilon: "υ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω", Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω" };
const SIGN: Record<string, string> = { times: "×", cdot: "·", pm: "±", mp: "∓", leq: "≤", le: "≤", leqslant: "≤", geq: "≥", ge: "≥", geqslant: "≥", neq: "≠", ne: "≠", approx: "≈", sim: "~", simeq: "≃", cong: "≅", equiv: "≡", propto: "∝", infty: "∞", partial: "∂", nabla: "∇", in: "∈", notin: "∉", subset: "⊂", subseteq: "⊆", supset: "⊃", cup: "∪", cap: "∩", emptyset: "∅", forall: "∀", exists: "∃", neg: "¬", land: "∧", wedge: "∧", lor: "∨", vee: "∨", to: "→", rightarrow: "→", longrightarrow: "→", mapsto: "↦", leftarrow: "←", leftrightarrow: "↔", Rightarrow: "⇒", Leftrightarrow: "⇔", iff: "⇔", implies: "⇒", sum: "∑", prod: "∏", int: "∫", oint: "∮", sqrt: "√", circ: "°", degree: "°", prime: "′", ldots: "…", dots: "…", cdots: "…", langle: "⟨", rangle: "⟩", ll: "≪", gg: "≫", ast: "*", star: "⋆", oplus: "⊕", otimes: "⊗", div: "÷", ell: "ℓ", hbar: "ħ", Re: "Re", Im: "Im", perp: "⊥", parallel: "∥", angle: "∠", uparrow: "↑", downarrow: "↓", setminus: "∖", backslash: "∖", mid: "|", vert: "|", Vert: "‖", quad: " ", qquad: " ", bullet: "•", checkmark: "✓", lbrace: "{", rbrace: "}", percent: "%", textdegree: "°" };
const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "−": "⁻", "–": "⁻", n: "ⁿ", i: "ⁱ" };
const SUB: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋" };
const raise = (s: string, by: Record<string, string>, mark: string) => { const t = s.trim(); return [...t].every((c) => by[c]) ? [...t].map((c) => by[c]).join("") : t.length === 1 && /\p{L}/u.test(t) && mark === "" ? t : mark + (t.length > 1 ? `(${t})` : t); };
/** A formula in letters and signs, or null when it has no such form (a matrix, a limit under a sum, cases). */
export function formula(x: string): string | null {
  let s = x.replace(/\\(?:tag|label)\{[^{}]*\}/g, "").replace(/\\\\(?=[a-zA-Z])/g, "\\").replace(/\\_/g, "_").replace(/\\\^/g, "^").replace(/\\(?:left|right|[bB]igg?[lr]?|displaystyle|textstyle|limits|nonumber|,|;|:|!|\s)/g, " ").replace(/\\([%&#$])/g, "$1");
  for (let i = 0; i < 8; i++) {
    const b = s;
    s = s.replace(/\\(?:mathrm|mathbf|mathit|mathsf|mathcal|mathbb|mathfrak|mathscr|boldsymbol|bm|text|textbf|textit|textrm|textsf|texttt|operatorname\*?|rm|bf|hat|bar|tilde|vec|dot|ddot|overline|underline|widehat|widetilde|boxed|emph)\s*\{([^{}]*)\}/g, "$1")
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, (_, a) => (wc(a) > 1 || a.length > 2 ? `√(${a})` : `√${a}`))
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, a, c) => { const p = (t: string) => (/[+\-−=\s]/.test(t.trim()) ? `(${t.trim()})` : t.trim()); return `${p(a)}/${p(c)}`; })
      .replace(/\s*\^\s*\{([^{}]*)\}/g, (_, a) => raise(a, SUP, "^")).replace(/\s*_\s*\{([^{}]*)\}/g, (_, a) => raise(a, SUB, ""))
      .replace(/(\^)\s*([\w+−*'])/g, (_, __, a) => raise(a, SUP, "^")).replace(/_\s*(\w)/g, (_, a) => raise(a, SUB, ""))
      .replace(/\\([A-Za-z]+)(?![A-Za-z])\s?/g, (m, w) => GREEK[w] ?? SIGN[w] ?? (/^(?:sin|cos|tan|cot|sec|log|ln|exp|max|min|lim|sup|inf|det|dim|arg|ker|deg|mod|Pr|sinh|cosh|tanh|arctan|arcsin|arccos)$/.test(w) ? w + " " : m));
    if (s === b) break;
  }
  if (/\\|[{}&]/.test(s.replace(/\\[{}]/g, "")) || /\^\(.{25,}|_/.test(s)) return null;
  return s.replace(/\\([{}])/g, "$1").replace(/\s+/g, " ").replace(/ ([,.;)])/g, "$1").trim();
}

/* ---------------- markdown to text ---------------- */
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", nbsp: " ", apos: "'", "#39": "'", "#x27": "'" };
/** A line's marks gone; `notes` false keeps raised numbers that are powers. */
export function plain(s: string): string {
  const signs: string[] = [], keep = (t: string) => { signs.push(t); return `\ue000${signs.length - 1}\ue001`; };
  s = s.replace(/\$\$([\s\S]*?)\$\$/g, (_, f) => { const t = formula(f); return ` ${keep(t ?? "[formula]")} `; })
    .replace(/(?<![\\$])\$(?!\s?\d[\d.,]*\s)([^$\n]{1,400}?)\$(?!\d)/g, (m, f) => { const t = formula(f); return t === null ? keep("[formula]") : keep(t); })
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\((?:[^()\s]|\([^()\s]*\))*\)/g, "$1")
    .replace(/<span[^>]*>\s*<\/span>/gi, "").replace(/<br\s*\/?>/gi, " ")
    // A raised number after a word, a stop or a quotation mark calls a note; after a digit or a single letter it is a power.
    .replace(/([\p{L}\p{P}\p{N}*])?<sup>\s*([^<]{0,60}?)\s*<\/sup>/giu, (_, b = "", a, at: number, all: string) => {
      const before = all.slice(Math.max(0, at - 2), at + b.length).replace(/\*/g, ""), t = a.replace(/[*\\]/g, "");
      if (/^[\d, –-]+$/.test(t)) return /\d$/.test(before) || /(?:^|[\s(=×*])\p{L}$/u.test(before) ? (/^[–-]?\d{1,2}$/.test(t) ? b + raise(t, SUP, "^") : b) : b;
      return /^[a-z*†‡§]$/i.test(t) && /\p{L}{2}$|[.,;:)”"]$/u.test(before) ? b : /^[–−+-]\d*$|^\d*[+−]$/.test(t) ? b + raise(t, SUP, "^") : b + t; })
    .replace(/<sub>\s*([^<]{0,60}?)\s*<\/sub>/gi, (_, a) => (/^[\d+-]{1,4}$/.test(a) ? raise(a, SUB, "") : a.replace(/\*/g, "")))
    .replace(/<\/?(?:sup|sub|span|div|p|i|b|em|strong|u|a|table|tbody|thead|tr|td|th|center|font|small)\b[^>]*>/gi, "")
    .replace(/&(#?\w{2,5});/g, (m, e) => ENT[e] ?? m)
    .replace(/\\([\\`*_{}\[\]()#+\-.!|<>~$&%])/g, (_, c) => (c === "*" || c === "_" ? keep(c === "_" ? "\u2017" : c) : c))
    .replace(/(\*{1,3})(?=\S)([^*\n]*?\S)\1/g, "$2").replace(/(\*{1,3})(?=\S)([^*\n]*?\S)\1/g, "$2").replace(/\*{2,}/g, "").replace(/(^|[\s(“"'—–-])\*(?=\p{L})/gu, "$1").replace(/(?<=[\p{L}\p{P}])\*(?=$|[\s.,;:)”"'—–-])/gu, "")
    .replace(/`+/g, "");
  // The number of a note that lost its raised type: «the Constitution,20 argued».
  s = s.replace(/(?<=\p{Ll}{4}[.,;:!?][”"’')]{0,2})\d{1,3}(?=\s|$)/gu, "");
  return s.replace(/\ue000(\d+)\ue001/g, (_, i) => signs[+i]).replace(/\u00ad/g, "").replace(/[ \t\u00a0]+/g, " ").replace(/ ([,.;:)])(?=\s|$)/g, "$1").trim();
}

const N = "(?:(?:chapter|part|section|appendix)?\\s*[\\divxlc]{0,6}(?:\\.\\d+)*[.:)]?\\s*)?";
/** Parts a reader of the translation does not need: they go with everything up to the next heading. */
const OFF = new RegExp(`^${N}(?:(?:list of |selected |cited |key |general |primary |secondary |additional |main |consulted |works? |online |web |internet |legal |archival |further |suggested |recommended |annotated )*(?:references?|bibliograph\\w*|literature|sources|works cited|readings?|resources|websites)(?: cited| list| and (?:notes|further reading|links|bibliography|references))?|literature cited|reference list|notes?|end ?notes?|foot ?notes?|(?:\\w+ )?index(?: of .{0,40})?|contents|table of contents|(?:brief |full |detailed )contents|acknowledge?ments?|author(?:s|['’]s)?(?:['’])? (?:details|contributions?|information|biograph\\w+|note|affiliations?)|(?:about|notes on) (?:the |this )?(?:authors?|editors?|contributors?|publisher|book|series|press|team|translators?|cover)(?: .{0,30})?|(?:list of )?(?:contributors|abbreviations|acronyms|figures|tables|illustrations|maps|plates|boxes|images|photographs|symbols|credits)(?: and .{0,30})?|conflicts? of interests?|(?:declaration|statement)s? of .{0,30}|funding(?: .{0,20})?|data availability.{0,20}|ethic\\w* (?:statement|approval).{0,30}|competing interests?|disclosures?|copyright.{0,40}|open access|credits?|image credits|imprint|impressum|colophon|keywords?|supplementary materials?|institutional review.{0,30}|informed consent.{0,20}|orcid.{0,10}|affiliations?|correspondence|editorial board|also (?:by|in this series|available).{0,60}|other (?:titles|books|volumes).{0,60}|you may also be interested.{0,30}|this book need not end here.{0,10}|share|donate|customi[sz]e|praise for.{0,60}|series editors?|translated by.{0,40}|editors?|authors?)\\W*$`, "i");
const CHAPTER = /^(?:chapter|part|lecture|lesson|unit|module|book|act|appendix|essay)\s+(?:[\divxlc]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b|^(?:general )?(?:introduction|conclusions?|preface|foreword|prologue|epilogue|afterword|postscript|coda)\b.{0,90}$|^\d{1,2}\.?\s+(?!\d)\p{L}/iu;
const ENDS = /^(?:general )?(?:introduction|conclusions?|preface|foreword|prologue|epilogue|afterword|postscript|coda)\b|^\d+\.?\s+(?:introduction|conclusions?|discussion|results|methods?|summary)\b/i;
/** A sentence about the licence or the making of the book, which the first lines of our text already tell. */
const LEGAL = /creative commons|creativecommons|no part of this (?:publication|book|work)|published in the (?:united|uk|usa)|moral rights of|all rights reserved|©|\(c\) (?:the |19|20)|\bISBN\b|\bISSN\b|british library|library of congress|cataloguing.in.publication|deutsche nationalbibliothek|third.party material|statutory regulation|this (?:book|work|chapter|publication|article|title) is (?:licen[sc]ed|distributed|published|made available|an open access|open access|available)|printed (?:in|on|and bound)|first published (?:in|by)?|typeset (?:in|by)|peer.review(?:ed)? (?:process|policy)|open access (?:book|publication|chapter) |published (?:online )?(?:by|under)|knowledge unlatched|every effort has been made|permission (?:to reproduce|of the publisher|for commercial)|registered trademark|cover (?:image|design|photo)|the publisher(?:,| and| has| remains| nor)|open book publi|printed and digital editions|available to read for free|\bdoi\.org\/|\bdoi:/i;
const REF = /\(\d{4}[a-z]?\)|\b(?:19|20)\d\d[a-z]?[.,;)]|https?:\/\/|\bdoi\b|\bpp?\.\s*\d|\b\d+\s*\(\d+\)\s*[:,]|\bEds?\.|\bet al\b|\bUniversity Press\b|\bvol\.\s*\d/i;
/** An entry of a list of works: names and initials first, then the year, pages, an address. */
const entry = (t: string) => wc(t) <= 90 && REF.test(t) && (/^(?:[-•*]\s*)?(?:\[?\d{1,4}[\].)]\s+)?(?:(?:van|von|de|del|di|al|el|da|dos|le|la|den|der|ten)[- ])*[\p{Lu}‘“"][\p{L}’'.-]*(?:[- ]\p{Lu}[\p{L}’'.-]*){0,3},?\s+(?:\p{Lu}\.|\p{Lu}\p{L}+[ ,.(])/u.test(t) || /^(?:[-•*]\s*)?(?:\[\d{1,4}\]|———|—)/.test(t));

/** A note that only names a work, between two paragraphs. */
const cites = (t: string) => wc(t) <= 60 && (/^\W*(?:\d{1,3}\W+)?(?:ibid|see(?: also| for| e\.g)?|cf|op\. cit|quoted in|cited in)\b/i.test(t) && REF.test(t) || /(?:\bpp?\.\s*[\d–, -]+|https?:\/\/\S+|\((?:[^()]*,? )?(?:19|20)\d\d\))[).,;\s]*$/i.test(t) && /^\W*(?:\d{1,3}\W+)?\p{Lu}/u.test(t) && /,/.test(t) && !/\b(?:is|are|was|were|has|have|had|can|will|may)\b/.test(t));
interface Bit { t: string; h: number; v?: boolean }
export function convert(raw: string, o?: Open): { text: string; heads: number; maths: number; refs: number } {
  const s = raw.replace(/\r/g, "").replace(/(?<=\p{L})\ufffd (?=\p{Ll}|-)/gu, "ti").replace(/<!--[\s\S]*?-->/g, "").replace(/\$\$([\s\S]*?)\$\$/g, (m) => m.replace(/\n+/g, " "));
  let bits: Bit[] = [];
  for (const block of s.split(/\n\s*\n/)) {
    const lines = block.split("\n").filter((l) => l.trim()); if (!lines.length) continue;
    // A note at the foot of the page opens with its raised number.
    if (/^\s*(?:[*_]{0,2})<sup>\s*[*\d†‡]{1,4}\s*<\/sup>/.test(block) && wc(block) <= 220) continue;
    if (lines.length > 1 && lines.filter((l) => /^\s*\|/.test(l)).length >= lines.length * 0.7) {
      const rows = lines.filter((l) => !/^\s*\|?[\s:|-]+\|?\s*$/.test(l)).map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map(plain).filter(Boolean).join(" | ")).filter((l) => /[\p{L}\p{N}]/u.test(l));
      if (rows.length && rows.length <= 60) bits.push({ t: rows.map((r) => VERSE + r.slice(0, 600)).join("\n"), h: 0, v: true });
      continue;
    }
    let cur: string[] = []; const flush = () => { if (cur.length) { const t = plain(cur.join(" ")); if (/[\p{L}\p{N}]/u.test(t)) bits.push({ t, h: 0 }); cur = []; } };
    for (const l of lines) {
      const h = /^\s{0,3}(#{1,6})\s+(.*)$/.exec(l);
      if (h) { flush(); const t = plain(h[2].replace(/#+\s*$/, "")); if (/[\p{L}\p{N}]/u.test(t)) bits.push({ t, h: wc(t) > 30 ? 0 : h[1].length }); }
      else if (/^\s*(?:[-*+•]|\d{1,3}[.)])\s+/.test(l)) { flush(); cur = [l.replace(/^\s*[-*+]\s+/, "• ")]; }
      else cur.push(l.replace(/^\s*>+\s?/, ""));
    }
    flush();
  }
  // The running line at the head or foot of the pages comes back with every page.
  const same = (t: string) => t.toLowerCase().replace(/[\d\W_]+/gu, " ").trim(), seen = new Map<string, number>();
  for (const b of bits) if (b.t.length <= 160 && !b.v) seen.set(same(b.t), (seen.get(same(b.t)) ?? 0) + 1);
  const had = new Set<string>(), words = bits.reduce((a, b) => a + wc(b.t), 0), often = Math.max(4, words / 40000);
  bits = bits.filter((b) => {
    if (/^(?:\W*(?:page )?[\divxlc]{1,6}\W*)$/i.test(b.t) && !b.v) return false;
    if (b.t.length <= 160 && !b.v && !OFF.test(b.t) && !CHAPTER.test(b.t)) { const k = same(b.t); if (k.length > 2 && seen.get(k)! >= often) { if (had.has(k)) return false; had.add(k); } }
    if (!b.v && wc(b.t) <= 14 && /\bwww\.|https?:/.test(b.t)) return false;
    return !/^\W*(?:DOI|https?):?\s*\S*\W*$/i.test(b.t) && !(b.h && /\bDOI:/.test(b.t));
  });
  // Front matter, lists of works, indexes.
  const out: Bit[] = []; let off = false, refs = 0, at = 0;
  for (let i = 0; i < bits.length; i++) {
    const b = bits[i]; at += wc(b.t);
    if (b.h || (wc(b.t) <= 5 && OFF.test(b.t))) {
      if (OFF.test(b.t)) { off = true; continue; }
      // Single letters head the parts of an index; a heading inside a list of works is followed by more of it.
      if (off && (b.t.length <= 3 || bits.slice(i + 1, i + 6).filter((x) => entry(x.t) || /,\s*\d+(?:[–,-]\s*\d+)*$/.test(x.t)).length >= 3)) continue;
      off = false;
    }
    if (off) { if (entry(b.t)) refs++; else if (wc(b.t) >= 60 && !REF.test(b.t) && bits.slice(i + 1, i + 6).filter((x) => !x.h && wc(x.t) >= 60 && !REF.test(x.t)).length >= 3) { off = false; out.push(b); } continue; }
    if (!b.h && !b.v && cites(b.t)) { refs++; continue; }
    if (!b.h && entry(b.t) && (refs = refs + 1, [bits[i - 1], bits[i - 2], bits[i + 1], bits[i + 2]].filter((x) => x && !x.h && entry(x.t)).length >= 2)) continue;
    if (!b.h && LEGAL.test(b.t) && (wc(b.t) < 45 || at < words * 0.03 || /creative commons|third.party material|statutory regulation/i.test(b.t)) && wc(b.t) < 400) continue;
    out.push(b);
  }
  // A paragraph the end of a page cut in two.
  const run: Bit[] = [];
  for (const b of out) {
    const p = run.at(-1);
    if (p && !p.h && !b.h && !p.v && !b.v && /[\p{L},;–-]$/u.test(p.t) && /^\p{Ll}/u.test(b.t)) { p.t = /\p{L}-$/u.test(p.t) ? p.t.slice(0, -1) + b.t : p.t + " " + b.t; continue; }
    run.push({ ...b });
  }
  // Two headings in a row, «Chapter 4» and its name, are one.
  for (let i = run.length - 2; i >= 0; i--) if (run[i].h && run[i + 1].h && /^(?:chapter|part|appendix|lecture)?\s*[\divxlc]{1,6}[.:]?$/i.test(run[i].t) && !OFF.test(run[i + 1].t)) { run[i] = { t: run[i].t.replace(/[.:]$/, "") + (/^\w+ /.test(run[i].t) ? ": " : " ") + run[i + 1].t, h: 1 }; run.splice(i + 1, 1); }
  for (let i = run.length - 1; i >= 0; i--) if (run[i].h && (i === run.length - 1 || run[i + 1].h && run[i + 1].h < run[i].h && false)) run.splice(i, 1);
  // The title page before the first running text, and an index at the end that no heading names.
  const prose = (b?: Bit) => !!b && !b.h && !b.v && wc(b.t) >= 25 && !/\d$/.test(b.t);
  let a = run.findIndex((b, i) => prose(b) && run.slice(i + 1, i + 8).filter(prose).length >= 3);
  if (a > 0 && a < run.length * 0.2) { let k = a; while (k > 0 && a - k < 3 && run[k - 1].h) k--; run.splice(0, k); }
  const listed = (b: Bit) => !b.h && (b.t.match(/(?<![\p{L}\d.])\d{1,4}(?![\p{L}\d])/gu) ?? []).length >= Math.max(4, wc(b.t) * 0.22) || !b.h && wc(b.t) <= 40 && /(?:^|[\s,–-])\d{1,4}(?:n\d*)?[.;]?$/.test(b.t) && !/[.!?] \p{Lu}/u.test(b.t);
  let z = run.length, hits = 0;
  for (let i = run.length - 1, n = 1; i > run.length * 0.4; i--, n++) { if (listed(run[i])) hits++; if (hits < n * 0.5 && n > 12) break; if (listed(run[i]) && hits >= 8 && hits >= n * 0.55) z = i; }
  run.length = z;
  // Chapters: the headings that say so; in a book that does not, its highest ones. Never closer than a page or two.
  const total = run.reduce((a, b) => a + wc(b.t), 0), say = new Set(run.filter((b) => b.h && CHAPTER.test(b.t) && !ENDS.test(b.t)).map((b) => b.t)).size >= 4, top = Math.min(...run.filter((b) => b.h).map((b) => b.h), 9);
  let gap = 1e9, past = 0; const text: string[] = [];
  for (const b of run) {
    if (b.h) {
      if (ENDS.test(b.t) && !/^\d/.test(b.t)) b.t = b.t.replace(/\s\d{1,3}$/, "");
      const ch = say && CHAPTER.test(b.t), end = !say && ENDS.test(b.t), first = end ? past < total * 0.08 || past > total * 0.9 : ch ? gap >= Math.min(700, total / 60) : say ? b.h === top && gap >= Math.max(5000, total / 40) : b.h <= top + 1 && gap >= Math.max(1500, total / 60);
      if (first) gap = 0;
      text.push((first ? "\n\n\n\n\n" : "\n\n") + HEADING + b.t);
    } else { const w = wc(b.t); gap += w; past += w; text.push("\n\n" + b.t); }
  }
  const body = text.join("").replace(/\u2017/g, "-"), chars = body.length || 1;
  // The marks tools/shelf-books.ts reads a text between.
  return { text: "*** START OF THE PROJECT GUTENBERG EBOOK ***\n\n\n\n\n" + (o ? HEADING + "About this text\n\n" + notice(o) : "") + body + "\n\n*** END OF THE PROJECT GUTENBERG EBOOK ***\n", heads: run.filter((b) => b.h).length, maths: (body.match(/\[formula\]/g) ?? []).length * 400 / chars, refs };
}

/** Why a converted book is left out, if it is. */
export function unfit(text: string, maths: number): string | null {
  const w = wc(text); if (w < 8000) return `short (${w} words)`;
  const en = (text.match(/\b(?:the|of|and|to|in|is|that|for|as|with)\b/gi) ?? []).length / w; if (en < 0.14) return `not English running text (${(en * 100) | 0} %)`;
  // A book of equations whose signs the page reader lost: they are called by number and are not there.
  if ((text.match(/\(\d{1,2}\.\d{1,3}[a-z]?\)/g) ?? []).length > w * 0.004) return "equations that did not come through";
  if (maths > 0.12) return "formulas that have no plain form"; if ((text.match(/\ufffd/g) ?? []).length > w / 300) return "letters lost";
  return null;
}

const dirs = (work: string, n: number) => readdirSync(join(work, "raw", String(n))).sort().map((f) => readFileSync(join(work, "raw", String(n), f), "utf8")).join("\n\n");
export function list(work: string, tsv = "data/translated/open.tsv"): Book[] {
  const all = JSON.parse(readFileSync(join(work, "open-works.json"), "utf8")) as Open[], by = new Map(all.map((o) => [o.n, o])), out: Book[] = [];
  // A record number five records share (…/49609.2 and others read as 2) names no one book.
  const many = new Set(all.map((o) => o.n).filter((n, i, ns) => ns.indexOf(n) !== i));
  for (const l of readFileSync(tsv, "utf8").split(/\r?\n/)) {
    if (!l) continue; const [n, ar, subject, who] = l.split("\t"), o = by.get(+n);
    if (!o || many.has(o.n) || !existsSync(join(work, "txt-open", n + ".txt"))) continue;
    out.push({ n: o.n, title: full(o).slice(0, 300), author: makers(o).slice(0, 200), lang: "en", subject, ar: [ar, who], pop: 0, year: o.y ? +o.y : undefined, file: `txt-open/${n}.txt`,
      src: { prefix: "doab", name: `${o.pub ? o.pub + ", " : ""}${licence(o.lic)}`, url: o.uri } } as Book);
  }
  return out;
}

if (import.meta.main && isMainThread) {
  const [cmd, ...args] = process.argv.slice(2), arg = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; }, work = arg("--work")!;
  if (cmd === "text") {
    mkdirSync(join(work, "txt-open"), { recursive: true });
    const want = arg("--ids") ? new Set(readFileSync(arg("--ids")!, "utf8").split(/\s+/)) : null;
    const todo = (JSON.parse(readFileSync(join(work, "open-works.json"), "utf8")) as Open[]).filter((o) => (!want || want.has(String(o.n))) && existsSync(join(work, "raw", String(o.n)))), left: string[] = []; let at = 0, made = 0;
    await Promise.all(Array.from({ length: Math.max(2, Math.min(8, availableParallelism() - 4)) }, () => new Promise<void>((ok, fail) => {
      const w = new Worker(new URL(import.meta.url), { workerData: { open: work } }), next = () => { if (at >= todo.length) { w.terminate().then(() => ok()); return; } w.postMessage(todo[at++]); };
      w.on("message", (m: string) => { if (m) left.push(m); else made++; next(); }); w.on("error", fail); next();
    })));
    writeFileSync(join(work, "open-left.tsv"), left.sort((a, b) => parseInt(a) - parseInt(b)).join("\n") + "\n");
    console.log(made, "texts,", left.length, "left out");
  } else if (cmd === "list") { const l = list(work); writeFileSync(arg("--out")!, JSON.stringify({ books: l })); console.log(l.length, "books"); }
  else console.error("text | list: see the top of tools/shelf-open.ts");
} else if (!isMainThread && workerData?.open) {
  parentPort!.on("message", (o: Open) => {
    try {
      const c = convert(dirs(workerData.open, o.n), o), no = unfit(c.text, c.maths);
      if (!no) writeFileSync(join(workerData.open, "txt-open", o.n + ".txt"), c.text);
      parentPort!.postMessage(no ? `${o.n}\t${o.title}\t${no}` : "");
    } catch (e) { parentPort!.postMessage(`${o.n}\t${o.title}\t${(e as Error).message}`); }
  });
}
