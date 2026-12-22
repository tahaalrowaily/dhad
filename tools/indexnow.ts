// Tells Bing, and the engines that share its door (IndexNow: Bing, Yandex, Seznam, Naver), which pages of the site to read.
// ChatGPT's search leans on Bing. Google does not take part: it has the sitemap.
//   node --experimental-strip-types tools/indexnow.ts [--only pages,works,authors] [--pause 3]
// The key is no secret: the file apps/site/public/<key>.txt only shows that the sender owns the site.
import { readdirSync } from "node:fs";

const HOST = "https://dhadproject.org", arg = (k: string) => { const i = process.argv.indexOf("--" + k); return i < 0 ? "" : process.argv[i + 1] ?? ""; };
const key = readdirSync(new URL("../apps/site/public/", import.meta.url)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f))!.slice(0, 32), only = arg("only").split(",").filter(Boolean), pause = Number(arg("pause") || 3) * 1000;
const get = async (u: string) => { const r = await fetch(u, { headers: { "user-agent": "dhad-tools/1.0" } }); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.text(); };
const locs = (x: string) => [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&"));

if ((await get(`${HOST}/${key}.txt`)).trim() !== key) throw new Error("the key file is not on the site yet");
const maps = locs(await get(HOST + "/sitemap.xml")).filter((m) => !only.length || only.some((o) => m.includes("/sitemap-" + o)));
const urls = [...new Set((await Promise.all(maps.map((m) => get(m).then(locs)))).flat())];
console.log(maps.length, "sitemaps,", urls.length, "pages");
for (let i = 0; i < urls.length; i += 10000) { // ten thousand is the most one message may carry
  const urlList = urls.slice(i, i + 10000), r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: JSON.stringify({ host: new URL(HOST).host, key, keyLocation: `${HOST}/${key}.txt`, urlList }) });
  console.log(i + urlList.length, r.status, (await r.text()).slice(0, 200));
  if (r.status !== 200 && r.status !== 202) process.exit(1);
  if (i + 10000 < urls.length) await new Promise((f) => setTimeout(f, pause));
}
