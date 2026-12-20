// Link-preview cards (1200×630), drawn as SVG and turned into PNG by resvg at the edge (functions/card).
// WhatsApp, X, Telegram and the rest show this picture when someone shares a page. The look is the site's own:
// paper, heavy black type, and one yellow highlighter.
import { art } from "../src/art.js";

export const W = 1200, H = 630;
const C = { paper: "#f6efdd", ink: "#221d14", mute: "#5f553d", line: "#dfd4b8", mark: "#f7cf3a", on: "#111111" };
const ALEX = "Alexandria", NASKH = "Noto Naskh Arabic", KUFI = "Reem Kufi", M = 72, R = W - M;
const AR = "٠١٢٣٤٥٦٧٨٩";
export const ar = (n: number | string) => String(n).replace(/\d/g, (d) => AR[+d]);
const esc = (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Arabic order for the whole line: without it a closing «؟» or «»» lands on the wrong side. */
const rtl = (s: string) => (/[\u0600-\u06ff]/.test(s) ? "\u202b" + s + "\u202c" : s);

type Font = { family: string; weight?: number };
const BOLD: Font = { family: ALEX, weight: 700 }, MED: Font = { family: ALEX, weight: 500 }, TEXT: Font = { family: NASKH };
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

const frame = (inner: string) => doc(`<rect width="${W}" height="${H}" fill="${C.paper}"/>${inner}` +
  tag("ضاد", { family: KUFI, weight: 700 }, 66, R, 112, C.ink) + tag("dhadproject.org", MED, 26, R, H - 52, C.mute));

/** What the card's fonts can write: Arabic and Latin letters. A Russian or Japanese title would come out as empty boxes. */
const CAN = /^[\s!-~\u00a0-\u017e\u0192\u01a0\u01a1\u01af\u01b0\u0218-\u021b\u02bb-\u02bf\u0300-\u0338\u0600-\u06ff\u0750-\u077f\u1e00-\u1ef9\u200b-\u200f\u2010-\u2026\u2030-\u203a\ufb50-\ufdff\ufe70-\ufefc]*$/;
export const canWrite = (s: string) => CAN.test(s);
const only = (s: string) => [...s].filter((c) => CAN.test(c)).join("").trim();
/** A drawn cover has room for a short name: the part before the first pause, or none. */
const short = (s: string) => { const x = s.length > 60 ? s.split(/\s*[:;؛،,([]/)[0].trim() : s; return x.length <= 70 && canWrite(x) ? x : ""; };
/** What a page says about itself for its card: the kind of text, the title (alt: what to say when its letters cannot be written), the line under it, and its book's cover. */
export interface PageCard { k?: string; t: string; alt?: string; b?: string; pic?: string; art?: [string, string, string?] }

/** shot: the cover as a data address with its size. */
export function pageSvg(m: Measure, page: PageCard, shot?: { src: string; w: number; h: number } | null): string {
  const p = { ...page, t: canWrite(page.t) ? page.t : page.alt ?? (only(page.t) || "ضاد"), b: page.b && (canWrite(page.b) ? page.b : page.alt ? "" : only(page.b)) };
  let left = M, cover = "";
  if (shot || p.art) {
    const h = 486, w = shot ? Math.min(400, (h * shot.w) / shot.h) : 330, hh = shot ? (w * shot.h) / shot.w : h, y = (H - hh) / 2;
    // A soft edge under the book, then the book.
    cover = `<rect x="${M + 10}" y="${y + 12}" width="${w}" height="${hh}" rx="6" fill="${C.ink}" fill-opacity=".14"/>`;
    if (shot) cover += `<image x="${M}" y="${y}" width="${w}" height="${hh}" xlink:href="${shot.src}"/>`;
    else {
      const a = art(p.art![0], p.art![1]), name = wrap(m, short(p.art![2] ?? p.t), BOLD, w * 0.8, (a.box[1] / 147) * hh * 0.8, 40, 15, 1.4), top = y + (a.box[0] / 147) * hh + ((a.box[1] / 147) * hh - name.high) / 2;
      cover += a.svg.replace("<svg ", `<svg x="${M}" y="${y}" width="${w}" height="${hh}" `).replace(/ aria-hidden="true"/, "").replace(/^(<svg[^>]*>)/, `$1<rect width="100" height="147" fill="${a.bg}"/>`) +
        name.lines.map((l, i) => tag(l, BOLD, name.size, M + w / 2, top + name.size * (1.05 + i * 1.4), a.ink, "middle")).join("");
    }
    left = M + w + 64;
  }
  const width = R - left, by = p.b ? wrap(m, p.b, MED, width, 100, 36, 22, 1.5) : null, kind = p.k ? 58 : 0;
  const t = wrap(m, p.t, BOLD, width, 372 - kind - (by ? by.high + 12 : 0), shot || p.art ? 76 : 96, 22, 1.42);
  let y = 150 + (388 - kind - t.high - (by ? by.high + 12 : 0)) / 2, s = "";
  if (p.k) { s += tag(p.k, MED, 30, R, y + 34, C.mute); y += kind; }
  for (const l of t.lines) { s += tag(l, BOLD, t.size, R, y + t.size * 1.02, C.ink); y += t.size * 1.42; }
  if (by) { y += 12; for (const l of by.lines) { s += tag(l, MED, by.size, R, y + by.size * 1.05, C.mute); y += by.size * 1.5; } }
  return frame(cover + s);
}

/** A yellow label with black words, its right edge at x. */
const label = (m: Measure, s: string, size: number, x: number, y: number) => {
  const n = wide(m, s, BOLD) * size, pad = size * 0.4;
  return { svg: `<rect x="${x - n - pad * 2}" y="${y - size * 1.16}" width="${n + pad * 2}" height="${size * 1.72}" rx="8" fill="${C.mark}"/>` + tag(s, BOLD, size, x - pad, y, C.on), w: n + pad * 2 };
};

export function siteSvg(m: Measure): string {
  const head = "لخدمة اللغة العربية وتراثها", line = "نحفظ لغة الضاد، ونتحقق من كل", size = Math.min(92, (W - 2 * M) / wide(m, head, BOLD)), s2 = 46;
  return frame(tag("مشروع مفتوح المصدر", MED, 32, R, 214, C.mute) + tag(head, BOLD, size, R, 336, C.ink) +
    tag(line, MED, s2, R, 446, C.ink) + label(m, "كلمة", s2, R - wide(m, line, MED) * s2 - 16, 446).svg);
}

const abyat = (n: number) => n === 1 ? "بيت واحد" : n === 2 ? "بيتان" : n % 100 >= 3 && n % 100 <= 10 ? `${ar(n)} أبيات` : `${ar(n)} بيتاً`;
export interface PoemCard { sadr: string; ajuz: string; poet?: string; meter?: string; verses: number; checked: boolean }

/** The opening verse, its halves one under the other as a narrow page sets them. */
export function poemSvg(m: Measure, p: PoemCard): string {
  const width = W - 2 * M - 60, size = Math.min(82, ...[p.sadr, p.ajuz].map((x) => width / wide(m, x || " ", TEXT)));
  const who = [p.poet, p.meter ? `${p.meter.startsWith("ال") ? "" : "بحر "}${p.meter}` : "", abyat(p.verses)].filter(Boolean).join("، ");
  const by = wrap(m, who, MED, p.checked ? 800 : W - 2 * M, 60, 34, 22, 1.5), mark = p.checked ? label(m, "موثوق", 30, R, 480) : { svg: "", w: -20 };
  return frame(tag(p.sadr, TEXT, size, R, 250, C.ink) + tag(p.ajuz, TEXT, size, M, 250 + Math.max(112, size * 1.55), C.ink, "start") + mark.svg + tag(by.lines[0], MED, by.size, R - mark.w - 20, 480, C.mute));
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
