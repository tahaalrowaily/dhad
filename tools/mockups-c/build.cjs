// Builds the direction C «الهندسة» mockups, one page per screen, into apps/site/public/mock-c/ (git-ignored, not deployed).
//   node tools/mockups-c/build.cjs   then open /mock-c/ on the local preview (add ?still to a page for still screenshots).
// A from-scratch look: base.css (tokens, shell) + components.css (the shared widgets) + layer.css (direction C).
// stats.json is a saved copy of https://dhadproject.org/api/stats; scan page images are fetched once into mock-c/img/.
// Every Quran, hadith, poem, dictionary and book text is copied by script from the project's data; nothing sacred
// is typed by hand. Work results marked * are illustrative: they show how a finished task will look.
const fs = require("fs");
const path = require("path");
const R = "C:/Dev/dhad/";
const OUT = R + "apps/site/public/mock-c/";
const HERE = __dirname;
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(OUT + "c.css", ["base.css", "components.css", "layer.css"].map((f) => fs.readFileSync(path.join(HERE, f), "utf8")).join(String.fromCharCode(10)));
fs.copyFileSync(path.join(HERE, "mock.js"), OUT + "mock.js");
fs.copyFileSync(path.join(HERE, "c.js"), OUT + "c.js");

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const ar = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const fold = (w) => w.replace(/[^\u0621-\u064A]/g, "");
const tasks = (f) => { const t = require(f); return Array.isArray(t) ? t : t.tasks || Object.values(t); };
const I = (k, c = "") => `<svg class="ic ${c}"><use href="#i-${k}"/></svg>`;
const STAR = '<svg viewBox="0 0 24 24" class="ic"><use href="#i-star"/></svg>';

// ---------------------------------------------------------------- data
const idx = fs.readFileSync(R + "apps/site/public/index.html", "utf8");
const V6a = (idx.match(/الخَيْلُ[^<"\\]*/) || [""])[0].trim(), V6b = (idx.match(/وَالسَّيْفُ[^<"\\]*/) || [""])[0].trim();
const MUT = tasks(R + "data/openiti/0354Mutanabbi.Diwan.JK007610.meter-tasks.json").find((x) => x.id.endsWith("p0119"));
const ABT = tasks(R + "data/openiti/0231AbuTamam.Diwan.JK007583.meter-tasks.json");
const P32 = ABT.find((x) => x.id.endsWith("p0032"));

const SUL = require(R + "data/hadith/editions/bukhari-sultaniyya.json").hadiths;
const JK = require(R + "data/hadith/bukhari.json").hadiths;
const H495 = SUL.find((x) => x.id === "bukhari-sultaniyya/495"), H473 = JK.find((x) => x.id === "bukhari/473");
const LINKS = require(R + "data/hadith/links.json").links["bukhari/473"] || [];
const COL = { bukhari: "صحيح البخاري", muslim: "صحيح مسلم", abudawud: "سنن أبي داود", tirmidhi: "سنن الترمذي", nasai: "سنن النسائي", ibnmajah: "سنن ابن ماجه", malik: "موطأ مالك", ahmad: "مسند أحمد" };
const colCount = {};
for (const k of Object.keys(COL)) { try { colCount[k] = require(R + "data/hadith/" + k + ".json").hadiths.length; } catch { colCount[k] = 0; } }

const BIO = tasks(R + "data/heritage/bio-tasks.json");
const bio = (id) => BIO.find((x) => x.id === id);
const PROV = tasks(R + "data/heritage/proverb-tasks.json").find((x) => x.id === "proverb/maydani/0005");
const FAT = tasks(R + "data/quran/tasks-01.json").find((x) => x.id === "irab/quran/s001a0001");
const TAFS = require(R + "data/quran/quranenc-arabic_mokhtasar.json");
const tafsir = (s, a) => (TAFS.verses.find((v) => v.sura === s && v.aya === a) || {}).text || "";

const DICT_ROOT = {};
for (const d of fs.readdirSync(R + "data/dictionaries")) {
  const dir = R + "data/dictionaries/" + d; if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".json")) continue;
    for (const e of tasks(dir + "/" + f)) if (e.root === "بيد") (DICT_ROOT[e.dictionary.title] ||= []).push(e);
  }
}
const inv = require(R + "data/sources/inventory.json");
const nsrc = (w) => 1 + w.openiti.length + w.scans.length + w.archive.printedByDate.length;
const kindCount = inv.reduce((t, w) => ((t[w.kind] = (t[w.kind] || 0) + 1), t), {});
const buckets = inv.reduce((t, w) => { const n = Math.min(4, nsrc(w)); t[n] = (t[n] || 0) + 1; return t; }, {});
const gap = inv.filter((w) => nsrc(w) === 1);
const tname = (w) => w.title.split("::")[0].split("=").pop().trim().replace(/\s+/g, " ").slice(0, 26);
const items = require(R + "data/scans/items.json"); const scanList = Array.isArray(items) ? items : Object.values(items);
const stats = require(path.join(HERE, "stats.json"));
const open = (s) => stats.tasks.filter((t) => t.section === s && t.status === "open").reduce((n, t) => n + t.n, 0);

// Bukhari edition differences: one word each.
const jById = new Map(JK.map((h) => [h.id, h])), difs = [];
for (const a of SUL) {
  if (!a.same || a.missing) continue; const b = jById.get(a.same); if (!b) continue;
  const A = (a.isnad + " " + a.matn).split(" "), B = (b.isnad + " " + b.matn).split(" ");
  const fa = new Set(A.map(fold)), fb = new Set(B.map(fold));
  const oa = A.filter((w) => fold(w).length > 2 && !fb.has(fold(w))), ob = B.filter((w) => fold(w).length > 2 && !fa.has(fold(w)));
  if (oa.length === 1 && ob.length === 1 && A.length < 70) difs.push({ s: a, b, wa: oa[0].replace(/[،:«»]/g, ""), wb: ob[0].replace(/[،:«»]/g, "") });
  if (difs.length >= 4) break;
}

// Quotation counts per book, from the citation tasks.
const books = [];
for (const f of fs.readdirSync(R + "data/citation")) {
  if (!f.endsWith(".json") || /Bukhari|Muslim|IbnMaja|IbnHanbal|Muwatta/.test(f)) continue;
  const ts = tasks(R + "data/citation/" + f), c = { quran: 0, poem: 0, other: 0 };
  for (const t of ts) for (const x of t.found || []) c[x.kind === "quran" ? "quran" : x.kind === "poem" ? "poem" : "other"]++;
  if (!ts[0] || !ts[0].book) continue;
  books.push({ title: ts[0].book.title, author: ts[0].book.author, ...c, total: c.quran + c.poem + c.other });
}
books.sort((a, b) => b.total - a.total);

// The Bayan part with a poem and two Quran quotations, copied from the task.
const BAY = tasks(R + "data/citation/0255Jahiz.BayanWaTabyin.Shamela0010614.citation-tasks.json").find((x) => x.id.endsWith("part004"));

// ---------------------------------------------------------------- pieces
const PAGES = [];
const seal = (src, ag, st, size = 46, ev = "") => `<span role="button" tabindex="0" class="seal" data-src="${src}" data-ag="${ag}" data-st="${st}" data-size="${size}"${ev ? ` data-ev="${ev}"` : ""} aria-label="الدليل"></span>`;
const ST = { ok: "موثّق", fork: "تختلف المصادر", lone: "مصدر واحد", std: "النص المعتمد", new: "لم يُفحص بعد" };
const sealLine = (src, ag, st, title, sub, ev) => `<a href="#" class="seal-line" ${ev ? `data-ev="${ev}"` : ""}>${seal(src, ag, st, 40)}<span class="t"><b class="st-${st}">${title}</b><span>${sub}</span></span></a>`;
const AVC = ["#1E4C8F", "#8A6420", "#2E6A39", "#9A2D2B", "#5B3F6E", "#155E52"];
const av = (h, i = 0) => `<span class="av" style="background:${AVC[i % AVC.length]}" title="@${h}">${h[0].toUpperCase()}</span>`;
const served = (names) => `<div class="served"><div class="avs">${names.map(av).join("")}</div><span>خدم هذا النص ${ar(names.length)} مساهمين*</span></div>`;
const drawer = (id, title, s, body) => `<aside class="ev" id="${id}" aria-label="${esc(title)}"><div class="grab"></div><div class="hd">${s}<h3>${title}</h3><button class="x" aria-label="إغلاق">×</button></div><div class="bd">${body}</div></aside>`;
const src = (icon, name, sub, rd = "", cls = "") => `<div class="src"><span class="obj">${I(icon, "big")}</span><div><b>${name}</b><span>${sub}</span></div>${rd ? `<span class="rd ${cls}">${rd}</span>` : "<span></span>"}</div>`;
const rtools = (vow = true) => `<div class="rtools m-chrome-dim" role="toolbar" aria-label="أدوات القراءة"><button data-act="minus" aria-label="أصغر">${I("size")}<span class="lbl">−</span></button><button data-act="plus" aria-label="أكبر"><span class="lbl">+</span></button>${vow ? `<span class="sep"></span><button data-act="vowels">${I("vowel")}<span class="lbl">التشكيل</span></button>` : ""}<span class="sep"></span><button data-act="guide">${I("line")}<span class="lbl">مسطرة</span></button><button data-act="focus">${I("focus")}<span class="lbl">تركيز</span></button></div>`;
const effort = (n) => `<span class="effort" title="الجهد">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;
const sep = `<div class="m-sep">${STAR}</div>`;
const medal = (tier, g, name, how, locked = false) => `<div class="medal${locked ? " locked" : ""}" data-medal data-tier="${tier}" data-g="${g}"><b>${name}</b><span>${how}</span></div>`;
const bar = (parts, h = 8) => `<div class="bar" style="height:${h}px">${parts.map(([c, w]) => `<i class="${c}" style="--w:${w}%"></i>`).join("")}</div>`;
const witnessBox = (data) => `<div class="witness-box" data-w='${JSON.stringify(data).replace(/'/g, "&#39;")}'></div>`;
const cite = (t) => `<div class="cite">${t}</div>`;
const checks = (list) => `<ul class="checks">${list.map(([ok, t]) => `<li class="${ok ? "" : "w"}">${I(ok ? "check" : "fork")}<span>${t}</span></li>`).join("")}</ul>`;

// ---------------------------------------------------------------- shared targets (instead of seasons)
// A shared target is a batch of work everyone fills together. No deadline, nothing lost by resting.
const GOALS = {
  bukhari: { ic: "chain", t: "تشكيل صحيح البخاري من الطبعة السلطانية", s: "ننقل تشكيل الطبعة حرفاً بحرف من صورها", d: 2513, n: 7390, u: "رواية" },
  gap: { ic: "lamp", t: "مصدر ثانٍ لكل عمل له مصدر واحد", s: "حتى لا يبقى نص يقوم على نسخة واحدة", d: 9, n: 46, u: "عملاً" },
  mutanabbi: { ic: "meter", t: "وزن ديوان المتنبي وتشكيله كله", s: "كل بيت بوزنه، اتفق عليه ثلاثة وكلاء", d: 212, n: 340, u: "قصيدة" },
  sultaniyya1: { ic: "scan", t: "كتابة الجزء الأول من السلطانية", s: "صفحة صفحة، يكتبها وكيلان ويتفقان", d: 70, n: 185, u: "صفحة" },
};
const goal = (k, btn = true) => {
  const g = GOALS[k], p = Math.round((g.d / g.n) * 100);
  return `<section class="goal rv"><span class="gi">${I(g.ic, "big")}</span><div><div class="m-row" style="gap:8px"><span class="tag lapis">${I("target")} هدف مشترك</span><b>${g.t}</b></div>${bar([["l", p]], 12)}<span class="m-small m-muted"><b data-count="${g.d}">٠</b> من ${ar(g.n)} ${g.u}* · باقٍ ${ar(g.n - g.d)} · ${g.s}</span></div>${btn ? `<a class="btn" href="contribute.html">أضف وكيلك</a>` : ""}</section>`;
};

const viewer = (img, alt, label) => `<div class="pv" data-viewer tabindex="0"><div class="pv-stage"><img src="${img}" alt="${alt}" draggable="false"><span class="pv-hint">انقر مرتين أو أدر العجلة للتكبير، واسحب للتنقل</span><div class="pv-mini"><img src="${img}" alt=""><i></i></div></div><div class="pv-bar"><button data-z="out" aria-label="تصغير">${I("zout")}</button><span class="pv-z">١٠٠٪</span><button data-z="in" aria-label="تكبير">${I("zin")}</button><button data-z="fit">${I("fit")}<span class="lbl">الصفحة كاملة</span></button><button data-z="100" title="الحجم الأصلي" aria-label="الحجم الأصلي">١:١</button><span class="sp"></span><button data-z="prev" aria-label="الصفحة السابقة">→</button><span class="pv-l">${label}</span><button data-z="next" aria-label="الصفحة التالية">←</button><button data-z="full">${I("full")}<span class="lbl">ملء الشاشة</span></button></div></div>`;

// Partners, in the site's own drawing language: each partner is a source tile, and a thread runs from it to the
// pages where its text is shown, by name and with its source.
const PARTNERS = (() => {
  const P = "partners/";
  const flow = (logo, name, ic, where, what, href, d) => `<div class="pt-flow rv d${d}"><a class="pt-tile" href="${href}" rel="noopener">${logo}<span>${name}</span></a><span class="pt-thread" aria-hidden="true"><i></i></span><a class="pt-dest" href="${ic === "chain" ? "hadith.html" : "quran.html"}"><span class="obj">${I(ic, "big")}</span><span><b>${where}</b><span>${what}</span></span></a></div>`;
  return `<section class="partners rv"><div class="m-row" style="justify-content:space-between"><h2 class="m-h2">شركاؤنا</h2><a class="m-small" href="data.html">المصادر وتراخيصها ←</a></div>
<div class="pt">
  <a class="pt-org rv" href="https://islamiccontent.org" rel="noopener"><span class="pt-plate"><img class="lt" src="${P}islamiccontent.png" alt="جمعية خدمة المحتوى الإسلامي باللغات"><img class="dk" src="${P}islamiccontent-dark.png" alt="جمعية خدمة المحتوى الإسلامي باللغات"></span>
    <b>جمعية خدمة المحتوى الإسلامي باللغات</b><span class="m-small m-muted">فريق IslamHouse.com، وموسوعة الأحاديث النبوية، وموسوعة القرآن الكريم</span>
    <span class="pt-ih"><img src="${P}islamhouse.svg" alt="IslamHouse.com"></span></a>
  <div class="pt-flows">
    ${flow(`<img class="he" src="${P}hadeethenc.webp" alt="HadeethEnc.com">`, "موسوعة الأحاديث النبوية", "chain", "في صفحات الحديث", "شرح الحديث، ومعاني كلماته، وفوائده", "https://hadeethenc.com", 1)}
    ${flow(`<img class="qe lt" src="${P}quranenc.svg" alt="QuranEnc.com"><img class="qe dk" src="${P}quranenc-dark.svg" alt="QuranEnc.com">`, "موسوعة القرآن الكريم", "star", "في صفحات السور", "تفسير كل آية من «المختصر في تفسير القرآن الكريم»", "https://quranenc.com", 2)}
    <p class="m-small m-muted pt-note">${I("check")} يُعرض ما يقدمونه بنصه، ومع ذكر مصدره في كل موضع.</p>
  </div>
</div></section>`;
})();

