// The frame of every page, and the blocks that more than one page shows.
import { GH, HOST, I, badge, bare, copyBtn, count, dot, esc, fold, letter, link, more, num, stands, trust, url } from "./kit.js";
import { KIND_AR, authorHref, byLine, cover, died, first, href, sizeOf, stateOf, worksCount } from "./works.js";
import { trustDots } from "./signs.js";
import { V } from "./version.js";
import { DOOR, DOORS, doorOf, lt } from "./doors.js";
import { WK } from "./work-names.js";
export { WK };

export const OPEN = "مشروع مفتوح المصدر لخدمة اللغة العربية وتراثها";
/* ---------- every kind of work there is, by the text it serves ---------- */

/* ---------- the menu, the bar under the thumb, and the foot ---------- */
const READS = ["lib", "kind", "work", "read", "search"], ABOUT = ["about", "trust", "sources"];
const cur = (on) => (on ? ' aria-current="page"' : "");
export const logo = () => `<a class="logo" href="/" aria-label="ضاد، الصفحة الرئيسية">${letter("name")}</a>`;
const LINKS = (v) => [["المساهمون", "/people", ["people", "person"].includes(v)], ["استخدم النصوص", "/use", v === "use"], ["عن ضاد", "/about", ABOUT.includes(v)]];
const mega = () => `<div class="mega" id="mega"><div class="wrap"><ul>${DOORS.map((d) => `<li><b><a href="${d.h}">${lt(d.k)}${d.t}</a></b><p>${d.B.filter((x) => x[1]).slice(0, 5).map((x) => `<a href="${x[1]}">${x[0]}</a>`).join("")}</p></li>`).join("")}</ul>${more("/library", "كل الأبواب والفروع")}</div></div>`;
const FEET = [["أبواب العربية", DOORS.map((d) => [d.t, d.h])], ["شارك", [["تطوّع بذكائك الاصطناعي", "/give"], ["أهداف نبلغها معاً", "/give#goals"], ["دليل الذكاء الاصطناعي", "/agents"], ["المساهمون", "/people"], ["سجل العمل", "/log"]]], ["ضاد", [["عن المشروع", "/about"], ["كيف نتحقق", "/trust"], ["الشركاء والمصادر", "/sources"], ["استخدم النصوص", "/use"], ["للمبرمجين", "/use#api"], ["الشيفرة على GitHub", GH]]]];
const foot = () => `<footer class="ft" id="foot"><div class="wrap"><div class="f-g"><div class="f-l">${letter("name")}<p>${OPEN}</p></div>${FEET.map(([t, L]) => `<nav aria-label="${t}"><h2>${t}</h2>${L.map((x) => `<a href="${x[1]}"${/^https/.test(x[1]) ? ' target="_blank" rel="noopener"' : ""}>${x[0]}</a>`).join("")}</nav>`).join("")}</div></div></footer>`;
/** At the foot of a phone's screen: the five places a reader goes, always in reach. */
const thumb = (v) => `<nav class="tb" aria-label="التنقل السريع">${[["/", "الرئيسية", I.home, v === "home"], ["/library", "الأبواب", I.doors, READS.includes(v) && v !== "search"], ["/search", "ابحث", I.find, v === "search", " data-search"], ["/people", "المساهمون", I.people, ["people", "person"].includes(v)], ["#foot", "المزيد", I.menu, false, " data-menu"]].map(([h, t, i, on, x]) => `<a href="${h}"${cur(on)}${x ?? ""}>${i}<span>${t}</span></a>`).join("")}</nav>`;
/** The search field: answers while you write (from /suggest); Enter opens the full page. */
export const field = (id, { ph = "ابحث عن كتاب أو مؤلف أو بيت", q = "", action = "/search", name = "q", plain = false, hold = {} } = {}) => `<form class="sf" role="search" action="${action}">${Object.entries(hold).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join("")}<button class="sf-g" aria-label="ابحث">${I.find}</button><input id="${id}" name="${name}" type="search" enterkeyhint="search" autocomplete="off"${plain ? "" : ` role="combobox" aria-expanded="false" aria-controls="${id}-l"`} aria-label="${ph}" placeholder="${ph}" value="${esc(q)}">${plain ? "" : `<div class="sg" id="${id}-l" role="listbox" hidden></div>`}</form>`;

