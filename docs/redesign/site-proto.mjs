// The prototype of every page of the site in one HTML file: the real pages of this checkout, as the local server renders
// them, with their own styles, script, fonts and drawings. A change of design is shown in it before it goes live.
//   node --use-system-ca tools/serve-site.mjs 8797      then
//   node docs/redesign/site-proto.mjs http://localhost:8797 <out.html>
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const [BASE, OUT] = process.argv.slice(2);
if (!OUT) { console.error("usage: node docs/redesign/site-proto.mjs <local address> <out.html>"); process.exit(1); }
const PUB = path.resolve(import.meta.dirname, "../../apps/site/public"), SAB = encodeURIComponent("الصبر");
// the group, its pages: name, address
const PAGES = [
  ["البداية", [["الرئيسية", "/"]]],
  ["تطوّع", [["تطوّع", "/give"], ["تطوّع في نوع واحد", "/give?k=irab"]]],
  ["اقرأ", [["المكتبة", "/library"], ["القرآن الكريم", "/quran"], ["سورة الإخلاص", "/quran/112"], ["السورة بتفسيرها", "/quran/112?v=tafsir"], ["السورة بإعرابها", "/quran/112?v=irab"], ["آية", "/quran/112/1"], ["الحديث", "/hadith"], ["حديث بسنده", "/hadith/bukhari/1"], ["الرواة", "/narrators"], ["راوٍ", "/narrators/1"],
    ["الشعر", "/poetry"], ["قصيدة", "/poetry/mutanabbi-diwan/123"], ["المعاجم", "/dictionaries"], ["كلمة", "/word/" + encodeURIComponent("صبر")], ["كتب التراث", "/books"], ["كتاب", "/books/jahiz-bukhala"], ["جزء من كتاب", "/books/jahiz-bukhala/2"],
    ["الأمثال", "/proverbs"], ["مثل", "/proverbs/askari/1"], ["مادة في معجم", "/dictionaries/ibn-hammad-jawhari-sihah-taj-lugha/e01779"], ["الكتب الممسوحة ضوئياً", "/scans"], ["صفحة مصورة ونصها", "/scans/AAlexandrina-224000/18"], ["كتب تُترجم", "/translations"], ["كتاب يُترجم", "/translations/pg-11"], ["فصل مترجم", "/translations/pg-11/1"], ["الفصل مع أصله", "/translations/pg-11/1?v=orig"], ["البحث", "/search?q=" + SAB], ["بحث بلا نتيجة", "/search?q=zzzqqq"]]],
  ["استخدم", [["استخدم النصوص", "/use"], ["برامج التشكيل", "/use/vowels"]]],
  ["المساهمون", [["المساهمون", "/people"], ["صفحة مساهم", "/people/jadmadi"]]],
  ["عن ضاد", [["المشروع", "/about"], ["كيف نتحقق؟", "/trust"], ["الشركاء والمصادر", "/sources"], ["وجدت خطأ؟", "/report?at=/poetry/mutanabbi-diwan/123"], ["صفحة غير موجودة", "/nothing-here"]]],
];
const get = async (u) => { const r = await fetch(BASE + u); return { ok: r.ok, t: await r.text() }; };
const pics = {}, TYPE = { webp: "image/webp", png: "image/png", svg: "image/svg+xml", jpg: "image/jpeg", woff2: "font/woff2" };
const data = (u) => { const f = path.join(PUB, u.split("?")[0]); return fs.existsSync(f) ? `data:${TYPE[path.extname(f).slice(1)]};base64,${fs.readFileSync(f).toString("base64")}` : ""; };
/** Drawings of the site stand in one list (each once); pictures that the live site serves keep their address there. */
const tidy = (h) => h
  .replace(/<script type="(?:speculationrules|application\/ld\+json)">[\s\S]*?<\/script>/g, "").replace(/<link rel="(?:preload|icon|apple-touch-icon|manifest|canonical)"[^>]*>/g, "")
  .replace(/<link rel="stylesheet"[^>]*>/, "%%CSS%%").replace(/<script src="\/a\/site\.js[^>]*><\/script>/, "").replace("</body>", "%%JS%%</body>")
  .replace(/\/a\/(?:img|logos)\/[\w./-]+/g, (u) => { if (!pics[u]) pics[u] = data(u); return pics[u] ? `%%PIC:${u}%%` : "https://dhadproject.org" + u; })
  .replace(/((?:src|srcset|href)=")(\/(?:pics|card|t)\/)/g, "$1https://dhadproject.org$2");
const DEMO = process.env.DEMO ? (await import("./demo-work.mjs")).DEMO_PAGES : [];
const NOTE = '<p style="margin:0;padding:10px 16px;background:#f7cf3a;color:#221d14;font:500 14px/1.6 Alexandria,sans-serif;text-align:center">النص هنا حقيقي، أما ما عليه من عمل الذكاء الاصطناعي فمثال للشكل فقط</p>';
const pages = {}, frags = {}, sheets = new Set();
await Promise.all(PAGES.flatMap((g) => g[1]).map(async ([n, u]) => {
  const { t } = await get(u); pages[u] = tidy(DEMO.includes(u) ? t.replace('<main id="main" tabindex="-1">', (m) => m + NOTE) : t); let k = 0;
  for (const m of t.matchAll(/<a [^>]*href="([^"]+)"[^>]*data-sheet/g)) if (k++ < 5) sheets.add(m[1].replace(/&amp;/g, "&"));
}));
const list = [...sheets];
for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(async (h) => {
  const u = new URL(h, "http://x"); u.hash = ""; u.searchParams.set("frag", "1"); const k = u.pathname + u.search, r = await get(k).catch(() => null);
  if (r?.ok && !/<html/.test(r.t)) frags[k] = tidy(r.t);
}));
const css = fs.readFileSync(PUB + "/a/site.css", "utf8").replace(/url\((\/a\/[^)]+)\)/g, (m, u) => `url(${data(u)})`);
const show = fs.readFileSync(PUB + "/a/show.js", "utf8").replace("export default function", "window.__show = function");
const js = fs.readFileSync(PUB + "/a/site.js", "utf8").replace(/import\("\/a\/show\.js\?" \+ VER\)/, "Promise.resolve({ default: window.__show })");
if (!js.includes("window.__show") || !show.includes("window.__show")) throw new Error("the scenes of the home page are fetched in another way now");
const pack = gzipSync(JSON.stringify({ pages, frags, pics, css, js: `(()=>{${show}})();\n${js}` }), { level: 9 }).toString("base64");
const shell = fs.readFileSync(path.join(import.meta.dirname, "site-proto-shell.html"), "utf8").replace("%%MENU%%", () => PAGES.map(([g, L]) => `<optgroup label="${g}">${L.map(([n, u]) => `<option value="${u.replace(/&/g, "&amp;")}">${n}</option>`).join("")}</optgroup>`).join("")).replace("%%PACK%%", () => pack);
fs.writeFileSync(OUT, shell);
console.log(`${Object.keys(pages).length} pages, ${Object.keys(frags).length} sheets, ${(shell.length / 1e6).toFixed(1)} MB: ${OUT}`);