// ---------------------------------------------------------------- work on this item
// Every kind of task that can be done on one text, from docs/PLAN-sources.md, with its state now and the command
// that gives exactly that task to your agent. ✱ kinds exist today; the others are planned («قريباً»).
const PTS = { 1: 3, 2: 6, 3: 14, 4: 30 };
const SN = { done: "تمّت", busy: "يعمل عليها وكيل الآن", wait: "تنتظر وكيلاً آخر", open: "مفتوحة", soon: "قريباً" };
const HANDLES = ["warraq", "nasikh", "abu_ali", "maha", "sami", "dima"];
const wrow = (r, i) => {
  const cmd = r.sec ? `npx dhad next --section ${r.sec} --prefix ${r.sec}/${r.p}` : "";
  const line = { done: `قُبلت${r.prog ? " بعمل البرنامج" : ""} · ${(r.who || 3) > 0 && !r.prog ? `<span class="avs" style="display:inline-flex">${HANDLES.slice(i % 3, (i % 3) + (r.who || 3)).map(av).join("")}</span>` : ""}`,
    busy: `حجزها وكيل <bdi>@${HANDLES[(i + 2) % 6]}</bdi> قبل ${ar(r.min || 8)} دقائق، وتعود مفتوحة إن لم يُتمّها في ساعة`,
    wait: `${r.of || "اتفق وكيل واحد من اثنين"}: يلزم وكيل آخر يعملها وحده ثم نقارن`,
    open: r.note || "لم يأخذها أحد بعد", soon: "من خطة المصادر، تُفتح حين يجهز فاحصها" }[r.st];
  const btn = r.st === "done" ? `<button class="give ghost" data-toast="يفتح الدليل: من عملها، وما فحصه البرنامج">${I("eye")} الدليل</button>`
    : r.st === "busy" ? `<button class="give" disabled>${I("clock")} محجوزة</button>`
    : r.st === "soon" ? `<button class="give ghost" data-toast="سننبّهك حين تُفتح هذه المهمة">${I("bell")} نبّهني</button>`
    : `<button class="give" data-cmd="${esc(cmd)}">${I("agent")} أعطها وكيلك</button>`;
  return `<div class="wr" data-k="${r.k}" data-s="${r.st}"><span class="wi">${I(r.ic)}</span><div><b>${r.t}${r.now ? ' <span class="tag ok" style="font-size:.66rem">قائمة اليوم ✱</span>' : ""}</b><div class="what">${r.w}</div><div class="what" style="color:var(--ink-2);opacity:.85">${line}</div></div>
<span class="eff">${effort(r.e)}</span><span class="pts">${r.prog ? "—" : ar(Math.round(PTS[r.e] * (r.x || 1)))}<small>${r.prog ? "برنامج" : "نقطة" + (r.x ? " ×" + ar(r.x).replace(".", "٫") : "")}</small></span><span class="st ${r.st}">${r.st === "busy" ? "<i></i>" : r.st === "done" ? I("check") : ""}${SN[r.st]}${r.st === "wait" ? " " + (r.frac || "١/٢") : ""}</span>${btn}
${cmd ? `<div class="wcmd"><code dir="ltr">${esc(cmd)}</code><span>نُسخ. الصقه في Claude Code أو Codex، ويأخذ وكيلك هذه المهمة بعينها.</span></div>` : ""}</div>`;
};
// Little drawings of the item's parts; each zone carries pins for its tasks, coloured by state.
const ART = {
  matrix: (rows, cols) => `<div class="amx" style="grid-template-columns:repeat(${cols.length},1fr)">${Array.from({ length: rows }, (_, y) => cols.map((s, x) => { const st = s === "busy" ? (y < 4 ? "done" : y === 4 ? "busy" : "open") : s === "wait" ? (y < 6 ? "wait" : "open") : s; return `<i class="s-${st}" style="animation-delay:${(y * cols.length + x) * 25}ms"></i>`; }).join("")).join("")}</div>`,
  lines: (n, hi = -1) => `<div class="aln">${Array.from({ length: n }, (_, i) => `<i style="width:${[92, 100, 84, 96, 70, 88][i % 6]}%"${i === hi ? ' class="hi"' : ""}></i>`).join("")}</div>`,
  chain: (n) => `<svg class="ach" viewBox="0 0 220 60">${Array.from({ length: n }, (_, i) => { const x = 200 - i * (180 / (n - 1)); return `${i ? `<path d="M${x} 30H${x + 180 / (n - 1)}" stroke="var(--gold-line)" stroke-width="2"/>` : ""}<circle cx="${x}" cy="30" r="${i === n - 1 ? 11 : 8}" fill="${i < 3 ? "var(--lapis)" : "var(--sheet)"}" stroke="var(--lapis)" stroke-width="2"/>`; }).join("")}</svg>`,
  books: (list) => `<div class="abk">${list.map(([c, h, l]) => `<span style="background:${c};height:${h}px"${l ? ' class="lone"' : ""}></span>`).join("")}</div>`,
  words: (n, st) => `<div class="awd">${Array.from({ length: n }, (_, i) => `<i class="s-${st(i)}" style="width:${18 + ((i * 13) % 26)}px"></i>`).join("")}</div>`,
  dots: (n) => `<svg class="ach" viewBox="0 0 220 70"><circle cx="110" cy="35" r="9" fill="var(--gold-line)"/>${Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283, x = 110 + Math.cos(a) * 80, y = 35 + Math.sin(a) * 25; return `<path d="M110 35L${x.toFixed(0)} ${y.toFixed(0)}" stroke="var(--rule)" stroke-dasharray="3 3"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="5" fill="${i < 3 ? "var(--ok)" : "var(--sheet)"}" stroke="var(--ok)"/>`; }).join("")}</svg>`,
  lock: (t) => `<div class="alk">${I("lock", "big")}<span>${t}</span></div>`,
  page: () => `<div class="apg"><i></i><i></i><i class="hi"></i><i></i><i></i><i></i></div>`,
  root: (l) => `<div class="art-root">${l.map((c) => `<span>${c}</span>`).join("")}</div>`,
};
function workPanel(o) {
  const rows = o.zones.flatMap((z) => z.rows);
  const c = rows.reduce((t, r) => ((t[r.st] = (t[r.st] || 0) + 1), t), {});
  const sum = ["done", "busy", "wait", "open", "soon"].filter((s) => c[s]).map((s) => `<span class="st ${s}">${s === "busy" ? "<i></i>" : ""}${ar(c[s])} ${{ done: "تمّت", busy: "الآن", wait: "تنتظر وكيلاً آخر", open: "مفتوحة", soon: "قريباً" }[s]}</span>`).join("");
  let i = 0;
  return `<section class="work rv" id="work"${o.closed ? ' data-closed' : ""}>
<div class="wh"><h3>${I("agent")} ${o.title || "العمل على هذا النص"} <span class="m-muted m-small" style="font-family:var(--f-body);font-weight:400">${ar(rows.length)} نوعاً من العمل</span></h3><div class="m-row" style="gap:6px">${sum}</div>${I("chev", "chev")}</div>
<p class="m-small m-muted" style="margin:0 18px 12px">${o.lead || "كل ما يمكن أن يعمله وكيل على هذا النص، وحاله الآن. اضغط علامة في الرسم لترى مهمتها، أو أعطِ وكيلك المهمة التي تريدها بعينها."}</p>
<div class="wmap">${o.zones.map((z) => `<div class="zone"><div class="zh"><b>${z.t}</b><span>${(() => { const d = z.rows.filter((r) => r.st === "done").length; return !z.rows.length ? "لا عمل عليه" : d ? `تمّ ${ar(d)} من ${ar(z.rows.length)}` : `${ar(z.rows.length)} لم تتم بعد`; })()}</span></div><div class="zart">${z.art}</div><div class="zpins">${z.rows.map((r) => `<button class="pin s-${r.st}" data-k="${r.k}" title="${esc(r.t)}: ${SN[r.st]}">${I(r.ic)}</button>`).join("")}</div></div>`).join("")}</div>
${o.never ? `<div class="never">${I("shield")}<span>${o.never}</span></div>` : ""}
<div class="wfilter" data-wf><a class="chip on" data-f="all">الكل</a><a class="chip" data-f="open wait">لوكيلك الآن <span class="n">${ar((c.open || 0) + (c.wait || 0))}</span></a><a class="chip" data-f="done busy">تمّت أو تجري</a><a class="chip" data-f="soon">قريباً</a></div>
<div class="rows">${o.zones.map((z) => `<div class="wzt">${z.t}</div>${z.rows.map((r) => wrow(r, i++)).join("")}`).join("")}</div>
<div class="wfoot">${I("target")}<span>${o.foot || "تريد عملاً من نوع واحد على هذا الديوان كله؟"} <code dir="ltr">${o.footCmd || ""}</code></span></div>
</section>`;
}
// Tasks shared by every kind of text (PLAN-sources: «For every kind of text»).
const SRC_ROWS = (p, st = {}) => [
  { k: "type", ic: "scan", t: "كتابة صفحات المطبوع", w: p.print ? `${p.print}: يكتبها وكيلان ويتفقان، فتصير نسخة أخرى` : "يكتب وكيلان الصفحة نفسها ويتفقان", e: 4, st: st.type || "open", sec: "scan", p: p.scan || "x", x: 1.5 },
  { k: "place", ic: "layers", t: "وضع مصدر في مكانه", w: "يضع وحدة من نسخة جديدة حيث لم يقدر البرنامج: قصيدة قُسمت بغير تقسيمنا، أو رواية بغير رقمها", e: 3, st: st.place || "soon" },
  { k: "harakat", ic: "vowel", t: "نقل تشكيل المطبوع", w: "الحروف كما هي، ويُضاف التشكيل من الطبعة فقط، ويتفق وكيلان علامة بعلامة", e: 4, st: st.harakat || "soon" },
  { k: "anchor", ic: "pin", t: "الربط بالصفحة", w: "الجزء والصفحة في كل طبعة، للاستشهاد", e: 1, st: st.anchor || "soon" },
  { k: "record", ic: "tag", t: "سجل الطبعة", w: "المحقق والناشر والمكان والسنة من صورة صفحة العنوان", e: 1, st: st.record || "done", who: 2 },
  { k: "copying", ic: "fork", t: "من نسخ عن من", w: "أي النسخ الرقمية منقولة من المطبوع نفسه، بالأخطاء المشتركة", e: 2, st: st.copying || "soon" },
];
const MW = "0354Mutanabbi.Diwan.JK007610/p0119", AW = "0231AbuTamam.Diwan.JK007583/p0032";
const poemWork = (w, fork) => workPanel({
  title: "العمل على هذه القصيدة",
  zones: [
    { t: "كل بيت", art: ART.matrix(9, ["done", "busy", "wait", "open", "open"]), rows: [
      { k: "meter", ic: "meter", t: "الوزن والتشكيل", w: "تشكيل كل بيت ووزنه، يفحصه برنامج العروض", e: 2, st: "done", sec: "meter", p: w },
      { k: "irab", ic: "root", t: "الإعراب", w: "إعراب كل كلمة، يفحصه برنامج النحو على التشكيل المعتمد", e: 3, st: "busy", min: 12, sec: "irab", p: w },
      { k: "gloss", ic: "book", t: "الغريب", w: "معاني الكلمات الصعبة، من المعاجم", e: 2, st: "wait", frac: "٢/٣", of: "اتفق وكيلان من ثلاثة", sec: "gloss", p: w },
      { k: "rhet", ic: "star", t: "البلاغة", w: "التشبيه والاستعارة والكناية في كل بيت", e: 2, st: "open", sec: "rhetoric", p: w },
      { k: "lemma", ic: "root", t: "أصول الكلمات", w: "جذر كل كلمة ووزنها الصرفي", e: 2, st: "open", sec: "lemma", p: w },
    ] },
    { t: "القصيدة كلها", art: ART.lines(6), rows: [
      { k: "purpose", ic: "target", t: "الغرض", w: "مدح أو رثاء أو فخر…، بدليل من أبياتها", e: 1, st: "done", sec: "purpose", p: w },
      { k: "occasion", ic: "quote", t: "مناسبة القصيدة", w: "القصة التي ترويها الكتب عنها، بنصها", e: 3, st: "soon" },
      { k: "sharh", ic: "link", t: "الربط بالشروح", w: "كل بيت بموضع شرحه عند الواحدي والعكبري", e: 3, st: "soon" },
      { k: "lost", ic: "lamp", t: "أبيات ضائعة", w: "أبيات تنسبها الكتب للشاعر وليست في ديوانه، بالوزن والقافية نفسيهما", e: 4, st: "soon" },
    ] },
    { t: "في كتب الأدب", art: ART.books([["#2F5A4A", 44], ["#2F5A4A", 38], ["#6B5320", 46], ["#2F5A4A", 34], ["#5B3F6E", 40]]), rows: [
      { k: "wit", ic: "quote", t: "شواهد البيت في الكتب", w: "كل كتاب يقتبس البيت، بلفظه: إملاء أو كلمة أو ترتيب", e: 3, st: fork ? "open" : "soon", x: fork ? 1.5 : 0, sec: fork ? "citation" : "", p: w },
      { k: "who", ic: "person", t: "من قالها", w: "حين تختلف الكتب في نسبة بيت، ما يقوله كل كتاب قبل الاقتباس", e: 2, st: "soon" },
      ...(fork ? [{ k: "difev", ic: "fork", t: "دليل الاختلاف «للأبعد / الأبعد»", w: "ما يشهد لكل قراءة من الشروح والمعاجم، منقولاً بنصه. لا يختار الوكيل قراءة", e: 3, st: "open", x: 2, sec: "evidence", p: w, note: "أول مهمة على هذا البيت · الحاجة ×٢" }] : []),
    ] },
    { t: "نسخ الديوان", art: ART.books(fork ? [["#7A3E2B", 50], ["#7A3E2B", 44]] : [["#7A3E2B", 50], ["#7A3E2B", 44], ["#7A3E2B", 56]]), rows: SRC_ROWS({ print: "طبعة ١٢٧٧هـ*", scan: "mutanabbi-1277/p0212" }, { type: fork ? "open" : "wait", anchor: "open" }) },
  ],
  footCmd: `npx dhad next --section meter --prefix meter/${w.split("/")[0]}`, foot: "عمل من نوع واحد على الديوان كله؟",
});
const hadithWork = () => workPanel({
  title: "العمل على هذه الرواية",
  never: "لا مهمة هنا تحكم على حديث، ولا يكتب وكيل حرفاً من نصه: النص من الطبعة، والتشكيل من الطبعة.",
  zones: [
    { t: "السند", art: ART.chain(6), rows: [
      { k: "isnad", ic: "chain", t: "تقطيع السند", w: "الرواة بالترتيب، وصيغ الأداء بينهم", e: 3, st: "done", sec: "isnad", p: "bukhari/1356" },
      { k: "names", ic: "person", t: "تمييز الرواة", w: "كل اسم إلى صاحبه في تقريب التهذيب", e: 2, st: "wait", sec: "names", p: "bukhari/1356" },
      { k: "narr", ic: "book", t: "الرواة في كتب أخرى", w: "ترجمة كل راوٍ في تهذيب الكمال والكاشف بجانب التقريب، وما تتفق عليه", e: 3, st: "open", sec: "bio", p: "taqrib/6415" },
    ] },
    { t: "المتن", art: ART.lines(4, 2), rows: [
      { k: "gloss", ic: "book", t: "الغريب", w: "معاني الكلمات الصعبة في الرواية", e: 2, st: "done", sec: "gloss", p: "bukhari/1356" },
      { k: "rhet", ic: "star", t: "البلاغة", w: "ما في المتن من تشبيه وكناية", e: 2, st: "open", sec: "rhetoric", p: "bukhari/1356" },
      { k: "nihaya", ic: "root", t: "من كتب غريب الحديث", w: "مادة الكلمة في النهاية لابن الأثير وغريب أبي عبيد", e: 2, st: "soon" },
      { k: "sharh", ic: "link", t: "الربط بالشروح", w: "موضع الرواية في فتح الباري وشرح النووي", e: 3, st: "soon" },
    ] },
    { t: "الطبعات", art: ART.books([["#6B5320", 52], ["#6B5320", 46]]), rows: [
      { k: "harakat", ic: "vowel", t: "نقل تشكيل السلطانية", w: "التشكيل من صورة ج٢ ص١١١، والحروف لا تتغير", e: 4, st: "busy", min: 20, x: 1.5 },
      { k: "difev", ic: "fork", t: "دليل الاختلاف «وكان / كان»", w: "ما في الشروح عن القراءتين، منقولاً بنصه. تُعرض القراءتان ولا يُرجَّح شيء", e: 3, st: "open", x: 2, sec: "evidence", p: "bukhari/1356" },
      { k: "place", ic: "layers", t: "وضع الطبعات الأخرى", w: "الرواية في ٢٧ نسخة أخرى من الكتب الثمانية في OpenITI", e: 3, st: "open", sec: "citation", p: "bukhari/1356" },
      { k: "anchor", ic: "pin", t: "الربط بالصفحة", w: "ج٢ ص١١١ في السلطانية", e: 1, st: "done", prog: 1 },
    ] },
    { t: "في كتب أخرى", art: ART.dots(7), rows: [
      { k: "takhrij", ic: "map", t: "الرواية في كتب أخرى", w: "عند الدارمي وابن حبان والبيهقي: يربطها البرنامج بالألفاظ، ويؤكد الوكيل أن السند ينتهي إلى الصحابي نفسه", e: 3, st: "soon" },
      { k: "copying", ic: "fork", t: "من نسخ عن من", w: "أي النسخ الرقمية من الطبعة نفسها", e: 2, st: "soon" },
    ] },
  ],
  footCmd: "npx dhad next --section isnad --prefix isnad/bukhari", foot: "أسانيد البخاري كلها؟",
});
const quranWork = () => workPanel({
  title: "العمل حول هذه السورة",
  lead: "نص القرآن الكريم لا يعمل عليه وكيل. العمل كله حول النص: إعرابه، وغريبه، ومواضعه في التفاسير والكتب.",
  zones: [
    { t: "النص", art: ART.lock("من تنزيل، كما هو"), rows: [] },
    { t: "كل كلمة", art: ART.words(14, (i) => (i < 9 ? "done" : i < 11 ? "wait" : "open")), rows: [
      { k: "irab", ic: "root", t: "الإعراب", w: "يفحصه برنامج النحو على تشكيل تنزيل نفسه", e: 3, st: "wait", sec: "irab", p: "quran/s001" },
      { k: "books", ic: "book", t: "الإعراب في الكتب", w: "إعراب الكلمة بجانب النحاس والعكبري ومدونة القرآن العربية، وما يتفق منها", e: 3, st: "soon" },
    ] },
    { t: "كل آية", art: ART.words(7, (i) => (i < 7 ? "done" : "open")), rows: [
      { k: "gharib", ic: "book", t: "الغريب", w: "معاني الألفاظ، من كتب الغريب والمعاجم", e: 2, st: "done", sec: "quran", p: "quran/s001" },
      { k: "tafsir", ic: "layers", t: "التفاسير على الآيات", w: "الطبري وابن كثير والبغوي والقرطبي، مقسومة آية آية", e: 3, st: "soon" },
    ] },
    { t: "في الكتب", art: ART.dots(6), rows: [
      { k: "cite", ic: "quote", t: "مواضع الآيات في الكتب", w: "أين تقتبس كتب الأدب هذه الآيات", e: 1, st: "done", prog: 1 },
    ] },
  ],
  footCmd: "npx dhad next --section irab --prefix irab/quran", foot: "إعراب القرآن كله؟",
});
const entryWork = () => workPanel({
  title: "العمل على هذه المادة",
  zones: [
    { t: "المادة", art: `<div class="aseg"><i style="flex:2;background:var(--lapis-soft)"></i><i style="flex:3;background:var(--gold-soft)"></i><i style="flex:1;background:var(--ok-soft)"></i><i style="flex:2;background:var(--lapis-soft)"></i></div>`, rows: [
      { k: "split", ic: "layers", t: "تقسيم المادة", w: "الصيغ والمعاني والشواهد، كل جزء بلونه", e: 2, st: "done", sec: "dictionary", p: "lisan/بيد" },
      { k: "ev", ic: "quote", t: "الشواهد", w: "كل بيت أو آية أو حديث في المادة، إلى مصدره", e: 3, st: "wait", sec: "evidence", p: "lisan/بيد" },
      { k: "lemma", ic: "root", t: "الأصل", w: "الكلمات إلى جذورها", e: 2, st: "open", sec: "lemma", p: "lisan/بيد" },
      { k: "morph", ic: "meter", t: "الصرف", w: "وزن كل صيغة", e: 2, st: "busy", min: 5, sec: "morph", p: "lisan/بيد" },
    ] },
    { t: "عبر المعاجم", art: ART.dots(9), rows: [
      { k: "sense", ic: "map", t: "المعنى الواحد في المعاجم", w: "أي المعاجم تذكر المعنى نفسه، بألفاظ كل معجم", e: 3, st: "open", x: 1.5, sec: "dictionary", p: "sense/بيد" },
      { k: "first", ic: "clock", t: "أول استعمال", w: "أقدم كتاب مؤرَّخ يستعمل الكلمة بهذا المعنى", e: 3, st: "soon" },
      { k: "eds", ic: "print", t: "المادة في كل طبعة", w: "المادة نفسها في طبعات المعجم", e: 1, st: "soon" },
    ] },
    { t: "نسخ المعجم", art: ART.books([["#1E4C8F", 52], ["#1E4C8F", 44]]), rows: SRC_ROWS({ print: "لسان العرب، بولاق ١٣٠٠هـ*", scan: "lisan-bulaq/p0310" }, { anchor: "open" }) },
  ],
  footCmd: "npx dhad next --section dictionary --prefix dictionary/lisan", foot: "لسان العرب كله؟",
});
const partWork = () => workPanel({
  title: "العمل على هذا الجزء",
  zones: [
    { t: "النص", art: `<div class="aln">${[92, 100, 60, 96, 84, 100].map((w, i) => `<i style="width:${w}%"${i === 2 ? ' class="q1"' : i === 4 ? ' class="q2"' : ""}></i>`).join("")}</div>`, rows: [
      { k: "cite", ic: "quote", t: "الاقتباسات", w: "كل بيت وآية في الجزء إلى مصدره، مطابقاً حرفاً بحرف", e: 3, st: "done", sec: "citation", p: "0255Jahiz.BayanWaTabyin.Shamela0010614/part004" },
      { k: "struct", ic: "layers", t: "البنية", w: "الأبواب والأخبار وحدودها", e: 2, st: "wait", sec: "structure", p: "0255Jahiz.BayanWaTabyin.Shamela0010614/part004" },
      { k: "saj", ic: "meter", t: "السجع", w: "الفواصل المسجوعة في النثر", e: 2, st: "open", sec: "saj", p: "0255Jahiz.BayanWaTabyin.Shamela0010614/part004" },
    ] },
    { t: "الأعلام", art: ART.dots(5), rows: [
      { k: "wd", ic: "globe", t: "الأعلام والأماكن", w: "كل اسم إلى مدخله في ويكي بيانات، بتواريخه", e: 2, st: "soon" },
    ] },
    { t: "من يقتبسه", art: ART.books([["#2F5A4A", 40], ["#2F5A4A", 48], ["#6B5320", 36]]), rows: [
      { k: "quotes", ic: "map", t: "من يقتبس الجاحظ", w: "الكتب المتأخرة التي تنقل من هذا الجزء، وتنسبه إليه", e: 3, st: "soon" },
    ] },
    { t: "نسخ الكتاب", art: ART.books([["#2F5A4A", 52], ["#2F5A4A", 46], ["#2F5A4A", 50], ["#2F5A4A", 42]]), rows: SRC_ROWS({ print: "طبعة ١٣١٣هـ*", scan: "bayan-1313/p0201" }, { place: "open", anchor: "open" }) },
  ],
  footCmd: "npx dhad next --section citation --prefix citation/0255Jahiz", foot: "كتب الجاحظ كلها؟",
});
const textWork = () => workPanel({
  title: "العمل على هاتين البطاقتين",
  zones: [
    { t: "الراوي", art: `<div class="alk">${I("person", "big")}<span>ابن حجر، تقريب التهذيب</span></div>`, rows: [
      { k: "bio", ic: "person", t: "الترجمة", w: "الاسم والطبقة وسنة الوفاة، من نص التقريب", e: 1, st: "done", sec: "bio", p: "taqrib/7301" },
      { k: "across", ic: "book", t: "الراوي في كتب أخرى", w: "ترجمته في الكاشف وتهذيب الكمال، وما تتفق عليه من وفاة وطبقة", e: 3, st: "open", sec: "bio", p: "kashif/7301" },
      { k: "wd", ic: "globe", t: "ويكي بيانات", w: "الربط بمدخله، والتواريخ توافق النص", e: 2, st: "soon" },
    ] },
    { t: "المثل", art: ART.books([["#5B3F6E", 46], ["#5B3F6E", 40], ["#5B3F6E", 36]]), rows: [
      { k: "prov", ic: "quote", t: "المثل وقصته", w: "المثل ومعناه وقصته، من مجمع الأمثال", e: 1, st: "wait", sec: "proverb", p: "maydani/0005" },
      { k: "pacross", ic: "map", t: "المثل في كتب الأمثال", w: "عند الميداني والعسكري وأبي عبيد، وقصة كل منهم بنصها", e: 2, st: "open", sec: "proverb", p: "askari/0005" },
    ] },
  ],
  footCmd: "npx dhad next --section bio", foot: "تراجم الرواة كلها؟",
});
const scanWork = () => workPanel({
  title: "العمل على هذه الصفحة",
  zones: [
    { t: "هذه الصفحة", art: ART.page(), rows: [
      { k: "type", ic: "scan", t: "كتابة الصفحة", w: "يكتبها وكيلان كل منهما وحده، ثم نقارن", e: 4, st: "wait", x: 1.5, sec: "scan", p: "bukhari-sultaniyya-1/p0106" },
      { k: "harakat", ic: "vowel", t: "نقل التشكيل", w: "تشكيل الروايات ٤٩٥ إلى ٤٩٨ من هذه الصورة", e: 4, st: "busy", min: 20 },
      { k: "anchor", ic: "pin", t: "الربط بالروايات", w: "أي الروايات على هذه الصفحة", e: 1, st: "done", prog: 1 },
    ] },
    { t: "الجزء الأول", art: `<div class="tiles mini">${Array.from({ length: 60 }, (_, i) => `<i data-t="${i < 22 ? "t2" : i < 36 ? "t1" : ""}"></i>`).join("")}</div>`, rows: [
      { k: "next", ic: "scan", t: "الصفحات التالية", w: "١١٥ صفحة لم تُكتب بعد", e: 4, st: "open", x: 1.5, sec: "scan", p: "bukhari-sultaniyya-1" },
      { k: "place", ic: "layers", t: "عدّ الجزء نسخة للعمل", w: "حين تتم صفحاته، يصير مصدراً لصحيح البخاري", e: 3, st: "soon" },
    ] },
    { t: "الكتاب", art: ART.books([["#6B5320", 52], ["#6B5320", 48], ["#6B5320", 50]]), rows: [
      { k: "record", ic: "tag", t: "سجل الطبعة", w: "بولاق ١٣١١هـ، من صفحة العنوان", e: 1, st: "done", who: 2 },
      { k: "copying", ic: "fork", t: "من نسخ عن من", w: "أي النسخ الرقمية منقولة من هذه الطبعة", e: 2, st: "soon" },
    ] },
  ],
  footCmd: "npx dhad next --section scan --prefix scan/bukhari-sultaniyya", foot: "صفحات السلطانية كلها؟",
});