/** Finds a name in the list the page already holds, as it is written (a/site.js); Enter asks the server where there is no script. */
export const finder = (list, ph, action, q = "") => `<form class="sf fnd" role="search" action="${action}" data-find="${list}"><button class="sf-g" aria-label="ابحث">${I.find}</button><input name="q" type="search" enterkeyhint="search" autocomplete="off" aria-label="${ph}" placeholder="${ph}" value="${esc(q)}"></form><p class="nt fnd-n" role="status" hidden>لا شيء بهذا الاسم هنا.</p>`;

/** What the browser is told about a page of a longer work, so that it can remember where reading stopped: the work's address, its name, and which part of it this is. */
const placeOf = (p) => {
  const T = p.trail ?? [], up = T.at(-2), here = T.at(-1);
  if (p.view !== "read" || !up?.[1] || !/^\/(?:quran\/\d+|(?:hadith|poetry|books|translations|scans)\/[^/]+\/[^/]+)$/.test(p.path.split("?")[0])) return "";
  return ` data-at="${esc(JSON.stringify([up[1], up[1] === "/quran" ? "القرآن الكريم" : up[0], here[0]]))}"`;
};
const PILL_OFF = ["home", "give", "work"]; // a page with its own way to volunteer does not show a second one above it
const TONE = 'try{var r=document.documentElement;r.classList.add("js");var g=function(k,d){return localStorage.getItem("dhad-"+k)||d};var t=r.dataset.tone=g("tone","paper"),m=document.querySelector("meta[name=theme-color]");if(m&&t!="paper")m.content=t=="day"?"#ffffff":"#0f1115";r.style.setProperty("--rs",[.86,.93,1,1.12,1.26,1.42][g("size",2)]);r.style.setProperty("--rl",[.88,.94,1,1.1,1.2][g("lead",2)]);if(g("places","[]").length>2)r.classList.add("kept")}catch(e){}';
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

