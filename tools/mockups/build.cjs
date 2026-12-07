// Builds the redesign mockups, one page per screen, into apps/site/public/mock/ (git-ignored, not deployed).
//   node tools/mockups/build.cjs   then open /mock/ on the local preview (add ?still to a page for still screenshots).
// stats.json is a saved copy of https://dhadproject.org/api/stats; the scan page image is fetched once into mock/img/.
// Every Quran, hadith, poem, dictionary and book text is copied by script from the project's data; nothing sacred
// is typed by hand. Numbers marked * are illustrative.
const fs = require("fs");
const path = require("path");
const R = "C:/Dev/dhad/";
const OUT = R + "apps/site/public/mock/";
const HERE = __dirname;
fs.mkdirSync(OUT, { recursive: true });
fs.copyFileSync(path.join(HERE, "mock.css"), OUT + "mock.css");
fs.copyFileSync(path.join(HERE, "mock.js"), OUT + "mock.js");

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const ar = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const fold = (w) => w.replace(/[^\u0621-\u064A]/g, "");
const tasks = (f) => { const t = require(f); return Array.isArray(t) ? t : t.tasks || Object.values(t); };
const I = (k, c = "") => `<svg class="ic ${c}"><use href="#i-${k}"/></svg>`;
const STAR = '<svg viewBox="0 0 24 24" class="ic"><use href="#i-star"/></svg>';

// ---------------------------------------------------------------- data
const idx = fs.readFileSync(R + "apps/site/public/index.html", "utf8");
const V6a = (idx.match(/الخَيْلُ[^<]*/) || [""])[0].trim(), V6b = (idx.match(/وَالسَّيْفُ[^<]*/) || [""])[0].trim();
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

function page(slug, title, body, o = {}) {
  PAGES.push({ slug, title, desc: o.desc || "", group: o.group || "" });
  body = body.replace(/>· /g, ">").replace(/ · /g, "، "); if (o.after) o.after = o.after.replace(/ · /g, "، ");
  const cases = (o.cases || []).map(([h, t], i) => `<a href="${h}"${i === 0 ? ' class="on"' : ""}>${t}</a>`).join("");
  return [slug, `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>نموذج: ${title} | ضاد</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;500;600;700&family=Readex+Pro:wght@300;400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="/site.css?v=8"><link rel="stylesheet" href="mock.css?v=${Date.now() % 1e6}">
</head><body>${o.read ? '<div class="progress"></div>' : ""}
<header class="top"></header><script src="/nav.js?v=7"></script>
<div class="mockbar m-chrome"><div class="in"><b>نموذج</b><span class="lbl">${title}</span>${cases ? `<span class="cases">${cases}</span>` : ""}<span class="sp"></span><a href="./">كل الشاشات</a></div></div>
<main id="main" class="m-wrap" style="padding-top:26px;padding-bottom:90px">${body}</main>
${o.after || ""}
<footer><div class="wrap"><span>نموذج تصميم. النصوص منقولة آلياً من بيانات ضاد؛ ما عليه * توضيحي.</span></div></footer>
<script src="mock.js?v=${Date.now() % 1e6}"></script></body></html>`];
}
const out = [];