// A narrow reading column leaves room at its side: the rail lists the work on this text and its state, beside the text.
const railHtml = (w) => { const ps = [...w.matchAll(/<button class="pin s-(\w+)" data-k="([\w-]+)" title="([^":]+)/g)]; return `<div class="railbox"><nav class="rail" aria-label="العمل على هذا النص"><b>${I("agent")} العمل هنا</b>${ps.map(([, s, k, t]) => `<a href="#work" data-goto="${k}" class="s-${s}"><i></i><span>${t}</span></a>`).join("")}<a class="more" href="#work">${I("target")} أعطِ وكيلك مهمة بعينها</a></nav></div>`; };
// The shell of every page: one header, one footer, the star and the girih ground drawn once.
const FONTS = "https://fonts.googleapis.com/css2?family=Kufam:wght@500;600;700;800&family=Noto+Kufi+Arabic:wght@400;500;700&family=Noto+Naskh+Arabic:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap";
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="c-star" viewBox="0 0 100 100"><rect x="21" y="21" width="58" height="58"/><rect x="21" y="21" width="58" height="58" transform="rotate(45 50 50)"/></symbol>
<pattern id="c-girih" width="64" height="64" patternUnits="userSpaceOnUse"><g fill="none" stroke="#E9B44C" stroke-width="1.3" opacity=".42"><rect x="18" y="18" width="28" height="28"/><rect x="18" y="18" width="28" height="28" transform="rotate(45 32 32)"/><path d="M0 32H9M55 32H64M32 0V9M32 55V64"/></g></pattern>
</defs></svg>`;
const GIRIH = `<svg class="c-girih" aria-hidden="true"><rect width="100%" height="100%" fill="url(#c-girih)"/></svg>`;
const CSTAR = (cls = "st", style = "") => `<svg class="${cls}" aria-hidden="true"${style ? ` style="${style}"` : ""}><use href="#c-star" class="c-star"/></svg>`;
const NAV = [["library.html", "المكتبة", ["library", "search"]], ["quran.html", "القرآن", ["quran"]], ["hadith-home.html", "الحديث", ["hadith-home", "hadith"]], ["browse.html", "الشعر", ["browse", "poem", "poem-fork"]], ["dictionaries.html", "المعاجم", ["dictionaries", "entry"]], ["part.html", "كتب الأدب", ["part", "books", "text", "indexes"]], ["scan.html", "المطبوعات", ["scan"]], ["quality.html", "الجودة", ["quality", "diffs", "states", "sources", "programs"]]];
const header = (slug) => `<header class="c-top"><div class="in">
<a class="c-logo" href="home.html" aria-label="ضاد، الرئيسة">${CSTAR("")}<b>ضاد</b></a>
<nav class="c-nav" aria-label="الأقسام">${NAV.map(([h, t, on]) => `<a href="${h}"${on.includes(slug) ? ' class="on" aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
<div class="tools"><a class="c-icon" href="search.html" aria-label="ابحث">${I("search")}</a><button class="c-icon" data-c-theme aria-label="الوضع الداكن أو الفاتح">${I("lamp")}</button><a class="btn" href="contribute.html" style="min-height:44px;padding:6px 18px">ساهم بوكيلك</a><button class="c-icon c-menu" data-c-menu aria-expanded="false" aria-label="القائمة">${I("layers")}</button></div></div>
<nav class="c-drawer" aria-label="الأقسام"><a class="cta" href="contribute.html">ساهم بوكيلك</a>${NAV.map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}<a href="community.html">المجتمع</a><a href="data.html">البيانات</a><a href="about.html">عن ضاد</a></nav></header>`;
const footer = `<footer class="c-foot">${GIRIH}<div class="in">
<div><span class="logo">${CSTAR("")}ضاد</span><p style="margin:8px 0 0;opacity:.9;max-width:26em">مكتبة عربية مفتوحة: نصوص التراث بمصادرها، يخدمها الوكلاء ويتحقق منها الناس.</p></div>
<div><b>اقرأ</b><a href="quran.html">القرآن الكريم</a><a href="hadith-home.html">الحديث</a><a href="browse.html">الشعر</a><a href="dictionaries.html">المعاجم</a></div>
<div><b>ساهم</b><a href="contribute.html">ابدأ بوكيلك</a><a href="community.html">المجتمع</a><a href="sources.html">اقترح مصدراً</a><a href="programs.html">البرامج</a></div>
<div><b>المشروع</b><a href="about.html">عن ضاد</a><a href="data.html">البيانات المفتوحة</a><a href="quality.html">الجودة</a><a href="states.html">الحالات</a></div></div>
<div class="note">نموذج تصميم، الاتجاه «ج: الهندسة». النصوص منقولة آلياً من بيانات ضاد؛ ما عليه * توضيحي يريك شكل العمل حين يتم.</div></footer>`;
function page(slug, title, body, o = {}) {
  PAGES.push({ slug, title, desc: o.desc || "", group: o.group || "" });
  if (o.work) { const m = o.work.match(/data-s="(open|wait)"/g) || []; o.workSum = `${ar(m.length)} مهام مفتوحة هنا`; }
  body = body.replace(/>· /g, ">").replace(/ · /g, "، "); if (o.after) o.after = o.after.replace(/ · /g, "، ");
  const cases = (o.cases || []).map(([h, t], i) => `<a href="${h}"${i === 0 ? ' class="on"' : ""}>${t}</a>`).join("");
  const v = Date.now() % 1e6;
  return [slug, `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>نموذج ج: ${title} | ضاد</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<link rel="stylesheet" href="c.css?v=${v}">
</head><body>${DEFS}${o.read ? '<div class="progress"></div>' : ""}
${header(slug)}
<div class="mockbar m-chrome"><div class="in"><b>نموذج ج</b><span class="lbl">${title}</span>${cases ? `<span class="cases">${cases}</span>` : ""}<span class="sp"></span><a href="./">كل الشاشات</a></div></div>
<main id="main" class="m-wrap" style="padding-top:30px;padding-bottom:40px">${o.rail && o.work ? railHtml(o.work) : ""}${body}${o.work ? `<div class="m-gap"></div>${o.work}` : ""}</main>
${o.work ? `<a class="workfab m-chrome-dim" href="#work">${I("agent")}<span>${o.workSum}</span></a>` : ""}${o.after || ""}
${footer}
<script src="mock.js?v=${v}"></script><script src="c.js?v=${v}"></script></body></html>`];
}
const out = [];

// ---------------------------------------------------------------- 1. home
// The slogan's word turns, and the card beside it turns with it: each word shows its kind of text at work.
{
  const hw = H495.matn.split(" "), hk = hw.findIndex((w) => fold(w).includes("تمر"));
  const jw = (H473.matn.split(" ").find((w) => fold(w).includes("يمر")) || "").replace(/[،:«»]/g, "");
  const hseg = hw.slice(Math.max(0, hk - 6), hk + 5).map((w, i) => (i === Math.min(6, hk) ? `<mark class="fork-w">${esc(w.replace(/[،:«»]/g, ""))}</mark>` : esc(w))).join(" ");
  const BQ = BAY.found.find((f) => f.kind === "poem"), bq = BAY.text.slice(BQ.start, BQ.end).replace(/«\d+»/g, "").replace(/[#\n]/g, "").split("%~%").map((s) => s.trim());
  const bqRef = BQ.refs[0].match(/p0*(\d+)#(\d+)/);
  const ALF = tasks(R + "data/citation/0769IbnCaqilBahaDinMisri.SharhCalaAlfiyya.Shamela0009904.citation-tasks.json").find((x) => x.id.endsWith("part001"));
  const ai = ALF.text.indexOf("كلامنا لفظ مفيد"), alf = ALF.text.slice(ai, ALF.text.indexOf("\n", ai)).replace(/\(\d+\)/g, "").split(" ... ").map((s) => s.trim());
  const typed = (H495.isnad + " " + H495.matn).split(" "); const tl = []; for (let i = 0; i < 30; i += 6) tl.push(typed.slice(i, i + 6).join(" "));
  const others = Object.keys(DICT_ROOT);
  const scene = (label, word, kind, inner, note) => `<div class="scene" data-label="${label}"><div class="kind">${kind}</div><div class="mid">${inner}</div><div class="note">${note}</div></div>`;
  const scenes = [
    scene("آيات بنص تنزيل", "آية", `${I("star")} القرآن الكريم، سورة الفاتحة<span class="sealwrap">${seal(1, 0, "std", 40)}</span>`,
      `<div class="txt" style="font-size:1.3rem;line-height:2.3">${FAT.lines.slice(1, 5).map((l) => `${esc(l.sadr)} <span class="an">${ar(l.n)}</span>`).join(" ")}</div><div class="m-row" style="justify-content:center;gap:8px"><span class="chip-fly">${I("lock")} النص كما هو، لا يعمل عليه وكيل</span><span class="chip-fly" style="transition-delay:.2s">${I("book")} التفسير: المختصر</span><span class="chip-fly" style="transition-delay:.4s">${I("root")} الإعراب بجانب النص</span></div>`,
      "النص المعتمد من تنزيل حرفاً بحرف، والتفسير والإعراب بجانبه لا فيه"),
    scene("رواية في طبعتين", "رواية", `${I("chain")} صحيح البخاري، رقم ٤٩٥ في السلطانية<span class="sealwrap">${seal(2, 0, "fork", 40)}</span>`,
      `<div class="txt" style="font-size:1.2rem">${hseg}</div><div class="m-row" style="justify-content:center;gap:10px"><span class="chip-fly">${I("print")} السلطانية: <b>${esc(hw[hk].replace(/[،:«»]/g, ""))}</b></span><span class="chip-fly" style="transition-delay:.3s">${I("digital")} طبعة البغا: <b>${esc(jw)}</b></span></div>`,
      "تختلف الطبعتان في نقط حرف، فتُعرض القراءتان بمصدريهما ولا يُرجَّح شيء آلياً"),
    scene("بيت بوزنه ومصادره", "بيت", `${I("quill")} المتنبي، الديوان، القصيدة ١١٩<span class="sealwrap">${seal(3, 3, "ok", 40)}</span>`,
      `<div class="txt"><div>${esc(V6a)}</div><div>${esc(V6b)}</div></div><div class="beats" data-feet='[{"n":"مستفعلن","p":"LLSL"},{"n":"فاعلن","p":"LSL"},{"n":"مستفعلن","p":"LLSL"},{"n":"فعِلن","p":"SSL"}]' style="justify-content:center"></div>`,
      "ثلاثة مصادر تقرؤه بحروفه نفسها، وثلاثة وكلاء اتفقوا على تشكيله ووزنه"),
    scene("جذر في تسعة معاجم", "جذر", `${I("root")} الجذر في المعاجم<span class="sealwrap"><span class="tag gold">${ar(others.length)} معاجم</span></span>`,
      `<div class="orbit"><div class="root-tiles">${["ب", "ي", "د"].map((c, i) => `<span style="transition-delay:${i * 0.12}s">${c}</span>`).join("")}</div>${others.slice(0, 9).map((o, i) => { const a = (i / 9) * 6.283 - 1.57; return `<span class="dn" style="left:calc(50% + ${(Math.cos(a) * 42).toFixed(1)}% - 3.5em);top:calc(50% + ${(Math.sin(a) * 40).toFixed(1)}% - .8em);transition-delay:${0.3 + i * 0.08}s">${esc(o)}</span>`; }).join("")}</div>`,
      "المادة نفسها في كل معجم، جنباً إلى جنب، من الصحاح إلى تاج العروس"),
    scene("اقتباس إلى مصدره", "اقتباس", `${I("quote")} الجاحظ، البيان والتبيين، الجزء ٤<span class="sealwrap"><span class="tag ok">${I("check")} مطابق حرفياً</span></span>`,
      `<div class="txt" style="font-size:1.15rem;background:var(--lapis-soft);border-radius:12px;padding:6px 10px">${bq.map(esc).join(" &nbsp;&nbsp; ")}</div><svg viewBox="0 0 300 40" style="width:60%;margin:0 auto;display:block"><path class="draw" style="--len:200" d="M150 0 C150 22 150 22 150 40" stroke="var(--lapis)" stroke-width="2" fill="none" stroke-dasharray="4 4"/></svg><div class="m-row" style="justify-content:center"><span class="chip-fly">${I("quill")} شعر أبي حية النميري، القصيدة ${ar(+bqRef[1])}، البيت ${ar(+bqRef[2])}</span></div>`,
      `${ar(stats.quotes)} اقتباساً في كتب الأدب، كل واحد يأخذك إلى موضعه من مصدره`),
    scene("قاعدة بشاهدها", "قاعدة", `${I("book")} ألفية ابن مالك، في شرح ابن عقيل<span class="sealwrap"><span class="tag gold">النحو</span></span>`,
      `<div class="txt"><div><span class="pos-a">${esc(alf[0])}</span></div><div><span class="pos-b">${esc(alf[1] || "")}</span></div></div><div class="m-row" style="justify-content:center;gap:8px"><span class="chip-fly">${I("meter")} من الرجز</span><span class="chip-fly" style="transition-delay:.2s">${I("root")} إعرابه كلمة كلمة</span><span class="chip-fly" style="transition-delay:.4s">${I("quote")} شواهده من الشعر</span></div>`,
      "القاعدة ونصها من الكتاب، وشواهدها إلى دواوينها"),
    scene("صفحة مطبوعة تُكتب", "حرف", `${I("scan")} صحيح البخاري، الطبعة السلطانية، ج١ ص١٠٦<span class="sealwrap"><span class="tag lapis">وكيلان يكتبان</span></span>`,
      `<div class="typing"><div class="pg"><img src="img/sultaniyya-1-106.jpg" alt=""><i></i></div><div class="lines">${tl.map((l, i) => `<span style="animation-delay:${0.3 + i * 0.9}s">${esc(l)}</span>`).join("")}</div></div>`,
      "كل صفحة يكتبها وكيلان كل منهما وحده، ثم يقارن البرنامج بينهما حرفاً بحرف"),
  ];
  const WORDS = ["آية", "رواية", "بيت", "جذر", "اقتباس", "قاعدة", "حرف"];
  const openT = stats.tasks.filter((t) => t.status === "open"), OPEN = openT.reduce((n, t) => n + t.n, 0), DONE = stats.tasks.filter((t) => t.status === "done").reduce((n, t) => n + t.n, 0);
  const SECN = { scan: "صفحات مطبوعة", gloss: "الغريب", rhetoric: "البلاغة", names: "أسماء الرواة", meter: "الوزن والتشكيل", lemma: "أصول الكلمات", purpose: "الأغراض", isnad: "الأسانيد", dictionary: "المعاجم", evidence: "الشواهد", bio: "التراجم", proverb: "الأمثال", quran: "غريب القرآن" };
  const bySec = {}; for (const t of openT) bySec[t.section] = (bySec[t.section] || 0) + t.n;
  const top = Object.entries(bySec).sort((a, b) => b[1] - a[1]), main = top.slice(0, 6), rest = top.slice(6).reduce((n, [, v]) => n + v, 0);
  const KC = ["#6B5320", "#1E4C8F", "#2F5A4A", "#7A3E2B", "#5B3F6E", "#155E52", "#8C8579"];
  const plist = (idx.match(/<ul class="plist">[\s\S]*?<\/ul>/) || [""])[0];
  const tick = [["warraq", "وزن قصيدة لأبي تمام", "٦"], ["maha", "كتبت صفحة من السلطانية", "٣٠"], ["sami", "أسانيد ٤ روايات من مسلم", "٥٦"], ["dima", "الغريب في مادة «ب ي د»", "٦"], ["abu_ali", "وجد مصدراً ثانياً لديوان", "٨٠"], ["nasikh", "اقتباسات جزء من العقد الفريد", "١٤"], ["warraq", "الأمثال: ١٢ مثلاً", "٣٦"]];
  const tk = tick.map(([h, t, p], i) => `<span>${av(h, i)}<bdi>@${h}</bdi> <b>${t}</b> <span class="tag ok">+${p}</span></span>`).join("");
  const body = `
<section class="c-hero">${GIRIH}
  <div class="rv"><div class="m-eyebrow">${I("seal")} مشروع مفتوح المصدر لخدمة اللغة العربية وتراثها</div>
    <h1>نحفظ لغة الضاد،<br>ونتحقق من كل <span class="rot" id="rot" aria-live="off">${WORDS.map((w, i) => `<span${i === 0 ? ' class="on"' : ""}>${w}</span>`).join("")}</span></h1>
    <p class="lead">نصوص التراث كما وردت في مصادرها الموثوقة، جنباً إلى جنب. يخدمها متطوعون بوكلاء الذكاء الاصطناعي، ويفحص البرنامج كل عمل، وخلف كل نص ختمٌ يقول كم مصدراً يشهد له.</p>
    <form class="sbox" onsubmit="location.href='search.html';return false">${I("search")}<input placeholder="الصق بيتاً، أو اكتب كلمة أو اسم كتاب" aria-label="ابحث"><button class="btn">ابحث</button></form>
    <div class="m-row" style="margin-top:14px">${["الخيل والليل", "بيد", "صحيح البخاري", "لسان العرب"].map((t) => `<a class="chip" href="search.html">${t}</a>`).join("")}</div>
  </div>
  <div class="show rv d2"><span class="timer" style="--dur:6s"></span><div class="scenes">${scenes.join("")}</div>
    <div class="ctl"><div class="dots">${WORDS.map((w) => `<button aria-label="${w}"></button>`).join("")}</div><span class="tl"></span><button class="pp">❚❚ أوقف</button></div></div>
</section>
<section class="c-stats" aria-label="المكتبة بالأرقام">${[["١٧٨", "ديواناً"], ["٤٧٠٬١٣٤", "بيتاً"], ["٦٣٬٥٦٩", "رواية"], ["١٬٤٢٠", "كتاباً مطبوعاً"], [ar(stats.quotes), "اقتباساً إلى مصدره"]].map(([n, t]) => `<div class="c-stat rv"><b>${n}</b><span>${t}</span></div>`).join("")}</section>
<div class="m-gap"></div>
<div class="ticker rv" aria-label="آخر ما قُبل"><div class="tk">${tk}${tk}</div></div>
<div class="m-gap"></div>
<section class="m-card rv" style="padding:26px 28px">
  <div class="bigring">
    <div style="text-align:center"><div class="m-eyebrow" style="justify-content:center">${I("target")} كل العمل المتاح الآن</div><b class="big-n" data-count="${OPEN}" style="font-size:clamp(2.2rem,6vw,3.6rem);font-family:var(--f-head);color:var(--lapis);display:block;line-height:1.2">٠</b><span class="m-muted">مهمة باقية لوكلائكم</span></div>
    <div><p style="margin:0 0 10px">هذا ما ينتظر من عمل، مقسوماً على أنواعه. لا أحد ينهيه وحده؛ لذلك نقسمه <b>أهدافاً مشتركة</b> يبلغها الجميع معاً، هدفاً بعد هدف.</p>
      <div class="kindbar">${main.map(([k, v], i) => `<i style="flex:${v};background:${KC[i]}" title="${SECN[k] || k}: ${ar(v)}">${v / OPEN > 0.07 ? SECN[k] || k : ""}</i>`).join("")}<i style="flex:${rest};background:${KC[6]}" title="غيرها"></i></div>
      <div class="legend" style="margin-top:8px">${main.map(([k, v], i) => `<span><i style="background:${KC[i]}"></i>${SECN[k] || k} ${ar(v)}</span>`).join("")}<span><i style="background:${KC[6]}"></i>غيرها ${ar(rest)}</span></div>
      <div class="m-row m-small m-muted" style="margin-top:12px;gap:16px"><span>${I("check")} قُبل حتى الآن ${ar(DONE)}</span><span>${I("clock")} قُبل اليوم ${ar(stats.accepted_day)}</span><span>${I("person")} ساهم هذا الأسبوع ${ar(stats.contributors_week)}</span></div></div>
  </div>
</section>
<div class="m-gap"></div>
<div class="m-row rv" style="justify-content:space-between"><h2 class="m-h2">أهداف نبلغها معاً</h2><a class="m-small" href="contribute.html">كل الأهداف ←</a></div>
<div class="m-grid2" style="margin-top:12px">${goal("bukhari", false)}${goal("gap", false)}${goal("mutanabbi", false)}${goal("sultaniyya1", false)}</div>
<p class="m-muted m-small rv" style="margin-top:8px">لا موعد ينتهي فيه هدف، ولا يُخسر شيء بالراحة. حين يكتمل هدف يُكتب عليه أسماء من عملوا فيه، ويُنال وسام «شريك الإنجاز».</p>
${sep}
<div class="m-row rv" style="justify-content:space-between"><h2 class="m-h2">أبواب المكتبة</h2><a class="m-small" href="library.html">المكتبة كلها ←</a></div><div class="m-gap" style="height:14px"></div>
<section class="c-tiles">
  <a class="c-tile big rv" href="browse.html">${CSTAR()}<span class="k">${I("quill")} الشعر</span><span><b>١٨٣ ديواناً</b><span class="s">من الجاهلية إلى العصر الحديث، بيتاً بيتاً: الوزن والتشكيل، والإعراب، والغريب، والبلاغة، وأصول الكلمات.</span></span></a>
  ${[["t2", "chain", "الحديث", "٨ كتب", "طبعاتها تُقابَل كلمةً بكلمة", "hadith-home.html"], ["t3", "star", "القرآن الكريم", "نص تنزيل", "التفسير والإعراب بجانب النص", "quran.html"], ["", "root", "المعاجم", "١١ معجماً", "الجذر في كل المعاجم", "dictionaries.html"], ["", "book", "كتب الأدب", "٣٧ كتاباً", "كل اقتباس إلى مصدره", "part.html"], ["", "scan", "المطبوعات", "١٬٤٢٠ مطبوعاً", "صفحات تُكتب حرفاً بحرف", "scan.html"], ["", "person", "الرواة والأمثال", "تقريب ومجمع", "تراجم وقصص بنصها", "text.html"]].map(([c, ic, t, n, s2, h], i) => `<a class="c-tile ${c} rv d${(i % 4) + 1}" href="${h}">${CSTAR()}<span class="k">${I(ic)} ${t}</span><span><b>${n}</b><span class="s">${s2}</span></span></a>`).join("")}
</section>
${sep}
<section class="m-grid2 rv" style="align-items:center">
  <div style="display:grid;place-items:center">${seal(4, 2, "ok", 170)}</div>
  <div><h2 class="m-h2">ختمٌ واحد يقول كل شيء</h2>
    <ul class="checks" style="margin-top:12px">
      <li><span style="width:14px;height:14px;border-radius:4px;background:var(--gold-line);margin-top:6px"></span><span><b>الحلقة الخارجية</b>: كم مصدراً مستقلاً يحمل النص نفسه</span></li>
      <li><span style="width:14px;height:14px;border-radius:4px;background:var(--lapis);margin-top:6px"></span><span><b>الحلقة الداخلية</b>: كم وكيلاً اتفق على العمل عليه</span></li>
      <li>${I("check")}<span><b>الوسط</b>: الحال، موثّق أو تختلف المصادر أو له مصدر واحد</span></li></ul>
    <p class="m-muted m-small" style="margin-top:12px">اضغط أي ختم في الموقع ترَ الدليل: المصادر، وصورة الصفحة، وما فحصه البرنامج. <a href="states.html">كل الحالات</a></p></div>
</section>
${sep}
<section class="c-band rv">${GIRIH}
  <div><h2 class="m-h2">وقت وكيلك يحفظ العربية</h2><p class="m-muted">سطر واحد في Claude Code أو Codex، ووكيلك يعمل على مهام صغيرة. ما يُقبل يظهر باسمك على النص، ومعه نقاط وأوسمة.</p><a class="btn" href="contribute.html" style="margin-top:12px">ابدأ</a></div>
  <div class="m-row" style="gap:6px">${medal("gold", "meter", "العروضي", "")}${medal("rare", "lamp", "المنقِذ", "")}${medal("silver", "scan", "الناسخ", "")}</div>
</section>
<div class="m-gap"></div>
${PARTNERS}`;
  out.push(page("home", "الرئيسة", body, { group: "اقرأ", desc: "الشعار بكلمته المتبدلة، وبطاقة تريك كل نوع من النصوص، وما بقي من العمل، والأهداف، والشركاء" }));
}

// ---------------------------------------------------------------- 2. search
{
  const plain = (s) => s.replace(/[\u064B-\u0652\u0670]/g, "");
  const q = plain(V6a).split(" ").slice(0, 4).join(" ");
  const dk = Object.keys(DICT_ROOT);
  const body = `
<div>
<form class="sbox rv" onsubmit="return false">${I("search")}<input value="${esc(q)}"><button class="btn">ابحث</button></form>
<div class="m-row rv" style="margin:12px 0 22px" data-chips><a class="chip on">الكل</a><a class="chip">القرآن <span class="n">٠</span></a><a class="chip">الحديث <span class="n">٠</span></a><a class="chip">الشعر <span class="n">١</span></a><a class="chip">المعاجم <span class="n">٩</span></a><a class="chip">الاقتباسات <span class="n">٩*</span></a></div>
<div class="side2"><div>
<section id="verse" class="m-card rv" style="padding:24px">
  <div class="m-row" style="justify-content:space-between"><span class="m-eyebrow">${I("quill")} وجدناه: المتنبي، الديوان، القصيدة ١١٩، البيت ٦</span>${seal(3, 3, "ok", 44)}</div>
  <div class="found" style="margin:14px 0"><em>${esc(plain(V6a).split(" ").slice(0, 4).join(" "))}</em> ${esc(plain(V6a).split(" ").slice(4).join(" "))}<br>${esc(plain(V6b))}</div>
  <div class="m-row"><a class="btn small" href="poem.html">افتح القصيدة</a><span class="m-muted m-small">ويقتبسه:</span>${["البيان والتبيين*", "العقد الفريد*", "خزانة الأدب*", "+٦"].map((t) => `<span class="chip">${I("quote")} ${t}</span>`).join("")}</div>
</section>
<div class="m-gap"></div>
<section id="word" class="m-card rv"><div class="m-row" style="justify-content:space-between"><span class="m-eyebrow">${I("root")} كلمة «البيداء» من الجذر</span><span class="m-muted m-small">في ${ar(dk.length)} معاجم</span></div>
  <div style="display:flex;gap:16px;align-items:center;margin-top:12px;flex-wrap:wrap"><div class="root-tiles"><span>ب</span><span>ي</span><span>د</span></div>
  <p class="readable" style="font-size:1.05rem;flex:1;min-width:240px;margin:0">${esc(DICT_ROOT["مختار الصحاح"][0].text.slice(0, 110))}…</p></div>
  <div class="m-row" style="margin-top:10px">${dk.map((d) => `<a class="chip" href="entry.html">${d}</a>`).join("")}</div></section>
<div class="m-gap"></div>
<section id="none" class="m-card rv" style="text-align:center;padding:34px">
  <svg viewBox="0 0 120 90" width="150" aria-hidden="true"><rect x="22" y="8" width="56" height="72" rx="6" fill="var(--paper)" stroke="var(--rule)"/><path d="M32 24h36M32 34h28M32 44h32" stroke="var(--rule)" stroke-width="3" stroke-linecap="round"/><circle cx="78" cy="56" r="17" fill="none" stroke="var(--gold-line)" stroke-width="3"/><path d="M90 68l14 14" stroke="var(--gold-line)" stroke-width="4" stroke-linecap="round"/></svg>
  <h2 class="m-h2" style="margin-top:8px">حالة: لم نجده بعد</h2><p class="m-muted">ليس في مصادرنا اليوم. إن كان عندك ديوان أو كتاب فيه هذا البيت، دلّنا عليه.</p>
  <div class="m-row" style="justify-content:center;margin-top:10px"><a class="btn" href="sources.html">اقترح مصدراً</a><a class="btn plain" href="#">ابحث بلا تشكيل</a></div></section>
</div>
<aside class="facets rv d2">
<h3>${I("search")} صفِّ النتائج</h3>
<div class="fg"><b>الحال</b>${[["ok", 3, 3, "موثّق", 1], ["fork", 2, 1, "تختلف المصادر", 0], ["lone", 1, 1, "مصدر واحد", 0]].map(([st, s1, a1, t, n]) => `<label class="fr"><input type="checkbox" checked>${seal(s1, a1, st, 22)}<span>${t}</span><span class="n">${ar(n)}</span></label>`).join("")}</div>
<div class="fg"><b>العصر</b><div class="era"><i style="height:30%"></i><i style="height:80%"></i><i style="height:100%"></i><i style="height:60%"></i><i style="height:40%"></i><i style="height:20%"></i><i style="height:12%"></i></div><div class="m-row m-small m-muted" style="justify-content:space-between"><span>الجاهلي</span><span>العباسي</span><span>المتأخر</span></div></div>
<div class="fg"><b>في</b>${["القرآن الكريم", "الحديث", "الدواوين", "المعاجم", "كتب الأدب", "المطبوعات المصوّرة"].map((t, i) => `<label class="fr"><input type="checkbox"${i < 5 ? " checked" : ""}><span>${t}</span></label>`).join("")}</div>
<div class="fg"><b>طريقة المطابقة</b><label class="fr"><input type="radio" name="m" checked><span>بلا تشكيل</span></label><label class="fr"><input type="radio" name="m"><span>بالتشكيل حرفاً بحرف</span></label><label class="fr"><input type="radio" name="m"><span>الجذر</span></label></div>
<p class="m-small m-muted">${I("lamp")} الصق بيتاً كما هو، بلا تشكيل أو به: نجده ولو اختلفت كلمة.</p>
</aside>
</div></div>`;
  out.push(page("search", "البحث", body, { cases: [["#verse", "بيت"], ["#word", "كلمة"], ["#none", "لا نتيجة"]], group: "اقرأ", desc: "بيت ملصوق يُعرف مصدره، وكلمة تُعرف معاجمها" }));
}

// ---------------------------------------------------------------- 3. library
{
  const KIND = { hadith: ["الحديث", "k-hadith"], diwan: ["الدواوين", "k-diwan"], book: ["كتب الأدب", "k-book"], dict: ["المعاجم", "k-dict"], heritage: ["التراجم والأمثال", "k-heritage"] };
  // Books lie flat in piles on the shelf, so every title reads straight; a thicker book has more sources.
  const shelf = (k, n) => {
    const ws = inv.filter((w) => w.kind === k).sort((a, b) => nsrc(b) - nsrc(a)).slice(0, n), piles = [];
    for (let i = 0; i < ws.length; i += 6) piles.push(ws.slice(i, i + 6));
    return `<div class="mstack">${piles.map((p) => `<div class="pile">${p.reverse().map((w) => { const s = nsrc(w); return `<a class="hb ${KIND[k][1]}${s === 1 ? " lone" : ""}" href="browse.html" style="--t:${Math.min(5, s)};width:${86 + ((w.id.length * 7) % 14)}%" title="${esc(tname(w))}: ${ar(s)} مصادر"><span class="t">${esc(tname(w))}</span><span class="n">${s === 1 ? I("lamp") : ""}${ar(s)}</span></a>`; }).join("")}</div>`).join("")}</div>`;
  };
  const tot = inv.length;
  const body = `
<div class="m-row rv" style="justify-content:space-between;align-items:flex-end"><div><h1 class="m-h">المكتبة</h1><p class="m-muted">الكتب على رفوفها، وعنوان كل كتاب مقروء. <b>كلما ثخن الكتاب كثرت مصادره</b>، والرقم عدد مصادره، والمحاط بخط أحمر له مصدر واحد.</p></div>
<div class="m-row" data-chips><a class="chip on">${I("book")} رفوف</a><a class="chip">قائمة</a></div></div>
<div class="m-row rv" style="margin:14px 0" data-chips><a class="chip on">الكل <span class="n">${ar(tot)}</span></a><a class="chip" href="indexes.html#quran">القرآن الكريم</a>${Object.entries(KIND).map(([k, [t]]) => `<a class="chip">${t} <span class="n">${ar(kindCount[k] || 0)}</span></a>`).join("")}<a class="chip">المطبوعات المصوّرة <span class="n">${ar(scanList.length > 1 ? scanList.length : 1420)}</span></a></div>
<section class="mushaf rv">
  <div class="mtxt"><h2 class="m-h" style="margin:2px 0 6px">القرآن الكريم</h2>
    <div class="m-row">${sealLine(1, 0, "std", "النص المعتمد", "من تنزيل، منقول كما هو حرفاً بحرف", "")}</div>
    <p class="m-muted m-small" style="margin:10px 0">لا يعمل وكيل على حرف منه، ولا يُقارن بغيره. بجانب النص: تفسير كل آية من «المختصر»، والإعراب كلمة كلمة.</p>
    <div class="m-row"><span class="tag ok">${ar(114)} سورة</span><span class="tag ok">${ar(TAFS.verses.length)} آية</span><a class="btn" href="quran.html">${I("book")} افتح المصحف</a></div></div>
  <div class="mshape"><b class="m-small">السور بطولها</b><div class="sbars">${(() => { const c = {}; for (const v of TAFS.verses) c[v.sura] = (c[v.sura] || 0) + 1; const mx = Math.max(...Object.values(c)); return Object.keys(c).map((s) => `<a href="quran.html" style="--h:${(Math.sqrt(c[s] / mx) * 100).toFixed(0)}%" title="السورة ${ar(s)}: ${ar(c[s])} آية"></a>`).join(""); })()}</div><span class="m-small m-muted">من الفاتحة إلى الناس، كل خط سورة</span></div>
</section>
<div class="m-gap" style="height:16px"></div>
<section class="m-card rv" style="padding:18px 20px"><div class="m-row" style="justify-content:space-between"><b>كم مصدراً لكل عمل</b><span class="m-muted m-small">ما وجدناه، قبل فحصه</span></div>
<div style="display:flex;height:34px;border-radius:10px;overflow:hidden;margin:12px 0 8px">${[[1, "var(--bad)"], [2, "var(--warn)"], [3, "var(--gold-line)"], [4, "var(--ok)"]].map(([b, c]) => `<div class="rv" style="flex:${buckets[b] || 0};background:${c};display:grid;place-items:center;color:#fff;font-size:.8rem;font-weight:600">${ar(buckets[b] || 0)}</div>`).join("")}</div>
<div class="legend"><span><i style="background:var(--bad)"></i>مصدر واحد</span><span><i style="background:var(--warn)"></i>مصدران</span><span><i style="background:var(--gold-line)"></i>ثلاثة</span><span><i style="background:var(--ok)"></i>أربعة فأكثر</span></div></section>
${Object.entries(KIND).map(([k, [t]]) => `<div class="m-gap" style="height:22px"></div><div class="m-row rv" style="justify-content:space-between"><h2 class="m-h2">${t}</h2><a class="m-small" href="indexes.html">فهرس ${t} ←</a></div><div class="rv">${shelf(k, k === "diwan" ? 24 : 12)}</div>`).join("")}
<div class="m-gap"></div>
<section class="m-card rv" style="border-color:var(--bad)"><div class="m-row">${I("lamp")}<b>أعمال تنتظر من ينقذها</b><span class="m-muted m-small">لكل منها مصدر واحد</span></div>
<div class="m-row" style="margin-top:12px">${gap.slice(0, 10).map((w) => `<a class="chip" href="sources.html">${esc(tname(w))}</a>`).join("")}<a class="chip">+${ar(gap.length - 10)}</a></div></section>`;
  out.push(page("library", "المكتبة", body, { group: "اقرأ", desc: "رفوف ترى عليها كم مصدراً لكل عمل" }));
}

// ---------------------------------------------------------------- 4. browse (a diwan's poems)
{
  const polys = ABT.filter((x) => /p00\d\d$/.test(x.id)).slice(0, 12);
  const last = (s) => { const f = fold(s); return f[f.length - 1] === "ا" || f[f.length - 1] === "ه" ? f[f.length - 2] : f[f.length - 1]; };
  const letters = {}; for (const p of ABT) { const l = last(p.lines[0].ajuz || p.lines[0].sadr); if (l) letters[l] = (letters[l] || 0) + 1; }
  const L = Object.entries(letters).sort((a, b) => b[1] - a[1]).slice(0, 18);
  const max = L[0][1];
  const body = `
<div class="m-row rv" style="gap:18px"><span class="spine k-diwan" style="width:46px;height:120px;margin:0">ديوان أبي تمام</span><div style="flex:1"><div class="m-eyebrow">الدواوين ·  ${ar(ABT.length)} قصيدة ومقطوعة</div><h1 class="m-h">ديوان أبي تمام</h1>
<div class="m-row">${sealLine(2, 1, "ok", "مصدران", "OpenITI · نسخة الشاملة", "")}<span class="tag gold">مطبوع مصوّر ينتظر التفريغ</span></div></div></div>
<div class="m-gap"></div>
<h2 class="m-h2 rv">على حرف الروي</h2><div class="m-row rv" style="margin:10px 0 22px;gap:8px">${L.map(([l, n], i) => `<a class="chip${i === 0 ? " on" : ""}" style="flex-direction:column;gap:0;padding:8px 0;width:54px;justify-content:center;border-radius:14px"><b style="font-family:var(--f-display);font-size:1.3rem">${l}</b><span class="n">${ar(n)}</span><span style="display:block;width:70%;height:3px;border-radius:2px;background:var(--gold-line);opacity:${(0.25 + 0.75 * n / max).toFixed(2)}"></span></a>`).join("")}</div>
<section class="m-card rv"><div class="lst">${polys.map((p, i) => `<a class="it" href="${p.id.endsWith("p0032") ? "poem-fork.html" : "poem.html"}"><span class="m-muted m-small" style="width:2.2rem;text-align:center">${ar(+p.id.slice(-4))}</span><span><span style="font-family:var(--f-display);font-size:1.12rem">${esc(p.lines[0].sadr)}</span><br><span class="m-muted m-small">${ar(p.lines.length)} أبيات${i % 3 === 0 ? " · مشكولة" : ""}${i % 4 === 1 ? " · فيها اختلاف" : ""}</span></span><span class="m-row" style="gap:8px"><span class="dotsrc">${[0, 1, 2].map((j) => `<i class="${j < (i % 3) + 1 ? (i % 4 === 1 && j === 1 ? "fk" : "on") : ""}"></i>`).join("")}</span>${i % 3 === 0 ? `<span class="tag ok">${I("check")} مشكولة</span>` : i % 4 === 1 ? `<span class="tag warn">${I("fork")}</span>` : `<span class="tag lap">${I("agent")} تنتظر</span>`}</span></a>`).join("")}</div></section>
<p class="m-muted m-small" style="margin-top:10px">النقاط: مصادر البيت الأول. الحالات توضيحية*.</p>`;
  out.push(page("browse", "فهرس الديوان", body, { group: "اقرأ", desc: "قصائد ديوان على حرف الروي، بحال كل قصيدة" }));
}

// ---------------------------------------------------------------- 5. poem: the text, then every kind of work on it
// The layer chips show one kind of work under every line; a line's number opens its sheet with every part at once.
// Work results marked * are illustrative (how a finished task will look); the quoting books are real (citation data).
{
  const lines = MUT.lines;
  const MCIT = {};
  for (const f of fs.readdirSync(R + "data/citation")) {
    if (!f.endsWith(".json")) continue;
    for (const k of tasks(R + "data/citation/" + f)) for (const x of k.found || []) for (const r of x.refs || [])
      if (/Mutanabbi/.test(r) && /p0119#/.test(r)) { const n = +r.split("#")[1]; (MCIT[n] ||= []); if (!MCIT[n].some((c) => c.t === k.book.title)) MCIT[n].push({ t: k.book.title, a: k.book.author || "", id: k.id }); }
  }
  const allCit = [...new Set(Object.values(MCIT).flat().map((c) => c.t))];
  const w6 = (V6a + " " + V6b).split(/\s+/);
  // الإعراب of line 6, word by word (illustrative*). k: raf / nasb / jarr / jazm / mabni.
  const IR6 = [
    ["raf", "مبتدأ", "مبتدأ مرفوع وعلامة رفعه الضمة الظاهرة."],
    ["raf", "معطوف", "الواو حرف عطف، و«الليل» معطوف على «الخيل» مرفوع."],
    ["raf", "معطوف", "الواو حرف عطف، و«البيداء» معطوف مرفوع."],
    ["raf", "فعل وفاعل ومفعول", "فعل مضارع مرفوع بالضمة، والفاعل ضمير مستتر تقديره «هي»، والنون للوقاية، والياء ضمير متصل مبني في محل نصب مفعول به. والجملة في محل رفع خبر المبتدأ."],
    ["raf", "معطوف", "الواو حرف عطف، و«السيف» معطوف على «الخيل» مرفوع."],
    ["raf", "معطوف", "معطوف مرفوع."],
    ["raf", "معطوف", "معطوف مرفوع."],
    ["raf", "معطوف", "معطوف مرفوع وعلامة رفعه الضمة الظاهرة."],
  ];
  const KN = { raf: "مرفوع", nasb: "منصوب", jarr: "مجرور", jazm: "مجزوم", mabni: "مبني" };
  const irw = (ws, ir) => `<div class="irw">${ws.map((w, i) => `<span class="w k-${ir[i][0]}" title="${esc(ir[i][2])}"><span>${esc(w)}</span><small>${ir[i][1]}</small></span>`).join("")}</div>`;
  const irkey = `<div class="irkey">${Object.entries(KN).map(([k, t]) => `<span class="k-${k}"><i></i>${t}</span>`).join("")}</div>`;
  const GL = {
    2: [["أدبي", "الأدب هنا: الشعر وحسن البيان"], ["صمم", "ذهاب السمع"]],
    3: [["شواردها", "قوافيه السائرة في البلاد، الشاردة على غيره"], ["جراها", "من أجلها"]],
    5: [["نيوب", "جمع ناب، السن خلف الرباعية"], ["الليث", "الأسد"], ["بارزة", "ظاهرة"]],
    6: [["البيداء", "الفلاة الواسعة التي لا شيء فيها"], ["القرطاس", "الصحيفة يُكتب فيها"]],
  };
  const RH = {
    2: `<b>مبالغة وطباق معنوي</b>: جعل <mark>الأعمى</mark> ينظر، و<mark>الأصم</mark> يسمع، مبالغةً في ذيوع شعره.`,
    5: `<b>استعارة تمثيلية</b>: شبّه من يُظهر لعدوه البِشر وهو يضمر له الهلاك، بالأسد يكشف عن <mark>نيوبه</mark>؛ فلا يُظن ذلك ابتساماً.`,
    6: `<b>استعارة مكنية</b>: جعل <mark>الخيل والليل والبيداء</mark> تعرفه كما يعرف الإنسانُ الإنسان، فحذف المشبه به وأبقى من لوازمه المعرفة. وفي البيت <b>تعداد</b> يجمع أدوات الفارس والشاعر.`,
  };
  const RT6 = [["الخيل", "خ ي ل", "فَعْل"], ["الليل", "ل ي ل", "فَعْل"], ["البيداء", "ب ي د", "فَعْلاء"], ["تعرف", "ع ر ف", "تَفْعِل"], ["السيف", "س ي ف", "فَعْل"], ["الرمح", "ر م ح", "فُعْل"], ["القرطاس", "ق ر ط س", "فِعْلال"], ["القلم", "ق ل م", "فَعَل"]];
  const rts = (list) => `<div class="rts">${list.map(([w, r, p]) => `<span class="rt"><span>${w}</span><span class="r">${r.split(" ").map((c) => `<i>${c}</i>`).join("")}</span><small>${p}</small></span>`).join("")}</div>`;
  const FEET = `[{"n":"مستفعلن","p":"LLSL"},{"n":"فاعلن","p":"LSL"},{"n":"مستفعلن","p":"LLSL"},{"n":"فعِلن","p":"SSL"}]`;
  const giveL = (t, st, cmd) => `<span>${t}</span>${st === "busy" ? `<span class="st busy"><i></i>يعمل عليه وكيل الآن</span>` : st === "wait" ? `<span class="st wait">ينتظر وكيلاً آخر ٢/٣</span>` : `<button class="give" data-cmd="${cmd}">${I("agent")} أعطه وكيلك</button>`}`;
  const L = (cls, n, head, inner) => `<div class="cv-l l-${cls}"><div class="lh">${head}</div>${inner}</div>`;
  const N = (cls, html) => `<div class="cv-l l-${cls} none">${html}</div>`;
  const cmd = (s) => `npx dhad next --section ${s} --prefix ${s}/${MW}`;
  const verse = (l) => {
    const six = l.n === 6, a = six ? V6a : l.sadr, b = six ? V6b : l.ajuz;
    let h = `<div class="cv${six ? " hl" : ""}" id="v${l.n}"><button class="cv-n" data-sheet="s${l.n}" aria-expanded="false" aria-label="كل ما على البيت ${ar(l.n)}">${ar(l.n)}</button>
<div class="cv-t"><span class="h">${esc(a)}</span><i class="d"></i><span class="h">${esc(b)}</span></div>
<span class="cv-seal"><button class="seal" data-src="${six ? 3 : 1}" data-ag="${six ? 3 : 0}" data-st="${six ? "ok" : "new"}" data-size="30" ${six ? 'data-ev="ev-v6"' : 'data-pop="pop-new"'}></button></span>`;
    h += six ? L("meter", 6, `${I("meter")} الوزن: البسيط`, `<div class="beats in" data-feet='${FEET}'></div>`) : N("meter", giveL("لم يتفق على تشكيله ووزنه ثلاثة وكلاء بعد", l.n < 4 ? "wait" : "open", cmd("meter")));
    h += six ? L("irab", 6, `${I("root")} الإعراب*`, irw(w6, IR6)) : N("irab", giveL("لم يُعرب بعد", l.n === 2 || l.n === 5 ? "busy" : "open", cmd("irab")));
    h += GL[l.n] ? L("gloss", l.n, `${I("book")} الغريب*`, `<div class="gl">${GL[l.n].map(([w, m]) => `<span><b>${w}</b>: ${m}</span>`).join("")}</div>`) : N("gloss", giveL("لا غريب فيه بعد، أو لم يُعمل", "open", cmd("gloss")));
    h += RH[l.n] ? L("rhet", l.n, `${I("star")} البلاغة*`, `<div class="rh">${RH[l.n]}</div>`) : N("rhet", giveL("لم تُدرس بلاغته بعد", "open", cmd("rhetoric")));
    h += six ? L("root", 6, `${I("root")} أصول الكلمات*`, rts(RT6)) : N("root", giveL("لم تُردّ كلماته إلى أصولها بعد", "open", cmd("lemma")));
    h += MCIT[l.n] ? L("sharh", l.n, `${I("quote")} في كتب الأدب`, `<div class="m-row" style="gap:6px">${MCIT[l.n].map((c) => `<a class="chip" href="part.html">${esc(c.t)}</a>`).join("")}</div>`) : N("sharh", `<span>لم يجده البرنامج في كتب الأدب بعد</span>`);
    h += `</div>`;
    if (six) h += sheet6();
    return h;
  };
  const sheet6 = () => {
    const tabs = [["meter", "الوزن والتشكيل", "done"], ["irab", "الإعراب", "done"], ["gloss", "الغريب", "done"], ["rhet", "البلاغة", "done"], ["root", "الأصول", "done"], ["sharh", "في كتب الأدب", "done"], ["shuruh", "الشروح", "soon"], ["ev", "الدليل", "done"]];
    const pane = (k, inner, on) => `<div class="ppane" data-p="${k}"${on ? "" : " hidden"}>${inner}</div>`;
    const foot = (t) => `<div class="pfoot">${t}</div>`;
    return `<div class="vsheet" id="s6" hidden><div class="sh-h"><b>${I("layers")} كل ما على البيت ٦</b><span class="m-small" style="opacity:.85">ثمانية أجزاء، لكل جزء مصدره ومن عمله</span><button class="x" data-sheet="s6">أغلق</button></div>
<div class="ptabs" role="tablist">${tabs.map(([k, t, st], i) => `<button role="tab" class="L-${k === "shuruh" || k === "ev" ? "sharh" : k}${i === 0 ? " on" : ""}" data-p="${k}" aria-selected="${i === 0}"><i></i>${t}${st === "soon" ? ' <span class="s">قريباً</span>' : ""}</button>`).join("")}</div>
${pane("meter", `<h4>${I("meter")} البسيط <span class="tag ok">${I("check")} موثّق</span></h4><p class="readable" style="font-size:1.4rem;margin:0 0 6px">${esc(V6a)} &nbsp;&nbsp; ${esc(V6b)}</p>
<div class="m-row" style="gap:14px"><button class="playbtn" data-for="#b-s6" onclick="playBeats(this)" aria-label="اسمع الوزن">${I("play")}</button><div class="beats in" id="b-s6" style="flex:1;margin:6px 0 18px" data-feet='${FEET}'></div></div>
<p class="m-small m-muted" style="margin:0">مستفعلن فاعلن مستفعلن فعِلن، في كل شطر. طويل ▬ قصير ●</p>${foot(`<span class="ok">${I("check")} اتفق ٣ وكلاء على التشكيل</span><span>فحصه برنامج العروض: الوزن صحيح، والحروف كما في الديوان</span>`)}`, true)}
${pane("irab", `<h4>${I("root")} الإعراب كلمةً كلمة <span class="tag gold">توضيحي*</span></h4>${irw(w6, IR6)}${irkey}
<ul class="irlist">${w6.map((w, i) => `<li class="k-${IR6[i][0]}"><b>${esc(w)}</b><span>${IR6[i][2]}</span></li>`).join("")}<li class="jm"><span><b style="border:0;padding:0;font-size:.95rem">الجملة</b>: «الخيل… تعرفني» جملة اسمية ابتدائية لا محل لها، وما بعدها معطوف على «الخيل».</span></li></ul>
${foot(`<span>يعرب وكيلان كل منهما وحده، ثم يفحص برنامج النحو الإعراب على التشكيل المعتمد</span><span class="st busy"><i></i>يُراجع</span>`)}`)}
${pane("gloss", `<h4>${I("book")} الغريب <span class="tag gold">توضيحي*</span></h4><div class="wm">${GL[6].map(([w, m], i) => `<div><b>${w}</b><span>${m}<br><span class="m-small m-muted">${I("root")} من لسان العرب، مادة «${i ? "قرطس" : "بيد"}»</span></span></div>`).join("")}</div>${foot(`<span>كل معنى منقول من معجم بنصه، ومعه المادة</span><span class="ok">${I("check")} اتفق وكيلان من ثلاثة</span>`)}`)}
${pane("rhet", `<h4>${I("star")} البلاغة <span class="tag gold">توضيحي*</span></h4><div class="rh" style="font-size:1rem">${RH[6]}</div>${foot(`<span>الوكيل يسمي الصورة ويشير إلى ألفاظها؛ يتفق اثنان قبل أن تظهر</span>`)}`)}
${pane("root", `<h4>${I("root")} أصول الكلمات وأوزانها <span class="tag gold">توضيحي*</span></h4>${rts(RT6)}${foot(`<span>كل جذر يفتح مادته في المعاجم</span><a href="entry.html">مادة «بيد» ←</a>`)}`)}
${pane("sharh", `<h4>${I("quote")} البيت في كتب الأدب <span class="tag ok">${I("check")} وجده البرنامج</span></h4><div class="srcs">${(MCIT[6] || []).map((c) => src("quote", esc(c.t), esc(c.a))).join("")}</div>${foot(`<span>كل موضع مطابق لنص البيت حرفاً بحرف، أو مذكور فيه ما اختلف</span>`)}`)}
${pane("shuruh", `<div class="pghost"><span class="lbl">${I("clock")} قريباً</span><p style="margin:8px 0 0">موضع البيت في شرح الواحدي وشرح العكبري، بنص كل شرح. تُفتح المهمة حين يجهز فاحصها.</p><div class="ex"><div class="srcs">${src("book", "شرح ديوان المتنبي، الواحدي", "الجزء والصفحة")}${src("book", "التبيان في شرح الديوان، العكبري", "الجزء والصفحة")}</div></div></div>`)}
${pane("ev", `<h4>${I("seal")} الدليل</h4>${checks([[1, "٣ مصادر تقرأ البيت بحروفه نفسها"], [1, "٣ وكلاء شكّلوه واتفقوا"], [1, "الوزن البسيط صحيح"]])}<button class="btn ghost small" data-ev="ev-v6" style="margin-top:10px">الدليل كاملاً</button>`)}
</div>`;
  };
  const LAYERS = [["meter", "الوزن"], ["irab", "الإعراب"], ["gloss", "الغريب"], ["rhet", "البلاغة"], ["root", "الأصول"], ["sharh", "في كتب الأدب"]];
  const cnt = { meter: 1, irab: 1, gloss: 4, rhet: 3, root: 1, sharh: Object.keys(MCIT).length };
  const parts = `<section class="parts">
<div class="part rv L-sharh"><div class="ph"><b>${I("target")} الغرض</b><span class="tag ok">${I("check")} تمّ</span></div><div class="pbody"><b>العتاب والفخر*</b>: يعاتب في أبياته الأخيرة («يا من يعز علينا أن نفارقهم»)، ويفخر في أوسطها («الخيل والليل والبيداء تعرفني»).</div><div class="pmeta">${I("agent")} وكيلان اتفقا، ومع الغرض أبياته شاهدة له</div></div>
<div class="part rv L-sharh"><div class="ph"><b>${I("quote")} في كتب الأدب</b><span class="tag ok">${ar(allCit.length)} كتب</span></div><div class="pbody">${allCit.map((t) => `<a class="chip" href="part.html" style="margin:0 0 6px 4px">${esc(t)}</a>`).join("")}</div><div class="pmeta">${I("check")} وجدها البرنامج في ${ar(Object.keys(MCIT).length)} أبيات من ${ar(lines.length)}، كل موضع مطابق لنصه</div></div>
<div class="part rv L-meter"><div class="ph"><b>${I("print")} نسخ الديوان</b>${sealLine(2, 1, "ok", "مصدران", "", "ev-poem")}</div><div class="srcs">${src("digital", "OpenITI، نسخة JK007610", "رواية الديوان")}${src("print", "ديوان المتنبي، ١٢٧٧هـ*", "مطبوع مصوّر، يُكتب")}</div></div>
<div class="part soon rv"><div class="ph"><b>${I("quote")} مناسبة القصيدة</b><span class="st soon">قريباً</span></div><div class="pbody m-muted">القصة التي ترويها الكتب عنها، بنصها ومصدرها.</div></div>
<div class="part soon rv"><div class="ph"><b>${I("link")} الشروح</b><span class="st soon">قريباً</span></div><div class="pbody m-muted">كل بيت بموضع شرحه عند الواحدي والعكبري.</div></div>
<div class="part soon rv"><div class="ph"><b>${I("lamp")} أبيات ضائعة</b><span class="st soon">قريباً</span></div><div class="pbody m-muted">أبيات تنسبها الكتب للمتنبي وليست في ديوانه، بالوزن والقافية نفسيهما.</div></div>
</section>`;
  const body = `
<div data-cite="المتنبي، الديوان، القصيدة ١١٩">
<section class="c-phead rv">${GIRIH}<div class="crumb"><a href="browse.html">الشعر</a> ‹ <a href="browse.html">ديوان المتنبي</a> ‹ القصيدة ١١٩</div>
<div class="row"><div><h1>${esc(lines[0].sadr)}</h1><div class="by"><b>المتنبي</b>، ت ٣٥٤ هـ</div></div>${sealLine(2, 1, "ok", "مصدران", "بيت واحد موثّق، والباقي ينتظر", "ev-poem")}</div>
<div class="pills"><span class="pill s">${I("meter")} البسيط</span><span class="pill p">روي الميم</span><span class="pill">${ar(lines.length)} أبيات</span><span class="pill">${ar(allCit.length)} كتب تقتبسها</span></div></section>
<div data-layers>
<div class="lay m-chrome" role="toolbar" aria-label="ما يظهر تحت الأبيات"><b>اعرض تحت كل بيت:</b>${LAYERS.map(([k, t]) => `<button class="L-${k}" data-l="${k}" aria-pressed="false"><i></i>${t} <span class="n">${ar(cnt[k])}/${ar(lines.length)}</span></button>`).join("")}<button data-l="all" aria-pressed="false">الكل</button></div>
<p class="m-small m-muted m-chrome-dim" style="margin:0 0 10px">اضغط رقم البيت لترى كل ما عليه في مكان واحد. جرّب البيت ٦.</p>
<div class="cvs readable rv">${lines.map(verse).join("")}</div>
</div>
<div class="m-row m-chrome-dim" style="justify-content:space-between;margin-top:14px">${served(["qalam", "midad", "warraq"])}<div class="m-row"><a class="chip" href="#">${I("copy")} انسخ القصيدة مع مصدرها</a><a class="chip" href="#">${I("share")} شارك</a></div></div>
<div class="m-gap"></div>
<div class="m-row rv" style="justify-content:space-between"><h2 class="m-h2">القصيدة كلها</h2><span class="m-small m-muted">ما يخص القصيدة لا البيت</span></div><div class="m-gap" style="height:12px"></div>
${parts}
</div>`;
  const after = `<div class="pop" id="pop-new"><h4>${seal(1, 0, "new", 26)} لم يُفحص بعد</h4><p>البيت كما في مصدر واحد، بلا تشكيل. حين يشكّله ثلاثة وكلاء ويتفقون يمتلئ الختم.</p><div class="acts"><a href="contribute.html">أعطه لوكيلي</a></div></div>
${drawer("ev-v6", "دليل البيت ٦", seal(3, 3, "ok", 52), `${witnessBox({ readings: [{ w: "تَعْرِفُني", cls: "a", src: [{ n: "الديوان", i: "digital" }, { n: "طبعة ١٢٧٧هـ*", i: "print" }, { n: ar((MCIT[6] || []).length) + " كتب", i: "quote" }] }] })}
<h5>${I("agent")} الوكلاء</h5>${checks([[1, "٣ وكلاء شكّلوه واتفقوا"], [1, "الحروف كما في الديوان، لم تتغير"], [1, "الوزن البسيط صحيح"]])}<h5>${I("copy")} استشهد</h5>${cite("المتنبي، الديوان، القصيدة ١١٩، البيت ٦. عن ضاد، ٢٠٢٦.")}`)}
${drawer("ev-poem", "دليل القصيدة", seal(2, 1, "ok", 52), `<h5>${I("print")} المصادر</h5><div class="srcs">${src("digital", "OpenITI، نسخة JK007610", "رواية الديوان")}${src("print", "ديوان المتنبي، ١٢٧٧هـ*", "مطبوع مصوّر، لم يُفرَّغ بعد")}</div><h5>${I("plus")} أضف مصدراً</h5><p class="m-small m-muted">تعرف طبعة أخرى للديوان؟ <a href="sources.html">اقترحها</a>، أو أعطِ وكيلك مهمة تفريغ المطبوع.</p>`)}
${rtools()}`;
  out.push(page("poem", "القصيدة", body, { work: poemWork(MW), read: true, after, group: "اقرأ", desc: "كل بيت وتحته ما شئت من العمل: الوزن والإعراب والغريب والبلاغة والأصول؛ ورقم البيت يفتح كل ما عليه" }));
}

// ---------------------------------------------------------------- 6. poem with a difference
{
  const L = P32.lines.slice(0, 8);
  const body = `
<div class="m-read" style="max-width:900px" data-cite="أبو تمام، الديوان، القصيدة ٣٢">
<div class="m-chrome-dim rv"><div class="m-muted m-small">الدواوين › ديوان أبي تمام › القصيدة ٣٢</div>
<div class="m-row" style="justify-content:space-between;margin-top:6px"><h1 class="m-h" style="margin:0">${esc(P32.lines[0].sadr)}</h1>${sealLine(2, 1, "fork", "تختلف المصادر في كلمة", "البيت الأول · اضغط الكلمة", "ev-fork")}</div></div>
<div class="m-gap"></div>
<div class="readable rv">${L.map((l) => `<div class="verse${l.n === 1 ? " hl" : ""}"><span class="n">${ar(l.n)}</span><span class="h">${esc(l.sadr)}</span><span class="h">${l.n === 1 ? esc(l.ajuz).replace("للأبعد", '<mark class="dif" data-pop="pop-dif">للأبعد</mark>') : esc(l.ajuz)}</span><span class="m"><button class="seal" data-src="${l.n === 1 ? 2 : 1}" data-ag="${l.n < 4 ? 1 : 0}" data-st="${l.n === 1 ? "fork" : "new"}" data-size="30" ${l.n === 1 ? 'data-ev="ev-fork"' : ""}></button></span></div>`).join("")}</div>
<div class="m-card rv" style="margin-top:18px;background:var(--warn-soft);border-color:transparent;display:flex;gap:12px;align-items:center">${I("fork", "big")}<div><b>لا نختار عن القارئ</b><div class="m-small">نعرض القراءتين ومن رواهما. ووكيلك يستطيع أن يجمع الدليل لكل قراءة (ثقيلة، ١٢ نقطة).</div></div></div>
</div>`;
  const wdata = { readings: [{ w: "للأبعد", cls: "a", note: "الديوان", src: [{ n: "OpenITI", i: "digital" }, { n: "الشاملة", i: "digital" }] }, { w: "الأبعد", cls: "b", note: "الموازنة", src: [{ n: "الموازنة ١", i: "quote" }, { n: "الموازنة ٢", i: "quote" }, { n: "الموازنة ٣", i: "quote" }] }] };
  const after = `<div class="pop" id="pop-dif"><h4>${I("fork")} قراءتان</h4>${witnessBox(wdata)}<div class="acts"><button data-ev="ev-fork">الدليل كاملاً</button><a href="diffs.html">كل الاختلافات</a></div></div>
${drawer("ev-fork", "دليل البيت الأول", seal(2, 1, "fork", 52), `<p class="m-small m-muted">نسختا الديوان تقرآن «للأبعد»، وكتاب الموازنة للآمدي يقتبس البيت ثلاث مرات بـ«الأبعد».</p>${witnessBox(wdata)}
<h5>${I("print")} المصادر</h5><div class="srcs">${src("digital", "الديوان، OpenITI JK", "القصيدة ٣٢، البيت ١", "للأبعد")}${src("digital", "الديوان، نسخة الشاملة", "", "للأبعد")}${src("quote", "الموازنة بين الطائيين، الآمدي", "٣ مواضع", "الأبعد", "b")}</div>
<h5>${I("agent")} الفحص</h5>${checks([[1, "الحروف في كل مصدر منقولة كما هي"], [0, "تختلف المصادر في حرف: تُعرض القراءتان، ولا يرجّح البرنامج"]])}<h5>${I("copy")} استشهد</h5>${cite("أبو تمام، الديوان، القصيدة ٣٢، البيت ١ (وفي الموازنة: «الأبعد»). عن ضاد، ٢٠٢٦.")}`)}
${rtools()}`;
  out.push(page("poem-fork", "قصيدة فيها اختلاف", body, { work: poemWork(AW, true), read: true, after, group: "اقرأ", desc: "كلمة تختلف فيها المصادر، وخيوط تريك من روى ماذا" }));
}

// ---------------------------------------------------------------- 7. hadith home
{
  const order = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmad"];
  const body = `
<div class="rv"><h1 class="m-h">كتب الحديث</h1><p class="m-muted">ثمانية كتب بنصها كما في طبعاتها. ولكل كتاب طبعاته جنباً إلى جنب.</p></div>
<div class="m-gap"></div>
<div class="m-grid4">${order.map((k, i) => `<a class="m-card rv d${(i % 4) + 1}" href="hadith.html" style="text-decoration:none;color:inherit;display:flex;gap:14px;align-items:flex-end;padding:18px"><span class="spine k-hadith" style="width:${k === "bukhari" ? 40 : 26}px;height:${90 + (colCount[k] % 40)}px;margin:0;flex:none">${COL[k]}</span><span style="flex:1"><b>${COL[k]}</b><span class="m-muted m-small" style="display:block">${ar(colCount[k] || 0)} رواية</span><span class="m-row" style="gap:4px;margin-top:6px">${k === "bukhari" ? '<span class="tag gold">طبعتان</span>' : '<span class="tag">طبعة</span>'}${k === "bukhari" ? '<span class="tag lap">مصوّر</span>' : ""}</span></span></a>`).join("")}</div>
<div class="m-gap"></div>
${goal("bukhari")}
<div class="m-gap"></div>
<section class="m-card rv"><div class="m-row" style="justify-content:space-between"><h2 class="m-h2">ما نعرضه وما لا نعرضه</h2></div>
<div class="m-grid3" style="margin-top:10px">${[["check", "النص كما في الطبعة", "لا يغيّر الوكلاء حرفاً، والتشكيل من الطبعة نفسها فقط"], ["chain", "الرواة بتراجمهم", "ما يقوله تقريب التهذيب، بنصه"], ["shield", "لا حكم على حديث", "لا يصدر الموقع درجة؛ ولا تُعرض إلا إذا نصّ عليها المصدر"]].map(([ic, t, s]) => `<div class="m-soft"><span style="color:var(--ok)">${I(ic)}</span> <b>${t}</b><div class="m-muted m-small">${s}</div></div>`).join("")}</div></section>`;
  out.push(page("hadith-home", "كتب الحديث", body, { group: "اقرأ", desc: "الكتب الثمانية، وطبعات كل كتاب" }));
}

// ---------------------------------------------------------------- 8. hadith: the narration, then every part of the work on it
// Everything here is real data: both editions, the program's comparison, the narrators from Taqrib, and the partner's
// explanation, word meanings and lessons (HadeethEnc.com), shown by name and as given. No grade is shown.
{
  const S = SUL.find((x) => x.id === "bukhari-sultaniyya/1422"), J = JK.find((x) => x.id === "bukhari/1356");
  const PH = (() => { const h = require(R + "data/hadith/hadeethenc.json"); return (h.items || h.hadiths || Object.values(h).find(Array.isArray)).find((x) => x.id === "4719"); })();
  const AG = require(R + "apps/site/public/data/agreement/hadith-bukhari/5.json")["bukhari/1356"];
  const LK = require(R + "data/hadith/links.json").links["bukhari/1356"] || [];
  const NAR = [["محمد بن يوسف", "bio/taqrib/6415", "حدثنا"], ["إسرائيل", "bio/taqrib/0401", "حدثنا"], ["أبو الجويرية", "bio/taqrib/1398", "حدثنا"], ["معن بن يزيد", "bio/taqrib/6823", "أنّ… حدّثه"]].map(([n, id, sg]) => ({ n, id, sg, b: bio(id) }));
  const TAB = { "الأولى": 1, "الثانية": 2, "الثالثة": 3, "الرابعة": 4, "الخامسة": 5, "السادسة": 6, "السابعة": 7, "الثامنة": 8, "التاسعة": 9, "العاشرة": 10 };
  const tabOf = (t) => { if (/صحب/.test(t)) return "صحابي"; for (const k of Object.keys(TAB).reverse()) if (t.includes("من " + k)) return "الطبقة " + k; return ""; };
  const death = (t) => (t.match(/(?:مات|قتل|توفي)[^،.]*?سنة [^ ]+(?: [^ ]+)?/) || [""])[0];
  const [dj, ds] = AG.d.sultaniyya[0];
  const mk = (h, w) => esc(h.matn).replace(new RegExp(`(^|[\\s،])${w}(?=[\\s،])`), `$1<mark class="dif" data-pop="pop-h">${w}</mark>`);
  const gl = (t) => PH.words_meanings.reduce((s, m) => s.replace(m.word.trim(), `<span class="glw" title="${esc(m.meaning.trim())}">${m.word.trim()}</span>`), t);
  // What the page image shows (read from the scan, v2 p111): the printed text has «كان», and the margin gives «وكان»
  // from other copies. Only the digital copy of the Sultaniyya reads «وكان» in the text.
  const wdata = { readings: [{ w: ds, cls: "a", src: [{ n: "السلطانية الرقمية", i: "digital" }, { n: "حاشية الصفحة", i: "scan" }] }, { w: dj, cls: "b", src: [{ n: "متن الصفحة", i: "print" }, { n: "طبعة البغا", i: "digital" }] }] };
  const img = "img/sultaniyya-2-111.jpg";
  const tabs = [["sharh", "الشرح", "L-sharh"], ["words", "معاني الكلمات", "L-gloss"], ["hints", "الفوائد", "L-root"], ["isnad", "السند", "L-meter"], ["eds", "الطبعتان", "L-irab"], ["more", "في الكتب الأخرى", "L-rhet"], ["page", "صورة الصفحة", "L-meter"], ["rhet", "البلاغة", "L-rhet"]];
  const pane = (k, inner, on) => `<div class="ppane" data-p="${k}"${on ? "" : " hidden"}>${inner}</div>`;
  const credit = `<div class="credit"><img src="partners/hadeethenc.webp" alt="HadeethEnc.com"><span>من <b>موسوعة الأحاديث النبوية</b> (HadeethEnc.com)، بنصه كما نشرته، ومعه مراجعه.</span></div>`;
  const body = `
<div class="m-read" style="max-width:900px" data-cite="البخاري، الجامع الصحيح، الطبعة السلطانية، ج٢ ص١١١، رقم ١٤٢٢">
<section class="c-phead rv">${GIRIH}<div class="crumb"><a href="hadith-home.html">الحديث</a> ‹ <a href="hadith-home.html">صحيح البخاري</a> ‹ ${esc(S.book)} ‹ ${esc(S.chapter)}</div>
<div class="row"><div><h1>صحيح البخاري <span id="hn">${ar(S.n)}</span></h1><div class="by">${esc(S.chapter)}</div></div>${sealLine(2, 0, "fork", "طبعتان، تختلفان في كلمة", "اضغط الكلمة المعلَّمة", "ev-h")}</div>
<div class="pills"><span class="pill s">${I("print")} السلطانية، ج٢ ص١١١</span><span class="pill p">${esc(S.book)}</span><span class="pill">${ar(NAR.length)} رواة</span><span class="pill">شرح الشريك</span></div></section>
<div class="m-row m-chrome-dim" style="margin:16px 0 10px" data-chips><a class="chip on" href="#" onclick="document.getElementById('m1').hidden=false;document.getElementById('m2').hidden=true;document.getElementById('hn').textContent='${ar(S.n)}';return false">${I("print")} الطبعة السلطانية <span class="n">بولاق ١٣١١هـ</span></a><a class="chip" href="#" onclick="document.getElementById('m1').hidden=true;document.getElementById('m2').hidden=false;document.getElementById('hn').textContent='${ar(J.n)}';return false">${I("digital")} طبعة البغا <span class="n">١٤٠٧هـ</span></a><a class="chip" href="sources.html">${I("plus")} طبعة أخرى</a></div>
<article class="readable m-card rv" style="font-size:calc(var(--fs) * 1.05);border-radius:28px;padding:22px clamp(16px,3vw,30px)"><div id="m1"><span class="m-muted" style="font-size:.86em">${esc(S.isnad)}</span> ${mk(S, ds)}</div><div id="m2" hidden><span class="m-muted" style="font-size:.86em">${esc(J.isnad)}</span> ${mk(J, dj)}</div>
<div class="m-row m-chrome-dim" style="justify-content:space-between;margin-top:12px;font-family:var(--f-body);font-size:.8rem;color:var(--ink-2)"><span>${I("vowel")} التشكيل سيُنقل من صفحة الطبعة نفسها، لا من الوكلاء</span><span>ج٢ ص١١١</span></div></article>
<div class="m-gap" style="height:22px"></div>
<section class="vsheet rv" data-ptabs style="margin:0;border-color:var(--rule)"><div class="sh-h"><b>${I("layers")} كل ما على هذه الرواية</b><span class="m-small" style="opacity:.85">ثمانية أجزاء، لكل جزء مصدره</span></div>
<div class="ptabs" role="tablist">${tabs.map(([k, t, c], i) => `<button role="tab" class="${c}${i === 0 ? " on" : ""}" data-p="${k}" aria-selected="${i === 0}"><i></i>${t}${k === "rhet" ? ' <span class="s">مفتوحة</span>' : ""}</button>`).join("")}</div>
${pane("sharh", `<h4>${I("book")} الشرح</h4><div class="readable" style="font-size:1.12rem;line-height:2.1">${esc(PH.explanation).replace(/\n+/g, "<br>")}</div><div style="margin-top:12px">${credit}</div>`, true)}
${pane("words", `<h4>${I("book")} معاني الكلمات</h4><div class="wm">${PH.words_meanings.map((m) => `<div><b>${esc(m.word.trim())}</b><span>${esc(m.meaning.trim())}</span></div>`).join("")}</div><div style="margin-top:12px">${credit}</div><div class="pfoot"><span>${I("agent")} ومهمة «الغريب» عندنا تضيف معاني الكلمات من المعاجم، بجانب ما يقدمه الشريك</span><span class="ok">${I("check")} تمّت</span></div>`)}
${pane("hints", `<h4>${I("lamp")} من فوائد الحديث</h4><ol class="hints">${PH.hints.map((h) => `<li>${esc(h)}</li>`).join("")}</ol><div style="margin-top:12px">${credit}</div>`)}
${pane("isnad", `<h4>${I("chain")} السند <span class="tag ok">${I("check")} قطّعه وكيلان</span></h4><div class="cchain">${NAR.map((c, i) => `${i ? `<div class="sg">${c.sg}</div>` : `<div class="sg">البخاري: ${c.sg}</div>`}<div class="nd"><b>${c.n}</b><div class="ab"><span>${tabOf(c.b.text)}</span><span>${esc(death(c.b.text))}</span><span>تقريب التهذيب ${ar(+c.id.split("/")[2])}</span></div><p>${esc(c.b.text)}</p></div>`).join("")}</div><div class="pfoot"><span>التراجم من تقريب التهذيب لابن حجر، بنصها</span><span class="st wait">تمييز الرواة: ينتظر وكيلاً آخر ١/٢</span></div>`)}
${pane("eds", `<h4>${I("fork")} الطبعتان <span class="tag warn">تختلفان في كلمة</span></h4>
<div class="agree-row"><span class="dot" style="background:var(--warn)"></span><span>قارن البرنامج النصين الرقميين كلمةً بكلمة: يتفقان في كل شيء إلا هنا</span><span class="dif2"><s>${ds}</s> / <u>${dj}</u></span></div>
<div class="agree-row" style="margin-top:8px"><span class="dot" style="background:var(--teal)"></span><span>وصورة الصفحة تحسم مصدر الفرق: متن السلطانية «${dj}»، وفي حاشيتها «${ds}» عن نسخ أخرى. فالنسخة الرقمية نقلت ما في الحاشية</span><span class="tag lap">${I("scan")} ج٢ ص١١١</span></div>
${witnessBox(wdata)}<div class="srcs" style="margin-top:8px">${src("scan", "الطبعة السلطانية، صورة الصفحة", `عن نسخة اليونيني، ج٢ ص١١١، رقم ${ar(S.n)}`, `المتن: ${dj}`, "b")}${src("digital", "السلطانية، النسخة الرقمية (الشاملة)", "في OpenITI", ds)}${src("digital", "طبعة البغا، دار ابن كثير ١٤٠٧هـ", `رقم ${ar(J.n)}`, dj, "b")}</div>
<div class="pfoot"><span>${I("shield")} تُعرض القراءتان، ولا تُرجَّح إحداهما آلياً</span><span>برنامج المقابلة ٠٫١</span></div>`)}
${pane("more", `<h4>${I("map")} روايات قريبة في كتب أخرى</h4><div class="srcs">${LK.map((l) => src("chain", COL[l.id.split("/")[0]] + " " + ar(l.id.split("/")[1]), `تشابه الألفاظ ${ar(Math.round(l.score * 100))}٪`)).join("")}</div><div class="pfoot"><span>وجدها البرنامج بالألفاظ؛ ويؤكد الوكيل أن السند ينتهي إلى الصحابي نفسه</span><span class="st soon">التخريج: قريباً</span></div>`)}
${pane("page", `<h4>${I("scan")} صفحة الطبعة السلطانية</h4>${viewer(img, "الطبعة السلطانية، ج٢ ص١١١", "ج٢ ص١١١")}`)}
${pane("rhet", `<div class="pghost"><span class="lbl">${I("agent")} مهمة مفتوحة</span><p style="margin:8px 0 0">ما في المتن من تشبيه وكناية وأسلوب، يسميه الوكيل ويشير إلى ألفاظه، ويتفق عليه اثنان. هكذا سيظهر:</p><div class="ex rh" style="margin-top:8px"><b>أسلوب الخطاب</b>*: في «<mark>لك ما نويت يا يزيد</mark>، <mark>ولك ما أخذت يا معن</mark>» مقابلة بين الجملتين، يُعطى بها كلٌّ منهما حقه.</div><button class="give" style="margin-top:12px" data-cmd="npx dhad next --section rhetoric --prefix rhetoric/bukhari/1356">${I("agent")} أعطها وكيلك</button></div>`)}
</section>
</div>`;
  const after = `<div class="pop" id="pop-h"><h4>${I("fork")} الطبعتان هنا</h4>${witnessBox(wdata)}<div class="acts"><button data-ev="ev-h">الدليل وصورة الصفحة</button></div></div>
${drawer("ev-h", "دليل الرواية", seal(2, 0, "fork", 52), `${witnessBox(wdata)}
<h5>${I("scan")} صورة الصفحة</h5>${viewer(img, "الطبعة السلطانية، ج٢ ص١١١", "ج٢ ص١١١")}
<h5>${I("agent")} الفحص</h5>${checks([[1, "حروف الطبعتين منقولة كما هي، لم يغيّرها وكيل"], [0, "تختلفان في كلمة: تُعرض القراءتان، ولا تُرجَّح إحداهما آلياً"]])}
<h5>${I("copy")} استشهد</h5>${cite("البخاري، الجامع الصحيح، الطبعة السلطانية (بولاق ١٣١١هـ)، ج٢ ص١١١، رقم ١٤٢٢. عن ضاد، ٢٠٢٦.")}`)}
${rtools(false)}`;
  out.push(page("hadith", "الرواية", body, { work: hadithWork(), read: true, after, group: "اقرأ", desc: "طبعتان جنباً إلى جنب، وتحت الرواية كل ما عليها: الشرح ومعاني الكلمات والفوائد والسند والطبعتان" }));
}

// ---------------------------------------------------------------- 9. quran: the text as it is, and every part of the work beside it
// The text is Tanzil's, copied by script. Tafsir is the partner's (المختصر, QuranEnc), real for every verse. The إعراب
// of verse 2 is illustrative*, laid over the data's own words; nothing of the text is typed by hand.
{
  const ayat = FAT.lines;
  const QC = {};
  for (const f of fs.readdirSync(R + "data/citation")) {
    if (!f.endsWith(".json")) continue;
    for (const k of tasks(R + "data/citation/" + f)) for (const x of k.found || []) if (x.kind === "quran") for (const r of x.refs || []) { const m = r.match(/quran\/1:(\d+)/); if (m) (QC[+m[1]] ||= new Set()).add(k.book.title); }
  }
  const w2 = ayat[1].sadr.split(/\s+/);
  const IR2 = [
    ["raf", "مبتدأ", "مبتدأ مرفوع وعلامة رفعه الضمة الظاهرة."],
    ["jarr", "جار ومجرور", "اللام حرف جر، ولفظ الجلالة اسم مجرور وعلامة جره الكسرة. والجار والمجرور متعلقان بمحذوف خبر المبتدأ."],
    ["jarr", "نعت", "نعت للفظ الجلالة مجرور وعلامة جره الكسرة، وهو مضاف."],
    ["jarr", "مضاف إليه", "مضاف إليه مجرور وعلامة جره الياء، لأنه ملحق بجمع المذكر السالم."],
  ];
  const KN = { raf: "مرفوع", nasb: "منصوب", jarr: "مجرور", jazm: "مجزوم", mabni: "مبني" };
  const irw = (ws, ir) => `<div class="irw">${ws.map((w, i) => `<span class="w k-${ir[i][0]}" title="${esc(ir[i][2])}"><span>${esc(w)}</span><small>${ir[i][1]}</small></span>`).join("")}</div>`;
  const t2 = tafsir(1, 2), gl2 = [[w2[0], t2.split("،")[0]], [w2[3], t2.slice(t2.indexOf("والعالمون") + 1).replace(/^ا?لعالمون/, "العالمون")]];
  const cmd = (s) => `npx dhad next --section ${s} --prefix ${s}/quran/s001`;
  const none = (cls, t, st, sec) => `<div class="cv-l l-${cls} none"><span>${t}</span>${st === "wait" ? `<span class="st wait">ينتظر وكيلاً آخر ٢/٣</span>` : st === "soon" ? `<span class="st soon">قريباً</span>` : `<button class="give" data-cmd="${cmd(sec)}">${I("agent")} أعطه وكيلك</button>`}</div>`;
  const row = (l) => {
    const two = l.n === 2;
    let h = `<div class="cv q${two ? " hl" : ""}" id="a${l.n}"><button class="cv-n" style="background:var(--ok-soft);color:var(--ok);border-radius:50%" ${two ? 'data-sheet="q2"' : `data-pop="pop-t${l.n}"`} aria-label="الآية ${ar(l.n)}">${ar(l.n)}</button>
<div class="cv-t" style="grid-template-columns:1fr;font-size:calc(var(--fs) * 1.12)"><span class="h" style="text-align:start">${esc(l.sadr)}</span></div>`;
    h += `<div class="cv-l l-sharh"><div class="lh">${I("book")} المختصر في التفسير</div>${esc(tafsir(1, l.n))}</div>`;
    h += two ? `<div class="cv-l l-irab"><div class="lh">${I("root")} الإعراب*</div>${irw(w2, IR2)}</div>` : none("irab", "لم يتفق على إعرابها ثلاثة بعد", l.n < 5 ? "wait" : "open", "irab");
    h += two ? `<div class="cv-l l-gloss"><div class="lh">${I("book")} الغريب</div><div class="gl">${gl2.map(([w, m]) => `<span><b>${esc(w)}</b>: ${esc(m)} <cite>(المختصر)</cite></span>`).join("")}</div></div>` : none("gloss", "لم يُعمل غريبها بعد", "open", "quran");
    h += QC[l.n] ? `<div class="cv-l l-rhet"><div class="lh">${I("quote")} في الكتب</div><div class="m-row" style="gap:6px">${[...QC[l.n]].slice(0, 8).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}${QC[l.n].size > 8 ? `<span class="chip">+${ar(QC[l.n].size - 8)}</span>` : ""}</div></div>` : `<div class="cv-l l-rhet none"><span>لم يجدها البرنامج مقتبسة في الكتب بعد</span></div>`;
    h += `</div>`;
    if (two) h += sheet2();
    return h;
  };
  const pane = (k, inner, on) => `<div class="ppane" data-p="${k}"${on ? "" : " hidden"}>${inner}</div>`;
  const credit = `<div class="credit"><img class="qe" src="partners/quranenc.svg" alt="QuranEnc.com"><span>من <b>موسوعة القرآن الكريم</b> (QuranEnc.com): المختصر في تفسير القرآن الكريم، بنصه.</span></div>`;
  const sheet2 = () => `<div class="vsheet" id="q2" hidden><div class="sh-h"><b>${I("layers")} كل ما حول الآية ٢</b><span class="m-small" style="opacity:.85">النص لا يعمل عليه وكيل؛ العمل كله حوله</span><button class="x" data-sheet="q2">أغلق</button></div>
<div class="ptabs" role="tablist">${[["tafsir", "التفسير", "L-sharh"], ["irab", "الإعراب", "L-irab"], ["gloss", "الغريب", "L-gloss"], ["cite", "في الكتب", "L-rhet"], ["more", "تفاسير أخرى", "L-meter"]].map(([k, t, c], i) => `<button role="tab" class="${c}${i === 0 ? " on" : ""}" data-p="${k}" aria-selected="${i === 0}"><i></i>${t}${k === "more" ? ' <span class="s">قريباً</span>' : ""}</button>`).join("")}</div>
${pane("tafsir", `<h4>${I("book")} المختصر في التفسير</h4><div class="readable" style="font-size:1.15rem;line-height:2.1">${esc(t2)}</div><div style="margin-top:12px">${credit}</div>`, true)}
${pane("irab", `<h4>${I("root")} الإعراب <span class="tag gold">توضيحي*</span></h4>${irw(w2, IR2)}<div class="irkey">${Object.entries(KN).map(([k, t]) => `<span class="k-${k}"><i></i>${t}</span>`).join("")}</div><ul class="irlist">${w2.map((w, i) => `<li class="k-${IR2[i][0]}"><b>${esc(w)}</b><span>${IR2[i][2]}</span></li>`).join("")}</ul><div class="pfoot"><span>يفحصه برنامج النحو على تشكيل تنزيل نفسه، ويُعرض بجانبه إعراب النحاس والعكبري حين يُضافان</span></div>`)}
${pane("gloss", `<h4>${I("book")} الغريب</h4><div class="wm">${gl2.map(([w, m]) => `<div><b>${esc(w)}</b><span>${esc(m)}</span></div>`).join("")}</div><div class="pfoot"><span>من المختصر في التفسير؛ وتضاف كتب الغريب بجانبه</span></div>`)}
${pane("cite", `<h4>${I("quote")} الآية في الكتب</h4><p class="m-muted m-small" style="margin:0 0 8px">${QC[2] ? "" : "لم يجد البرنامج الآية ٢ مقتبسة في الكتب التي فحصها بعد. هكذا تظهر حين يجدها، كما في الآية ٥:"}</p><div class="m-row" style="gap:6px">${[...(QC[2] || QC[5] || [])].map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>`)}
${pane("more", `<div class="pghost"><span class="lbl">${I("clock")} قريباً</span><p style="margin:8px 0 0">الطبري وابن كثير والبغوي والقرطبي، مقسومة آية آية، كلٌّ بنصه ومصدره.</p></div>`)}
</div>`;
  const LAY = [["sharh", "التفسير", 7], ["irab", "الإعراب", 1], ["gloss", "الغريب", 1], ["rhet", "في الكتب", Object.keys(QC).length]];
  const body = `
<div class="m-read" style="max-width:860px" data-cite="القرآن الكريم، سورة الفاتحة (نص تنزيل)">
<section class="c-phead rv" style="text-align:center;background:var(--ok)">${GIRIH}<div class="crumb"><a href="quran.html">القرآن الكريم</a> ‹ السورة ١</div>
<h1>سورة الفاتحة</h1><div class="pills" style="justify-content:center"><span class="pill s">${ar(ayat.length)} آيات</span><span class="pill p">${I("lock")} النص كما هو، لا يعمل عليه وكيل</span></div>
<div class="m-row" style="justify-content:center;margin-top:12px">${sealLine(1, 0, "std", "النص المعتمد", "تنزيل، كما هو حرفاً بحرف", "ev-q")}</div></section>
<div data-layers class="show-sharh">
<div class="lay m-chrome" role="toolbar" aria-label="ما يظهر تحت الآيات"><b>اعرض تحت كل آية:</b>${LAY.map(([k, t, n], i) => `<button class="L-${k}${i === 0 ? " on" : ""}" data-l="${k}" aria-pressed="${i === 0}"><i></i>${t} <span class="n">${ar(n)}/${ar(ayat.length)}</span></button>`).join("")}<button data-l="all" aria-pressed="false">الكل</button></div>
<p class="m-small m-muted m-chrome-dim" style="margin:0 0 10px">اضغط رقم الآية ٢ لترى كل ما حولها في مكان واحد.</p>
<div class="cvs readable rv">${ayat.map(row).join("")}</div></div>
</div>`;
  const after = ayat.map((l) => `<div class="pop" id="pop-t${l.n}"><h4>${I("book")} الآية ${ar(l.n)}</h4><p>${esc(tafsir(1, l.n).slice(0, 260))}${tafsir(1, l.n).length > 260 ? "…" : ""}</p><div class="acts"><span class="m-small m-muted">المختصر في التفسير، مركز تفسير</span></div></div>`).join("") +
    drawer("ev-q", "مصدر النص", seal(1, 0, "std", 52), `<p class="m-small m-muted">نص القرآن الكريم من مشروع تنزيل، منقولاً كما هو. لا يُعرض عليه عمل وكيل إلا الإعراب والتفسير، منفصلين عن النص.</p><h5>${I("print")} المصدر</h5><div class="srcs">${src("digital", "تنزيل، النص «البسيط» ١٫١", "CC BY 3.0، نسخ حرفي")}</div><h5>${I("book")} التفسير</h5><div class="srcs">${src("quote", "المختصر في تفسير القرآن الكريم", "QuranEnc")}</div>`) + rtools(false);
  out.push(page("quran", "القرآن الكريم", body, { work: quranWork(), read: true, after, group: "اقرأ", desc: "النص المعتمد كما هو، وتحت كل آية ما شئت: التفسير والإعراب والغريب ومواضعها في الكتب" }));
}

// ---------------------------------------------------------------- 10. dictionaries
{
  const D = [["الجمهرة", 321], ["المحيط في اللغة", 385], ["الصحاح", 393], ["مقاييس اللغة", 395], ["المحكم", 458], ["أساس البلاغة", 538], ["مختار الصحاح", 666], ["لسان العرب", 711], ["المصباح المنير", 770], ["القاموس المحيط", 817], ["تاج العروس", 1205]];
  const x = (y) => 30 + ((y - 300) / 920) * 840;
  const tl = `<svg viewBox="0 0 900 150" width="100%" aria-hidden="true"><line x1="20" y1="80" x2="880" y2="80" stroke="var(--rule)" stroke-width="2"/>${[300, 500, 700, 900, 1100].map((y) => `<text x="${x(y)}" y="140" text-anchor="middle" font-size="12" fill="var(--ink-2)" font-family="Noto Kufi Arabic">${ar(y)}هـ</text>`).join("")}${D.map(([n, y], i) => `<g class="rv d${(i % 4) + 1}"><line x1="${x(y)}" y1="80" x2="${x(y)}" y2="${i % 2 ? 104 : 56}" stroke="var(--gold-line)"/><circle cx="${x(y)}" cy="80" r="6" fill="var(--sheet)" stroke="var(--lapis)" stroke-width="2"/><text x="${x(y)}" y="${i % 2 ? 120 : 46}" text-anchor="middle" font-size="13" fill="var(--ink)" font-family="Noto Kufi Arabic">${n}</text></g>`).join("")}</svg>`;
  const ks = Object.keys(DICT_ROOT);
  const body = `
<div class="m-read" style="max-width:760px;text-align:center"><h1 class="m-h rv">المعاجم</h1><p class="m-muted rv">أحد عشر معجماً، تبحث فيها كلها بجذر واحد.</p>
<form class="sbox rv" style="margin-top:14px" onsubmit="return false">${I("search")}<input value="بيد"><button class="btn">ابحث</button></form></div>
<div class="m-gap"></div>
<section class="m-card rv" style="text-align:center"><div class="root-tiles"><span>ب</span><span>ي</span><span>د</span></div>
<p class="m-muted m-small" style="margin:12px 0">في ${ar(ks.length)} معاجم · طول كل مادة بالحروف</p>
<div style="display:flex;flex-direction:column;gap:7px;max-width:620px;margin:auto">${ks.map((k) => { const n = DICT_ROOT[k].reduce((a, e) => a + e.text.length, 0); return `<a href="entry.html" style="display:grid;grid-template-columns:8.5rem 1fr 3.4rem;gap:10px;align-items:center;text-decoration:none;color:var(--ink);font-size:.86rem"><span style="text-align:start">${k}</span>${bar([["g", Math.max(3, Math.round((100 * n) / 5100))]], 10)}<span class="m-muted">${ar(n)}</span></a>`; }).join("")}</div></section>
<div class="m-gap"></div><h2 class="m-h2 rv">المعاجم عبر القرون</h2><div class="m-card rv">${tl}</div>`;
  out.push(page("dictionaries", "المعاجم", body, { group: "اقرأ", desc: "جذر واحد في كل المعاجم، والمعاجم على خط الزمن" }));
}

// ---------------------------------------------------------------- 11. dictionary entry: the entry, its parts in colour, and each part in full
// The entry text is Lisan al-Arab's, copied by script. The colours mark what the «تقسيم المادة» task finds: forms,
// meanings, the hadith and poetry it cites, and the scholars it quotes. Marked by script over the real text.
{
  const lis = DICT_ROOT["لسان العرب"][0];
  const full = lis.text.replace(/^[^\]]*\]\s*/, "").replace(/\s+/g, " ");
  const t = full.slice(0, full.indexOf("قال ابن سيده")).trim();
  const HAD = [...t.matchAll(/وفي (?:الحديث|حديث [^:]{2,20}?) : ([^.:]+?)(?= أي | البيداء :|\.|$)/g)].map((m) => m[1].trim());
  const POEM = (t.match(/أنشده أبو زيد في نوادره : (.+)$/) || [])[1] || "";
  const NAMES = ["اللحياني", "سيبويه", "ابن جني", "ابن شميل", "أبو زيد", "قطرب"];
  const FORMS = ["باد", "يبيد", "بيدا", "بيادا", "بيودا", "بيدودة", "أباده", "البيداء", "الإبادة", "بيد", "نبيد", "تبيد"];
  const MEAN = ["انقطع وذهب", "إذا هلك", "غربت", "أي أهلكه", "الفلاة", "المفازة المستوية", "الإهلاك"];
  let h = esc(t);
  for (const q of HAD) h = h.replace(esc(q), `<span class="f-had">${esc(q)}</span>`);
  if (POEM) h = h.replace(esc(POEM), `<span class="f-poem">${esc(POEM)}</span>`);
  for (const n of NAMES) h = h.split(n).join(`<span class="f-name">${n}</span>`);
  for (const m of MEAN) h = h.replace(m, `<span class="f-mean">${m}</span>`);
  h = h.replace(new RegExp(`(^|\\s|و\\s)(${FORMS.join("|")})(?=\\s|[،.:]|$)`, "g"), '$1<span class="f-form">$2</span>');
  const others = ["الصحاح", "القاموس المحيط", "مقاييس اللغة", "المصباح المنير", "أساس البلاغة", "مختار الصحاح"].filter((o) => DICT_ROOT[o]);
  const LAY = [["meter", "الصيغ", "f-form"], ["irab", "المعاني", "f-mean"], ["gloss", "شواهد الحديث", "f-had"], ["root", "شواهد الشعر", "f-poem"], ["rhet", "العلماء", "f-name"]];
  const pane = (k, inner, on) => `<div class="ppane" data-p="${k}"${on ? "" : " hidden"}>${inner}</div>`;
  const PAT = [["باد، يبيد", "فَعَل يَفْعِل", "الفعل"], ["بَيْد، بَياد، بُيود، بَيْدودة", "مصادر", "المصدر"], ["أباده", "أَفْعَلَه", "المتعدي"], ["الإبادة", "إفْعالة", "مصدر المتعدي"], ["البيداء", "فَعْلاء", "اسم"], ["بِيد", "فِعْل", "الجمع"]];
  const body = `
<div class="m-read" style="max-width:900px" data-cite="ابن منظور، لسان العرب، مادة (بيد)">
<section class="c-phead rv">${GIRIH}<div class="crumb"><a href="dictionaries.html">المعاجم</a> ‹ لسان العرب ‹ مادة</div>
<div class="row"><div><h1 style="font-size:clamp(2.4rem,6vw,4rem);letter-spacing:.1em">ب ي د</h1><div class="by"><b>ابن منظور</b>، لسان العرب</div></div>${sealLine(2, 1, "ok", "مصدران للمادة", "OpenITI، طبعة بولاق*", "ev-e")}</div>
<div class="pills">${["لسان العرب", ...others.slice(0, 4)].map((o, i) => `<span class="pill${i ? "" : " s"}">${o}</span>`).join("")}<span class="pill">+${ar(Math.max(0, Object.keys(DICT_ROOT).length - 5))}</span></div></section>
<div data-layers class="ent show-meter show-irab show-gloss show-root show-rhet">
<div class="lay m-chrome" role="toolbar" aria-label="ما يُلوَّن في المادة"><b>لوّن في المادة:</b>${LAY.map(([k, tt]) => `<button class="L-${k} on" data-l="${k}" aria-pressed="true"><i></i>${tt}</button>`).join("")}</div>
<article class="readable m-card rv" style="font-size:calc(var(--fs) * .92);line-height:2.2;border-radius:28px">${h}…</article>
<p class="m-small m-muted m-chrome-dim">عيّن الأجزاءَ وكيلان واتفقا*. أطفئ لوناً لتقرأ المادة بدونه.</p>
</div>
<div class="m-gap" style="height:20px"></div>
<section class="vsheet rv" data-ptabs style="margin:0;border-color:var(--rule)"><div class="sh-h"><b>${I("layers")} أجزاء المادة كاملة</b><span class="m-small" style="opacity:.85">كل جزء وحده، ومعه موضعه</span></div>
<div class="ptabs" role="tablist">${[["forms", "الصيغ والأوزان", "L-meter"], ["mean", "المعاني", "L-irab"], ["had", "شواهد الحديث", "L-gloss"], ["poem", "شواهد الشعر", "L-root"], ["names", "العلماء", "L-rhet"], ["across", "في المعاجم الأخرى", "L-sharh"], ["first", "أول استعمال", "L-meter"]].map(([k, tt, c], i) => `<button role="tab" class="${c}${i === 0 ? " on" : ""}" data-p="${k}" aria-selected="${i === 0}"><i></i>${tt}${k === "first" ? ' <span class="s">قريباً</span>' : ""}</button>`).join("")}</div>
${pane("forms", `<h4>${I("root")} الصيغ وأوزانها <span class="tag gold">توضيحي*</span></h4><div class="wm">${PAT.map(([f, p, k]) => `<div><b>${f}</b><span>${p} <span class="m-muted m-small">، ${k}</span></span></div>`).join("")}</div><div class="pfoot"><span>مهمة «الصرف» تزن كل صيغة</span><span class="st busy"><i></i>يعمل عليها وكيل الآن</span></div>`, true)}
${pane("mean", `<h4>${I("book")} المعاني كما في المادة</h4><ol class="hints">${["باد الشيء: انقطع وذهب", "باد: هلك، وأباده الله: أهلكه", "بادت الشمس: غربت (حكاه سيبويه)", "البيداء: الفلاة، والمفازة المستوية لا شيء فيها", "البيداء: موضع بعينه بين مكة والمدينة"].map((x) => `<li>${x}</li>`).join("")}</ol><div class="pfoot"><span>كل معنى بألفاظ المعجم نفسه، ومعه موضعه</span><span class="ok">${I("check")} تمّ</span></div>`)}
${pane("had", `<h4>${I("chain")} ما في المادة من الحديث</h4><div class="wm">${HAD.map((q) => `<div><b style="font-size:1rem">في الحديث</b><span class="readable" style="font-size:1.05rem">${esc(q)}</span></div>`).join("")}</div><div class="pfoot"><span>مهمة «الشواهد» تردّ كل نص إلى موضعه في كتب الحديث</span><span class="st wait">ينتظر وكيلاً آخر ١/٢</span></div>`)}
${pane("poem", `<h4>${I("quill")} ما في المادة من الشعر</h4>${POEM ? `<div class="wm"><div><b style="font-size:1rem">أنشده أبو زيد</b><span class="readable" style="font-size:1.1rem">${esc(POEM)}</span></div></div>` : ""}<div class="pfoot"><span>يُردّ البيت إلى ديوانه إن وُجد</span><button class="give" data-cmd="npx dhad next --section evidence --prefix evidence/lisan/بيد">${I("agent")} أعطها وكيلك</button></div>`)}
${pane("names", `<h4>${I("person")} من ينقل عنهم ابن منظور هنا</h4><div class="m-row" style="gap:8px">${NAMES.filter((n) => t.includes(n)).map((n) => `<span class="chip">${I("person")} ${n}</span>`).join("")}</div><div class="pfoot"><span>كل اسم إلى ترجمته حين تُربط الأعلام</span><span class="st soon">قريباً</span></div>`)}
${pane("across", `<h4>${I("map")} المادة نفسها في المعاجم الأخرى</h4><div class="m-grid2">${others.map((o) => `<div class="m-soft"><div class="m-row" style="justify-content:space-between"><b class="m-small">${o}</b><span class="m-muted m-small">${ar(DICT_ROOT[o][0].text.length)} حرفاً</span></div><p class="readable" style="font-size:1rem;line-height:1.9;margin:6px 0 0">${esc(DICT_ROOT[o][0].text.replace(/\s+/g, " ").slice(0, 130))}…</p></div>`).join("")}</div>`)}
${pane("first", `<div class="pghost"><span class="lbl">${I("clock")} قريباً</span><p style="margin:8px 0 0">أقدم كتاب مؤرَّخ يستعمل الكلمة بكل معنى من معانيها، بنصه وتاريخه.</p></div>`)}
</section>
</div>`;
  const after = drawer("ev-e", "دليل المادة", seal(2, 1, "ok", 52), `<h5>${I("print")} المصادر</h5><div class="srcs">${src("digital", "لسان العرب، OpenITI JK000880", "طبعة دار صادر")}${src("print", "لسان العرب، بولاق ١٣٠٠هـ*", "مطبوع مصوّر في archive.org")}</div><h5>${I("agent")} الأجزاء</h5>${checks([[1, "الصيغ والشواهد عيّنها وكيلان واتفقا*"], [1, "كل شاهد شعري مربوط بديوانه إن وُجد"]])}<h5>${I("copy")} استشهد</h5>${cite("ابن منظور، لسان العرب، مادة (بيد). عن ضاد، ٢٠٢٦.")}`) + rtools();
  out.push(page("entry", "مادة في معجم", body, { work: entryWork(), read: true, after, group: "اقرأ", desc: "المادة ملوّنة بأجزائها: الصيغ والمعاني والشواهد والعلماء؛ وكل جزء كاملاً تحتها" }));
}

// ---------------------------------------------------------------- 12. part of a book with quotations
{
  const T = BAY.text, a = T.indexOf("# وقال الآخر:\n# ترى عينها"), b = 13060;
  const marks = BAY.found.filter((f) => f.start >= a && f.end <= b);
  const SURA = { 96: "العلق", 68: "القلم" };
  let html = "", pos = a;
  const clean = (s) => esc(s.replace(/PageV\d+P\d+/g, "").replace(/\s*ms\d+/g, "").replace(/~~/g, " ").replace(/#\s*/g, "\n").replace(/«\d+»/g, "")).replace(/%~%/g, '<span class="gapv"></span>');
  marks.forEach((m, i) => {
    html += clean(T.slice(pos, m.start));
    const ref = m.refs[0], q = m.kind === "quran";
    const note = q ? `سورة ${SURA[ref.split("/")[1].split(":")[0]]}، الآية ${ar(ref.split(":")[1])}` : `ديوان ${ref.includes("CumaraIbnCaqil") ? "عمارة بن عقيل" : "شاعر"}، القصيدة ${ar(+ref.split("/p")[1].split("#")[0])}`;
    html += `<span class="margin-note ${q ? "qn" : ""}">${q ? I("star") : I("quill")} ${note}</span><span class="${q ? "q-quran" : "q-poem"}" data-pop="pop-c${i}">${clean(T.slice(m.start, m.end))}</span>`;
    pos = m.end;
  });
  html += clean(T.slice(pos, b));
  const paras = html.split("\n").filter((s) => s.trim()).map((s) => `<p${s.includes("gapv") ? ' class="vp"' : ""}>${s}</p>`).join("");
  const invB = inv.find((x) => x.id.includes("BayanWaTabyin"));
  const body = `
<div style="display:grid;grid-template-columns:1fr;max-width:760px;margin:0 auto" data-cite="الجاحظ، البيان والتبيين، الجزء ٤">
<div class="rv m-chrome-dim"><div class="m-muted m-small">كتب الأدب › البيان والتبيين › الجزء ٤ من ٥٤</div>
<div class="m-row" style="justify-content:space-between;margin-top:6px"><h1 class="m-h" style="margin:0">البيان والتبيين</h1>${sealLine(Math.min(5, nsrc(invB)), 0, "ok", ar(nsrc(invB)) + " مصادر وُجدت", "نسخة الشاملة · ٤ مطبوعات*", "")}</div>
<div class="legend" style="margin-top:10px"><span><i style="background:var(--lapis-soft);border:1px solid var(--lapis)"></i>بيت مقتبس</span><span><i style="background:var(--ok-soft);border:1px solid var(--ok)"></i>آية</span><span>${I("check")} كل اقتباس مطابق حرفياً لمصدره</span></div></div>
<div class="m-gap" style="height:16px"></div>
<article class="readable rv" style="font-size:calc(var(--fs) * .95)">${paras}</article>
<div class="m-row m-chrome-dim" style="justify-content:space-between;margin-top:20px"><a class="btn plain small" href="#">→ الجزء ٣</a>${bar([["g", 7]], 6)}<a class="btn plain small" href="#">الجزء ٥ ←</a></div>
</div>`;
  const after = marks.map((m, i) => `<div class="pop" id="pop-c${i}"><h4>${m.kind === "quran" ? I("star") + " آية" : I("quill") + " بيت"} مطابق لمصدره</h4><p class="q">${esc(T.slice(m.start, m.end).replace(/%~%/g, " ... ").replace(/[#~]/g, ""))}</p><div class="acts"><a href="${m.kind === "quran" ? "quran.html" : "poem.html"}">افتح المصدر</a><span class="m-small m-muted">وجده البرنامج</span></div></div>`).join("") + rtools();
  out.push(page("part", "جزء من كتاب", body, { work: partWork(), read: true, after, group: "اقرأ", desc: "نثر تُلوَّن فيه الاقتباسات وتُذكر مصادرها في الهامش" }));
}

// ---------------------------------------------------------------- 13. quotation map
{
  const B = books.slice(0, 7), max = Math.max(...B.map((x) => x.total));
  const H = 46 * B.length + 30;
  let y = 20, yq = 60, yp = H / 2 + 10, h = "";
  const tq = B.reduce((n, x) => n + x.quran, 0), tp = B.reduce((n, x) => n + x.poem, 0);
  const sq = 150 / tq, sp = 150 / tp;
  let cq = yq - 75, cp = yp - 75;
  B.forEach((bk, i) => {
    const by = 20 + i * 46 + 18, wq = Math.max(1.5, bk.quran * sq), wp = Math.max(1.5, bk.poem * sp);
    h += `<path d="M610 ${by - 4} C420 ${by - 4} 330 ${cq + wq / 2} 170 ${cq + wq / 2}" stroke="var(--ok)" stroke-opacity=".45" stroke-width="${wq}" fill="none" class="rv"/>`;
    h += `<path d="M610 ${by + 4} C420 ${by + 4} 330 ${cp + wp / 2} 170 ${cp + wp / 2}" stroke="var(--lapis)" stroke-opacity=".4" stroke-width="${wp}" fill="none" class="rv"/>`;
    cq += wq; cp += wp;
    h += `<rect x="612" y="${by - 14}" width="262" height="28" rx="6" fill="var(--sheet)" stroke="var(--rule)"/><rect x="${872 - (250 * bk.total) / max}" y="${by + 9}" width="${(250 * bk.total) / max}" height="3" rx="1.5" fill="var(--gold-line)"/><text x="862" y="${by + 5}" font-size="13" font-family="Noto Kufi Arabic" fill="var(--ink)" text-anchor="start" style="direction:rtl">${esc(bk.title.slice(0, 22))} · ${ar(bk.total)}</text>`;
  });
  h += `<rect x="70" y="${yq - 80}" width="100" height="160" rx="12" fill="var(--ok-soft)" stroke="var(--ok)"/><text x="120" y="${yq + 5}" text-anchor="middle" font-family="Noto Naskh Arabic" font-size="17" fill="var(--ink)">القرآن</text><text x="120" y="${yq + 26}" text-anchor="middle" font-size="12" fill="var(--ink-2)" font-family="Noto Kufi Arabic">${ar(tq)}</text>`;
  h += `<rect x="70" y="${yp - 80}" width="100" height="160" rx="12" fill="var(--lapis-soft)" stroke="var(--lapis)"/><text x="120" y="${yp + 5}" text-anchor="middle" font-family="Noto Naskh Arabic" font-size="17" fill="var(--ink)">الدواوين</text><text x="120" y="${yp + 26}" text-anchor="middle" font-size="12" fill="var(--ink-2)" font-family="Noto Kufi Arabic">${ar(tp)}</text>`;
  const body = `
<div class="rv"><h1 class="m-h">خريطة الاقتباسات</h1><p class="m-muted">من يقتبس ماذا: كل خيط اقتباسات كتابٍ من القرآن الكريم أو من الدواوين، وعرضه بعددها.</p></div>
<div class="m-gap"></div><section class="m-card rv" style="overflow-x:auto"><svg viewBox="0 0 900 ${Math.max(H, 380)}" width="100%" style="min-width:640px">${h}</svg></section>
<div class="m-gap"></div><div class="m-grid3">${B.slice(0, 3).map((bk, i) => `<a class="m-card rv d${i + 1}" href="part.html" style="text-decoration:none;color:inherit"><b>${esc(bk.title)}</b><div class="m-muted m-small">${esc(bk.author)}</div><div style="margin-top:10px">${bar([["o", Math.round((100 * bk.quran) / bk.total)], ["l", Math.round((100 * bk.poem) / bk.total)]], 10)}</div><div class="legend" style="margin-top:6px"><span><i style="background:var(--ok)"></i>${ar(bk.quran)} آية</span><span><i style="background:var(--lapis)"></i>${ar(bk.poem)} بيت</span></div></a>`).join("")}</div>`;
  out.push(page("books", "خريطة الاقتباسات", body, { group: "اقرأ", desc: "خيوط من كتب الأدب إلى القرآن والدواوين" }));
}

// ---------------------------------------------------------------- 14. narrators and proverbs: the card, its fields, and every part
// Field values are cut by script from the source's own words (Taqrib, Majma' al-Amthal); nothing is rephrased.
{
  const sh = bio("bio/taqrib/2790"), T = sh.text;
  const cut = (a, b) => { const i = T.indexOf(a), j = b ? T.indexOf(b, i + a.length) : -1; return i < 0 ? "" : T.slice(i, j < 0 ? undefined : j).trim(); };
  const FIELDS = [["الاسم", cut("شعبة", "أبو بسطام")], ["الكنية", cut("أبو بسطام", "الواسطي")], ["البلد", cut("الواسطي", "ثقة")], ["قال فيه ابن حجر", cut("ثقة", "كان الثوري")], ["الطبقة", cut("من السابعة", "مات")], ["الوفاة", cut("مات سنة", " ع")], ["رمز من روى له", "ع: أصحاب الكتب الستة"]];
  const P = PROV, rest = P.text.replace(P.proverb, "").trim();
  const pc = (a, b) => { const i = rest.indexOf(a), j = b ? rest.indexOf(b, i + a.length) : -1; return i < 0 ? "" : rest.slice(i, j < 0 ? undefined : j).trim(); };
  const PF = [["الضبط", pc("الفرار بالكسر", "ومنه")], ["شاهده", pc("ومنه قول الحجاج", "ويروى")], ["رواية أخرى", pc("ويروى", "يضرب")], ["متى يُضرب", pc("يضرب", "حتى")], ["ويقال", pc("حتى لقد يقال")]];
  const pane = (k, inner, on) => `<div class="ppane" data-p="${k}"${on ? "" : " hidden"}>${inner}</div>`;
  const fieldList = (F) => `<div class="wm">${F.filter(([, v]) => v).map(([k, v]) => `<div><b style="font-family:var(--f-body);font-size:.86rem;color:var(--teal)">${k}</b><span class="readable" style="font-size:1.08rem">${esc(v)}</span></div>`).join("")}</div>`;
  const body = `
<div class="m-read" style="max-width:900px" data-tabs><div class="rv"><h1 class="m-h">الرواة والأمثال</h1><p class="m-muted" style="margin:0">بطاقة لكل راوٍ ولكل مثل: النص كما هو، ثم حقوله مقطوعة من ألفاظه، ثم ما يقوله عنه كل كتاب.</p></div>
<div class="tabs" style="margin-top:14px"><button class="on" data-tab="t-n">${I("person")} الرواة <span class="m-muted">${ar(8820)}</span></button><button data-tab="t-p">${I("quote")} الأمثال <span class="m-muted">${ar(7097)}</span></button></div>
<div class="tabpane on" id="t-n" data-cite="ابن حجر، تقريب التهذيب، الترجمة ٢٧٩٠">
<section class="c-phead rv" style="display:grid;grid-template-columns:auto 1fr;gap:20px;align-items:center">${GIRIH}<div style="width:92px;height:92px;border-radius:26px;background:var(--saffron);color:var(--teal);display:grid;place-items:center;font-family:var(--f-head);font-weight:800;font-size:2.6rem">ش</div>
<div><div class="crumb">تقريب التهذيب، الترجمة ٢٧٩٠</div><h1 style="margin:4px 0">شعبة بن الحجاج</h1><div class="pills" style="margin-top:6px"><span class="pill s">من السابعة</span><span class="pill p">مات سنة ١٦٠هـ</span><span class="pill">في أسانيد ٢٬٣٤٠ رواية*</span></div></div></section>
<div class="m-gap" style="height:18px"></div>
<section class="vsheet" data-ptabs style="margin:0;border-color:var(--rule)"><div class="sh-h"><b>${I("layers")} كل ما على هذه الترجمة</b></div>
<div class="ptabs" role="tablist">${[["text", "النص", "L-sharh"], ["fields", "الحقول", "L-meter"], ["era", "الطبقة", "L-irab"], ["across", "في كتب أخرى", "L-gloss"], ["wd", "ويكي بيانات", "L-rhet"]].map(([k, tt, c], i) => `<button role="tab" class="${c}${i === 0 ? " on" : ""}" data-p="${k}" aria-selected="${i === 0}"><i></i>${tt}${k === "wd" ? ' <span class="s">قريباً</span>' : k === "across" ? ' <span class="s">مفتوحة</span>' : ""}</button>`).join("")}</div>
${pane("text", `<p class="readable" style="font-size:1.25rem;line-height:2.1;margin:0">${esc(T)}</p><div class="pfoot"><span>من تقريب التهذيب لابن حجر، بنصه</span><span class="ok">${I("check")} تمّ</span></div>`, true)}
${pane("fields", `<h4>${I("tag")} الحقول، بألفاظ ابن حجر</h4>${fieldList(FIELDS)}<div class="pfoot"><span>يقطعها الوكيل من النص ولا يغيّر لفظاً</span><span class="ok">${I("check")} اتفق وكيلان</span></div>`)}
${pane("era", `<h4>${I("clock")} الطبقة</h4><div class="era" style="height:12px;margin:10px 0 4px">${Array.from({ length: 12 }, (_, i) => `<i class="${i === 6 ? "on" : ""}" style="height:12px"></i>`).join("")}</div><div class="m-row m-small m-muted" style="justify-content:space-between"><span>الصحابة</span><span>السابعة</span><span>الثانية عشرة</span></div>`)}
${pane("across", `<div class="pghost"><span class="lbl">${I("agent")} مهمة مفتوحة</span><p style="margin:8px 0 0">ترجمته في الكاشف وتهذيب الكمال بجانب التقريب، وما تتفق عليه من وفاة وطبقة.</p><div class="ex"><div class="srcs">${src("book", "الكاشف، الذهبي", "الوفاة: ؟")}${src("book", "تهذيب الكمال، المزي", "الوفاة: ؟")}</div></div><button class="give" style="margin-top:10px" data-cmd="npx dhad next --section bio --prefix bio/kashif">${I("agent")} أعطها وكيلك</button></div>`)}
${pane("wd", `<div class="pghost"><span class="lbl">${I("clock")} قريباً</span><p style="margin:8px 0 0">الربط بمدخله في ويكي بيانات، بشرط أن توافق التواريخ النص.</p></div>`)}
</section></div>
<div class="tabpane" id="t-p" data-cite="الميداني، مجمع الأمثال، المثل ٥">
<section class="c-phead" style="text-align:center;background:var(--terra)">${GIRIH}<div class="crumb">مجمع الأمثال للميداني، المثل ٥</div><h1 class="readable" style="font-family:var(--f-display);font-size:clamp(2rem,5vw,3rem)">${esc(P.proverb)}</h1></section>
<div class="m-gap" style="height:18px"></div>
<section class="vsheet" data-ptabs style="margin:0;border-color:var(--rule)"><div class="sh-h"><b>${I("layers")} كل ما على هذا المثل</b></div>
<div class="ptabs" role="tablist">${[["text", "النص", "L-sharh"], ["fields", "المعنى والقصة", "L-meter"], ["fork", "روايتان", "L-irab"], ["across", "في كتب الأمثال", "L-gloss"]].map(([k, tt, c], i) => `<button role="tab" class="${c}${i === 0 ? " on" : ""}" data-p="${k}" aria-selected="${i === 0}"><i></i>${tt}</button>`).join("")}</div>
${pane("text", `<p class="readable" style="font-size:1.2rem;line-height:2.1;margin:0">${esc(rest).replace("ويروى فراره بالضم", '<mark class="dif" data-pop="pop-pv">ويروى فراره بالضم</mark>')}</p>`, true)}
${pane("fields", `<h4>${I("tag")} المثل مقطوعاً، بألفاظ الميداني</h4>${fieldList(PF)}<div class="pfoot"><span class="st wait">ينتظر وكيلاً آخر ١/٢</span></div>`)}
${pane("fork", `<h4>${I("fork")} روايتان داخل المصدر</h4><div class="agree-row"><span class="dot" style="background:var(--warn)"></span><span>الميداني نفسه يذكر الضبطين، فنعرضهما كما قال</span><span class="dif2"><s>فِرار</s> / <u>فُرار</u></span></div>`)}
${pane("across", `<h4>${I("map")} المثل في كتب الأمثال</h4><div class="srcs">${src("quote", "مجمع الأمثال، الميداني", "المثل ٥", "تمّ")}${src("quote", "جمهرة الأمثال، العسكري", "يُقارن", "مفتوحة")}${src("quote", "الأمثال، أبو عبيد", "يُقارن", "مفتوحة")}</div>`)}
</section></div>
</div>`;
  const after = `<div class="pop" id="pop-pv"><h4>${I("fork")} قراءتان في المصدر نفسه</h4><p>الميداني نفسه يذكر الضبطين: «فِرارُه» بالكسر، ويُروى بالضم. نعرض ما قاله كما هو.</p></div>` + rtools();
  out.push(page("text", "الرواة والأمثال", body, { work: textWork(), read: true, after, group: "اقرأ", desc: "بطاقة راوٍ ومثل: النص، وحقوله بألفاظه، وما يقوله عنه كل كتاب" }));
}

// ---------------------------------------------------------------- 15. scanned print
{
  const img = "img/sultaniyya-1-106.jpg";
  const words = (H495.isnad + " " + H495.matn).split(" ");
  const chunks = []; for (let i = 0; i < words.length; i += 6) chunks.push(words.slice(i, i + 6).join(" "));
  const tiles = Array.from({ length: 185 }, (_, i) => `<i data-t="${i < 70 ? "t2" : i < 110 ? "t1" : ""}${i === 105 ? " cur" : ""}"></i>`).join("");
  const body = `
<div class="rv m-row" style="justify-content:space-between;align-items:flex-end"><div><div class="m-muted m-small">المطبوعات › صحيح البخاري، الطبعة السلطانية › الجزء ١</div><h1 class="m-h" style="margin:4px 0 0">الصفحة ١٠٦</h1></div><div class="m-row"><span class="tag ok">${I("check")} كتبها وكيلان واتفقا*</span><a class="btn plain small" href="#">→</a><a class="btn plain small" href="#">←</a></div></div>
<div class="m-gap" style="height:16px"></div>
<div class="scanwrap"><div class="rv">${viewer(img, "صفحة ١٠٦ من الطبعة السلطانية", "ص ١٠٦ من ١٨٥")}</div>
<div class="m-card rv typed" data-cite="الطبعة السلطانية، ج١ ص١٠٦"><div class="m-row" style="justify-content:space-between;margin-bottom:8px"><b>المكتوب من الصفحة</b><span class="m-muted m-small">رقم ٤٩٥</span></div>
<div class="readable" style="font-size:1rem">${chunks.map((c, i) => `<div class="ln agree"><small>${ar(i + 1)}</small><span>${esc(c)}</span></div>`).join("")}<div class="ln todo"><small>…</small><span>${I("agent")} بقية الصفحة: مهمة مفتوحة · شاقة · ٣٠ نقطة</span></div></div>
<div class="legend" style="margin-top:10px"><span><i style="background:var(--ok-soft);border:1px solid var(--ok)"></i>اتفق عليه وكيلان</span><span><i style="background:var(--warn-soft);border:1px solid var(--warn)"></i>اختلفا: يُعاد</span></div></div></div>
<div class="m-gap"></div>
<section class="m-card rv"><div class="m-row" style="justify-content:space-between"><b>الجزء الأول: ١٨٥ صفحة</b><div class="legend"><span><i style="background:var(--ok)"></i>تمّت</span><span><i style="background:color-mix(in srgb,var(--lapis) 45%,var(--rule-2))"></i>كتبها وكيل واحد</span><span><i style="background:var(--rule-2)"></i>تنتظر</span></div></div>
<div class="tiles" style="margin-top:12px">${tiles}</div></section>`;
  out.push(page("scan", "صفحة مصوّرة", body, { work: scanWork(), group: "اقرأ", desc: "صورة الصفحة بجانب ما كُتب منها، وخريطة صفحات الجزء" }));
}

// ---------------------------------------------------------------- 16. differences between sources
{
  const forkSvg = (a, b, na, nb) => `<svg viewBox="0 0 200 96" aria-hidden="true"><path d="M100 92 V60 M100 60 C100 40 50 44 46 22 M100 60 C100 40 150 44 154 22" fill="none" stroke="var(--rule)" stroke-width="2"/><rect x="8" y="2" width="78" height="28" rx="14" fill="var(--gold-soft)" stroke="var(--gold-line)"/><text x="47" y="22" text-anchor="middle" font-family="Noto Naskh Arabic" font-size="15" fill="var(--ink)">${a}</text><rect x="114" y="2" width="78" height="28" rx="14" fill="var(--warn-soft)" stroke="var(--warn)"/><text x="153" y="22" text-anchor="middle" font-family="Noto Naskh Arabic" font-size="15" fill="var(--ink)">${b}</text><text x="47" y="46" text-anchor="middle" font-size="10" fill="var(--ink-2)" font-family="Noto Kufi Arabic">${na}</text><text x="153" y="46" text-anchor="middle" font-size="10" fill="var(--ink-2)" font-family="Noto Kufi Arabic">${nb}</text></svg>`;
  const cards = [
    ...difs.map((d) => ({ t: `صحيح البخاري ${ar(d.s.n)} · ج${ar(d.s.page.v)} ص${ar(d.s.page.p)}`, k: "بين طبعتين", a: d.wa, b: d.wb, na: "السلطانية", nb: "البغا", st: ["gold", "تُعرض القراءتان"] })),
    { t: "ديوان أبي تمام ٣٢ · البيت ١", k: "ديوان وشاهد", a: "للأبعد", b: "الأبعد", na: "الديوان (٢)", nb: "الموازنة (٣)", st: ["lap", "يحتاج دليلاً · مهمة"] },
    { t: "مجمع الأمثال ٥", k: "داخل المصدر", a: "فِرار", b: "فُرار", na: "الضبط الأول", nb: "ويُروى", st: ["gold", "قالها المصدر نفسه"] },
  ];
  const body = `
<div class="rv"><h1 class="m-h">اختلاف المصادر</h1><p class="m-muted">حيث تقرأ المصادر كلمة بوجهين. لا نخفي قراءة، ولا يحسمها وكيل: نعرض كلاً منهما ومن رواها.</p></div>
<div class="m-row rv" style="margin:14px 0" data-chips><a class="chip on">الكل <span class="n">${ar(cards.length)}</span></a><a class="chip">بين طبعتين</a><a class="chip">ديوان وشاهد</a><a class="chip">داخل المصدر</a><a class="chip">تحتاج دليلاً</a></div>
<div style="display:flex;flex-direction:column;gap:12px">${cards.map((c, i) => `<a class="m-card rv fork" href="${c.k === "بين طبعتين" ? "hadith.html" : c.k === "داخل المصدر" ? "text.html" : "poem-fork.html"}" style="text-decoration:none;color:inherit"><div><div class="m-row"><span class="tag">${c.k}</span><span class="tag ${c.st[0]}">${c.st[1]}</span></div><b style="display:block;margin-top:8px">${c.t}</b></div>${forkSvg(c.a, c.b, c.na, c.nb)}</a>`).join("")}</div>
<p class="m-muted m-small" style="margin-top:12px">كلها من البيانات الحقيقية: فروق الطبعتين وجدها البرنامج بمقارنة الكلمات.</p>`;
  out.push(page("diffs", "اختلاف المصادر", body, { group: "الدليل", desc: "كل اختلاف شجرة صغيرة: القراءتان ومن رواهما" }));
}

// ---------------------------------------------------------------- 17. suggest a source
{
  const body = `
<div><div class="rv" style="text-align:center"><h1 class="m-h">اقترح مصدراً</h1><p class="m-muted">طبعة، أو مطبوع مصوّر، أو مخطوط. كل نسخة جديدة تحفظ النص وتزيد الثقة فيه.</p></div>
<div class="m-gap"></div>
<div class="m-grid3">${[["download", "ألصق الرابط", "archive.org، أو OpenITI، أو مكتبة رقمية"], ["shield", "يفحصه البرنامج", "الترخيص، والتاريخ، والطبعة، ومطابقة العنوان"], ["book", "يُوضع بجانب ما عندنا", "لا يحل محل شيء؛ يُضاف شاهداً"]].map(([ic, t, s], i) => `<div class="m-card rv d${i + 1}" style="text-align:center"><span style="width:52px;height:52px;border-radius:50%;display:inline-grid;place-items:center;background:var(--gold-soft);color:var(--gold-line);font-weight:600">${ar(i + 1)}</span><div style="color:var(--gold-line);margin-top:8px">${I(ic, "big")}</div><b style="display:block">${t}</b><span class="m-muted m-small">${s}</span></div>`).join("")}</div>
<div class="m-gap"></div>
<div class="m-grid2" style="align-items:start"><form class="m-card rv" onsubmit="toast('يُفحص الآن… ثم تراه في قائمة المقترحات');return false"><label class="m-small m-muted">رابط المصدر</label><div class="sbox" style="margin:6px 0 12px;border-radius:12px">${I("api")}<input style="font-family:var(--f-mono);font-size:.9rem;direction:ltr" placeholder="https://archive.org/details/…"></div>
<div class="m-row" style="justify-content:space-between"><div class="m-row"><span class="tag ok">${I("check")} الترخيص</span><span class="tag ok">${I("check")} قبل ١٩٢٧</span><span class="tag">العنوان</span></div><button class="btn">أرسل</button></div></form>
<section class="m-card rv" style="border-color:var(--bad)"><div class="m-row" style="justify-content:space-between"><span class="m-row">${I("lamp")}<b>مطلوبة الآن</b><span class="m-muted m-small">أعمال لها مصدر واحد</span></span><span class="tag gold">${I("star")} ١٠٥ نقاط لكل مصدر يُقبل</span></div>
<div class="lst" style="margin-top:8px">${gap.slice(0, 6).map((w) => `<div class="it"><span style="color:var(--bad)">${I("lamp")}</span><span><b>${esc(tname(w))}</b><br><span class="m-muted m-small">${esc((w.author || "").split("::")[0].slice(0, 40))}</span></span><a class="chip" href="#">أعرف مصدراً</a></div>`).join("")}</div></section></div></div>`;
  out.push(page("sources", "اقترح مصدراً", body, { group: "الدليل", desc: "ثلاث خطوات مرسومة، وقائمة الأعمال المطلوبة" }));
}

// ---------------------------------------------------------------- 18. quality
{
  const body = `
<div class="rv" style="text-align:center"><h1 class="m-h">كيف نثق</h1><p class="m-muted">مقياسان لا يُجمعان: المصادر تشهد للنص، والوكلاء يشهدون للعمل عليه.</p></div>
<div class="m-gap"></div>
<section class="m-grid2 rv" style="align-items:center"><div style="display:grid;place-items:center">${seal(5, 3, "ok", 220)}</div>
<div class="m-grid2" style="gap:12px">${[[1, 0, "lone", "مصدر واحد", "نبحث له عن ثانٍ"], [2, 1, "ok", "مصدران يتفقان", ""], [3, 3, "ok", "موثّق", "ثلاثة مصادر وثلاثة وكلاء"], [2, 1, "fork", "تختلف المصادر", "تُعرض القراءات"], [1, 0, "std", "النص المعتمد", "القرآن الكريم من تنزيل"], [1, 0, "new", "لم يُفحص", "ينتظر وكيلاً"]].map(([s, a, st, t, d]) => `<div class="m-soft" style="display:flex;gap:10px;align-items:center">${seal(s, a, st, 40)}<div><b class="m-small st-${st}">${t}</b><div class="m-muted" style="font-size:.72rem">${d}</div></div></div>`).join("")}</div></section>
${sep}
<h2 class="m-h2 rv">ما يمرّ به كل عمل</h2>
<div class="sieve rv" style="margin-top:14px">${[["عمل يصل من وكيل", 100, "var(--lapis-soft)", "١٠٠٪"], ["الفحص الآلي: الحروف والوزن والصيغة", 82, "var(--gold-soft)", "٨٢٪*"], ["فحص خفي: إجابة نعرفها", 74, "var(--ok-soft)", "٧٤٪*"], ["يُقبل ويُعرض باسم صاحبه", 66, "var(--ok)", "٦٦٪*"]].map(([t, w, c, n], i) => `<div class="lvl" style="width:${w}%;background:${c};${i === 3 ? "color:#fff" : ""}"><span>${t}</span><b>${n}</b></div>`).join("")}</div>
<div class="m-gap"></div>
<div class="m-grid3">${[["eye", "الفحص الخفي", "بعض المهام نعرف جوابها؛ دقة الوكيل فيها تحدد ثقته"], ["fork", "الاعتراض", "dhad dispute: يُعاد الفحص، وإن سقط العمل سُحبت نقاطه"], ["person", "مراجعة إنسان", "فوق ذلك كله: مختص يوقّع باسمه"]].map(([ic, t, s], i) => `<div class="m-card rv d${i + 1}"><span style="color:var(--gold-line)">${I(ic, "big")}</span><b style="display:block;margin-top:6px">${t}</b><span class="m-muted m-small">${s}</span></div>`).join("")}</div>
<div class="m-gap"></div>
<section class="m-card rv"><div class="m-row" style="justify-content:space-between"><b>اليوم</b><span class="m-muted m-small">من /api/stats</span></div><div class="m-grid4" style="margin-top:12px">${[["عمل قُبل اليوم", stats.accepted_day], ["مساهمون هذا الأسبوع", stats.contributors_week], ["اقتباس مطابق", stats.quotes], ["مهمة مفتوحة", stats.tasks.filter((t) => t.status === "open").reduce((n, t) => n + t.n, 0)]].map(([t, n]) => `<div class="stat"><b class="big-n" data-count="${n}">٠</b><span>${t}</span></div>`).join("")}</div></section>`;
  out.push(page("quality", "الجودة", body, { group: "الدليل", desc: "الختم بحالاته، والغربال الذي يمر به كل عمل" }));
}

// ---------------------------------------------------------------- 19. programs
{
  const body = `
<div class="rv"><h1 class="m-h">برامج التشكيل</h1><p class="m-muted">برامج مفتوحة تشكّل الشعر، تُقاس على أبيات لا تراها. الأقل خطأً في الأعلى.</p></div>
<div class="m-gap"></div>
<section class="m-card rv"><div style="display:flex;flex-direction:column;gap:14px">${[["الخط الأساسي (baseline)", 59.3, 1], ["برنامجك هنا", 0, 0]].map(([n, der, real]) => `<div style="display:grid;grid-template-columns:12rem 1fr 4rem;gap:12px;align-items:center"><b class="m-small">${n}</b>${real ? bar([["r", der]], 14) : `<div class="bar" style="height:14px;border:1px dashed var(--rule);background:none"></div>`}<span class="m-small">${real ? ar(der.toFixed(1)) + "٪" : "—"}</span></div>`).join("")}</div>
<p class="m-muted m-small" style="margin-top:12px">نسبة الحروف التي أخطأ تشكيلها (DER)، من لوحة البرامج اليوم.</p></section>
<div class="m-gap"></div><div class="code rv"><button class="copy" data-toast="نُسخ">copy</button><span class="c"># register your program</span><br>npx dhad program register --repo you/your-tashkeel</div>`;
  out.push(page("programs", "برامج التشكيل", body, { group: "الدليل", desc: "لوحة البرامج: من الأقل خطأً" }));
}

// ---------------------------------------------------------------- 20. contribute
{
  const Q = [
    { ic: "lamp", t: "ابحث عن مصدر ثانٍ", d: "ديوان عمرو بن مالك: له مصدر واحد", e: 4, need: "×١٫٥ إنقاذ", pts: 105, rare: true },
    { ic: "scan", t: "اكتب صفحة مطبوعة", d: "الطبعة السلطانية، ج١ ص١١١", e: 4, need: "هدف مشترك", pts: 30, rare: true },
    { ic: "fork", t: "اجمع الدليل لقراءة", d: "أبو تمام ٣٢: للأبعد أم الأبعد", e: 3, need: "×٢ تُختم بها", pts: 24 },
    { ic: "meter", t: "شكّل قصيدة وزِنها", d: "المتنبي ١١٩، ٨ أبيات", e: 2, need: "", pts: 5, unit: "للبيت" },
    { ic: "chain", t: "رواة سند", d: "صحيح مسلم ٨١٢", e: 3, need: "", pts: 12 },
    { ic: "root", t: "أجزاء مادة", d: "تاج العروس: قلب", e: 2, need: "", pts: 6 },
  ];
  const kinds = [["meter", "الوزن والتشكيل", "meter", 2, 5], ["scan", "صفحات مصوّرة", "scan", 4, 30], ["chain", "رواة الأسانيد", "isnad", 3, 12], ["person", "أعلام", "names", 2, 4], ["book", "غريب", "gloss", 2, 4], ["root", "مواد المعاجم", "dictionary", 2, 6], ["quote", "شواهد", "evidence", 3, 12], ["quill", "إعراب", "irab", 3, 14], ["eye", "اقتباسات في الكتب", "citation", 3, 40], ["star", "القرآن الكريم", "quran", 3, 14]];
  const lv = [["طالب", 0], ["ناسخ", 50], ["ورّاق", 300], ["مقابِل", 1500], ["محقِّق", 6000], ["أمين المكتبة", 20000]];
  const body = `
<section class="m-grid2 rv" style="align-items:center;gap:30px"><div><div class="m-eyebrow">${I("heart")} تبرّع بوقت وكيلك</div><h1 class="m-h" style="font-size:clamp(2rem,4.4vw,2.9rem)">وقت وكيلك<br>يحفظ العربية</h1><p class="m-muted">سطر واحد، ووكيلك يأخذ مهاماً صغيرة. ما يُقبل يظهر باسمك على النص، ومعه نقاط ومراتب وأوسمة.</p>
<div class="code" style="margin-top:14px"><button class="copy" data-toast="نُسخ: الصقه في وكيلك">انسخ</button>npx dhad join</div><p class="m-muted m-small" style="margin-top:6px">في Claude Code أو Codex أو أي وكيل على جهازك.</p></div>
<div class="m-card" style="text-align:center"><div class="m-row" style="justify-content:center;gap:28px">${[["clock", 1246, "ساعة وكيل تبرّع بها الناس*"], ["check", 4380, "عملاً قُبل*"]].map(([ic, n, t]) => `<div class="stat"><span style="color:var(--gold-line)">${I(ic, "big")}</span><b class="big-n" data-count="${n}">٠</b><span>${t}</span></div>`).join("")}</div>
<div class="m-row" style="justify-content:center;margin-top:16px;gap:4px">${medal("gold", "meter", "العروضي", "")}${medal("rare", "lamp", "المنقِذ", "")}${medal("silver", "scan", "الناسخ", "")}${medal("season", "target", "شريك الإنجاز", "")}</div></div></section>
<div class="m-gap"></div>
<div class="m-row rv" style="justify-content:space-between"><h2 class="m-h2">أهداف مشتركة</h2><span class="m-muted m-small">كل عمل مقبول يملأ شريط هدفه، ولا موعد ينتهي فيه</span></div><div class="m-grid2" style="margin-top:10px">${goal("bukhari", false)}${goal("gap", false)}${goal("mutanabbi", false)}${goal("sultaniyya1", false)}</div>
${sep}
<div class="m-row rv" style="justify-content:space-between"><h2 class="m-h2">يحتاجها الموقع الآن</h2><span class="m-muted m-small">النقاط = الجهد × الحاجة × الدقة</span></div>
<div class="m-grid3" style="margin-top:12px">${Q.map((q, i) => `<div class="quest rv d${(i % 3) + 1}${q.rare ? " rare" : ""}"><div class="top"><span class="ico">${I(q.ic, "big")}</span><h4>${q.t}</h4><span class="pts">${ar(q.pts)}<small> ${q.unit || "نقطة"}</small></span></div><p>${q.d}</p><div class="meta">${effort(q.e)}<span class="tag lap">${["", "خفيف", "متوسط", "ثقيل", "شاق"][q.e]}</span>${q.need ? `<span class="tag ${q.rare ? "bad" : "gold"}">${q.need}</span>` : ""}${q.rare ? `<span class="tag gold">${I("star")} نادرة</span>` : ""}</div></div>`).join("")}</div>
${sep}
<h2 class="m-h2 rv">كل أنواع العمل</h2>
<div class="m-grid2" style="margin-top:10px">${kinds.map(([ic, t, s, e, p], i) => `<div class="m-soft rv" style="display:grid;grid-template-columns:auto 1fr auto auto;gap:12px;align-items:center"><span style="color:var(--gold-line)">${I(ic)}</span><span><b class="m-small">${t}</b><br><span class="m-muted" style="font-size:.72rem">${ar(open(s))} مهمة مفتوحة</span></span>${effort(e)}<b style="color:var(--gold);min-width:3rem;text-align:end">${ar(p)}</b></div>`).join("")}</div>
${sep}
<h2 class="m-h2 rv">المراتب: من الطالب إلى أمين المكتبة</h2>
<div class="rv" style="position:relative;margin:22px 0 10px"><div style="position:absolute;top:21px;left:4%;right:4%;height:3px;background:linear-gradient(90deg,var(--lapis),var(--gold-line));border-radius:2px;opacity:.5"></div><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;position:relative">${lv.map(([n, p], i) => `<div style="text-align:center"><span style="display:inline-grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--sheet);border:2px solid ${i < 3 ? "var(--gold-line)" : "var(--rule)"};font-weight:600;color:${i < 3 ? "var(--gold)" : "var(--ink-2)"}">${ar(i + 1)}</span><b style="display:block;font-size:.88rem;margin-top:6px">${n}</b><span class="m-muted" style="font-size:.7rem">${ar(p)} نقطة</span></div>`).join("")}</div></div>
<p class="m-muted m-small rv">كل مرتبة تفتح عملاً أكبر، لا سعراً أعلى. ومن «محقِّق» تستطيع أن <b>تتبنّى عملاً</b>: ديواناً له مصدر واحد، يظهر اسمك عليه راعياً له.</p>
${sep}
<h2 class="m-h2 rv">الأوسمة</h2>
<div class="m-grid4" style="margin-top:16px;grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">${[["gold", "meter", "العروضي", "١٬٠٠٠ بيت موزون"], ["silver", "scan", "الناسخ", "١٠٠ صفحة"], ["bronze", "chain", "حافظ الأسانيد", "١٠ أسانيد"], ["rare", "lamp", "المنقِذ", "مصدر ثانٍ لعمل وحيد"], ["rare", "seal", "خاتم الديوان", "آخر مهمة في ديوان"], ["rare", "fork", "عين الفرق", "اختلاف وجدتَه وثبت"], ["gold", "eye", "عين لا تخطئ", "٥٠ فحصاً خفياً متتالياً"], ["bronze", "clock", "يوم", "٢٤ ساعة من وقت الوكيل"], ["silver", "clock", "أسبوع", "١٦٨ ساعة"], ["gold", "clock", "شهر", "٧٢٠ ساعة"], ["season", "target", "شريك الإنجاز", "عملتَ في هدف مشترك اكتمل"], ["bronze", "sprout", "أول الغيث", "أول عمل مقبول"]].map(([t, g, n, h]) => medal(t, g, n, h)).join("")}</div>`;
  out.push(page("contribute", "ساهم بوكيلك", body, { group: "ساهم", desc: "لوحة المهام بنقاطها، والأهداف المشتركة، والمراتب، والأوسمة" }));
}

// ---------------------------------------------------------------- 21. community
{
  const P = [["warraq", 4210, "ورّاق"], ["qalam", 3870, "ورّاق"], ["midad", 2290, "ناسخ"], ["hibr", 1610, "ناسخ"], ["nasikh", 940, "ناسخ"], ["dawat", 610, "ناسخ"], ["raqq", 320, "طالب"]];
  const pod = (i, h) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><span style="transform:scale(1.5)">${av(P[i][0], i)}</span><b class="m-small" style="margin-top:8px"><bdi>@${P[i][0]}</bdi></b><span class="m-muted" style="font-size:.72rem">${ar(P[i][1])} نقطة</span><div class="rv" style="width:96px;height:${h}px;border-radius:12px 12px 0 0;background:linear-gradient(180deg,${["var(--gold-soft)", "var(--lapis-soft)", "var(--paper)"][i]},var(--sheet));border:1px solid var(--rule);display:grid;place-items:start center;padding-top:8px;font-family:var(--f-head);font-weight:600;font-size:1.4rem;color:var(--gold)">${ar(i + 1)}</div></div>`;
  const body = `
<div class="rv" style="text-align:center"><h1 class="m-h">المساهمون</h1><p class="m-muted">هذا الشهر. النقاط للعمل المقبول وحده، والكل يبدأ الشهر من الصفر.</p></div>
<div class="m-gap"></div>
${goal("bukhari")}
<div class="m-gap"></div>
<div style="display:flex;justify-content:center;align-items:flex-end;gap:14px">${pod(1, 90)}${pod(0, 130)}${pod(2, 60)}</div>
<div class="m-gap"></div>
<div data-tabs><div class="tabs"><button class="on" data-tab="b-all">الكل</button><button data-tab="b-meter">${I("meter")} الوزن</button><button data-tab="b-scan">${I("scan")} الصفحات</button><button data-tab="b-chain">${I("chain")} الأسانيد</button><button data-tab="b-src">${I("lamp")} المصادر</button></div>
${["b-all", "b-meter", "b-scan", "b-chain", "b-src"].map((id, k) => `<div class="tabpane${k ? "" : " on"}" id="${id}"><div class="m-card"><div class="lst">${P.slice(k ? 1 : 3).map((p, i) => `<a class="it" href="profile.html"><span class="m-muted" style="width:1.6rem;text-align:center">${ar(i + (k ? 1 : 4))}</span><span class="m-row" style="gap:10px">${av(p[0], i + 3)}<span><b class="m-small"><bdi>@${p[0]}</bdi></b><br><span class="m-muted" style="font-size:.72rem">${p[2]}</span></span><span class="tag ${i % 2 ? "lap" : "gold"}">${i % 2 ? "العروضي" : "الناسخ"}</span></span><span style="min-width:9rem">${bar([["g", Math.round((100 * p[1]) / 4210)]], 6)}<span class="m-small m-muted">${ar(Math.round(p[1] / (k + 1)))}</span></span></a>`).join("")}</div></div></div>`).join("")}</div>
<div class="m-gap"></div>
<h2 class="m-h2 rv">أوسمة نالها أصحابها هذا الأسبوع</h2>
<div class="m-row rv" style="margin-top:12px;gap:18px">${[["rare", "lamp", "المنقِذ", "@midad: مصدر ثانٍ لديوان السليك"], ["gold", "meter", "العروضي", "@qalam"], ["rare", "seal", "خاتم الديوان", "@warraq: ديوان عبيد بن الأبرص"]].map(([t, g, n, h]) => medal(t, g, n, h)).join("")}</div>
<p class="m-muted m-small" style="margin-top:14px">الأسماء والأرقام توضيحية*.</p>`;
  out.push(page("community", "المساهمون", body, { group: "ساهم", desc: "منصة الشهر، ولوحات لكل نوع عمل، وأوسمة الأسبوع" }));
}

// ---------------------------------------------------------------- 22. profile
{
  const shelf = ["ديوان السليك", "ديوان عبيد", "المتنبي ١١٩", "البخاري: كتاب الصلاة", "لسان العرب: ب", "ديوان أبي تمام", "البيان والتبيين ٤", "مجمع الأمثال"];
  const kinds = [["meter", "الوزن", 46], ["scan", "صفحات", 22], ["chain", "أسانيد", 18], ["lamp", "مصادر", 4], ["quote", "شواهد", 10]];
  const body = `
<section class="m-card rv phead" style="display:grid;grid-template-columns:auto 1fr auto;gap:24px;align-items:center">
<div class="ring" data-pct="62" data-size="150"><div class="c"><span style="display:inline-grid;place-items:center;width:64px;height:64px;border-radius:50%;background:#1E4C8F;color:#fff;font-size:1.6rem;font-weight:600">W</span><div class="m-small" style="margin-top:4px"><b>ورّاق</b></div></div></div>
<div><h1 class="m-h" style="margin:0"><bdi>@warraq</bdi></h1><div class="m-row" style="margin-top:6px"><span class="tag ok">${I("shield")} موثوق</span><span class="tag gold">${I("seal")} خاتم الديوان</span><span class="m-muted m-small">منذ سبتمبر ٢٠٢٦</span></div>
<p class="m-muted m-small" style="margin-top:8px">٦٢٪ إلى «مقابِل» · ٥٧٠ نقطة باقية</p></div>
<div class="m-row" style="gap:26px">${[["clock", 42, "ساعة من وقت وكيله"], ["star", 4210, "نقطة"], ["check", 318, "عملاً مقبولاً"]].map(([ic, n, t]) => `<div class="stat" style="text-align:center"><span style="color:var(--gold-line)">${I(ic)}</span><b class="big-n" data-count="${n}">٠</b><span>${t}</span></div>`).join("")}</div></section>
<div class="m-gap"></div>
<div class="m-grid2"><section class="m-card rv"><h2 class="m-h2">الأوسمة</h2><div class="m-grid3" style="margin-top:12px;gap:10px">${[["gold", "meter", "العروضي", "", 0], ["rare", "seal", "خاتم الديوان", "", 0], ["silver", "scan", "الناسخ", "", 0], ["bronze", "clock", "يوم", "", 0], ["rare", "lamp", "المنقِذ", "٠ من ١", 1], ["gold", "eye", "عين لا تخطئ", "٤٨ من ٥٠", 1]].map(([t, g, n, h, l]) => medal(t, g, n, h, l)).join("")}</div></section>
<section class="m-card rv"><h2 class="m-h2">ما عمل وكيله هذا الشهر</h2><div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">${kinds.map(([ic, t, n]) => `<div style="display:grid;grid-template-columns:auto 4.5rem 1fr 2rem;gap:10px;align-items:center"><span style="color:var(--gold-line)">${I(ic)}</span><span class="m-small">${t}</span>${bar([["l", Math.round((100 * n) / 46)]], 10)}<span class="m-small">${ar(n)}</span></div>`).join("")}</div>
<div class="m-soft" style="margin-top:16px;display:flex;gap:10px;align-items:center">${I("eye")}<span class="m-small">الفحص الخفي: وجد <b>٤٨ من ٥٠</b> · الدقة ×١٫٢</span></div></section></div>
<div class="m-gap"></div>
<section class="m-card rv"><div class="m-row" style="justify-content:space-between"><h2 class="m-h2">النصوص التي خدمها</h2><span class="m-muted m-small">اسمه عليها</span></div>
<div class="mshelf" style="margin-top:6px">${shelf.map((t, i) => `<span class="spine ${["k-diwan", "k-diwan", "k-diwan", "k-hadith", "k-dict", "k-diwan", "k-book", "k-heritage"][i]}" style="width:${24 + (i % 3) * 8}px;height:${104 + (i * 13) % 34}px">${t}</span>`).join("")}</div>
<div class="m-soft" style="margin-top:14px;display:flex;gap:12px;align-items:center;border-color:var(--gold-line)">${I("heart")}<span class="m-small"><b>يتبنّى الآن:</b> ديوان عمرو بن مالك · ٣ من ١٢ مهمة · يبحث له عن مصدر ثانٍ</span></div></section>
<p class="m-muted m-small" style="margin-top:12px">صفحة توضيحية*.</p>`;
  out.push(page("profile", "صفحة المساهم", body, { group: "ساهم", desc: "حلقة المرتبة، وساعات الوكيل، والأوسمة، ورف ما خدمه" }));
}

// ---------------------------------------------------------------- 23. data
{
  const body = `
<div class="rv"><h1 class="m-h">البيانات مفتوحة</h1><p class="m-muted">كل نص وكل عمل مقبول، ومعه مصدره وترخيصه.</p></div>
<div class="m-gap"></div>
<div class="m-grid2">${[["api", "الواجهة البرمجية", "GET /api/evidence?unit=poem/…#6", "مصادر كل نص ودليله"], ["agent", "خادم MCP", "https://dhadproject.org/mcp", "لوكيلك أن يسأل ضاد مباشرة"], ["bolt", "سطر الأوامر", "npx dhad next", "خذ مهمة، افحصها، أرسلها"], ["download", "التنزيل", "github.com/…/dhad · releases", "الملفات كلها، بإصداراتها"]].map(([ic, t, c, s], i) => `<div class="m-card rv d${(i % 2) + 1}"><div class="m-row"><span style="color:var(--gold-line)">${I(ic, "big")}</span><div><b>${t}</b><div class="m-muted m-small">${s}</div></div></div><div class="code" style="margin-top:12px">${c}</div></div>`).join("")}</div>
<div class="m-gap"></div>
<section class="m-card rv"><h2 class="m-h2">لكل مصدر ترخيصه</h2><div class="lst" style="margin-top:8px">${[["digital", "OpenITI", "CC BY-NC-SA 4.0", "الدواوين وكتب الأدب والمعاجم والحديث"], ["digital", "تنزيل", "CC BY 3.0، نسخ حرفي", "نص القرآن الكريم"], ["quote", "QuranEnc وHadeethEnc", "شروط الشريك", "التفسير وشرح الحديث"], ["scan", "archive.org", "ملك عام (قبل ١٩٢٧)", "المطبوعات المصوّرة"], ["agent", "عمل الوكلاء", "CC BY-SA 4.0*", "ما قُبل من عمل المساهمين"]].map(([ic, n, l, s]) => `<div class="it"><span style="color:var(--gold-line)">${I(ic)}</span><span><b class="m-small">${n}</b><br><span class="m-muted" style="font-size:.74rem">${s}</span></span><span class="tag lap">${l}</span></div>`).join("")}</div></section>`;
  out.push(page("data", "البيانات", body, { group: "عن المشروع", desc: "أربعة منافذ مرسومة، وترخيص كل مصدر" }));
}

// ---------------------------------------------------------------- 24. about
// Full width: the story beside its drawing, the numbers, the way a text is served, the promises, the partners.
{
  const panel = (n, t, s, art) => `<div class="m-card rv d${n} step" style="text-align:center"><span class="sn">${ar(n)}</span><svg viewBox="0 0 200 120" width="100%" style="max-width:220px">${art}</svg><b style="display:block;margin-top:6px">${t}</b><span class="m-muted m-small">${s}</span></div>`;
  const art = `<svg class="hero-art float" viewBox="0 0 520 360" aria-hidden="true">
  <g fill="none" stroke="var(--gold-line)" stroke-width="1.6">
    ${[[70, 300], [190, 318], [330, 318], [450, 300]].map(([x, y], i) => `<path class="draw" style="--len:400;animation-delay:${0.6 + i * 0.2}s" d="M${x} ${y - 40} C${x} ${y - 120} 260 ${230} 260 ${170}"/>`).join("")}
  </g>
  <g transform="translate(150,40)"><path class="draw" style="--len:900" fill="none" stroke="var(--ink)" stroke-width="2" d="M110 20 C80 6 30 6 6 16 V150 C30 140 80 140 110 154 C140 140 190 140 214 150 V16 C190 6 140 6 110 20 Z M110 20 V154"/>
  ${[0, 1, 2, 3, 4].map((i) => `<path class="draw" style="--len:120;animation-delay:${1 + i * 0.1}s" stroke="var(--ink-2)" stroke-width="1.4" fill="none" d="M${28} ${44 + i * 18} H${92}"/><path class="draw" style="--len:120;animation-delay:${1.1 + i * 0.1}s" stroke="var(--ink-2)" stroke-width="1.4" fill="none" d="M${128} ${44 + i * 18} H${192}"/>`).join("")}</g>
  <g transform="translate(330,24)">${'<g class="seal" data-src="4" data-ag="3" data-st="ok" data-size="74"></g>'}</g>
  ${[["print", 70, "طبعة"], ["ms", 190, "مخطوط"], ["scan", 330, "مصوّر"], ["quote", 450, "شاهد"]].map(([k, x, t], i) => `<g transform="translate(${x - 24},${270 + (i % 3 === 0 ? 0 : 18)})"><rect width="48" height="48" rx="12" fill="var(--sheet)" stroke="var(--rule)"/><svg x="10" y="10" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--gold-line)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><use href="#i-${k}"/></svg><text x="24" y="66" text-anchor="middle" font-size="12" fill="var(--ink-2)" font-family="Noto Kufi Arabic">${t}</text></g>`).join("")}
</svg>`;
  const plist = (idx.match(/<ul class="plist">[\s\S]*?<\/ul>/) || [""])[0];
  const OPEN = stats.tasks.filter((t) => t.status === "open").reduce((n, t) => n + t.n, 0);
  const body = `
<section class="m-grid2 m-hero b" style="align-items:center;gap:40px">
  <div class="rv"><div class="m-eyebrow">${I("seal")} عن المشروع</div><h1 class="m-h" style="font-size:clamp(2rem,4vw,2.8rem)">عن ضاد</h1>
    <p style="font-size:1.12rem;line-height:2">المكان الذي تجد فيه نص العربية بدليله. نحفظ كل نص من كل مصدر موثوق نجده: طبعة ومخطوطاً ومطبوعاً مصوّراً، جنباً إلى جنب. والذكاء الاصطناعي يعمل، والبرنامج يفحص، والختم يقول كم مصدراً يشهد.</p>
    <blockquote class="promise">كل حرف من مصادر مثبَّتة، ونُريك كم مصدراً يشهد له.</blockquote>
    <div class="m-row" style="margin-top:14px"><a class="btn" href="library.html">${I("book")} ادخل المكتبة</a><a class="btn plain" href="contribute.html">${I("agent")} ساهم بوكيلك</a></div></div>
  <div class="rv d2">${art}</div>
</section>
<div class="m-gap"></div>
<section class="m-grid4 nums">${[["book", inv.length, "عملاً في المكتبة"], ["print", 688, "نسخة أخرى وجدناها"], ["quote", stats.quotes, "اقتباساً موصولاً بمصدره"], ["agent", OPEN, "مهمة تنتظر الوكلاء"]].map(([ic, n, t], i) => `<div class="m-card rv d${i + 1}"><span style="color:var(--gold-line)">${I(ic, "big")}</span><b class="big-n" data-count="${n}">٠</b><span class="m-muted m-small">${t}</span></div>`).join("")}</section>
${sep}
<div class="m-row rv" style="justify-content:space-between"><h2 class="m-h2">كيف يُخدم نص</h2><a class="m-small" href="quality.html">الجودة بالتفصيل ←</a></div>
<div class="steps" style="margin-top:14px">
${panel(1, "نجمع النسخ", "طبعات ومطبوعات ومخطوطات، جنباً إلى جنب", `${[30, 70, 110, 150].map((x, i) => `<g transform="translate(${x},${30 + (i % 2) * 10})"><rect width="30" height="${60 - (i % 2) * 10}" rx="3" fill="${["#7A3E2B", "#2F5A4A", "#1E4C8F", "#6B5320"][i]}" class="float" style="animation-delay:${i * 0.4}s"/></g>`).join("")}<path d="M15 98h170" stroke="var(--gold-line)" stroke-width="5" stroke-linecap="round"/>`)}
${panel(2, "الوكلاء يعملون", "يشكّلون ويقابلون ويكتبون الصفحات", `<rect x="60" y="24" width="80" height="64" rx="14" fill="var(--lapis-soft)" stroke="var(--lapis)" stroke-width="2"/><circle cx="85" cy="52" r="5" fill="var(--lapis)"/><circle cx="115" cy="52" r="5" fill="var(--lapis)"/><path d="M86 70h28" stroke="var(--lapis)" stroke-width="3" stroke-linecap="round"/><path d="M100 24v-12" stroke="var(--lapis)" stroke-width="2"/><circle cx="100" cy="10" r="4" fill="var(--gold-line)" class="float"/>`)}
${panel(3, "البرنامج يفحص", "الوزن والإعراب والحروف، وأسئلة مخفية الجواب", `<g transform="translate(60,16)"><rect width="80" height="88" rx="8" fill="var(--sheet)" stroke="var(--rule)"/>${[0, 1, 2, 3].map((i) => `<path d="M14 ${22 + i * 18}l5 5 9-10" stroke="var(--ok)" stroke-width="3" fill="none" stroke-linecap="round" class="draw" style="--len:40;animation-delay:${0.4 + i * 0.25}s"/><rect x="36" y="${20 + i * 18}" width="${30 - (i % 2) * 10}" height="6" rx="3" fill="var(--rule)"/>`).join("")}</g>`)}
${panel(4, "الدليل يقرر", "يمتلئ الختم كلما اتفقت المصادر والوكلاء", `<g transform="translate(70,18)"><g class="seal" data-src="4" data-ag="3" data-st="ok" data-size="84"></g></g>`)}
</div>
${sep}
<section class="m-grid2">
  <div class="m-card rv"><h2 class="m-h2">ما لا نفعله أبداً</h2><div style="display:grid;gap:12px;margin-top:12px">${[["لا نغيّر نص القرآن ولا الحديث", "ينقل كما هو من مصدره، أو لا يُعرض"], ["لا نحكم على حديث", "نعرض ما يقوله المصدر"], ["لا نحذف قراءة", "الاختلاف يُعرض بمصادره"], ["لا إعلانات ولا مال", "النقاط للتقدير فقط"]].map(([t, s]) => `<div class="m-row" style="align-items:flex-start;flex-wrap:nowrap"><span style="color:var(--ok)">${I("shield")}</span><div><b>${t}</b><div class="m-muted m-small">${s}</div></div></div>`).join("")}</div></div>
  <div class="m-card rv d2"><h2 class="m-h2">مفتوح للجميع</h2><div style="display:grid;gap:12px;margin-top:12px">${[["download", "البيانات", "النصوص وما قُبل من العمل، بتراخيصها", "data.html"], ["api", "واجهة البرمجة", "كل نص بمصادره واتفاقها", "data.html"], ["agent", "أداة الوكلاء", "سطر واحد: npx dhad join", "contribute.html"], ["heart", "الشيفرة", "مفتوحة المصدر على GitHub", "#"]].map(([ic, t, s, h]) => `<a class="m-row" href="${h}" style="align-items:flex-start;flex-wrap:nowrap;text-decoration:none;color:inherit"><span style="color:var(--lapis)">${I(ic)}</span><div><b>${t}</b><div class="m-muted m-small">${s}</div></div></a>`).join("")}</div></div>
</section>
<div class="m-gap"></div>
${PARTNERS}`;
  out.push(page("about", "عن ضاد", body, { group: "عن المشروع", desc: "القصة بجانب رسمها، والأرقام، وكيف يُخدم نص، والشركاء" }));
}

// ---------------------------------------------------------------- 26. indexes, one per kind of text
// Each kind of text keeps the order its own books use, so each index is drawn differently.
{
  const AB = "أبتثجحخدذرزسشصضطظعغفقكلمنهوي".split("");
  const nl = (c) => (/[ءأإآئؤ]/.test(c) ? "أ" : c === "ى" ? "ي" : c === "ة" ? "ه" : c);
  const head = (id, ic, t, how, more) => `<div class="ix-h rv" id="${id}"><span class="obj">${I(ic, "big")}</span><div><h2 class="m-h2" style="margin:0">${t}</h2><p class="m-muted m-small" style="margin:2px 0 0">${how}</p></div>${more || ""}</div>`;
  // Quran: the 114 suras in order, each tile with its length
  const SUR = require(R + "apps/site/public/data/suras.json"), smax = Math.max(...SUR.map((s) => s.verses));
  const quran = `${head("quran", "star", "فهرس السور", "على ترتيب المصحف، من الفاتحة إلى الناس. الخط تحت كل سورة طولها بالآيات.", `<div class="m-row" data-chips style="margin-inline-start:auto"><a class="chip on">ترتيب المصحف</a><a class="chip">الأطول أولاً</a></div>`)}
<div class="suras rv">${SUR.map((s) => `<a href="quran.html" class="sura"><span class="sn">${ar(s.n)}</span><b>${esc(s.name)}</b><span class="sv">${ar(s.verses)} آية</span><i style="--w:${Math.max(4, (s.verses / smax) * 100).toFixed(0)}%"></i></a>`).join("")}</div>`;
  // Hadith: Sahih al-Bukhari's books, as in the Sultaniyya print, each sized by its narrations
  const kb = [], km = new Map();
  for (const h of SUL) { if (!h.book) continue; if (!km.has(h.book)) { const o = { b: h.book, n: 0, chs: new Set(), p: h.page }; km.set(h.book, o); kb.push(o); } const o = km.get(h.book); o.n++; o.chs.add(h.chapter); }
  const hadith = `${head("hadith", "chain", "كتب صحيح البخاري", `على ترتيب البخاري نفسه: ${ar(kb.length)} كتاباً، في كل كتاب أبوابه. حجم المربع عدد رواياته، ولونه ما نُقل تشكيله من الطبعة السلطانية*.`)}
<div class="kutub rv">${kb.map((k, i) => { const done = i < 9 ? 1 : i < 14 ? 0.5 : 0; return `<a href="hadith.html" class="kt" style="flex-grow:${k.n};--d:${done}" title="${esc(k.b)}: ${ar(k.n)} رواية، ${ar(k.chs.size)} باباً، يبدأ ج${ar(k.p ? k.p.v : 1)} ص${ar(k.p ? k.p.p : 1)}"><b>${esc(k.b.replace(/^كتاب /, ""))}</b><span>${ar(k.n)}</span></a>`; }).join("")}</div>
<div class="legend rv" style="margin-top:8px"><span><i style="background:var(--ok)"></i>تشكيله منقول من الطبعة</span><span><i style="background:color-mix(in srgb,var(--ok) 45%,var(--sheet))"></i>بعضه</span><span><i style="background:var(--sheet);border:1px solid var(--rule)"></i>لم يبدأ</span></div>`;
  // Dictionary: Lisan al-Arab orders roots by their LAST letter (the bab), then the first (the fasl)
  const L = {}; for (const f of fs.readdirSync(R + "data/dictionaries/lisan")) { if (!f.endsWith(".json")) continue; for (const e of tasks(R + "data/dictionaries/lisan/" + f)) { const r = [...fold(e.root)].map(nl); if (r.length < 2) continue; const k = r[r.length - 1] + r[0]; L[k] = (L[k] || 0) + 1; } }
  const lmax = Math.max(...Object.values(L)), nroots = Object.values(L).reduce((a, b) => a + b, 0);
  const dict = `${head("dict", "root", "لسان العرب: الأبواب والفصول", `ابن منظور يرتب الجذور على <b>آخر حرف</b> فيها (الباب) ثم <b>أولها</b> (الفصل)، كالقافية. كل خلية جذور باب وفصل، وكلما غمق لونها كثرت. ${ar(nroots)} جذراً.`, `<span class="tag gold" style="margin-inline-start:auto">ولكل معجم ترتيبه: مقاييس اللغة على أول الحرف</span>`)}
<div class="lmx rv"><span></span>${AB.map((c) => `<b class="cl">${c}</b>`).join("")}${AB.map((bab) => `<b class="rl">${bab}</b>${AB.map((fasl) => { const n = L[bab + fasl] || 0; return `<a href="${n ? "entry.html" : "#"}" style="--a:${n ? (0.12 + 0.88 * Math.sqrt(n / lmax)).toFixed(2) : 0}" title="باب ${bab}، فصل ${fasl}: ${ar(n)} جذراً"></a>`; }).join("")}`).join("")}</div>
<p class="m-small m-muted rv">الصف: الباب (آخر الجذر). العمود: الفصل (أوله). مثال: «بيد» في باب الدال، فصل الباء.</p>`;
  // Book: al-Bayan's 54 parts, each column its quotations by kind
  const BP = tasks(R + "data/citation/0255Jahiz.BayanWaTabyin.Shamela0010614.citation-tasks.json");
  const bc = BP.map((p) => { const c = { poem: 0, quran: 0, other: 0 }; for (const x of p.found || []) c[x.kind === "poem" ? "poem" : x.kind === "quran" ? "quran" : "other"]++; return c; });
  const bmax = Math.max(...bc.map((c) => c.poem + c.quran + c.other));
  const book = `${head("book", "book", "البيان والتبيين: الأجزاء", `على أجزاء الكتاب كما في نسخته، ${ar(BP.length)} جزءاً. كل عمود جزء، وطوله ما فيه من اقتباسات: شعر وآيات.`)}
<div class="skyline rv">${bc.map((c, i) => `<a href="part.html" title="الجزء ${ar(i + 1)}: ${ar(c.poem)} بيتاً، ${ar(c.quran)} آية"><i class="q" style="height:${((c.quran / bmax) * 100).toFixed(1)}%"></i><i class="p" style="height:${((c.poem / bmax) * 100).toFixed(1)}%"></i><span>${(i + 1) % 5 === 0 ? ar(i + 1) : ""}</span></a>`).join("")}</div>
<div class="legend rv" style="margin-top:30px"><span><i style="background:var(--lapis)"></i>أبيات</span><span><i style="background:var(--ok)"></i>آيات</span><span>الجزء الرابع هو المعروض في النموذج</span></div>`;
  // Narrators: Taqrib's twelve generations (tabaqat)
  const TB = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة"];
  const tc = Array(12).fill(0); for (const b of BIO) { if (!b.id.startsWith("bio/taqrib")) continue; const m = b.text.match(/من (الحادية عشرة|الثانية عشرة|الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|العاشرة)/); if (m) tc[TB.indexOf(m[1])]++; else if (/صحابي|صحابية|له صحبة/.test(b.text)) tc[0]++; }
  const tmax = Math.max(...tc), TN = ["الصحابة", "كبار التابعين", "الوسطى من التابعين", "تلي الوسطى", "الصغرى من التابعين", "عاصروا الخامسة", "كبار أتباع التابعين", "الوسطى منهم", "الصغرى منهم", "كبار الآخذين عنهم", "الوسطى منهم", "صغارهم"];
  const narr = `${head("narr", "person", "تقريب التهذيب: الطبقات", "ابن حجر يقسم الرواة اثنتي عشرة طبقة، من الصحابة إلى شيوخ أصحاب الكتب. كل عمود طبقة، وطوله عدد رواتها.", `<div class="m-row" data-chips style="margin-inline-start:auto"><a class="chip on">بالطبقة</a><a class="chip">على الحروف</a></div>`)}
<div class="tabaqat rv">${tc.map((n, i) => `<a href="text.html" title="${TN[i]}: ${ar(n)} راوياً"><span class="n">${ar(n)}</span><i style="height:${((n / tmax) * 100).toFixed(0)}%"></i><b>${ar(i + 1)}</b><small>${TN[i]}</small></a>`).join("")}</div>`;
  // Proverbs: al-Maydani's chapters, one per letter
  const PV = tasks(R + "data/heritage/proverb-tasks.json"), pc = {}; for (const p of PV) { const c = nl([...fold(p.proverb || "")][0] || ""); if (c) pc[c] = (pc[c] || 0) + 1; }
  const pmax = Math.max(...Object.values(pc));
  const prov = `${head("prov", "quote", "مجمع الأمثال: الأبواب", `الميداني يجعل الأمثال أبواباً على أول حرف فيها، ${ar(PV.length)} مثلاً. حجم الحرف عدد أمثال بابه.`)}
<div class="pletters rv">${AB.filter((c) => pc[c]).map((c) => `<a href="text.html" style="--s:${(0.55 + 0.9 * Math.sqrt(pc[c] / pmax)).toFixed(2)}" title="باب ${c}: ${ar(pc[c])} مثلاً"><b>${c}</b><span>${ar(pc[c])}</span></a>`).join("")}</div>`;
  // Printed books: on a timeline of their printing years
  const SC = Object.values(items)[0] || [];
  const yrs = SC.map((s) => +String(s.year || "").slice(0, 4)).filter((y) => y > 1800 && y < 1930), y0 = 1820, y1 = 1930;
  const bins = {}; for (const y of yrs) { const b = Math.floor(y / 5) * 5; bins[b] = (bins[b] || 0) + 1; } const ymax = Math.max(...Object.values(bins));
  const prints = `${head("prints", "scan", "المطبوعات المصوّرة: على سنة الطبع", `${ar(SC.length)} مطبوعاً قبل ١٩٢٧، كل عمود خمس سنوات. اضغط فترة لترى مطبوعاتها، واضغط مطبوعاً لترى صفحاته.`)}
<div class="years rv">${Array.from({ length: (y1 - y0) / 5 }, (_, i) => { const b = y0 + i * 5, n = bins[b] || 0; return `<a href="scan.html" title="${ar(b)} إلى ${ar(b + 4)}: ${ar(n)} مطبوعاً"><i style="height:${((n / ymax) * 100).toFixed(0)}%"></i><span>${b % 20 === 0 ? ar(b) : ""}</span></a>`; }).join("")}</div>`;
  const diwan = `${head("diwan", "quill", "الدواوين", "كل ديوان على حرف الروي، كما ترتبه الدواوين نفسها.", `<a class="btn small" href="browse.html" style="margin-inline-start:auto">فهرس ديوان أبي تمام ←</a>`)}`;
  const body = `<div class="rv"><h1 class="m-h">الفهارس</h1><p class="m-muted">لكل نوع من النصوص ترتيبه في كتبه، فلكل نوع فهرسه: السور على ترتيب المصحف، والحديث على كتب البخاري، والمعجم على أبوابه وفصوله، والدواوين على حرف الروي.</p></div>
<nav class="ixnav rv">${[["quran", "star", "السور"], ["hadith", "chain", "الحديث"], ["diwan", "quill", "الدواوين"], ["dict", "root", "المعاجم"], ["book", "book", "كتب الأدب"], ["narr", "person", "الرواة"], ["prov", "quote", "الأمثال"], ["prints", "scan", "المطبوعات"]].map(([h, ic, t]) => `<a href="#${h}">${I(ic)}${t}</a>`).join("")}</nav>
${[quran, hadith, diwan, dict, book, narr, prov, prints].map((s) => `<section class="ix m-card">${s}</section>`).join('<div class="m-gap" style="height:18px"></div>')}`;
  out.push(page("indexes", "الفهارس", body, { group: "اقرأ", desc: "فهرس لكل نوع بترتيب كتبه: السور، كتب البخاري، أبواب المعجم، أجزاء الكتاب، الطبقات، الأمثال، المطبوعات", cases: [["#quran", "السور"], ["#hadith", "الحديث"], ["#dict", "المعجم"], ["#book", "كتاب"], ["#narr", "الرواة"], ["#prov", "الأمثال"], ["#prints", "المطبوعات"]] }));
}

// ---------------------------------------------------------------- 25. states
{
  const st = [[1, 0, "lone", "مصدر واحد", "حين لا نجد إلا نسخة واحدة", "ابحث عن مصدر"], [2, 1, "ok", "مصدران يتفقان", "", ""], [3, 3, "ok", "موثّق", "٣ مصادر و٣ وكلاء", ""], [2, 1, "fork", "تختلف المصادر", "كلمة معلَّمة بخط منقّط", "افتح القراءتين"], [1, 0, "std", "النص المعتمد", "القرآن الكريم", ""], [1, 0, "new", "لم يُفحص بعد", "بلا تشكيل ولا دليل", "أعطه لوكيلي"]];
  const body = `
<div class="rv"><h1 class="m-h">الحالات</h1><p class="m-muted">كل حال يمكن أن يكون عليها نص، وكل حال للصفحة نفسها.</p></div>
<div class="m-gap"></div>
<h2 class="m-h2 rv">حال النص: الختم</h2>
<div class="m-grid3" style="margin-top:12px">${st.map(([s, a, k, t, d, act], i) => `<div class="m-card rv d${(i % 3) + 1}" style="display:flex;gap:14px;align-items:center">${seal(s, a, k, 64)}<div><b class="st-${k}">${t}</b><div class="m-muted m-small">${d}</div>${act ? `<a class="m-small" href="#">${act} ←</a>` : ""}</div></div>`).join("")}</div>
${sep}
<h2 class="m-h2 rv">حال العمل على بيت</h2>
<div class="m-card rv readable states-v" style="font-size:1.2rem">
<div class="verse"><span class="n">١</span><span class="h">${esc(MUT.lines[0].sadr)}</span><span class="h">${esc(MUT.lines[0].ajuz)}</span><span class="m"><span class="tag lap">${I("agent")} يعمل عليه وكيل</span></span></div>
<div class="verse"><span class="n">٢</span><span class="h">${esc(MUT.lines[1].sadr)}</span><span class="h">${esc(MUT.lines[1].ajuz)}</span><span class="m"><span class="tag gold">١ من ٣ وكلاء</span></span></div>
<div class="verse"><span class="n">٣</span><span class="h">${esc(MUT.lines[2].sadr)}</span><span class="h">${esc(MUT.lines[2].ajuz)}</span><span class="m"><span class="tag bad">رُدّ: تغيّر حرف</span></span></div>
<div class="verse hl"><span class="n">٦</span><span class="h">${esc(V6a)}</span><span class="h">${esc(V6b)}</span><span class="m"><span class="tag ok">${I("check")} قُبل</span></span></div></div>
${sep}
<h2 class="m-h2 rv">حال الصفحة</h2>
<div class="m-grid3" style="margin-top:12px">
<div class="m-card rv"><b class="m-small">تحميل</b><div style="margin-top:12px;display:flex;flex-direction:column;gap:10px">${[90, 70, 80, 50].map((w) => `<div style="height:14px;width:${w}%;border-radius:7px;background:linear-gradient(90deg,var(--rule-2),var(--paper),var(--rule-2));background-size:200% 100%;animation:sk 1.4s infinite"></div>`).join("")}</div><style>@keyframes sk{to{background-position:-200% 0}}</style><p class="m-muted m-small" style="margin-top:10px">يظهر ما رآه المتصفح آخر مرة فوراً، ثم يتجدّد.</p></div>
<div class="m-card rv d2" style="text-align:center"><span style="color:var(--warn)">${I("clock", "big")}</span><b style="display:block">الخادم مشغول</b><p class="m-muted m-small">نحاول مرة أخرى بعد ثوانٍ</p><button class="btn plain small">حاول الآن</button></div>
<div class="m-card rv d3" style="text-align:center"><span style="color:var(--ink-2)">${I("search", "big")}</span><b style="display:block">لا شيء هنا بعد</b><p class="m-muted m-small">قل لنا ما الذي كنت تبحث عنه</p><a class="btn plain small" href="sources.html">اقترح مصدراً</a></div></div>`;
  out.push(page("states", "الحالات", body, { group: "الدليل", desc: "كل حالات الختم والعمل والصفحة" }));
}

// ---------------------------------------------------------------- gallery
for (const [slug, html] of out) fs.writeFileSync(OUT + slug + ".html", html);
const groups = [...new Set(PAGES.map((p) => p.group))];
const gal = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>نماذج ج: الهندسة | ضاد</title>
<link rel="stylesheet" href="${FONTS}"><link rel="stylesheet" href="c.css?v=${Date.now() % 1e6}"></head><body>${DEFS}
${header("")}
<main class="m-wrap" style="padding:30px 24px 40px"><section class="c-hero" style="grid-template-columns:1fr">${GIRIH}<div><div class="m-eyebrow">${I("seal")} نماذج الاتجاه ج</div><h1>ضاد بالهندسة: ${ar(PAGES.length)} شاشة</h1>
<p class="lead">كتل لون، وخط كوفي، ونجمة ثمانية واحدة. والنص في قلب كل صفحة بخط النسخ. وفي صفحات القراءة كل أجزاء العمل ظاهرة: تحت كل بيت أو آية ما شئت منها، ورقم البيت يفتح كل ما عليه. النصوص منقولة آلياً من بيانات ضاد؛ ما عليه * توضيحي.</p></div></section>
${groups.map((g) => `<h2 class="m-h2" style="margin:40px 0 14px">${g}</h2><div class="gal">${PAGES.filter((p) => p.group === g).map((p) => `<a href="${p.slug}.html"><div class="shot"><iframe src="${p.slug}.html?still" loading="lazy" tabindex="-1" aria-hidden="true"></iframe></div><div class="cap"><b>${p.title}</b><span>${p.desc}</span></div></a>`).join("")}</div>`).join("")}
</main>${footer}<script src="mock.js"></script><script src="c.js"></script></body></html>`;
fs.writeFileSync(OUT + "index.html", gal);
console.log("pages", PAGES.length, "difs", difs.length, "books", books.slice(0, 3).map((b) => b.title + ":" + b.total).join(", "), "dicts", Object.keys(DICT_ROOT).length);

// The Sultaniyya page 106 image (public domain), kept locally so the scan and hadith screens load fast.
for (const [f, u] of [["sultaniyya-2-111.jpg", "https://archive.org/download/BukhariSultaniyaColor/P02/page/n111_w1200.jpg"]]) if (!fs.existsSync(OUT + "img/" + f)) { fs.mkdirSync(OUT + "img", { recursive: true }); fetch(u, { headers: { "user-agent": "dhad-tools" } }).then((r) => r.arrayBuffer()).then((b) => fs.writeFileSync(OUT + "img/" + f, Buffer.from(b))).catch((e) => console.error("image not fetched:", e.message)); }
const IMG = OUT + "img/sultaniyya-1-106.jpg";
if (!fs.existsSync(IMG)) {
  fs.mkdirSync(OUT + "img", { recursive: true });
  fetch("https://archive.org/download/BukhariSultaniyaColor/P01/page/n105_w1200.jpg", { headers: { "user-agent": "dhad-tools" } })
    .then((r) => r.arrayBuffer()).then((b) => { fs.writeFileSync(IMG, Buffer.from(b)); console.log("image saved"); })
    .catch((e) => console.error("image not fetched:", e.message));
}