/** Changes when the preview pictures are drawn anew (apps/site/lib/card.ts): the apps that show links keep a picture by its address. */
export const CARD = 3;
/** What the page's preview picture says: its kind, its title, the line under it and its book's cover. p.card gives what the title alone does not. */
export function cardFor(p) {
  if (p.path === "/" || (p.status ?? 200) !== 200 || p.view === "search") return null;
  const T = (p.trail ?? []).slice(1).map((x) => x[0]).filter((x) => x !== "أبواب العربية"), k = T[0], d = p.card?.d ?? DOORS.find((x) => T.includes(x.t))?.k, m = /^([^،]+)،\s*(.+)$/.exec(p.title) ?? [0, p.title, ""], o = { t: m[1], b: m[2], ...p.card };
  return { ...(d ? { d } : {}), ...(k && !o.t.startsWith(k) ? { k } : {}), ...o };
}
/** The whole page. p: { title, desc, path, view, body, ld, robots, image, lang }. path is the one address search engines should keep. */
export function page(p) {
  const card = cardFor(p), home = p.path === "/", title = home ? `ضاد، ${OPEN}` : `${p.title} | ضاد`, at = HOST + p.path, desc = String(p.desc ?? OPEN).replace(/\s+/g, " ").trim().slice(0, 300), img = HOST + (p.image ?? (card ? `/card/page.png?at=${encodeURIComponent(p.path.split("?")[0])}&v=${CARD}` : `/card/site.png?v=${CARD}`));
  const data = [...(p.ld ? [p.ld].flat() : [])];
  if (p.trail?.length) data.push({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: p.trail.map(([name, h], i) => ({ "@type": "ListItem", position: i + 1, name, ...(h ? { item: HOST + h } : {}) })) });
  const v = p.view;
  return `<!doctype html>
<html lang="ar" dir="rtl" data-tone="paper">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${p.robots ? `<meta name="robots" content="${p.robots}">` : `<meta name="robots" content="max-snippet:-1,max-image-preview:large">`}
${home ? `<meta name="google-site-verification" content="hE8AUBMUv8kSbXRYK7wGGc3_5aB6bHTalzVO62bUMpw">\n` : ""}<link rel="canonical" href="${esc(at)}">
<meta property="og:site_name" content="ضاد"><meta property="og:type" content="${p.og ?? (home ? "website" : "article")}"><meta property="og:locale" content="ar_AR"><meta property="og:url" content="${esc(at)}">
<meta property="og:title" content="${esc(home ? title : p.title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">${card ? `<meta name="dhad-card" content="${esc(JSON.stringify(card))}">` : ""}
<meta name="theme-color" content="#f3f3ef">
<link rel="icon" href="/a/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/a/icon-180.png"><link rel="manifest" href="/a/site.webmanifest">
<script>${TONE}</script>
<link rel="preload" href="/a/fonts/plex-400.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/a/fonts/markazi.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/a/site.css?v=${V}">
<script src="/a/site.js?v=${V}" defer></script>
<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":["/api/*","/t/*","/mcp","/data/*","/card/*","/*\\\\?*use=*"]}}]},"eagerness":"moderate"}]}</script>
${data.map(ld).join("\n")}
<noscript><style>.hsh{position:static!important;height:auto!important;transform:none!important;visibility:visible!important}.hsh-b [data-pane]{display:block!important}.hsh .tabs,.hsh-x,.hsh-o{display:none!important}</style></noscript>
</head>
<body><div id="app" class="v-${v}"${placeOf(p)}><a class="skip" href="#main">إلى المحتوى</a>
<header class="top"><div class="wrap">${logo()}<nav class="nav" aria-label="الموقع"><a href="/library" data-mega aria-expanded="false" aria-controls="mega"${cur(READS.includes(v))}>أبواب العربية</a>${LINKS(v).map(([t, h, on]) => `<a href="${h}"${cur(on)}>${t}</a>`).join("")}</nav><span class="sp"></span>${v === "search" ? "" : `<a class="q" href="/search" data-search>${I.find}<span>ابحث في ضاد</span></a>`}<button class="ib mk-b" data-mine aria-label="ما كنت تقرؤه" title="ما كنت تقرؤه">${I.mark}</button><button class="ib aa-b" data-aa aria-label="راحة القراءة" title="حجم الخط والإضاءة" aria-expanded="false">أأ</button>${PILL_OFF.includes(v) || /<a class="btn pri" href="\/give/.test(p.body) ? "" : `<a class="btn pri" href="/give">${dot()}تطوّع</a>`}</div>${mega()}</header>
<main id="main" tabindex="-1">${/<h1/.test(p.body) ? p.body : p.body.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/, "<h1$1>$2</h1>")}</main>
${foot()}${thumb(v)}
<template id="t-menu"><nav class="mn" aria-label="القائمة"><h2>المزيد</h2>${LINKS(v).slice(1).map(([t, h, on]) => `<a href="${h}"${cur(on)}>${t}</a>`).join("")}<a href="/trust">كيف نتحقق</a><a href="/sources">الشركاء والمصادر</a><button type="button" data-aa aria-expanded="false">حجم الخط والإضاءة</button></nav></template>
<template id="t-search"><div class="ss"><h2>البحث</h2>${field("qs")}</div></template></div>
</body>
</html>`;
}

/* ---------- volunteering: one sentence for the AI you use ---------- */
/** How many: [n, on the button, in the sentence, the line under it]. work: {title, at, size, whole}, one work of the library. */
export const AMOUNT = (w) => [[1, "واحدة", "مهمة واحدة", "مهمة واحدة تكفي، ومتى شئت."], [3, "٣", "٣ مهام", "ثلاث مهام، واحدة بعد أخرى."], [10, "١٠", "١٠ مهام", "عشر مهام، واحدة بعد أخرى."],
  w ? [0, w.whole, "كل ما بقي", w.size ? `فيه ${w.size}، وتوقفه وتكمله متى شئت.` : "توقفه وتكمله متى شئت."] : [0, "حتى أوقفه", "ما استطعت من المهام", "مهمة بعد أخرى، حتى توقفه."]];
