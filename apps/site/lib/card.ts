// Link-preview cards (1200×630), drawn as SVG and turned into PNG by resvg at the edge (functions/card).
// WhatsApp, X, Telegram and the rest show this picture when someone shares a page. It looks like the page itself: the
// colour and the letter of the door the page stands behind, or the book's own cover on that colour.
import { art } from "../src/art.js";
import { LETTERS } from "../src/letters.js";

export const W = 1200, H = 630;
/** ground, ink, the letter, what is said quietly. The doors' colours are those of styles/base.css. */
type Look = { bg: string; ink: string; l: string; mute: string };
const LOOK: Record<string, Look> = {
  quran: { bg: "#1c2e73", ink: "#ffffff", l: "#f3cf6d", mute: "#d3d8ee" }, hadith: { bg: "#115a4b", ink: "#ffffff", l: "#a5dcc3", mute: "#cfe6de" }, poetry: { bg: "#8a1d40", ink: "#ffffff", l: "#f7b2a6", mute: "#f3d3dc" },
  books: { bg: "#f1b52c", ink: "#15171b", l: "#15171b", mute: "#3d2f0c" }, lang: { bg: "#0c7185", ink: "#ffffff", l: "#c0ebe7", mute: "#d2ecf0" }, people: { bg: "#dccfbb", ink: "#15171b", l: "#3a2c1f", mute: "#4b4033" },
};
const NIGHT: Look = { bg: "#15171b", ink: "#ffffff", l: "#ff6a49", mute: "#c5c8cf" }, PAPER: Look = { bg: "#f3f3ef", ink: "#15171b", l: "#d6361b", mute: "#575b62" };
const HEAD = "Markazi Text", UI = "IBM Plex Sans Arabic Medium", VERSE = "Amiri", M = 72, R = W - M;
const AR = "٠١٢٣٤٥٦٧٨٩";
export const ar = (n: number | string) => String(n).replace(/\d/g, (d) => AR[+d]);
const esc = (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Arabic order for the whole line: without it a closing «؟» or «»» lands on the wrong side. */
const rtl = (s: string) => (/[\u0600-\u06ff]/.test(s) ? "\u202b" + s + "\u202c" : s);

type Font = { family: string; weight?: number };
const BOLD: Font = { family: HEAD, weight: 700 }, MED: Font = { family: UI, weight: 500 }, TEXT: Font = { family: VERSE };
/** How wide a line is at size 100. The caller measures with the drawing engine itself. */
export type Measure = (svg: string) => number;
const tag = (s: string, f: Font, size: number, x: number, y: number, fill: string, anchor = "end") =>
  `<text x="${x}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-family="${f.family}"${f.weight ? ` font-weight="${f.weight}"` : ""} font-size="${size}" fill="${fill}">${esc(rtl(s))}</text>`;
const doc = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${inner}</svg>`;
const wide = (m: Measure, s: string, f: Font) => m(doc(tag(s, f, 100, 0, 200, "#000", "start"))) / 100;

/** The words in as few lines as fit the width, each about as long as the others, at the largest size that fits the height. */
export function wrap(m: Measure, s: string, f: Font, width: number, height: number, max: number, min: number, lead: number) {
  const words = s.trim().split(/\s+/), space = 0.28, w = words.map((x) => wide(m, x, f));
  const lay = (size: number) => {
    const L: string[][] = [[]]; let at = 0;
    words.forEach((x, i) => { const n = w[i] * size, gap = at ? space * size : 0; if (at && at + gap + n > width) { L.push([x]); at = n; } else { L.at(-1)!.push(x); at += gap + n; } });
    return L;
  };
  let size = max, L = lay(size);
  const bad = () => L.length * size * lead > height || w.some((n) => n * size > width);
  while (size > min && bad()) L = lay((size -= 2));
  // A lone short word on the last line takes one from the line above.
  if (L.length > 1 && L.at(-1)!.length === 1 && L.at(-2)!.length > 2) L.at(-1)!.unshift(L.at(-2)!.pop()!);
  const most = Math.max(1, Math.floor(height / (size * lead))); let lines = L.map((x) => x.join(" "));
  if (lines.length > most) { lines = lines.slice(0, most); lines[most - 1] += "…"; }
  return { lines, size, high: lines.length * size * lead };
}

/** A drawn letter, its box's top at y and its left side at x, `high` tall. */
const glyph = (k: string, x: number, y: number, high: number, fill: string, dot = fill) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(high / 1000).toFixed(4)})">${(LETTERS as any)[k].d.map((d: string, i: number) => `<path d="${d}" fill="${i ? dot : fill}"/>`).join("")}</g>`;
const letterWide = (k: string, high: number) => ((LETTERS as any)[k].w * high) / 1000;
/** The site's dot (styles/base.css .dt), `s` wide, its middle at x, y. */
const dot = (x: number, y: number, s: number, fill: string) => `<path d="M${x - s * 0.04} ${y - s / 2}L${x + s / 2} ${y - s * 0.09}L${x + s * 0.06} ${y + s / 2}L${x - s / 2} ${y + s * 0.07}Z" fill="${fill}"/>`;
/** The name at the top right and the address at the foot, on every card. */
const frame = (look: Look, inner: string, name = 104) => doc(`<rect width="${W}" height="${H}" fill="${look.bg}"/>${inner}` +
  glyph("name", R - letterWide("name", name), 38, name, look.ink, look.l === look.ink ? look.ink : look.l) + tag("dhadproject.org", MED, 25, R, H - 46, look.mute));

/** What the card's fonts can write: Arabic and Latin letters. A Russian or Japanese title would come out as empty boxes. */
const CAN = /^[\s!-~\u00a0-\u017e\u0192\u01a0\u01a1\u01af\u01b0\u0218-\u021b\u02bb-\u02bf\u0300-\u0338\u0600-\u06ff\u0750-\u077f\u1e00-\u1ef9\u200b-\u200f\u2010-\u2026\u2030-\u203a\ufb50-\ufdff\ufe70-\ufefc]*$/;
export const canWrite = (s: string) => CAN.test(s);
const only = (s: string) => [...s].filter((c) => CAN.test(c)).join("").trim();
/** A drawn cover has room for a short name: the part before the first pause, or none. */
const short = (s: string) => { const x = s.length > 60 ? s.split(/\s*[:;؛،,([]/)[0].trim() : s; return x.length <= 70 && canWrite(x) ? x : ""; };
/** What a page says about itself for its card: the kind of text, the title (alt: what to say when its letters cannot be written), the line under it, and its book's cover. */
/** d: the door the page stands behind (src/doors.js). */
export interface PageCard { d?: string; k?: string; t: string; alt?: string; b?: string; pic?: string; art?: [string, string, string?] }

/** shot: the cover as a data address with its size. */
export function pageSvg(m: Measure, page: PageCard, shot?: { src: string; w: number; h: number } | null): string {
  const p = { ...page, t: canWrite(page.t) ? page.t : page.alt ?? (only(page.t) || "ضاد"), b: page.b && (canWrite(page.b) ? page.b : page.alt ? "" : only(page.b)) };
  const look = LOOK[p.d ?? ""] ?? NIGHT; let left = M, cover = "";
  if (shot || p.art) {
    const h = 486, w = shot ? Math.min(400, (h * shot.w) / shot.h) : 330, hh = shot ? (w * shot.h) / shot.w : h, y = (H - hh) / 2;
    // The book's shadow, then the book.
    cover = `<rect x="${M + 10}" y="${y + 12}" width="${w}" height="${hh}" rx="6" fill="#000000" fill-opacity=".22"/>`;
    if (shot) cover += `<image x="${M}" y="${y}" width="${w}" height="${hh}" xlink:href="${shot.src}"/>`;
    else {
      const a = art(p.art![0], p.art![1]), name = wrap(m, short(p.art![2] ?? p.t), BOLD, w * 0.82, (a.box[1] / 147) * hh * 0.84, 56, 17, 1.2), top = y + (a.box[0] / 147) * hh + ((a.box[1] / 147) * hh - name.high) / 2;
      cover += a.svg.replace("<svg ", `<svg x="${M}" y="${y}" width="${w}" height="${hh}" `).replace(/ aria-hidden="true"/, "").replace(/^(<svg[^>]*>)/, `$1<rect width="100" height="147" fill="${a.bg}"/>`) +
        name.lines.map((l, i) => tag(l, BOLD, name.size, M + w / 2, top + name.size * (0.88 + i * 1.2), a.ink, "middle")).join("");
    }
    left = M + w + 64;
  } else if (LOOK[p.d ?? ""]) { // the door's letter, larger than the card, as its page has it
    const high = 620, w = letterWide(p.d!, high); cover = glyph(p.d!, -26, 78, high, look.l); left = w + 20;
  } else { cover = dot(96, 470, 430, look.l); left = 380; }
  const width = R - left, by = p.b ? wrap(m, p.b, MED, width, 96, 34, 21, 1.5) : null, kind = p.k ? 50 : 0, big = shot || p.art ? 92 : 124;
  const t = wrap(m, p.t, BOLD, width, 366 - kind - (by ? by.high + 14 : 0), big, 26, 1.16);
  let y = 164 + (366 - kind - t.high - (by ? by.high + 14 : 0)) / 2, s = "";
  if (p.k) { s += tag(p.k, MED, 29, R, y + 30, look.mute); y += kind; }
  for (const l of t.lines) { s += tag(l, BOLD, t.size, R, y + t.size * 0.86, look.ink); y += t.size * 1.16; }
  if (by) { y += 14; for (const l of by.lines) { s += tag(l, MED, by.size, R, y + by.size * 1.05, look.mute); y += by.size * 1.5; } }
  return frame(look, cover + s);
}

/** The site's own card: what it is, beside its six doors. */
export function siteSvg(m: Measure): string {
  const D = ["quran", "hadith", "poetry", "books", "lang", "people"], w = 196, h = 154, gap = 12;
  const doors = D.map((k, i) => { const x = M + (1 - (i % 2)) * (w + gap), y = 72 + Math.floor(i / 2) * (h + gap), L = LOOK[k]; return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" rx="14" fill="${L.bg}"/>${glyph(k, (w - letterWide(k, 128)) / 2, 14, 128, L.l)}</svg>`; }).join("");
  const width = R - (M + 2 * w + gap + 56), head = wrap(m, "لخدمة اللغة العربية وتراثها", BOLD, width, 200, 98, 60, 1.02), say = ["نحفظ لغة الضاد، ونتحقق من كل", "بيت، آية، حديث، كلمة، اقتباس"], size = Math.min(34, ...say.map((x) => width / wide(m, x, MED)));
  let y = 226, s = tag("مشروع مفتوح المصدر", MED, 30, R, 206, PAPER.mute); for (const l of head.lines) { s += tag(l, BOLD, head.size, R, y + head.size * 0.78, PAPER.ink); y += head.size * 1.02; }
  y += 48; for (const l of say) { s += tag(l, MED, size, R, y, PAPER.ink); y += size * 1.5; }
  return frame(PAPER, doors + s, 116);
}

const abyat = (n: number) => n === 1 ? "بيت واحد" : n === 2 ? "بيتان" : n % 100 >= 3 && n % 100 <= 10 ? `${ar(n)} أبيات` : `${ar(n)} بيتاً`;
export interface PoemCard { sadr: string; ajuz: string; poet?: string; meter?: string; verses: number; checked: boolean }

/** The opening verse as a diwan prints it, the first half to the right and the second to the left; under it whose it is, and that two AIs read it alike where they did. */
export function poemSvg(m: Measure, p: PoemCard): string {
  const look = LOOK.poetry, width = W - 2 * M - 40, size = Math.min(88, ...[p.sadr, p.ajuz].map((x) => width / wide(m, x || " ", TEXT)));
  const who = [p.poet, p.meter ? `${p.meter.startsWith("ال") ? "" : "بحر "}${p.meter}` : "", abyat(p.verses)].filter(Boolean).join("، "), by = wrap(m, who, MED, p.checked ? 620 : W - 2 * M, 60, 34, 22, 1.5);
  const said = "اتفق عليه ذكاءان", sw = wide(m, said, MED) * 26, x = M + sw + 26, seal = p.checked ? tag(said, MED, 26, M, 520, look.ink, "start") + dot(x, 511, 20, look.l) + dot(x + 24, 511, 20, look.l) : "";
  return frame(look, tag(p.sadr, TEXT, size, R, 284, look.ink) + tag(p.ajuz, TEXT, size, M, 284 + Math.max(112, size * 1.5), look.ink, "start") + tag(by.lines[0], MED, by.size, R, 522, look.mute) + seal, 84);
}

/** What the card says about a poem, from GET /api/poem/<id>. */
export function poemFacts(d: any): PoemCard | null {
  const l = d?.lines?.[0];
  if (!l) return null;
  const vowelled = !!l.sadr_v;
  return { sadr: vowelled ? l.sadr_v : l.sadr, ajuz: vowelled ? l.ajuz_v : l.ajuz, poet: d.poem?.poet, meter: d.meter_ar ?? undefined, verses: d.lines.length, checked: d.status === "done" };
}

/** The card a page asked for, from its own head; null when it has none. */
export function cardOf(html: string): PageCard | null {
  const m = /<meta name="dhad-card" content="([^"]*)">/.exec(html); if (!m) return null;
  try { return JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")); } catch { return null; }
}