// ---------------------------------------------------------------- 1. home
{
  const art = `<svg class="hero-art float" viewBox="0 0 520 360" aria-hidden="true">
  <g fill="none" stroke="var(--gold-line)" stroke-width="1.6">
    ${[[70, 300], [190, 318], [330, 318], [450, 300]].map(([x, y], i) => `<path class="draw" style="--len:400;animation-delay:${0.6 + i * 0.2}s" d="M${x} ${y - 40} C${x} ${y - 120} 260 ${230} 260 ${170}"/>`).join("")}
  </g>
  <g transform="translate(150,40)"><path class="draw" style="--len:900" fill="none" stroke="var(--ink)" stroke-width="2" d="M110 20 C80 6 30 6 6 16 V150 C30 140 80 140 110 154 C140 140 190 140 214 150 V16 C190 6 140 6 110 20 Z M110 20 V154"/>
  ${[0, 1, 2, 3, 4].map((i) => `<path class="draw" style="--len:120;animation-delay:${1 + i * 0.1}s" stroke="var(--ink-2)" stroke-width="1.4" fill="none" d="M${28} ${44 + i * 18} H${92}"/><path class="draw" style="--len:120;animation-delay:${1.1 + i * 0.1}s" stroke="var(--ink-2)" stroke-width="1.4" fill="none" d="M${128} ${44 + i * 18} H${192}"/>`).join("")}</g>
  <g transform="translate(330,24)">${'<g class="seal" data-src="4" data-ag="3" data-st="ok" data-size="74"></g>'}</g>
  ${[["print", 70, "طبعة"], ["ms", 190, "مخطوط"], ["scan", 330, "مصوّر"], ["quote", 450, "شاهد"]].map(([k, x, t], i) => `<g transform="translate(${x - 24},${270 + (i % 3 === 0 ? 0 : 18)})"><rect width="48" height="48" rx="12" fill="var(--sheet)" stroke="var(--rule)"/><svg x="10" y="10" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--gold-line)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><use href="#i-${k}"/></svg><text x="24" y="66" text-anchor="middle" font-size="12" fill="var(--ink-2)" font-family="Readex Pro">${t}</text></g>`).join("")}
</svg>`;
  const body = `
<section class="m-grid2" style="align-items:center;gap:30px;min-height:60vh">
  <div class="rv"><div class="m-eyebrow">${I("seal")} تراث العربية، كل نص بدليله</div>
    <h1 class="m-h" style="font-size:clamp(2rem,4.6vw,3.1rem)">نحفظ لغة الضاد،<br>ونوثّقها بالدليل</h1>
    <p class="m-muted" style="font-size:1.05rem;max-width:30em">كل نص من كل مصدر موثوق نجده، جنباً إلى جنب. وخلف كل نص ختمٌ يقول كم مصدراً يشهد له.</p>
    <form class="sbox" style="margin-top:18px" onsubmit="location.href='search.html';return false">${I("search")}<input placeholder="الصق بيتاً، أو اكتب كلمة أو اسم كتاب" value=""><button class="btn">ابحث</button></form>
    <div class="m-row" style="margin-top:12px">${["الخيل والليل", "بيد", "صحيح البخاري", "لسان العرب"].map((t) => `<a class="chip" href="search.html">${t}</a>`).join("")}</div>
  </div>
  <div class="rv d2">${art}</div>
</section>
${sep}
<section class="m-card rv" data-cite="المتنبي، الديوان، القصيدة ١١٩، البيت ٦" style="padding:28px">
  <div class="m-row" style="justify-content:space-between"><span class="m-eyebrow">${I("quill")} بيت اليوم · المتنبي، من البسيط</span>${sealLine(3, 3, "ok", "موثّق", "٣ مصادر* · ٣ وكلاء", "ev-home")}</div>
  <div class="readable" style="text-align:center;font-size:1.7rem;line-height:2.3;margin:18px 0 8px"><div>${esc(V6a)}</div><div>${esc(V6b)}</div></div>
  <div style="display:flex;justify-content:center;gap:14px;align-items:center;margin-top:6px"><button class="playbtn" data-for="#b-home" onclick="playBeats(this)" aria-label="استمع للوزن">${I("play")}</button><div class="beats" id="b-home" data-feet='[{"n":"مستفعلن","p":"LLSL"},{"n":"فاعلن","p":"LSL"},{"n":"مستفعلن","p":"LLSL"},{"n":"فعِلن","p":"SSL"}]'></div></div>
  <div class="m-gap"></div>
</section>
${sep}
<section class="m-grid3">
  ${[["book", 240, "عملاً في المكتبة", "دواوين وكتب ومعاجم وحديث"], ["print", 688, "نسخة أخرى وجدناها", "تنتظر أن توضع بجانب ما عندنا"], ["lamp", 46, "عملاً له مصدر واحد", "نبحث لها عن نسخة ثانية أولاً"]].map(([ic, n, t, s], i) => `<a class="m-card rv d${i + 1}" href="library.html" style="text-decoration:none;color:inherit;display:flex;gap:16px;align-items:center"><span class="ico" style="width:58px;height:58px;border-radius:16px;display:grid;place-items:center;background:var(--paper);color:${i === 2 ? "var(--bad)" : "var(--gold-line)"}">${I(ic, "big")}</span><span class="stat"><b class="big-n" data-count="${n}">٠</b><span>${t}</span><span style="font-size:.72rem">${s}</span></span></a>`).join("")}
</section>
<div class="m-gap"></div>
<section class="season rv"><span class="ico" style="width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:var(--sheet);color:var(--lapis)">${I("target", "big")}</span>
  <div><b>موسم البخاري</b> <span class="m-muted m-small">· نقل تشكيل الطبعة السلطانية حرفاً بحرف</span>${bar([["l", 34], ["g", 0]], 12)}<span class="m-small m-muted"><b data-count="2513">٠</b> من ${ar(7390)} رواية* · يُختم الموسم بوسام لكل من شارك</span></div>
  <a class="btn" href="contribute.html">شارك بوكيلك</a></section>
${sep}
<h2 class="m-h2 rv">ادخل من أي باب</h2><div class="m-gap" style="height:10px"></div>
<section class="m-grid4">
  ${[["quill", "الشعر", "١٨٣ ديواناً", "browse.html"], ["chain", "الحديث", "٨ كتب", "hadith-home.html"], ["star", "القرآن الكريم", "نص تنزيل", "quran.html"], ["root", "المعاجم", "١١ معجماً", "dictionaries.html"], ["book", "كتب الأدب", "٣٧ كتاباً", "part.html"], ["scan", "المطبوعات المصوّرة", "١٬٤٢٠ مطبوعاً", "scan.html"], ["person", "الرواة والأمثال", "تقريب ومجمع", "text.html"], ["map", "خريطة الاقتباسات", "من يقتبس ماذا", "books.html"]].map(([ic, t, s, h], i) => `<a class="m-card rv d${(i % 4) + 1}" href="${h}" style="text-decoration:none;color:inherit;text-align:center;padding:22px 12px"><span style="color:var(--gold-line)">${I(ic, "big")}</span><b style="display:block;margin-top:8px">${t}</b><span class="m-muted m-small">${s}</span></a>`).join("")}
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
<section class="m-card rv" style="display:grid;grid-template-columns:1fr auto;gap:20px;align-items:center;background:linear-gradient(150deg,var(--sheet),var(--gold-soft))">
  <div><h2 class="m-h2">وقت وكيلك يحفظ العربية</h2><p class="m-muted">سطر واحد في Claude Code أو Codex، ووكيلك يعمل على مهام صغيرة. ما يُقبل يظهر باسمك على النص، ومعه نقاط وأوسمة.</p><a class="btn" href="contribute.html" style="margin-top:8px">ابدأ</a></div>
  <div class="m-row" style="gap:6px">${medal("gold", "meter", "العروضي", "")}${medal("rare", "lamp", "المنقِذ", "")}${medal("silver", "scan", "الناسخ", "")}</div>
</section>`;
  const ev = drawer("ev-home", "دليل البيت", seal(3, 3, "ok", 52), `
  <p class="m-muted m-small">المصادر كلها تقرأ البيت بحروفه نفسها.</p>
  ${witnessBox({ readings: [{ w: "تَعْرِفُني", cls: "a", src: [{ n: "الديوان (OpenITI)", i: "digital" }, { n: "طبعة ١٢٧٧هـ*", i: "print" }, { n: "يقتبسه ٩ كتب*", i: "quote" }] }] })}
  <h5>${I("print")} المصادر</h5><div class="srcs">${src("digital", "ديوان المتنبي، نسخة OpenITI", "JK007610 · القصيدة ١١٩")}${src("print", "ديوان المتنبي، طبعة ١٢٧٧هـ*", "من مطبوعاتنا المصوّرة")}${src("quote", "شواهد في ٩ كتب*", "منها البيان والتبيين، والعقد الفريد")}</div>
  <h5>${I("agent")} الوكلاء</h5>${checks([[1, "شكّله ثلاثة وكلاء واتفقوا حرفاً بحرف"], [1, "الوزن: البسيط، صحّ في الأبيات كلها"]])}
  <h5>${I("copy")} استشهد</h5>${cite("المتنبي، الديوان، القصيدة ١١٩، البيت ٦. عن ضاد (dhadproject.org)، ٢٠٢٦.")}`);
  out.push(page("home", "الرئيسة", body, { after: ev, group: "اقرأ", desc: "الوعد، والبحث، وبيت بختمه، والأبواب" }));
}

// ---------------------------------------------------------------- 2. search
{
  const plain = (s) => s.replace(/[\u064B-\u0652\u0670]/g, "");
  const q = plain(V6a).split(" ").slice(0, 4).join(" ");
  const dk = Object.keys(DICT_ROOT);
  const body = `
<div class="m-read" style="max-width:820px">
<form class="sbox rv" onsubmit="return false">${I("search")}<input value="${esc(q)}"><button class="btn">ابحث</button></form>
<div class="m-row rv" style="margin:12px 0 22px" data-chips><a class="chip on">الكل</a><a class="chip">الشعر <span class="n">١</span></a><a class="chip">المعاجم <span class="n">٩</span></a><a class="chip">الاقتباسات <span class="n">٩*</span></a><a class="chip">الحديث <span class="n">٠</span></a></div>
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
</div>`;
  out.push(page("search", "البحث", body, { cases: [["#verse", "بيت"], ["#word", "كلمة"], ["#none", "لا نتيجة"]], group: "اقرأ", desc: "بيت ملصوق يُعرف مصدره، وكلمة تُعرف معاجمها" }));
}