/** An address inside the sentence: it goes to a new line whole, and breaks only after a «/». */
export const adr = (u) => `<bdi dir="ltr">${esc(u).replace(/([^/:])\/(?=.)/g, "$1/<wbr>")}</bdi>`;
const order = (n, kind, w) => `اقرأ ${adr(HOST + "/join.txt")} واتبعه، وأنجز <span data-job>${AMOUNT(w)[0][2]}</span>${w ? ` من «${esc(w.title)}»: ${adr(HOST + w.at)}` : kind ? ` في ${WK[kind]}.` : "."}`;
export const askBox = ({ work = null, kind = "", note = true } = {}) => `<div class="ask" data-k="${kind}"><div class="ask-n" role="group" aria-label="كم مهمة؟"><b aria-hidden="true">كم مهمة؟</b>${AMOUNT(work).map(([n, t, j, l]) => `<button type="button" data-n="${n}" data-j="${j}" data-l="${esc(l)}" aria-label="${n ? j : t}" aria-pressed="${n === 1}">${t}</button>`).join("")}</div><p class="ask-h" aria-live="polite">${AMOUNT(work)[0][3]}</p><div class="ask-l"><code>${order(1, kind, work)}</code><button type="button" class="btn pri" data-askcopy>${I.copy}<span class="lb">انسخ الجملة</span></button></div>${note ? '<p class="ask-w">الصقها في Claude Code أو Codex، أو أي ذكاء اصطناعي يعمل على حاسوبك</p>' : ""}</div>`;
/** at: the address of the one work to help with. */
export const giveBtn = (t = "تطوّع بذكائك الاصطناعي", { at = "", kind = "", cls = "btn pri" } = {}) => `<a class="${cls}" href="${esc(url("/give", { at, k: at ? "" : kind }))}" data-sheet>${t}</a>`;
/** The work is done on a computer: who reads this on a phone takes the address there. */
export const onPhone = () => `<div class="onp"><p>تتصفح من هاتفك؟ افتح هذه الصفحة على حاسوبك.</p>${copyBtn(HOST + "/give", "انسخ رابط الصفحة")}</div>`;
/** What the give sheet holds. */
export const giveSheet = ({ work, kind }) => `<div class="lend"><h2>${work ? esc(work.title) : kind ? WK[kind] : "تطوّع بذكائك الاصطناعي"}</h2><p>انسخ هذه الجملة والصقها في Claude Code أو Codex على حاسوبك، وهو يتولى الباقي.</p>${askBox({ work, kind, note: false })}${onPhone()}${more("/give" + (kind ? "?k=" + kind : ""), "ما تحتاجه، وماذا يحدث بعد ذلك")}</div>`;
/** What still waits in a text, each with its own way in. keys: kinds of work. */
export const leftBox = (keys, what = "هذا النص") => (keys.length ? `<div class="lf"><h3>ما ينتظر متطوّعاً في ${what}</h3><p>${keys.map((k) => `<a href="/give?k=${k}" data-sheet>${dot(0)}${WK[k]}</a>`).join("")}</p></div>` : "");

