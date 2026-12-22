// The link-preview pictures: what each page says on its card, and that the words fit the card.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { canWrite, cardOf, pageSvg, poemFacts, poemSvg, siteSvg, wrap } from "../../apps/site/lib/card.ts";
import { drawer, shotOf } from "../../apps/site/lib/draw.ts";
// @ts-ignore: plain JavaScript
import { CARD, cardFor, page } from "../../apps/site/src/parts.js";

const at = (p: string) => new URL("../../" + p, import.meta.url), req = createRequire(at("apps/site/package.json"));
const { initWasm, Resvg } = req("@resvg/resvg-wasm");
await initWasm(fs.readFileSync(req.resolve("@resvg/resvg-wasm/index_bg.wasm")));
const { measure, png } = drawer(Resvg, ["MarkaziText-Bold", "IBMPlexSansArabic-Medium", "Amiri-Regular"].map((f) => new Uint8Array(fs.readFileSync(at(`apps/site/public/fonts/${f}.ttf`)))));
const isPng = (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50 && b.length > 5000;

test("each page has a card of its own; the home page, a missing page and a search have the site's", () => {
  const p = { view: "read", path: "/quran/36?page=2", title: "سورة يس، كاملة", trail: [["ضاد", "/"], ["أبواب العربية", "/library"], ["القرآن الكريم", "/quran"], ["سورة يس"]], body: "" };
  const h = page(p);
  assert.match(h, new RegExp(`og:image" content="https://dhadproject\\.org/card/page\\.png\\?at=%2Fquran%2F36&amp;v=${CARD}"`));
  assert.deepEqual(cardOf(h), { d: "quran", k: "القرآن الكريم", t: "سورة يس", b: "كاملة" });
  for (const o of [{ path: "/" }, { status: 404 }, { view: "search" }]) { const x = page({ ...p, ...o }); assert.match(x, /\/card\/site\.png\?v=/); assert.equal(cardOf(x), null); }
  assert.deepEqual(cardFor({ path: "/give", title: "تطوّع بذكائك", trail: [["ضاد", "/"], ["تطوّع"]] }), { t: "تطوّع بذكائك", b: "" });
  assert.deepEqual(cardOf(page({ ...p, card: { t: `"أ" <ب> & 'ج'` } }))!.t, `"أ" <ب> & 'ج'`);
});
test("a long title is set smaller and on more lines, inside the card and whole", () => {
  const t = "نيل الأماني في توضيح مقدمة القسطلاني لكتابه إرشاد الساري لشرح صحيح البخاري ومعه حاشية الفاضل المدقق الشيخ عبد الهادي نجا الأبياري في مصطلح الحديث الشريف";
  for (const [w, h] of [[662, 290], [1056, 314]]) { const r = wrap(measure, t, { family: "Markazi Text", weight: 700 }, w, h, 76, 34, 1.42); assert.equal(r.lines.join(" "), t); assert.ok(r.high <= h && r.lines.length > 1); }
  const one = wrap(measure, "البخلاء", { family: "Markazi Text", weight: 700 }, 1056, 314, 96, 34, 1.42); assert.deepEqual([one.lines, one.size], [["البخلاء"], 96]);
});
test("the cards are drawn: the site, a page, a book with a drawn cover, a poem", () => {
  assert.ok(isPng(png(siteSvg(measure))));
  assert.ok(isPng(png(pageSvg(measure, { k: "الحديث", t: "صحيح مسلم", b: "الحديث ٢٠" }))));
  assert.ok(isPng(png(pageSvg(measure, { t: "البخلاء", b: "الجاحظ", art: ["citation/x", "language"] }))));
  const f = poemFacts({ status: "done", meter_ar: "الطويل", poem: { poet: "المتنبي" }, lines: [{ sadr: "أ", ajuz: "ب", sadr_v: "عَلَى قَدْرِ أَهْلِ الْعَزْمِ", ajuz_v: "وَتَأْتِي عَلَى قَدْرِ الْكِرَامِ" }] })!;
  assert.equal(f.checked, true); assert.ok(isPng(png(poemSvg(measure, f)))); assert.equal(poemFacts({ lines: [] }), null);
});
test("a cover's size is read from the picture itself, and what is not a JPEG is left out", () => {
  const s = shotOf(new Uint8Array(fs.readFileSync(at("apps/site/public/a/img/mutanabbi-1861.jpg"))))!;
  assert.ok(s.w > 300 && s.h > s.w && s.src.startsWith("data:image/jpeg;base64,")); assert.equal(shotOf(new Uint8Array([1, 2, 3])), null); assert.equal(shotOf(null), null);
});
test("a title in letters the fonts lack is never drawn as empty boxes", () => {
  assert.ok(canWrite("Les Misérables: été, œuvre №".replace("№", "")) && canWrite("«إِنَّا نَحْنُ» ﷺ ١٢") && !canWrite("Война и мир") && !canWrite("吾輩は猫である"));
  const s = pageSvg(measure, { t: "Война и мир", alt: "كتاب من الروسية", b: "Лев Толстой", art: ["x", "stories", "Война и мир"] });
  assert.ok(s.includes("كتاب من الروسية") && !/[\u0400-\u04ff]/.test(s));
  assert.ok(pageSvg(measure, { t: "معنى 水 في المعجم" }).includes("معنى في المعجم"));
});
