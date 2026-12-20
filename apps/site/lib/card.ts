// Link-preview cards (1200×630), drawn as SVG and turned into PNG by resvg at the edge (functions/card).
// WhatsApp, X, Telegram and the rest show this picture when someone shares a page.

export const W = 1200, H = 630;
const C = { paper: "#F6F2E9", sheet: "#FFFDF8", ink: "#1F1A14", ink2: "#5D554B", lapis: "#1E4C8F", gold: "#8A6420", line: "#A47A2C", rule: "#E2D9C7" };
const NASKH = "Noto Naskh Arabic", READEX = "Readex Pro";
const AR = "٠١٢٣٤٥٦٧٨٩";
export const ar = (n: number | string) => String(n).replace(/\d/g, (d) => AR[+d]);
const esc = (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Letters that take width: vowel marks and tatweel ride on them. */
const base = (s: string) => s.replace(/[ً-ٰٟۖ-ۭـ]/g, "");

/** The largest size (down to min) at which the text fits the width; past that, cut at a word with «…». */
function fit(s: string, width: number, max: number, min: number, em = 0.42): { text: string; size: number } {
  let text = s.trim();
  const size = (t: string) => Math.min(max, Math.floor(width / Math.max(1, base(t).length * em)));
  while (size(text) < min && text.includes(" ")) text = text.slice(0, text.lastIndexOf(" ")) + "…";
  return { text, size: Math.max(min, size(text)) };
}

function frame(inner: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    `<rect width="${W}" height="${H}" fill="${C.paper}"/>` +
    `<rect x="28" y="28" width="${W - 56}" height="${H - 56}" rx="18" fill="${C.sheet}" stroke="${C.rule}" stroke-width="2"/>` +
    `<rect x="40" y="40" width="${W - 80}" height="${H - 80}" rx="12" fill="none" stroke="${C.line}" stroke-width="1" stroke-opacity=".45"/>` +
    // The brand at the top right, the address at the top left.
    `<text x="${W - 84}" y="122" direction="rtl" text-anchor="end" font-family="${READEX}" font-size="54" fill="${C.lapis}">ضاد</text>` +
    `<text x="84" y="112" font-family="${READEX}" font-size="24" fill="${C.ink2}" direction="ltr">dhadproject.org</text>` +
    inner + `</svg>`;
}

const abyat = (n: number) => n === 1 ? "بيت واحد" : n === 2 ? "بيتان" : n % 100 >= 3 && n % 100 <= 10 ? `${ar(n)} أبيات` : `${ar(n)} بيتاً`;
/** «للمتنبي»، «لابن الرومي»: the preposition joined the way it is written. */
const li = (name: string) => name.startsWith("ال") ? "لل" + name.slice(2) : /^أبو /.test(name) ? "لأبي " + name.slice(4) : /^ابن /.test(name) ? "لا" + name.slice(1) : "ل" + name;
const fromMeter = (m: string) => `من ${m.startsWith("ال") ? "" : "بحر "}${m}`;

export interface PoemCard { sadr: string; ajuz: string; poet?: string; meter?: string; verses: number; checked: boolean }

export function poemSvg(p: PoemCard): string {
  const a = fit(p.sadr, 960, 64, 34), b = fit(p.ajuz, 960, 64, 34), size = Math.min(a.size, b.size);
  const who = [p.poet ? p.poet : "", p.meter ? fromMeter(p.meter) : ""].filter(Boolean).join("، ");
  const foot = p.checked ? "مشكولة ومتحقَّق من وزنها" : "النص كما في مصدره";
  const count = abyat(p.verses);
  return frame(
    `<text x="${W / 2}" y="${292 - (64 - size) / 2}" direction="rtl" text-anchor="middle" font-family="${NASKH}" font-size="${size}" fill="${C.ink}">${esc(a.text)}</text>` +
    `<text x="${W / 2}" y="${292 + size * 1.55 - (64 - size) / 2}" direction="rtl" text-anchor="middle" font-family="${NASKH}" font-size="${size}" fill="${C.ink}">${esc(b.text)}</text>` +
    (who ? `<text x="${W / 2}" y="482" direction="rtl" text-anchor="middle" font-family="${READEX}" font-size="32" fill="${C.gold}">${esc(fit(who, 900, 32, 22, 0.5).text)}</text>` : "") +
    `<line x1="${W / 2 - 60}" y1="516" x2="${W / 2 + 60}" y2="516" stroke="${C.line}" stroke-opacity=".5"/>` +
    `<text x="${W / 2}" y="560" direction="rtl" text-anchor="middle" font-family="${READEX}" font-size="24" fill="${C.ink2}">${esc(`${count}، ${foot}`)}</text>`,
  );
}

export function siteSvg(): string {
  return frame(
    `<text x="${W / 2}" y="290" direction="rtl" text-anchor="middle" font-family="${NASKH}" font-size="66" fill="${C.ink}">لخدمة اللغة العربية وتراثها</text>` +
    `<text x="${W / 2}" y="388" direction="rtl" text-anchor="middle" font-family="${READEX}" font-size="30" fill="${C.ink2}">مشروع مفتوح المصدر: نحفظ لغة الضاد، ونتحقق من كل بيت وآية وحديث وكلمة</text>` +
    `<text x="${W / 2}" y="440" direction="rtl" text-anchor="middle" font-family="${READEX}" font-size="30" fill="${C.ink2}">يخدمها متطوّعون بذكائهم الاصطناعي، وما تُحقق منه مفتوح للجميع</text>` +
    `<text x="${W / 2}" y="540" direction="rtl" text-anchor="middle" font-family="${READEX}" font-size="26" fill="${C.gold}">القرآن والحديث والشعر والمعاجم وكتب التراث</text>`,
  );
}

/** What the card and the link preview say about a poem, from GET /api/poem/<id>. */
export function poemFacts(d: any) {
  const l = d?.lines?.[0];
  if (!l) return null;
  const checked = !!l.sadr_v;
  return {
    card: { sadr: checked ? l.sadr_v : l.sadr, ajuz: checked ? l.ajuz_v : l.ajuz, poet: d.poem?.poet, meter: d.meter_ar ?? undefined, verses: d.lines.length, checked } as PoemCard,
    title: `${l.sadr}${d.poem?.poet ? `، ${d.poem.poet}` : ""}`,
    description: `قصيدة${d.poem?.poet ? ` ${li(d.poem.poet)}` : ""}${d.meter_ar ? ` ${fromMeter(d.meter_ar)}` : ""}، ${abyat(d.lines.length)}. مطلعها: ${l.sadr}، ${l.ajuz}`,
    version: `${d.status ?? ""}-${d.lines.filter((x: any) => x.sadr_v).length}`,
  };
}