/* ---------- using a text: as words, as a block for a site, as data, as an address ---------- */
const block = (path, rows, by) => `<blockquote cite="${HOST}${path}">\n${rows.map((r) => `  <p>${r}</p>`).join("\n")}\n  <cite>${by}</cite>\n</blockquote>`;
const WAYS = [["text", "بمصدره"], ["html", "لموقعك"], ["json", "بيانات"], ["url", "رابط"]];
/** t: { rows, by, path, text, data } */
export const takeBox = (t, on = "text") => {
  const f = { text: t.text, html: block(t.path, t.rows, t.by), json: JSON.stringify(t.data, null, 2), url: HOST + t.path };
  return `<div class="tk"><div class="tk-w" role="group" aria-label="كيف تريده؟">${WAYS.map((x) => `<button type="button" data-way="${x[0]}" aria-pressed="${x[0] === on}">${x[1]}</button>`).join("")}</div>${WAYS.map(([w]) => `<pre dir="${w === "text" ? "rtl" : "ltr"}" class="w-${w}" tabindex="0"${w === on ? "" : " hidden"}><code>${esc(f[w])}</code></pre>`).join("")}<button type="button" class="btn pri" data-tkcopy>${I.copy}<span class="lb">انسخ</span></button></div>`;
};
export const takeSheet = (t) => `<div class="lend"><h2>استخدم هذا النص</h2>${takeBox(t)}${more("/use", "طرق أخرى")}</div>`;
export const useBtn = (h, t = "استخدم النص") => `<a class="chip" href="${esc(h)}" data-sheet>${t}</a>`;

/* ---------- a work wherever it is listed ---------- */
/** say: whether the line names its state. A list whose books all stand in one state says it once, above. by: whether it names the author, which his own page does not. */
export const bookLine = (w, say = true, also = "", by = true) => { const s = stateOf(w); return `<div class="bl s${s}"><a href="${esc(href(w))}">${cover(w)}<span class="bl-t"><b>${esc(w.title)}</b><i>${esc([by ? byLine(w) : "", w.printed ? "طُبع " + num(w.printed) : "", sizeOf(w)].filter(Boolean).join("، "))}</i>${say ? badge(s) : ""}${also ? `<small>${also}</small>` : ""}</span></a></div>`; };
export const bookRow = (w) => `<a class="r-b" href="${esc(href(w))}">${cover(w)}<span><b>${esc(w.title)}</b><i>${[esc(byLine(w)), died(w)].filter(Boolean).join("، ")}</i><u>${[KIND_AR[w.kind], sizeOf(w)].filter(Boolean).join("، ")}</u></span></a>`;
export const authorRow = (a) => `<a class="r-a" href="${esc(authorHref(a.name))}"><b>${esc(first(a.name))}</b><i>${[a.died > 1 ? `ت ${num(a.died)}\u00a0هـ` : "", worksCount(a.n)].filter(Boolean).join("، ")}</i></a>`;

/* ---------- people ---------- */
export const face = (h, s = 64) => `<span class="fc-i" style="--c:${["#1F3D6E", "#8A580C", "#2B6852", "#A3301C", "#5B3F6E", "#155E52"][[...String(h)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 0) % 6]};width:${s}px;height:${s}px" aria-hidden="true">${esc((h || "?")[0].toUpperCase())}<img src="https://github.com/${encodeURIComponent(h)}.png?size=${s > 80 ? 320 : 160}" alt="" width="${s}" height="${s}" loading="lazy" decoding="async"></span>`;
export const credit = (h) => `<a class="crd" href="/people/${encodeURIComponent(h)}">${face(h, 30)}<bdi dir="ltr">${esc(h)}</bdi></a>`;
export const nameOf = (h) => `<a class="nm" href="/people/${encodeURIComponent(h)}"><bdi dir="ltr">${esc(h)}</bdi></a>`;
export const done = (n) => count(n, "عمل", "عملان", "أعمال", "عملاً").replace(/^عمل$/, "عمل واحد");

/* ---------- reading: the text in the middle (matn), and what is known of it in the margin beside it (hashiya) ---------- */
/** What the margin says of one place in the text. n: { t: its name, tabs: [[key, name, html, the kind of work that would write it]], at: the work to help with, foot }.
 *  A part nobody has written yet says so, with the way to write it. */