// ---------------------------------------------------------------- 3. library
{
  const KIND = { diwan: ["الدواوين", "k-diwan"], book: ["كتب الأدب", "k-book"], dict: ["المعاجم", "k-dict"], hadith: ["الحديث", "k-hadith"], heritage: ["التراجم والأمثال", "k-heritage"] };
  const shelf = (k, n) => {
    const ws = inv.filter((w) => w.kind === k).sort((a, b) => nsrc(b) - nsrc(a)).slice(0, n);
    return `<div class="mshelf">${ws.map((w) => { const s = nsrc(w); return `<span class="spine ${KIND[k][1]}${s === 1 ? " lone" : ""}" style="width:${Math.min(46, 16 + s * 2.4)}px;height:${100 + ((w.id.length * 7) % 40)}px" title="${esc(tname(w))}: ${ar(s)} مصادر">${esc(tname(w))}</span>`; }).join("")}</div>`;
  };
  const tot = inv.length;
  const body = `
<div class="m-row rv" style="justify-content:space-between;align-items:flex-end"><div><h1 class="m-h">المكتبة</h1><p class="m-muted">كل كتاب كعبُه على الرف. <b>كلما ثخن الكعب كثرت مصادره</b>، والمحاط بخط أحمر له مصدر واحد.</p></div>
<div class="m-row" data-chips><a class="chip on">${I("book")} رفوف</a><a class="chip">قائمة</a></div></div>
<div class="m-row rv" style="margin:14px 0" data-chips><a class="chip on">الكل <span class="n">${ar(tot)}</span></a>${Object.entries(KIND).map(([k, [t]]) => `<a class="chip">${t} <span class="n">${ar(kindCount[k] || 0)}</span></a>`).join("")}<a class="chip">المطبوعات المصوّرة <span class="n">${ar(scanList.length > 1 ? scanList.length : 1420)}</span></a></div>
<section class="m-card rv" style="padding:18px 20px"><div class="m-row" style="justify-content:space-between"><b>كم مصدراً لكل عمل</b><span class="m-muted m-small">ما وجدناه، قبل فحصه</span></div>
<div style="display:flex;height:34px;border-radius:10px;overflow:hidden;margin:12px 0 8px">${[[1, "var(--bad)"], [2, "var(--warn)"], [3, "var(--gold-line)"], [4, "var(--ok)"]].map(([b, c]) => `<div class="rv" style="flex:${buckets[b] || 0};background:${c};display:grid;place-items:center;color:#fff;font-size:.8rem;font-weight:600">${ar(buckets[b] || 0)}</div>`).join("")}</div>
<div class="legend"><span><i style="background:var(--bad)"></i>مصدر واحد</span><span><i style="background:var(--warn)"></i>مصدران</span><span><i style="background:var(--gold-line)"></i>ثلاثة</span><span><i style="background:var(--ok)"></i>أربعة فأكثر</span></div></section>
${Object.entries(KIND).map(([k, [t]]) => `<div class="m-gap" style="height:22px"></div><div class="m-row rv" style="justify-content:space-between"><h2 class="m-h2">${t}</h2><a class="m-small" href="browse.html">كل ${t} ←</a></div><div class="rv">${shelf(k, k === "diwan" ? 34 : 18)}</div>`).join("")}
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

// ---------------------------------------------------------------- 5. poem (agreed, vowelled line, meter)
{
  const lines = MUT.lines;
  const v = (l) => {
    const six = l.n === 6;
    return `<div class="verse${six ? " hl" : ""}" id="v${l.n}"><span class="n">${ar(l.n)}</span><span class="h">${esc(six ? V6a : l.sadr)}</span><span class="h">${esc(six ? V6b : l.ajuz)}</span><span class="m"><button class="seal" data-src="${six ? 3 : 1}" data-ag="${six ? 3 : 0}" data-st="${six ? "ok" : "new"}" data-size="30" ${six ? 'data-ev="ev-v6"' : 'data-pop="pop-new"'}></button></span></div>`;
  };
  const body = `
<div class="m-read" style="max-width:900px" data-cite="المتنبي، الديوان، القصيدة ١١٩">
<div class="m-chrome-dim rv"><div class="m-muted m-small">الدواوين › ديوان المتنبي › القصيدة ١١٩</div>
<div class="m-row" style="justify-content:space-between;margin-top:6px"><h1 class="m-h" style="margin:0">سيعلم الجمع ممن ضم مجلسنا</h1>${sealLine(2, 1, "ok", "مصدران", "بيت واحد موثّق، والباقي ينتظر", "ev-poem")}</div>
<div class="m-row" style="margin-top:8px"><span class="tag gold">${I("meter")} البسيط</span><span class="tag lap">روي الميم</span><span class="tag">${ar(lines.length)} أبيات</span></div></div>
<div class="m-gap"></div>
<div class="readable rv">${lines.map(v).join("")}</div>
<div class="m-card rv" style="margin-top:14px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><button class="playbtn" data-for="#b-poem" onclick="playBeats(this)">${I("play")}</button><div style="flex:1;min-width:260px"><b class="m-small">وزن البيت ٦</b><div class="beats" id="b-poem" style="margin:6px 0 18px" data-feet='[{"n":"مستفعلن","p":"LLSL"},{"n":"فاعلن","p":"LSL"},{"n":"مستفعلن","p":"LLSL"},{"n":"فعِلن","p":"SSL"}]'></div></div><span class="m-muted m-small">طويل ▬  قصير ●</span></div>
<div class="m-gap"></div>
<div class="m-row m-chrome-dim" style="justify-content:space-between">${served(["qalam", "midad", "warraq"])}<div class="m-row"><a class="chip" href="#">${I("copy")} انسخ القصيدة مع مصدرها</a><a class="chip" href="#">${I("share")} شارك</a></div></div>
<div class="m-card rv" style="margin-top:18px;display:flex;gap:14px;align-items:center;background:var(--lapis-soft);border-color:transparent">${I("agent", "big")}<div style="flex:1"><b>٨ أبيات تنتظر التشكيل</b><div class="m-muted m-small">مهمة متوسطة · ٥ نقاط للبيت</div></div><a class="btn" href="contribute.html">وكيلي يعمل عليها</a></div>
</div>`;
  const after = `<div class="pop" id="pop-new"><h4>${seal(1, 0, "new", 26)} لم يُفحص بعد</h4><p>البيت كما في مصدر واحد، بلا تشكيل. حين يشكّله ثلاثة وكلاء ويتفقون يمتلئ الختم.</p><div class="acts"><a href="contribute.html">أعطه لوكيلي</a></div></div>
${drawer("ev-v6", "دليل البيت ٦", seal(3, 3, "ok", 52), `${witnessBox({ readings: [{ w: "تَعْرِفُني", cls: "a", src: [{ n: "الديوان", i: "digital" }, { n: "طبعة ١٢٧٧هـ*", i: "print" }, { n: "٩ شواهد*", i: "quote" }] }] })}
<h5>${I("agent")} الوكلاء</h5>${checks([[1, "٣ وكلاء شكّلوه واتفقوا"], [1, "الحروف كما في الديوان، لم تتغير"], [1, "الوزن البسيط صحيح"]])}<h5>${I("copy")} استشهد</h5>${cite("المتنبي، الديوان، القصيدة ١١٩، البيت ٦. عن ضاد، ٢٠٢٦.")}`)}
${drawer("ev-poem", "دليل القصيدة", seal(2, 1, "ok", 52), `<h5>${I("print")} المصادر</h5><div class="srcs">${src("digital", "OpenITI، نسخة JK007610", "رواية الديوان")}${src("print", "ديوان المتنبي، ١٢٧٧هـ*", "مطبوع مصوّر، لم يُفرَّغ بعد")}</div><h5>${I("plus")} أضف مصدراً</h5><p class="m-small m-muted">تعرف طبعة أخرى للديوان؟ <a href="sources.html">اقترحها</a>، أو أعطِ وكيلك مهمة تفريغ المطبوع (شاقة، ٣٠ نقطة للصفحة).</p>`)}
${rtools()}`;
  out.push(page("poem", "القصيدة", body, { read: true, after, group: "اقرأ", desc: "قراءة هادئة، ختم لكل بيت، والوزن يُسمع" }));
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
  out.push(page("poem-fork", "قصيدة فيها اختلاف", body, { read: true, after, group: "اقرأ", desc: "كلمة تختلف فيها المصادر، وخيوط تريك من روى ماذا" }));
}

// ---------------------------------------------------------------- 7. hadith home
{
  const order = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmad"];
  const body = `
<div class="rv"><h1 class="m-h">كتب الحديث</h1><p class="m-muted">ثمانية كتب بنصها كما في طبعاتها. ولكل كتاب طبعاته جنباً إلى جنب.</p></div>
<div class="m-gap"></div>
<div class="m-grid4">${order.map((k, i) => `<a class="m-card rv d${(i % 4) + 1}" href="hadith.html" style="text-decoration:none;color:inherit;display:flex;gap:14px;align-items:flex-end;padding:18px"><span class="spine k-hadith" style="width:${k === "bukhari" ? 40 : 26}px;height:${90 + (colCount[k] % 40)}px;margin:0;flex:none">${COL[k]}</span><span style="flex:1"><b>${COL[k]}</b><span class="m-muted m-small" style="display:block">${ar(colCount[k] || 0)} رواية</span><span class="m-row" style="gap:4px;margin-top:6px">${k === "bukhari" ? '<span class="tag gold">طبعتان</span>' : '<span class="tag">طبعة</span>'}${k === "bukhari" ? '<span class="tag lap">مصوّر</span>' : ""}</span></span></a>`).join("")}</div>
<div class="m-gap"></div>
<section class="season rv"><span style="color:var(--lapis)">${I("target", "big")}</span><div><b>موسم البخاري</b> <span class="m-muted m-small">· تشكيل الطبعة السلطانية من صورها</span>${bar([["l", 34]], 12)}<span class="m-small m-muted">٢٬٥١٣ من ٧٬٣٩٠ رواية*</span></div><a class="btn" href="contribute.html">شارك</a></section>
<div class="m-gap"></div>
<section class="m-card rv"><div class="m-row" style="justify-content:space-between"><h2 class="m-h2">ما نعرضه وما لا نعرضه</h2></div>
<div class="m-grid3" style="margin-top:10px">${[["check", "النص كما في الطبعة", "لا يغيّر الوكلاء حرفاً، والتشكيل من الطبعة نفسها فقط"], ["chain", "الرواة بتراجمهم", "ما يقوله تقريب التهذيب، بنصه"], ["shield", "لا حكم على حديث", "لا يصدر الموقع درجة؛ ولا تُعرض إلا إذا نصّ عليها المصدر"]].map(([ic, t, s]) => `<div class="m-soft"><span style="color:var(--ok)">${I(ic)}</span> <b>${t}</b><div class="m-muted m-small">${s}</div></div>`).join("")}</div></section>`;
  out.push(page("hadith-home", "كتب الحديث", body, { group: "اقرأ", desc: "الكتب الثمانية، وطبعات كل كتاب" }));
}

// ---------------------------------------------------------------- 8. hadith (narration)
{
  const isn = (h) => esc(h.isnad);
  const mk = (h, w) => esc(h.matn).replace(w, `<mark class="dif" data-pop="pop-h">${w}</mark>`);
  const TAB = { "الأولى": 1, "الثانية": 2, "الثالثة": 3, "الرابعة": 4, "الخامسة": 5, "السادسة": 6, "السابعة": 7, "الثامنة": 8, "التاسعة": 9, "العاشرة": 10, "الحادية عشرة": 11, "الثانية عشرة": 12 };
  const tab = (t) => { if (/صحابي/.test(t)) return 1; for (const k of Object.keys(TAB).reverse()) if (t.includes("من " + k)) return TAB[k]; return 0; };
  const chain = [["أبو الوليد", "bio/taqrib/7301"], ["شعبة", "bio/taqrib/2790"], ["عون بن أبي جحيفة", "bio/taqrib/5219"], ["أبو جحيفة", "bio/taqrib/7479"]].map(([n, id]) => ({ n, b: bio(id) }));
  const consts = { hub: "٤٩٥", nodes: LINKS.map((l) => ({ t: COL[l.id.split("/")[0]] + " " + ar(l.id.split("/")[1]), w: Math.round(l.score * 6) })) };
  const wdata = { readings: [{ w: "تمر", cls: "a", note: "", src: [{ n: "السلطانية", i: "print" }, { n: "صورة الصفحة", i: "scan" }] }, { w: "يمر", cls: "b", src: [{ n: "طبعة البغا", i: "digital" }] }] };
  const body = `
<div class="m-read" style="max-width:860px" data-cite="البخاري، الجامع الصحيح، الطبعة السلطانية، ج١ ص١٠٦، رقم ٤٩٥">
<div class="m-chrome-dim rv"><div class="m-muted m-small">الحديث › صحيح البخاري › ${esc(H495.book)} › ${esc(H495.chapter)}</div>
<div class="m-row" style="justify-content:space-between;margin-top:6px"><h1 class="m-h" style="margin:0">صحيح البخاري <span id="hn">٤٩٥</span></h1>${sealLine(2, 0, "fork", "طبعتان، تختلفان في كلمة", "اضغط الكلمة المعلَّمة", "ev-h")}</div>
<div class="m-row" style="margin-top:10px" data-chips><a class="chip on" href="#" onclick="document.getElementById('m1').hidden=false;document.getElementById('m2').hidden=true;document.getElementById('hn').textContent='٤٩٥'">${I("print")} الطبعة السلطانية <span class="n">بولاق ١٣١١هـ</span></a><a class="chip" href="#" onclick="document.getElementById('m1').hidden=true;document.getElementById('m2').hidden=false;document.getElementById('hn').textContent='٤٧٣'">${I("digital")} طبعة البغا <span class="n">١٤٠٧هـ</span></a><a class="chip" href="sources.html">${I("plus")} طبعة أخرى</a></div></div>
<div class="m-gap"></div>
<article class="readable rv" style="font-size:calc(var(--fs) * 1.08)"><div id="m1"><span class="m-muted" style="font-size:.88em">${isn(H495)}</span> ${mk(H495, "تمر")}</div><div id="m2" hidden><span class="m-muted" style="font-size:.88em">${isn(H473)}</span> ${mk(H473, "يمر")}</div></article>
<div class="m-row m-chrome-dim" style="justify-content:space-between;margin-top:6px"><span class="m-muted m-small">${I("vowel")} التشكيل سيُنقل من صفحة الطبعة نفسها، لا من الوكلاء</span><span class="m-muted m-small">ج١ ص١٠٦</span></div>
<div class="m-gap"></div>
<div class="m-grid2" data-tabs><div class="m-card rv"><div class="m-eyebrow">${I("chain")} السند</div><div class="chain" style="margin-top:10px">${chain.map((c) => { const t = tab(c.b.text); return `<div class="nd"><b>${c.n}</b><span>${esc(c.b.text.split(" ").slice(0, 9).join(" "))}…</span><div class="era">${Array.from({ length: 12 }, (_, i) => `<i class="${i + 1 === t ? "on" : ""}"></i>`).join("")}</div></div>`; }).join("")}</div><p class="m-muted m-small" style="margin-top:6px">من تقريب التهذيب لابن حجر، بنصه. الشريط: الطبقة.</p></div>
<div class="m-card rv d2"><div class="m-eyebrow">${I("map")} في الكتب الأخرى</div><div data-c='${JSON.stringify(consts)}'></div><p class="m-muted m-small">روايات قريبة وجدها البرنامج؛ كبر النقطة: قوة التشابه.</p></div></div>
</div>`;
  const img = "img/sultaniyya-1-106.jpg";
  const after = `<div class="pop" id="pop-h"><h4>${I("fork")} الطبعتان هنا</h4>${witnessBox(wdata)}<div class="acts"><button data-ev="ev-h">الدليل وصورة الصفحة</button></div></div>
${drawer("ev-h", "دليل الرواية", seal(2, 0, "fork", 52), `${witnessBox(wdata)}
<h5>${I("scan")} صورة الصفحة</h5><div class="zoom"><img src="${img}" alt="الطبعة السلطانية، ج١ ص١٠٦" loading="lazy"><span class="lens">مرّر للتكبير</span></div>
<h5>${I("print")} الطبعات</h5><div class="srcs">${src("print", "الطبعة السلطانية، بولاق ١٣١١هـ", "عن نسخة اليونيني · ج١ ص١٠٦ · رقم ٤٩٥", "تمر")}${src("digital", "طبعة البغا، دار ابن كثير ١٤٠٧هـ", "رقم ٤٧٣", "يمر", "b")}</div>
<h5>${I("agent")} الفحص</h5>${checks([[1, "حروف الطبعتين منقولة كما هي، لم يغيّرها وكيل"], [0, "تختلفان في نقط حرف: تُعرض القراءتان، ولا تُرجَّح إحداهما آلياً"]])}
<h5>${I("copy")} استشهد</h5>${cite("البخاري، الجامع الصحيح، الطبعة السلطانية (بولاق ١٣١١هـ)، ج١ ص١٠٦، رقم ٤٩٥. عن ضاد، ٢٠٢٦.")}`)}
${rtools(false)}`;
  out.push(page("hadith", "الرواية", body, { read: true, after, group: "اقرأ", desc: "طبعتان جنباً إلى جنب، والسند طريقٌ مرسوم" }));
}

// ---------------------------------------------------------------- 9. quran
{
  const ayat = FAT.lines;
  const body = `
<div class="m-read" style="max-width:780px" data-cite="القرآن الكريم، سورة الفاتحة (نص تنزيل)">
<div class="rv m-chrome-dim" style="text-align:center"><svg viewBox="0 0 400 70" width="100%" style="max-width:420px" aria-hidden="true"><rect x="6" y="8" width="388" height="54" rx="27" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="1.4"/><rect x="14" y="15" width="372" height="40" rx="20" fill="none" stroke="var(--ok)" stroke-dasharray="3 4" stroke-width="1"/><text x="200" y="44" text-anchor="middle" font-family="Noto Naskh Arabic" font-size="22" fill="var(--ink)">سورة الفاتحة</text></svg>
<div class="m-row" style="justify-content:center;margin-top:8px">${sealLine(1, 0, "std", "النص المعتمد", "تنزيل، كما هو حرفاً بحرف", "ev-q")}</div></div>
<div class="m-gap"></div>
<div class="readable rv" style="text-align:center;font-size:calc(var(--fs) * 1.2);line-height:2.4">${ayat.map((l) => `<span class="w" data-pop="pop-t${l.n}">${esc(l.sadr)}</span> <span style="font-family:var(--f-body);font-size:.6em;color:var(--ok);display:inline-grid;place-items:center;width:1.9em;height:1.9em;border:1.5px solid var(--ok);border-radius:50%;vertical-align:middle">${ar(l.n)}</span> `).join("")}</div>
<p class="m-muted m-small m-chrome-dim" style="text-align:center;margin-top:14px">اضغط آية لترى تفسيرها من «المختصر في تفسير القرآن الكريم».</p>
<div class="m-gap"></div>
<div class="m-card rv" style="display:flex;gap:12px;align-items:center">${I("agent", "big")}<div style="flex:1"><b>إعراب السورة</b><div class="m-muted m-small">يعمل عليه الوكلاء، ويُعرض حين يتفق ثلاثة ويجتاز الفحص</div></div>${bar([["l", 60]], 8)}</div>
</div>`;
  const after = ayat.map((l) => `<div class="pop" id="pop-t${l.n}"><h4>${I("book")} الآية ${ar(l.n)}</h4><p>${esc(tafsir(1, l.n).slice(0, 260))}${tafsir(1, l.n).length > 260 ? "…" : ""}</p><div class="acts"><span class="m-small m-muted">المختصر في التفسير، مركز تفسير</span></div></div>`).join("") +
    drawer("ev-q", "مصدر النص", seal(1, 0, "std", 52), `<p class="m-small m-muted">نص القرآن الكريم من مشروع تنزيل، منقولاً كما هو. لا يُعرض عليه عمل وكيل إلا الإعراب والتفسير، منفصلين عن النص.</p><h5>${I("print")} المصدر</h5><div class="srcs">${src("digital", "تنزيل، النص «البسيط» ١٫١", "CC BY 3.0، نسخ حرفي")}${src("digital", "مجمع الملك فهد، النص الرقمي", "بعد قراءة شروطه")}</div><h5>${I("book")} التفسير</h5><div class="srcs">${src("quote", "المختصر في تفسير القرآن الكريم", "QuranEnc")}${src("quote", "تفسير السعدي", "QuranEnc · يُضاف")}</div>`) + rtools(false);
  out.push(page("quran", "القرآن الكريم", body, { read: true, after, group: "اقرأ", desc: "النص المعتمد كما هو، والتفسير على الضغط" }));
}

// ---------------------------------------------------------------- 10. dictionaries
{
  const D = [["الجمهرة", 321], ["المحيط في اللغة", 385], ["الصحاح", 393], ["مقاييس اللغة", 395], ["المحكم", 458], ["أساس البلاغة", 538], ["مختار الصحاح", 666], ["لسان العرب", 711], ["المصباح المنير", 770], ["القاموس المحيط", 817], ["تاج العروس", 1205]];
  const x = (y) => 30 + ((y - 300) / 920) * 840;
  const tl = `<svg viewBox="0 0 900 150" width="100%" aria-hidden="true"><line x1="20" y1="80" x2="880" y2="80" stroke="var(--rule)" stroke-width="2"/>${[300, 500, 700, 900, 1100].map((y) => `<text x="${x(y)}" y="140" text-anchor="middle" font-size="12" fill="var(--ink-2)" font-family="Readex Pro">${ar(y)}هـ</text>`).join("")}${D.map(([n, y], i) => `<g class="rv d${(i % 4) + 1}"><line x1="${x(y)}" y1="80" x2="${x(y)}" y2="${i % 2 ? 104 : 56}" stroke="var(--gold-line)"/><circle cx="${x(y)}" cy="80" r="6" fill="var(--sheet)" stroke="var(--lapis)" stroke-width="2"/><text x="${x(y)}" y="${i % 2 ? 120 : 46}" text-anchor="middle" font-size="13" fill="var(--ink)" font-family="Readex Pro">${n}</text></g>`).join("")}</svg>`;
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

// ---------------------------------------------------------------- 11. dictionary entry
{
  const lis = DICT_ROOT["لسان العرب"][0];
  const t = lis.text.replace(/^[^\]]*\]\s*/, "").replace(/\s+/g, " ").slice(0, 720);
  const forms = ["البيداء", "باد", "يبيد", "بيدا", "أباده", "بيد"];
  const marked = esc(t).replace(new RegExp(`(^|\\s)(${forms.join("|")})(?=\\s|[،.:]|$)`, "g"), '$1<b style="color:var(--lapis)">$2</b>');
  const others = ["الصحاح", "القاموس المحيط", "مقاييس اللغة", "المصباح المنير", "أساس البلاغة", "مختار الصحاح"];
  const body = `
<div class="m-read" style="max-width:860px" data-cite="ابن منظور، لسان العرب، مادة (بيد)">
<div class="m-row rv m-chrome-dim" style="justify-content:space-between"><div><div class="m-muted m-small">المعاجم › لسان العرب › مادة</div><h1 class="m-h" style="margin:4px 0 0">بيد</h1></div>${sealLine(2, 1, "ok", "مصدران للمادة", "OpenITI · طبعة بولاق*", "ev-e")}</div>
<div class="m-row m-chrome-dim" style="margin:10px 0" data-chips><a class="chip on">لسان العرب</a>${others.slice(0, 4).map((o) => `<a class="chip">${o}</a>`).join("")}<a class="chip">+٤</a></div>
<div class="legend rv m-chrome-dim"><span><i style="background:var(--lapis)"></i>صيغ الجذر</span><span><i style="background:var(--gold-line)"></i>شاهد شعري</span><span><i style="background:var(--ok)"></i>آية</span></div>
<div class="m-gap" style="height:14px"></div>
<article class="readable m-card rv" style="font-size:calc(var(--fs) * .9);line-height:2.1">${marked}…</article>
<div class="m-gap"></div>
<h2 class="m-h2 rv">المادة نفسها في المعاجم الأخرى</h2>
<div class="m-grid3" style="margin-top:10px">${others.map((o, i) => `<div class="m-card rv d${(i % 3) + 1}" style="padding:14px 16px"><div class="m-row" style="justify-content:space-between"><b class="m-small">${o}</b><span class="m-muted m-small">${ar(DICT_ROOT[o][0].text.length)} حرفاً</span></div><p class="readable" style="font-size:.98rem;line-height:1.9;margin:8px 0 0">${esc(DICT_ROOT[o][0].text.replace(/\s+/g, " ").slice(0, 120))}…</p></div>`).join("")}</div>
</div>`;
  const after = drawer("ev-e", "دليل المادة", seal(2, 1, "ok", 52), `<h5>${I("print")} المصادر</h5><div class="srcs">${src("digital", "لسان العرب، OpenITI JK000880", "طبعة دار صادر")}${src("print", "لسان العرب، بولاق ١٣٠٠هـ*", "مطبوع مصوّر في archive.org")}</div><h5>${I("agent")} الأجزاء</h5>${checks([[1, "الصيغ والشواهد عيّنها وكيلان واتفقا*"], [1, "كل شاهد شعري مربوط بديوانه إن وُجد"]])}<h5>${I("copy")} استشهد</h5>${cite("ابن منظور، لسان العرب، مادة (بيد). عن ضاد، ٢٠٢٦.")}`) + rtools();
  out.push(page("entry", "مادة في معجم", body, { read: true, after, group: "اقرأ", desc: "المادة بألوان أجزائها، ومقارنتها بالمعاجم الأخرى" }));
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
  out.push(page("part", "جزء من كتاب", body, { read: true, after, group: "اقرأ", desc: "نثر تُلوَّن فيه الاقتباسات وتُذكر مصادرها في الهامش" }));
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
    h += `<rect x="612" y="${by - 14}" width="262" height="28" rx="6" fill="var(--sheet)" stroke="var(--rule)"/><rect x="${872 - (250 * bk.total) / max}" y="${by + 9}" width="${(250 * bk.total) / max}" height="3" rx="1.5" fill="var(--gold-line)"/><text x="862" y="${by + 5}" font-size="13" font-family="Readex Pro" fill="var(--ink)" text-anchor="start" style="direction:rtl">${esc(bk.title.slice(0, 22))} · ${ar(bk.total)}</text>`;
  });
  h += `<rect x="70" y="${yq - 80}" width="100" height="160" rx="12" fill="var(--ok-soft)" stroke="var(--ok)"/><text x="120" y="${yq + 5}" text-anchor="middle" font-family="Noto Naskh Arabic" font-size="17" fill="var(--ink)">القرآن</text><text x="120" y="${yq + 26}" text-anchor="middle" font-size="12" fill="var(--ink-2)" font-family="Readex Pro">${ar(tq)}</text>`;
  h += `<rect x="70" y="${yp - 80}" width="100" height="160" rx="12" fill="var(--lapis-soft)" stroke="var(--lapis)"/><text x="120" y="${yp + 5}" text-anchor="middle" font-family="Noto Naskh Arabic" font-size="17" fill="var(--ink)">الدواوين</text><text x="120" y="${yp + 26}" text-anchor="middle" font-size="12" fill="var(--ink-2)" font-family="Readex Pro">${ar(tp)}</text>`;
  const body = `
<div class="rv"><h1 class="m-h">خريطة الاقتباسات</h1><p class="m-muted">من يقتبس ماذا: كل خيط اقتباسات كتابٍ من القرآن الكريم أو من الدواوين، وعرضه بعددها.</p></div>
<div class="m-gap"></div><section class="m-card rv" style="overflow-x:auto"><svg viewBox="0 0 900 ${Math.max(H, 380)}" width="100%" style="min-width:640px">${h}</svg></section>
<div class="m-gap"></div><div class="m-grid3">${B.slice(0, 3).map((bk, i) => `<a class="m-card rv d${i + 1}" href="part.html" style="text-decoration:none;color:inherit"><b>${esc(bk.title)}</b><div class="m-muted m-small">${esc(bk.author)}</div><div style="margin-top:10px">${bar([["o", Math.round((100 * bk.quran) / bk.total)], ["l", Math.round((100 * bk.poem) / bk.total)]], 10)}</div><div class="legend" style="margin-top:6px"><span><i style="background:var(--ok)"></i>${ar(bk.quran)} آية</span><span><i style="background:var(--lapis)"></i>${ar(bk.poem)} بيت</span></div></a>`).join("")}</div>`;
  out.push(page("books", "خريطة الاقتباسات", body, { group: "اقرأ", desc: "خيوط من كتب الأدب إلى القرآن والدواوين" }));
}

// ---------------------------------------------------------------- 14. narrators and proverbs
{
  const sh = bio("bio/taqrib/2790");
  const pv = PROV.text.replace(PROV.proverb, "").trim();
  const body = `
<div class="m-read" style="max-width:860px" data-tabs><div class="rv"><h1 class="m-h">الرواة والأمثال</h1></div>
<div class="tabs"><button class="on" data-tab="t-n">${I("person")} الرواة <span class="m-muted">${ar(8820)}</span></button><button data-tab="t-p">${I("quote")} الأمثال <span class="m-muted">${ar(7097)}</span></button></div>
<div class="tabpane on" id="t-n"><section class="m-card rv" style="display:grid;grid-template-columns:auto 1fr;gap:20px;align-items:start" data-cite="ابن حجر، تقريب التهذيب، الترجمة ٢٧٩٠">
<div style="width:86px;height:86px;border-radius:24px;background:var(--lapis-soft);color:var(--lapis);display:grid;place-items:center;font-family:var(--f-display);font-size:2.2rem">ش</div>
<div><div class="m-eyebrow">تقريب التهذيب · الترجمة ٢٧٩٠</div><h2 class="m-h2" style="font-size:1.5rem">شعبة بن الحجاج</h2>
<p class="readable" style="font-size:1.12rem;margin:8px 0">${esc(sh.text)}</p>
<b class="m-small">الطبقة</b><div class="era" style="height:8px;margin:6px 0 2px">${Array.from({ length: 12 }, (_, i) => `<i class="${i === 6 ? "on" : ""}" style="height:8px"></i>`).join("")}</div><div class="m-row m-small m-muted" style="justify-content:space-between"><span>الصحابة</span><span>السابعة</span><span>الثانية عشرة</span></div>
<div class="m-row" style="margin-top:12px"><span class="chip">${I("chain")} في أسانيد ٢٬٣٤٠ رواية*</span><span class="chip">${I("book")} تهذيب الكمال · الكاشف <span class="n">يُضافان</span></span></div></div></section></div>
<div class="tabpane" id="t-p"><section class="m-card" data-cite="الميداني، مجمع الأمثال، المثل ٥" style="text-align:center;padding:30px">
<div class="m-eyebrow" style="justify-content:center">مجمع الأمثال للميداني · المثل ٥</div>
<div class="readable" style="font-size:2rem;margin:10px 0">${esc(PROV.proverb)}</div>
<p class="readable" style="font-size:1.08rem;text-align:start">${esc(pv).replace("ويروى فراره بالضم", '<mark class="dif" data-pop="pop-pv">ويروى فراره بالضم</mark>')}</p>
<div class="m-row" style="justify-content:center"><span class="tag warn">${I("fork")} روايتان داخل المصدر</span><span class="tag gold">جمهرة الأمثال للعسكري · قارن</span></div></section></div>
</div>`;
  const after = `<div class="pop" id="pop-pv"><h4>${I("fork")} قراءتان في المصدر نفسه</h4><p>الميداني نفسه يذكر الضبطين: «فِرارُه» بالكسر، ويُروى بالضم. نعرض ما قاله كما هو.</p></div>` + rtools();
  out.push(page("text", "الرواة والأمثال", body, { read: true, after, group: "اقرأ", desc: "بطاقة راوٍ بطبقته، ومثل بقصته ورواياته" }));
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
<div class="scanwrap"><div class="zoom rv"><img src="${img}" alt="صفحة ١٠٦ من الطبعة السلطانية" loading="lazy"><span class="lens">مرّر للتكبير</span></div>
<div class="m-card rv typed" data-cite="الطبعة السلطانية، ج١ ص١٠٦"><div class="m-row" style="justify-content:space-between;margin-bottom:8px"><b>المكتوب من الصفحة</b><span class="m-muted m-small">رقم ٤٩٥</span></div>
<div class="readable" style="font-size:1rem">${chunks.map((c, i) => `<div class="ln agree"><small>${ar(i + 1)}</small><span>${esc(c)}</span></div>`).join("")}<div class="ln todo"><small>…</small><span>${I("agent")} بقية الصفحة: مهمة مفتوحة · شاقة · ٣٠ نقطة</span></div></div>
<div class="legend" style="margin-top:10px"><span><i style="background:var(--ok-soft);border:1px solid var(--ok)"></i>اتفق عليه وكيلان</span><span><i style="background:var(--warn-soft);border:1px solid var(--warn)"></i>اختلفا: يُعاد</span></div></div></div>
<div class="m-gap"></div>
<section class="m-card rv"><div class="m-row" style="justify-content:space-between"><b>الجزء الأول: ١٨٥ صفحة</b><div class="legend"><span><i style="background:var(--ok)"></i>تمّت</span><span><i style="background:color-mix(in srgb,var(--lapis) 45%,var(--rule-2))"></i>كتبها وكيل واحد</span><span><i style="background:var(--rule-2)"></i>تنتظر</span></div></div>
<div class="tiles" style="margin-top:12px">${tiles}</div></section>`;
  out.push(page("scan", "صفحة مصوّرة", body, { group: "اقرأ", desc: "صورة الصفحة بجانب ما كُتب منها، وخريطة صفحات الجزء" }));
}

