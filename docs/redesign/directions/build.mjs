// Three design directions in one self-contained page: node docs/redesign/directions/build.mjs → out/dhad-three-directions.html
// content/ holds recorded answers of the live API, the catalogue, page pictures and the fonts; it is not in git.
import fs from "node:fs";
import path from "node:path";
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1"));
const R = f => fs.readFileSync(path.join(here, f), "utf8"), J = f => JSON.parse(R("content/" + f));
const pic = (f, abs) => "data:image/jpeg;base64," + fs.readFileSync(abs || path.join(here, "content", f)).toString("base64");
const poem = J("poem.json"), q = J("q.json"), h = J("h2.json"), d = J("d.json"), prose = J("prose.json"), tr = J("tr.json"), cat = J("cat.json");

// the heading «أهل خراسان» of البخلاء: marks of the typed edition removed, page numbers kept as their own pieces
const from = prose.text.indexOf("### | أهل خراسان");
let page = 35;
const paras = prose.text.slice(from).split(/\n(?=#)/).slice(1, 9).map(p => p.replace(/^#+\s*\|?/, "").replace(/\n~~/g, " ").replace(/«\d+»/g, "").replace(/\bms\d+\b/g, "").replace(/\s+/g, " ").replace(/ ([،؛.؟:])/g, "$1").trim())
  .map(p => p.split(/(PageV\d+P\d+)/).filter(x => x.trim()).map(x => { const m = x.match(/^PageV\d+P(\d+)$/); return m ? +m[1] + 1 : x.trim(); }));
const DATA = {
  poem: { title: "على قدر أهل العزم", poet: "المتنبي", book: "ديوان المتنبي", n: 123, meter: poem.meter_ar, rhyme: poem.rhyme_detail.name, lines: poem.lines.map(l => [l.sadr_v, l.ajuz_v, l.sadr_feet, l.ajuz_feet, l.readings || 0]) },
  quran: q.verses.map(v => ({ n: v.n, t: v.text, i: v.irab, s: v.tafsir[0].text })),
  hadith: { ch: h.chapter.replace(/\s*وقول الله.*$/, ""), matn: h.matn, men: h.chain.men.map(m => [m.text, m.links?.[0]?.name || "", m.links?.[0]?.death || 0]), links: h.links.map(l => [l.id, l.book, l.matn]) },
  dict: d.entries.map(e => [e.dictionary, e.text.replace(/^\(? ?حبب? ?[:)]+ ?/, "").replace(/\? ?[<>]?|[<>] ?\?/g, "").replace(/\s\|\s/g, " ").replace(/ ([،؛.:])/g, "$1")]),
  prose: { title: "البخلاء", author: "الجاحظ", head: "أهل خراسان", paras },
  tr: { paras: tr.data[0].paras.slice(0, 12) },
  cat,
  pics: {
    scan: pic("p32.jpg"),
    covers: [
      ["ديوان النابغة الذبياني", "النابغة الذبياني", pic("c-nabigha.jpg"), "scan"], ["كتاب سيبويه", "سيبويه", pic("c-sibawayh.jpg"), "scan"],
      ["ديوان عمرو بن كلثوم وديوان الحارث بن حلزة", "عمرو بن كلثوم", pic("c-amr.jpg"), "scan"], ["مجموع رسائل في علم الصرف", "ابن الحاجب", pic("c-sarf.jpg"), "scan"],
      ["قصة فيروز شاه", "نخلة قلفاط", pic("c-firuz.jpg"), "scan"],
      ...[["pg-14838", "حكاية الأرنب بيتر", "بياتريكس بوتر"], ["pg-25420", "التاريخ المبكر للطائرة", "أورفيل وويلبر رايت"], ["pg-61622", "اكتشاف الراديوم", "ماري كوري"], ["pg-994", "الراكبون إلى البحر", "جون سينغ"]].map(([id, t, a]) => [t, a, pic("", path.join(here, "../../../apps/site/public/pics", id, "cover.jpg")), "tr"]),
    ],
  },
};
const words = J("words.json"); DATA.words = words;
// four books that wait for a translator stand with the rest, in the century their writers died in
cat.K.push("tr"); for (const [t, a, d, h, n, y] of [["حكاية الأرنب بيتر", "بياتريكس بوتر", 1362, 4, 2, 1902], ["التاريخ المبكر للطائرة", "أورفيل وويلبر رايت", 1367, 8, 14, 1920], ["اكتشاف الراديوم", "ماري كوري", 1353, 8, 6, 1921], ["الراكبون إلى البحر", "جون سينغ", 1327, 4, 9, 1904]]) cat.rows.push([t, a, d, cat.K.length - 1, h, n, y]);
const css = ["base.css", "index.css", "a.css", "b.css", "c.css"].map(R).join("\n"), js = ["app.js", "types.js", "index.js", "a.js", "b.js", "c.js", "start.js"].map(R).join("\n");
const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>ضاد، ثلاثة اتجاهات للتصميم</title><style>${R("content/fonts.css")}</style><style>${css}</style></head><body><div id="proto"></div><div id="app"></div><script>window.DATA=${JSON.stringify(DATA).replace(/</g, "\\u003c")}</script><script>${js}</script></body></html>`;
fs.mkdirSync(path.join(here, "out"), { recursive: true });
fs.writeFileSync(path.join(here, "out/dhad-three-directions.html"), html);
console.log("KB", Math.round(html.length / 1024), "| paras", paras.length, JSON.stringify(paras).slice(0, 700), "|", JSON.stringify(DATA.hadith.men.map(m => m[0] + " " + m[2])), DATA.hadith.ch);