export const note = (n) => { const T = n.tabs.filter(Boolean), on = Math.max(0, T.findIndex((x) => x[0] === n.on)); return `<p class="hsh-h">${n.t}</p><div class="tabs" role="tablist">${T.map(([k, t], i) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${i === on}" tabindex="${i === on ? 0 : -1}">${t}</button>`).join("")}</div><div class="hsh-b">${T.map(([k, t, h, w], i) => `<section role="tabpanel" data-pane="${k}" aria-label="${t}"${i === on ? "" : " hidden"}>${h || `<p class="no">${dot(0)}<span>${w ? `لم يُكتب بعد. <a class="lk" href="${esc(url("/give", { k: w }))}" data-sheet>تطوّع لكتابته</a>` : "لا شيء هنا بعد."}</span></p>`}</section>`).join("")}${n.foot ?? ""}</div>`; };
/** Sources of a text, each a spine: solid when it counts, hollow when it waits or names no edition. L: [name, what it says of the text, solid?, address] */
export const srcList = (L) => `<ul class="srl">${L.map(([t, s, on = true, h]) => `<li>${on ? '<i class="sp1" aria-hidden="true"></i>' : '<i class="sp1 o" aria-hidden="true"></i>'}<span>${h ? `<a class="lk" href="${esc(h)}"${/^https?:/.test(h) ? ' target="_blank" rel="noopener"' : ""}>${t}</a>` : t}${s ? `<small>${s}</small>` : ""}</span></li>`).join("")}</ul>`;
/** o: { type, door, crumbs, title, sub, head: [[name, value]], src: what it stands on, act, tools, views, rd, note, next, credits, left, facts, cite, err, toc, lens, keys } */
export const reading = (o) => {
  const door = o.door ?? doorOf(o.type.split(" ")[0]);
  return `<article class="rdr d-${door} t-${o.type}"${o.lens === undefined ? "" : ` data-lens="${o.lens}"`}${o.keys ? ` data-keys="${esc(JSON.stringify(o.keys))}"` : ""}><header class="rhd"><div class="wrap">${letter(door, "rhd-l")}<div>${o.crumbs}<h1${o.title.length > 60 ? ' class="lg"' : ""}>${o.title}</h1>${o.sub ? `<p>${o.sub}</p>` : ""}</div>${o.head?.filter(Boolean).length ? `<dl>${o.head.filter(Boolean).slice(0, 4).map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""}</div></header>
<div class="wrap rbd${o.note ? "" : " one"}"><section class="matn" aria-label="النص"><div class="mt-t">${o.src ?? ""}<span class="sp"></span>${o.tools ?? ""}${o.toc ? `<button type="button" class="chip" data-toc>${I.shelf}المحتوى</button>` : ""}${o.cite ? copyBtn(o.cite, "انسخ المصدر", "chip") : ""}${o.act ?? ""}</div>${o.views ?? ""}<div class="rd">${o.rd}</div>${o.next ?? ""}
<footer class="rft">${o.credits?.length ? `<div class="cr"><h2>من عمل على هذا النص</h2>${o.credits.map(([t, hs]) => `<p><b>${t}</b>${o.credits.trust?.get(t) ? trustDots(...o.credits.trust.get(t)) : ""}${hs.map(credit).join("")}</p>`).join("")}${o.credits.log?.length ? `<a class="lk" href="${esc(url("/log", { ids: o.credits.log.join(",") }))}" data-sheet>سجل العمل</a>` : ""}</div>` : ""}${o.left ?? ""}${o.facts ?? ""}${o.err ? `<div class="acts">${o.err}</div>` : ""}</footer></section>${o.note ? `<aside class="hsh" id="hsh" aria-label="الحاشية"><div class="hsh-in"><button type="button" class="hsh-x ib" data-hsh-x aria-label="أغلق الحاشية">${I.x}</button><div class="hsh-c">${o.note}</div></div></aside><button type="button" class="hsh-o" data-hsh aria-controls="hsh"><b></b><span></span></button>` : ""}</div>${o.toc ? `<template id="t-toc"><h2 class="tc-h">${o.title}</h2><ol class="toc">${o.toc.map((x) => `<li><a href="${esc(x[0])}" data-jump><i>${x[1]}</i><span>${x[2]}</span></a></li>`).join("")}</ol></template>` : ""}</article>`;
};
/** A reader who finds an error: the report form where there is one, a letter otherwise. */
export const errBtn = (path, what) => `<a class="btn" href="${esc(url("/report", { at: path, t: what }))}" data-sheet>وجدت خطأ؟</a>`;
/** Where a work stands: its door, then its branch where the door's own page does not list it. */
const BRANCH = { dict: ["المعاجم", "/dictionaries"], book: ["كتب التراث", "/library?k=book"], scan: ["المطبوعات القديمة", "/scans"], proverb: ["الأمثال", "/proverbs"], tr: ["كتب تُترجم", "/translations"], narrators: ["الرواة", "/narrators"] };
export const readCrumbs = (kind, more = []) => { const d = DOOR[doorOf(kind)]; return [[d.t, d.h], ...(BRANCH[kind] ? [BRANCH[kind]] : []), ...more]; };
export const readTrail = (kind, more = []) => [["ضاد", "/"], ...readCrumbs(kind, more)];
/** A text's source: its page at the exact revision where the source names one, its file at OpenITI otherwise. */
export const sourceFact = (s, name = "OpenITI") => (s?.url ? ["المصدر", link(s.url, esc(s.name || name)) + (s.license ? ` <bdi dir="ltr" class="lc">${esc(s.license)}</bdi>` : "")] : s?.repo ? ["المصدر", link(`https://github.com/${s.repo}/blob/${s.commit}/${s.path}`, name) + (s.license ? ` <bdi dir="ltr" class="lc">${esc(String(s.license).replace(/^OpenITI,?\s*/, ""))}</bdi>` : "")] : 0);