// ---------------------------------------------------------------- 16. differences between sources
{
  const forkSvg = (a, b, na, nb) => `<svg viewBox="0 0 200 96" aria-hidden="true"><path d="M100 92 V60 M100 60 C100 40 50 44 46 22 M100 60 C100 40 150 44 154 22" fill="none" stroke="var(--rule)" stroke-width="2"/><rect x="8" y="2" width="78" height="28" rx="14" fill="var(--gold-soft)" stroke="var(--gold-line)"/><text x="47" y="22" text-anchor="middle" font-family="Noto Naskh Arabic" font-size="15" fill="var(--ink)">${a}</text><rect x="114" y="2" width="78" height="28" rx="14" fill="var(--warn-soft)" stroke="var(--warn)"/><text x="153" y="22" text-anchor="middle" font-family="Noto Naskh Arabic" font-size="15" fill="var(--ink)">${b}</text><text x="47" y="46" text-anchor="middle" font-size="10" fill="var(--ink-2)" font-family="Readex Pro">${na}</text><text x="153" y="46" text-anchor="middle" font-size="10" fill="var(--ink-2)" font-family="Readex Pro">${nb}</text></svg>`;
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
<div class="m-read" style="max-width:860px"><div class="rv" style="text-align:center"><h1 class="m-h">اقترح مصدراً</h1><p class="m-muted">طبعة، أو مطبوع مصوّر، أو مخطوط. كل نسخة جديدة تحفظ النص وتزيد الثقة فيه.</p></div>
<div class="m-gap"></div>
<div class="m-grid3">${[["download", "ألصق الرابط", "archive.org، أو OpenITI، أو مكتبة رقمية"], ["shield", "يفحصه البرنامج", "الترخيص، والتاريخ، والطبعة، ومطابقة العنوان"], ["book", "يُوضع بجانب ما عندنا", "لا يحل محل شيء؛ يُضاف شاهداً"]].map(([ic, t, s], i) => `<div class="m-card rv d${i + 1}" style="text-align:center"><span style="width:52px;height:52px;border-radius:50%;display:inline-grid;place-items:center;background:var(--gold-soft);color:var(--gold-line);font-weight:600">${ar(i + 1)}</span><div style="color:var(--gold-line);margin-top:8px">${I(ic, "big")}</div><b style="display:block">${t}</b><span class="m-muted m-small">${s}</span></div>`).join("")}</div>
<div class="m-gap"></div>
<form class="m-card rv" onsubmit="toast('يُفحص الآن… ثم تراه في قائمة المقترحات');return false"><label class="m-small m-muted">رابط المصدر</label><div class="sbox" style="margin:6px 0 12px;border-radius:12px">${I("api")}<input style="font-family:var(--f-mono);font-size:.9rem;direction:ltr" placeholder="https://archive.org/details/…"></div>
<div class="m-row" style="justify-content:space-between"><div class="m-row"><span class="tag ok">${I("check")} الترخيص</span><span class="tag ok">${I("check")} قبل ١٩٢٧</span><span class="tag">العنوان</span></div><button class="btn">أرسل</button></div></form>
<div class="m-gap"></div>
<section class="m-card rv" style="border-color:var(--bad)"><div class="m-row" style="justify-content:space-between"><span class="m-row">${I("lamp")}<b>مطلوبة الآن</b><span class="m-muted m-small">أعمال لها مصدر واحد</span></span><span class="tag gold">${I("star")} ١٠٥ نقاط لكل مصدر يُقبل</span></div>
<div class="lst" style="margin-top:8px">${gap.slice(0, 6).map((w) => `<div class="it"><span style="color:var(--bad)">${I("lamp")}</span><span><b>${esc(tname(w))}</b><br><span class="m-muted m-small">${esc((w.author || "").split("::")[0].slice(0, 40))}</span></span><a class="chip" href="#">أعرف مصدراً</a></div>`).join("")}</div></section></div>`;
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
    { ic: "scan", t: "اكتب صفحة مطبوعة", d: "الطبعة السلطانية، ج١ ص١١١", e: 4, need: "موسم البخاري", pts: 30, rare: true },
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
<div class="m-row" style="justify-content:center;margin-top:16px;gap:4px">${medal("gold", "meter", "العروضي", "")}${medal("rare", "lamp", "المنقِذ", "")}${medal("silver", "scan", "الناسخ", "")}${medal("season", "target", "موسم البخاري", "")}</div></div></section>
<div class="m-gap"></div>
<section class="season rv"><span style="color:var(--lapis)">${I("target", "big")}</span><div><b>موسم البخاري</b> <span class="m-muted m-small">· كل عمل مقبول يملأ الشريط، ومن شارك ينال وسام الموسم</span>${bar([["l", 34]], 12)}<span class="m-small m-muted">٢٬٥١٣ من ٧٬٣٩٠ · ٤١ مشاركاً*</span></div><span class="tag gold">١٢ يوماً باقية*</span></section>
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
<div class="m-grid4" style="margin-top:16px;grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">${[["gold", "meter", "العروضي", "١٬٠٠٠ بيت موزون"], ["silver", "scan", "الناسخ", "١٠٠ صفحة"], ["bronze", "chain", "حافظ الأسانيد", "١٠ أسانيد"], ["rare", "lamp", "المنقِذ", "مصدر ثانٍ لعمل وحيد"], ["rare", "seal", "خاتم الديوان", "آخر مهمة في ديوان"], ["rare", "fork", "عين الفرق", "اختلاف وجدتَه وثبت"], ["gold", "eye", "عين لا تخطئ", "٥٠ فحصاً خفياً متتالياً"], ["bronze", "clock", "يوم", "٢٤ ساعة من وقت الوكيل"], ["silver", "clock", "أسبوع", "١٦٨ ساعة"], ["gold", "clock", "شهر", "٧٢٠ ساعة"], ["season", "target", "موسم البخاري", "شاركتَ في الموسم"], ["bronze", "sprout", "أول الغيث", "أول عمل مقبول"]].map(([t, g, n, h]) => medal(t, g, n, h)).join("")}</div>`;
  out.push(page("contribute", "ساهم بوكيلك", body, { group: "ساهم", desc: "لوحة المهام بنقاطها، والموسم، والمراتب، والأوسمة" }));
}

