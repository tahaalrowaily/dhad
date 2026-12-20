// A part of an old book, from its digital file (OpenITI mARkdown) to headings, paragraphs and verses.
// The file's own marks are read as what they mean; the letters are never touched. Offsets are into the exact file.
import { esc, num } from "./kit.js";

const TOK = /(^|\n)#{1,3} \|+([^\n]*)|(^|\n)### \|*([^\n]*)|(^|\n)# |\n~~|\n+|%~%|PageV(\d+)P(\d+)|\bms\d+\b|#META#[^\n]*|@QB@|@QE@|@\d+@|\\(?:\s|~~|ms\d+|PageV\d+P\d+)*\d+(?:\s|~~|ms\d+|PageV\d+P\d+)*\\|(?<=\s|~~)\*(?=\s)/g;
const PLAIN = /PageV\d+P\d+|\bms\d+\b|%~%|~~|@QB@|@QE@|[#%|]/g;
const PG = /<span class="pg"[^>]*><span class="vh">[^<]*<\/span>[^<]*<\/span>/g;
const words = (h) => h.replace(PG, " ").replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;
const brackets = (h) => h.replace(/﴿\s*([^﴾<]+?)\s*﴾/g, '<q class="qa">﴿$1﴾</q>');

/** spans: [{ s, e, open, close }], drawn over the text where they fall; the first that covers a letter wins. */
export function blocks(src, spans = []) {
  const S = spans.filter((x) => x.e > x.s).sort((a, b) => a.s - b.s), cuts = [...new Set(S.flatMap((x) => [x.s, x.e]))].sort((a, b) => a - b), B = [];
  let cur = null, on = null, ci = 0;
  const start = (at) => { cur = { t: "p", s: at, e: at, halves: [""] }; };
  const add = (h) => { cur.halves[cur.halves.length - 1] += h; };
  const shut = () => { if (on) { add(on.close); on = null; } };
  const end = (at) => {
    if (!cur) return;
    shut(); cur.e = at;
    const H = cur.halves.map((h) => h.trim());
    if (H.length === 2 && H.map(words).every((x) => x >= 2 && x <= 13)) { cur.t = "v"; cur.h = H; } else cur.html = H.filter(Boolean).join(" … ");
    if (cur.t === "v" || cur.html) B.push(cur);
    cur = null;
  };
  const text = (a, b) => {
    if (a >= b || (!cur && !src.slice(a, b).trim())) return;
    if (!cur) start(a);
    while (ci < cuts.length && cuts[ci] <= a) ci++;
    let x = a, i = ci;
    while (x < b) {
      const y = i < cuts.length && cuts[i] < b ? cuts[i++] : b, over = S.find((r) => r.s <= x && r.e >= y) ?? null;
      if (over !== on) { shut(); if (over) { add(over.open); on = over; } }
      add(num(esc(src.slice(x, y))).replace(/\{/g, "﴿").replace(/\}/g, "﴾"));
      x = y;
    }
  };
  let i = 0, m;
  TOK.lastIndex = 0;
  while ((m = TOK.exec(src))) {
    text(i, m.index);
    i = m.index + m[0].length;
    const k = m[0], head = m[2] ?? m[4];
    if (head !== undefined) {
      end(m.index);
      const h = head.replace(/@QB@\s*/g, "﴿").replace(/\s*@QE@/g, "﴾").replace(PLAIN, " ").replace(/\s+/g, " ").trim();
      if (h) B.push({ t: "h", s: m.index, e: i, html: num(esc(h)), text: h });
    } else if (/# $/.test(k)) end(m.index);
    else if (k === "\n~~") { if (cur) add(" "); }
    else if (/^\n+$/.test(k)) end(m.index);
    else if (k === "@QB@") { if (!cur) start(m.index); add("﴿"); }
    else if (k === "@QE@") { if (cur) add("﴾"); }
    else if (k === "%~%") { if (!cur) start(m.index); shut(); cur.halves.push(""); }
    else if (m[6] && +m[7]) {
      const p = `<span class="pg" title="نهاية الصفحة ${num(+m[7])}${+m[6] > 1 ? " من الجزء " + num(+m[6]) : ""} في الطبعة"><span class="vh"> نهاية الصفحة </span>${num(+m[7])}</span>`;
      if (cur) add(p); else if (B.at(-1)?.t === "p") B.at(-1).html += " " + p;
    }
  }
  text(i, src.length);
  end(src.length);
  // Verses that follow one another are one group; numbers are given to what a reader can point at.
  const out = [];
  let n = 0;
  for (const b of B) {
    if (b.t === "v") { const g = out.at(-1); if (g?.t === "vs") { g.L.push(b); g.e = b.e; } else out.push({ t: "vs", s: b.s, e: b.e, n: ++n, L: [b] }); }
    else out.push(b.t === "h" ? b : { ...b, html: brackets(b.html), n: ++n });
  }
  return out;
}
export const plain = (src, a, b) => src.slice(a, b).replace(/@QB@\s*/g, "﴿").replace(/\s*@QE@/g, "﴾").replace(/%~%/g, "…").replace(PLAIN, " ").replace(/\s+/g, " ").trim();