/* ---------- quotations from old books ---------- */
export const v2 = (a, b, hit) => { const m = (s) => (hit ? esc(s).split(" ").map((w) => (bare(w) === bare(hit) ? `<em class="df">${w}</em>` : w)).join(" ") : esc(s)); return `<p class="v2"><span>${m(a)}</span><span>${m(b)}</span></p>`; };
/** An old book's words: prose as prose, verses as verses, the Quran between its brackets. */
export function oldWords(t, hit) {
  return String(t).replace(/@QB@\s*/g, "﴿").replace(/\s*@QE@/g, "﴾").replace(/PageV\d+P\d+|\bms\d+\b|~~|#META#[^\n]*/g, " ").replace(/ ?\/\/[^/]*\/\/ ?/g, " ").replace(/([ء-ي])\d+/g, "$1").replace(/[{]/g, "﴿").replace(/[}]/g, "﴾").replace(/@\d+@/g, " ").split(/ ?#+ ?\|*|\n+/).map((s) => s.trim()).filter(Boolean).map((s) => {
    const m = /^\(?([^()]{8,60}?) ?(?:\.\.\.|…|%~%) ?([^()]{8,60}?)\)?$/.exec(s); return m ? v2(m[1], m[2], hit) : `<p>${num(esc(s.replace(/%~%|%/g, " ").replace(/\s+/g, " "))).replace(/﴿[^﴾]+﴾/g, (x) => `<q class="qa">${x}</q>`)}</p>`; }).join("");
}
/** q: { t, b: book, a: author, d: year of death, h: address, hit } */
export const bq = (q) => { const lg = String(q.t).length > 460; return `<figure class="bq${lg ? " lg" : ""}"><blockquote>${oldWords(q.t, q.hit)}</blockquote>${lg ? '<button type="button" class="lkb" data-whole aria-expanded="false">النص كاملاً</button>' : ""}${q.b ? `<figcaption><b>${q.h ? `<a href="${esc(q.h)}">${esc(q.b)}</a>` : esc(q.b)}</b><span>${esc([q.a, q.d > 1 ? `ت ${num(q.d)}\u00a0هـ` : ""].filter(Boolean).join("، "))}</span></figcaption>` : ""}</figure>`; };
export const foldQ = (q, say = "") => fold(esc(q.b), bq({ ...q, b: "" }) + (q.h ? more(q.h, "افتح موضعه") : ""), esc([q.a, q.d > 1 ? `ت ${num(q.d)}\u00a0هـ` : ""].filter(Boolean).join("، ")) + (say ? `</span><span class="sy">${say}` : ""));
export { GH };