// ---------------------------------------------------------------- 21. community
{
  const P = [["warraq", 4210, "ورّاق"], ["qalam", 3870, "ورّاق"], ["midad", 2290, "ناسخ"], ["hibr", 1610, "ناسخ"], ["nasikh", 940, "ناسخ"], ["dawat", 610, "ناسخ"], ["raqq", 320, "طالب"]];
  const pod = (i, h) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><span style="transform:scale(1.5)">${av(P[i][0], i)}</span><b class="m-small" style="margin-top:8px"><bdi>@${P[i][0]}</bdi></b><span class="m-muted" style="font-size:.72rem">${ar(P[i][1])} نقطة</span><div class="rv" style="width:96px;height:${h}px;border-radius:12px 12px 0 0;background:linear-gradient(180deg,${["var(--gold-soft)", "var(--lapis-soft)", "var(--paper)"][i]},var(--sheet));border:1px solid var(--rule);display:grid;place-items:start center;padding-top:8px;font-family:var(--f-head);font-weight:600;font-size:1.4rem;color:var(--gold)">${ar(i + 1)}</div></div>`;
  const body = `
<div class="rv" style="text-align:center"><h1 class="m-h">المساهمون</h1><p class="m-muted">هذا الشهر. النقاط للعمل المقبول وحده، والكل يبدأ الشهر من الصفر.</p></div>
<div class="m-gap"></div>
<section class="season rv"><span style="color:var(--lapis)">${I("target", "big")}</span><div><b>موسم البخاري</b>${bar([["l", 34]], 12)}<span class="m-small m-muted">٤١ مشاركاً*</span></div><a class="btn" href="contribute.html">شارك</a></section>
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
{
  const panel = (n, t, s, art) => `<div class="m-card rv d${n}" style="text-align:center"><svg viewBox="0 0 200 120" width="100%" style="max-width:240px">${art}</svg><b style="display:block;margin-top:6px">${t}</b><span class="m-muted m-small">${s}</span></div>`;
  const body = `
<div class="m-read rv" style="text-align:center"><h1 class="m-h">عن ضاد</h1><p class="m-muted" style="font-size:1.08rem">المكان الذي تجد فيه نص العربية بدليله. نحفظه من كل مصدر موثوق، والذكاء الاصطناعي يعمل، والبرنامج يفحص.</p></div>
<div class="m-gap"></div>
<div class="m-grid3">
${panel(1, "١. نجمع النسخ", "طبعات ومطبوعات ومخطوطات، جنباً إلى جنب", `${[30, 70, 110, 150].map((x, i) => `<g transform="translate(${x},${30 + (i % 2) * 10})"><rect width="30" height="${60 - (i % 2) * 10}" rx="3" fill="${["#7A3E2B", "#2F5A4A", "#1E4C8F", "#6B5320"][i]}" class="float" style="animation-delay:${i * 0.4}s"/></g>`).join("")}<path d="M15 98h170" stroke="var(--gold-line)" stroke-width="5" stroke-linecap="round"/>`)}
${panel(2, "٢. الوكلاء يعملون", "يشكّلون ويقابلون ويكتبون الصفحات", `<rect x="60" y="24" width="80" height="64" rx="14" fill="var(--lapis-soft)" stroke="var(--lapis)" stroke-width="2"/><circle cx="85" cy="52" r="5" fill="var(--lapis)"/><circle cx="115" cy="52" r="5" fill="var(--lapis)"/><path d="M86 70h28" stroke="var(--lapis)" stroke-width="3" stroke-linecap="round"/><path d="M100 24v-12" stroke="var(--lapis)" stroke-width="2"/><circle cx="100" cy="10" r="4" fill="var(--gold-line)" class="float"/>`)}
${panel(3, "٣. الدليل يقرر", "يمتلئ الختم كلما اتفقت المصادر والوكلاء", `<g transform="translate(70,18)"><g class="seal" data-src="4" data-ag="3" data-st="ok" data-size="84"></g></g>`)}
</div>
<div class="m-gap"></div>
<section class="m-card rv"><h2 class="m-h2">ما لا نفعله أبداً</h2><div class="m-grid2" style="margin-top:10px">${[["لا نغيّر نص القرآن ولا الحديث", "ينقل كما هو من مصدره، أو لا يُعرض"], ["لا نحكم على حديث", "نعرض ما يقوله المصدر"], ["لا نحذف قراءة", "الاختلاف يُعرض بمصادره"], ["لا إعلانات ولا مال", "النقاط للتقدير"]].map(([t, s]) => `<div class="m-row" style="align-items:flex-start;flex-wrap:nowrap"><span style="color:var(--ok)">${I("shield")}</span><div><b class="m-small">${t}</b><div class="m-muted" style="font-size:.76rem">${s}</div></div></div>`).join("")}</div></section>`;
  out.push(page("about", "عن ضاد", body, { group: "عن المشروع", desc: "القصة في ثلاث لوحات مرسومة" }));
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
<title>نماذج إعادة التصميم | ضاد</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;600&family=Readex+Pro:wght@300;400;500;600&display=swap">
<link rel="stylesheet" href="/site.css?v=8"><link rel="stylesheet" href="mock.css"></head><body>
<header class="top"></header><script src="/nav.js?v=7"></script>
<main class="m-wrap" style="padding:30px 20px 80px"><div class="m-eyebrow">${I("seal")} نماذج</div><h1 class="m-h">إعادة تصميم ضاد: ${ar(PAGES.length)} شاشة</h1>
<p class="m-muted" style="max-width:44em">النص أولاً، والدليل خلف ختم واحد. كل معلومة بالرسم الذي يناسبها: الرفوف للمكتبة، والخيوط للمصادر، والشجرة للاختلاف، والطريق للسند، والإيقاع للوزن. النصوص منقولة آلياً من بيانات ضاد؛ ما عليه * توضيحي.</p>
${groups.map((g) => `<h2 class="m-h2" style="margin:34px 0 14px">${g}</h2><div class="gal">${PAGES.filter((p) => p.group === g).map((p) => `<a href="${p.slug}.html"><div class="shot"><iframe src="${p.slug}.html" loading="lazy" tabindex="-1" aria-hidden="true"></iframe></div><div class="cap"><b>${p.title}</b><span>${p.desc}</span></div></a>`).join("")}</div>`).join("")}
</main><script src="mock.js"></script></body></html>`;
fs.writeFileSync(OUT + "index.html", gal);
console.log("pages", PAGES.length, "difs", difs.length, "books", books.slice(0, 3).map((b) => b.title + ":" + b.total).join(", "), "dicts", Object.keys(DICT_ROOT).length);

// The Sultaniyya page 106 image (public domain), kept locally so the scan and hadith screens load fast.
const IMG = OUT + "img/sultaniyya-1-106.jpg";
if (!fs.existsSync(IMG)) {
  fs.mkdirSync(OUT + "img", { recursive: true });
  fetch("https://archive.org/download/BukhariSultaniyaColor/P01/page/n105_w1200.jpg", { headers: { "user-agent": "dhad-tools" } })
    .then((r) => r.arrayBuffer()).then((b) => { fs.writeFileSync(IMG, Buffer.from(b)); console.log("image saved"); })
    .catch((e) => console.error("image not fetched:", e.message));
}
