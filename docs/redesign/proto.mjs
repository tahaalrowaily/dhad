// The prototype of every page of the site, in one HTML file that needs no network: the pages of this checkout with
// their own scripts and styles, and the answers of the API recorded from a running preview. A change of design is shown
// in it before it goes live.
//   node docs/redesign/proto.mjs <site address, e.g. http://localhost:8792> <out.html>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { spawn } from 'node:child_process';

const [BASE, OUT] = process.argv.slice(2);
if (!OUT) { console.error('usage: node docs/redesign/proto.mjs <site address> <out.html>'); process.exit(1); }
const PUB = new URL('../../apps/site/public/', import.meta.url), DIWAN = '0354Mutanabbi.Diwan.JK007610';
// the group, the name, the address
const PAGES = [
  ['', 'الرئيسية', '/'],
  ['المكتبة', 'المكتبة', '/library.html'], ['', 'قاعة: الشعر', '/library.html?h=poetry'], ['', 'كتب مترجمة', '/translated.html'], ['', 'كتاب مترجم', '/translated.html?id=pg-14838'],
  ['', 'القرآن الكريم', '/quran.html'], ['', 'سورة', '/quran.html?s=1'], ['', 'كتب الحديث', '/hadith.html'], ['', 'حديث', '/hadith.html?h=bukhari/1'],
  ['', 'الدواوين', '/browse.html'], ['', 'ديوان', '/browse.html?c=' + DIWAN], ['', 'قصيدة', '/poem.html?id=meter/' + DIWAN + '/p0001'],
  ['', 'المعاجم', '/dictionaries.html'], ['', 'خريطة الاقتباسات', '/books.html'], ['', 'الرواة', '/text.html'], ['', 'الفهارس', '/indexes.html'],
  ['', 'المطبوعات المصوّرة', '/scan.html'], ['', 'مطبوع', '/scan.html?item=AAlexandrina-133756'], ['', 'البحث', '/search.html?q=' + encodeURIComponent('الحب')],
  ['الورشة', 'الورشة', '/contribute.html'], ['', 'اقترح مصدراً', '/sources.html'], ['', 'أرسل قراءة طبعتك', '/report.html'],
  ['المساهمون', 'المساهمون', '/community.html'], ['', 'صفحة مساهم', '/community.html?u=jadmadi'], ['', 'شكر الشهر', '/thanks.html'], ['', 'المراجعون', '/reviewers.html'], ['', 'توقيع مراجعة', '/review.html'], ['', 'شهادة المساهمة', '/certificate.html'],
  ['المنهج', 'المنهج', '/quality.html'], ['', 'أخطاء محتملة', '/slips.html'], ['', 'البيانات', '/data.html'], ['', 'برامج التشكيل', '/programs.html'],
  ['عن ضاد', 'عن ضاد', '/about.html'], ['', 'الشركاء', '/partners.html'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9800 + Math.floor(Math.random() * 150), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'dhad-proto-'));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${port}/json/version`); break; } catch { await sleep(200); } }

/* ---- every answer the pages ask for, also after their switches and filters are pressed ---- */
const answers = {}, files = new Set();
const PRESS = `(async()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0};let n=0;
for(const b of [...document.querySelectorAll('main :is(.seg,.filters,.lib-shelves,#ladder,[role=group],[role=tablist]) button')].filter(vis).slice(0,22)){try{b.click();n++;await new Promise(r=>setTimeout(r,130))}catch{}}
for(const d of [...document.querySelectorAll('main details:not([open])>summary')].slice(0,8)){d.click();await new Promise(r=>setTimeout(r,60))}return n})()`;
async function record(addr) {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let n = 0; const wait = {}, asked = new Map(), jobs = [];
  const send = (method, params = {}) => new Promise((r) => { const id = ++n; wait[id] = r; ws.send(JSON.stringify({ id, method, params })); });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data); if (d.id) { wait[d.id]?.(d.result ?? {}); delete wait[d.id]; return; }
    if (d.method === 'Network.responseReceived' && d.params.response.url.startsWith(BASE)) asked.set(d.params.requestId, d.params);
    if (d.method === 'Network.loadingFinished' && asked.has(d.params.requestId)) {
      const p = asked.get(d.params.requestId), u = p.response.url.slice(BASE.length);
      if (p.type === 'Fetch' || p.type === 'XHR') jobs.push(send('Network.getResponseBody', { requestId: d.params.requestId }).then((b) => { if (b.body !== undefined) answers[u] = [p.response.status, b.base64Encoded ? Buffer.from(b.body, 'base64').toString('utf8') : b.body]; }));
      else if (p.type === 'Image') files.add(u);
    }
  };
  await send('Network.enable', { maxTotalBufferSize: 2e8, maxResourceBufferSize: 1e8 }); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE + addr }); await sleep(3200);
  await send('Runtime.evaluate', { expression: PRESS, awaitPromise: true }); await sleep(900);
  await Promise.all(jobs); ws.close(); await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`);
}
const queue = PAGES.map((p) => p[2]);
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await record(queue.shift()); }));
chrome.kill();
// what the press of a button did not reach, or came from the browser's cache: files the pages' scripts name themselves
{ const named = new Set(); for (const f of fs.readdirSync(PUB)) if (/^(p-|home|halls|tasks|shell)[\w-]*\.js$/.test(f)) for (const [, u] of fs.readFileSync(new URL(f, PUB), 'utf8').matchAll(/"(\/(?:api|data)\/[\w\/.-]+(?:\?[\w=&]+)?)"/g)) if (!answers[u] && !/[=\/]$/.test(u)) named.add(u);
  await Promise.all([...named].map(async (u) => { try { const r = await fetch(BASE + u); const t = await r.text(); if (r.ok && t.length < 3e6 && /^[\[{]/.test(t)) answers[u] = [r.status, t]; } catch {} })); }
// the translated shelf, under each of its filters
{ const sh = JSON.parse((answers['/api/shelf'] ?? [0, '{"shelves":[]}'])[1]).shelves, keys = [...new Set(sh.flatMap((x) => ['subject=' + x.subject, 'lang=' + x.lang, 'subject=' + x.subject + '&lang=' + x.lang]))];
  await Promise.all(keys.map(async (k) => { const r = await fetch(BASE + '/api/shelf?' + k); if (r.ok) answers['/api/shelf?' + k] = [200, await r.text()]; })); }
{ const p = new URL('../../data/programs/scores.json', import.meta.url); if (fs.existsSync(p)) answers['https://raw.githubusercontent.com/tahaalrowaily/dhad/main/data/programs/scores.json'] = [200, fs.readFileSync(p, 'utf8')]; }
for (const f of fs.readdirSync(new URL('pics/pg-14838/', PUB))) files.add('/pics/pg-14838/' + f);

/* ---- the pages, their scripts and their styles ---- */
const read = (f) => fs.readFileSync(new URL(f, PUB), 'utf8');
const html = {}, scripts = {};
for (const [, , a] of PAGES) {
  const f = a === '/' ? 'index.html' : a.slice(1).split('?')[0]; if (html[f]) continue;
  const s = read(f); html[f] = { title: /<title>([^<]*)/.exec(s)[1], body: s.slice(s.indexOf('<body'), s.indexOf('</body>')) };
  for (const [, src] of s.matchAll(/<script[^>]*src="\/([^"?]+)/g)) scripts[src] ??= read(src);
}
// the pages' own pictures
const TYPE = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', webp: 'image/webp', gif: 'image/gif' };
const pics = {};
for (const u of files) { const f = u.split('?')[0].slice(1), p = new URL(f, PUB), t = TYPE[f.split('.').pop().toLowerCase()]; if (t && fs.existsSync(p) && fs.statSync(p).size < 400e3) pics['/' + f] = `data:${t};base64,` + fs.readFileSync(p).toString('base64'); }
// the fonts, Arabic and Latin, inside the file
const link = /https:\/\/fonts\.googleapis\.com\/css2[^"]+/.exec(read('index.html'))[0];
const sheet = await (await fetch(link, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' } })).text();
const faces = [...sheet.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[^}]*\})/g)].filter((m) => m[1] === 'arabic' || m[1] === 'latin');
const data = new Map();
await Promise.all([...new Set(faces.map((m) => /url\(([^)]+)\)/.exec(m[2])[1]))].map(async (u) => data.set(u, 'data:font/woff2;base64,' + Buffer.from(await (await fetch(u)).arrayBuffer()).toString('base64'))));
const fonts = faces.map((m) => m[2].replace(/url\(([^)]+)\)/, (_, u) => `url(${data.get(u)})`)).join('\n');

const pack = { pages: PAGES, html, scripts, answers, pics, css: read('r.css'), fonts };
const body = gzipSync(JSON.stringify(pack), { level: 9 }).toString('base64');
fs.writeFileSync(OUT, fs.readFileSync(new URL('proto-shell.html', import.meta.url), 'utf8').replace('%%PACK%%', () => body));
const size = (o) => Math.round(JSON.stringify(o).length / 1024) + ' KB';
console.log(`${PAGES.length} views, ${Object.keys(answers).length} answers (${size(answers)}), pictures ${size(pics)}, fonts ${size(fonts)}, file ${Math.round(fs.statSync(OUT).size / 1024)} KB`);
console.log(Object.entries(answers).sort((a, b) => b[1][1].length - a[1][1].length).slice(0, 6).map(([u, r]) => Math.round(r[1].length / 1024) + ' KB ' + u.slice(0, 80)).join('\n'));
process.exit(0);
