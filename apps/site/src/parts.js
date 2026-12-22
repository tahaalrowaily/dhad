// The frame of every page, and the blocks that more than one page shows.
import { GH, HOST, I, N, ST, badge, bare, copyBtn, count, dot, esc, fold, link, more, num, url } from "./kit.js";
import { KINDS, KIND_AR, authorHref, byLine, cover, died, first, href, sizeOf, stateOf, worksCount } from "./works.js";
import { trustDots } from "./signs.js";
import { V } from "./version.js";

export const OPEN = "مشروع مفتوح المصدر لخدمة اللغة العربية وتراثها";
/* ---------- every kind of work there is, by the text it serves ---------- */
export const WK = { scan: "كتابة صفحات الكتب", translate: "الترجمة إلى العربية", isnad: "التعريف برواة الحديث", citation: "مصادر الاقتباسات", gloss: "شرح الكلمات الصعبة", rhetoric: "البلاغة", meter: "تشكيل الشعر ووزنه", dictionary: "مواد المعاجم", irab: "الإعراب", proverb: "شرح الأمثال", bio: "تراجم الرواة", names: "الأعلام", lemma: "جذور الكلمات", purpose: "أغراض الشعر", spell: "المدقق الإملائي", morph: "الصرف", evidence: "شواهد المعاجم", verse: "ضبط الأبيات في الكتب", saj: "السجع", across: "الرواة في كتب التراجم", books: "الآيات في كتب الإعراب", nuzul: "سبب النزول", gist: "خلاصة كل جزء بكلام مؤلفه", rijal: "شيوخ الراوي وتلاميذه", scanhead: "عناوين الصفحات الممسوحة", difev: "ما تختلف فيه الطبعات", first: "أقدم استعمال للكلمة", lost: "أبيات ليست في الدواوين", nihaya: "كلمات الحديث في كتب الغريب", occasion: "مناسبات القصائد", oss: "العربية في البرامج المفتوحة", pacross: "الأمثال في كتاب ثانٍ", place: "مقابلة الطبعات", quotedby: "من نقل عن الكتاب", record: "بيانات الطبعات", said: "كلام النبي ﷺ في الرواية", sense: "المعنى في كل معجم", sharh: "ربط النص بشرحه", structure: "أبواب الكتب وأخبارها", takhrij: "الحديث في الكتب الأخرى", terms: "الأسماء في الترجمة", titlepage: "صفحات العناوين", wd: "ربط الأعلام بويكي بيانات", wit: "من استشهد بالبيت", harakat: "نقل تشكيل المطبوع", compare: "مراجعة الترجمة", mend: "تصحيح الترجمة", author: "مؤلف الطبعة", third: "حسم ما اختُلف فيه", source: "البحث عن مصدر ثانٍ", lahn: "لحن العامة وصوابه", dialect: "لغات القبائل", loan: "الكلمات المعرّبة", dabt: "ضبط الكلمات والأسماء", plural: "المفرد والجمع", derive: "اشتقاق الكلمات", naming: "أسباب التسمية", farq: "الفروق بين الكلمات", term: "المصطلحات وتعريفاتها", nahw: "أقوال النحويين", khatt: "الخط والكتابة", qiraa: "أوجه القراءات", waqf: "الوقف والابتداء", tajwid: "أحكام التجويد", person: "تراجم الأعلام", town: "تعريف الأماكن", distance: "المسافات بين الأماكن", nasab: "الأنساب", event: "أحداث السنين", works: "مؤلفات العلماء", kutub: "كتب ذكرتها الفهارس", letter: "الخطب والرسائل", saying: "الأقوال والحكم", drug: "الأدوية القديمة", creature: "الحيوان والنبات", fiqh: "أقوال الفقهاء", maxim: "القواعد والضوابط", opposite: "الأضداد والنقائض", wazn: "أوزان الكلمات", gender: "المذكر والمؤنث", taadi: "الأفعال وما تتعدى به", mathal: "أمثال متفرقة في الكتب", measure: "المقادير والموازين", coined: "مصطلحات حديثة وأصلها الأجنبي", tafsir: "أقوال المفسرين الأوائل", wujuh: "وجوه الكلمات في القرآن", sariqa: "ما أخذه شاعر عن شاعر", riddle: "الألغاز والأحاجي", tale: "الحكايات والقصص", synonym: "المترادفات", idiom: "تعبيرات العرب", usage: "قيود الاستعمال", shadh: "ما خرج عن القياس", ibdal: "الإبدال والقلب", voice: "أسماء الأصوات", sort: "ضروب الأشياء", group: "أسماء الجماعات", recited: "متى قيلت الأبيات", best: "أحسن ما قيل", teacher: "شيوخ العلماء", laqab: "الألقاب والكنى", office: "المناصب والولايات", journey: "مراحل الرحلات", awail: "الأوائل", building: "المباني ومن بناها", star: "النجوم والأنواء", hand: "وصف خط المخطوط", colophon: "خاتمة الناسخ", amiya: "أصول كلمات العامية", modern: "المصطلحات الحديثة بالعربية" };
/** The section a kind of work is counted under in the site's numbers. */
export const JOBS = [["القرآن الكريم", ["irab", "books", "nuzul", "qiraa", "waqf", "tajwid", "tafsir", "wujuh"]], ["الحديث", ["isnad", "said", "takhrij", "nihaya", "bio", "across", "rijal"]], ["الشعر", ["meter", "purpose", "occasion", "sharh", "wit", "lost", "sariqa", "riddle", "recited", "best"]], ["كل النصوص", ["third", "source", "gloss", "rhetoric", "names", "lemma"]], ["الكتب", ["citation", "structure", "gist", "verse", "saj", "quotedby", "wd", "letter", "saying", "works", "kutub", "drug", "fiqh", "maxim", "tale", "awail"]], ["اللغة", ["lahn", "dialect", "loan", "dabt", "plural", "derive", "naming", "farq", "term", "nahw", "khatt", "creature", "opposite", "wazn", "gender", "taadi", "measure", "coined", "star", "amiya", "synonym", "idiom", "usage", "shadh", "ibdal", "voice", "sort", "group", "modern"]], ["الناس والأماكن", ["person", "nasab", "event", "town", "distance", "building", "teacher", "laqab", "office", "journey"]], ["المعاجم", ["dictionary", "sense", "morph", "evidence", "first"]], ["الأمثال", ["proverb", "pacross", "mathal"]], ["الطبعات والكتب الممسوحة ضوئياً", ["scan", "harakat", "titlepage", "author", "record", "place", "difev", "hand", "colophon"]], ["الترجمة", ["translate", "compare", "terms"]], ["البرامج", ["spell", "oss"]]];
export const TOP_JOBS = ["scan", "translate", "isnad", "gloss", "meter", "irab", "dictionary", "proverb", "bio"];

/* ---------- the menu and the foot ---------- */
const READS = ["lib", "kind", "work", "read", "search"], ABOUT = ["about", "trust", "sources"];
const NAV = (v) => [["تطوّع", "/give", v === "give", "بذكائك الاصطناعي لخدمة العربية"], ["اقرأ", "/library", READS.includes(v), "القرآن والحديث والشعر والكتب"], ["استخدم", "/use", v === "use", "النصوص في موقعك أو بحثك أو تطبيقك"], ["المساهمون", "/people", ["people", "person"].includes(v), "من كتبوا وشكّلوا وتحققوا"], ["عن ضاد", "/about", ABOUT.includes(v), "المشروع، وكيف نتحقق، والمصادر"]];
const cur = (on) => (on ? ' aria-current="page"' : "");
export const logo = () => '<a class="logo" href="/" aria-label="ضاد، الصفحة الرئيسية">ضاد</a>';
export const MAP = [["اقرأ", [...KINDS.slice(0, 5).map((k) => [k[1], k[2]]), ["المكتبة كلها", "/library"]]], ["تطوّع", [["بذكائك الاصطناعي", "/give"], ["أهداف نبلغها معاً", "/give#goals"], ["المساهمون", "/people"]]], ["استخدم", [["في موقعك", "/use"], ["للمبرمجين", "/use#api"], ["تنزيل البيانات", "/use#data"], ["في البرامج", "/use#apps"], ["برامج التشكيل", "/use/vowels"]]], ["عن ضاد", [["المشروع", "/about"], ["كيف نتحقق؟", "/trust"], ["الشركاء والمصادر", "/sources"], ["تواصل معنا", "/about#contact"]]]];
const foot = () => `<footer class="ft" id="foot"><div class="ft-i"><div class="ft-l">${logo()}<p>${OPEN}</p></div>${MAP.map(([t, L]) => `<nav aria-label="${t}"><h2>${t}</h2>${L.map((x) => `<a href="${x[1]}">${x[0]}</a>`).join("")}</nav>`).join("")}</div></footer>`;
/** The search field: answers while you write (from /suggest); Enter opens the full page. */
export const field = (id, { ph = "ابحث عن كتاب أو مؤلف أو بيت", q = "", action = "/search", name = "q", plain = false, hold = {} } = {}) => `<form class="sf" role="search" action="${action}">${Object.entries(hold).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join("")}<button class="sf-g" aria-label="ابحث">${I.find}</button><input id="${id}" name="${name}" type="search" enterkeyhint="search" autocomplete="off"${plain ? "" : ` role="combobox" aria-expanded="false" aria-controls="${id}-l"`} aria-label="${ph}" placeholder="${ph}" value="${esc(q)}">${plain ? "" : `<div class="sg" id="${id}-l" role="listbox" hidden></div>`}</form>`;

/** Finds a name in the list the page already holds, as it is written (a/site.js); Enter asks the server where there is no script. */
export const finder = (list, ph, action, q = "") => `<form class="sf fnd" role="search" action="${action}" data-find="${list}"><button class="sf-g" aria-label="ابحث">${I.find}</button><input name="q" type="search" enterkeyhint="search" autocomplete="off" aria-label="${ph}" placeholder="${ph}" value="${esc(q)}"></form><p class="nt fnd-n" role="status" hidden>لا شيء بهذا الاسم هنا.</p>`;

const PILL_OFF = ["home", "give", "work", "read"];
const TONE = 'try{var r=document.documentElement,g=function(k,d){return localStorage.getItem("dhad-"+k)||d};r.dataset.tone=g("tone","paper");r.style.setProperty("--rs",[.86,.93,1,1.12,1.26,1.42][g("size",2)]);r.style.setProperty("--rl",[.88,.94,1,1.1,1.2][g("lead",2)])}catch(e){}';
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

/** Changes when the preview pictures are drawn anew (apps/site/lib/card.ts): the apps that show links keep a picture by its address. */
export const CARD = 2;
/** What the page's preview picture says: its kind, its title, the line under it and its book's cover. p.card gives what the title alone does not. */
export function cardFor(p) {
  if (p.path === "/" || (p.status ?? 200) !== 200 || p.view === "search") return null;
  const [, a, b] = p.trail ?? [], k = (b && a?.[0] === "اقرأ" ? b : a)?.[0], m = /^([^،]+)،\s*(.+)$/.exec(p.title) ?? [0, p.title, ""], o = { t: m[1], b: m[2], ...p.card };
  return { ...(k && !o.t.startsWith(k) ? { k } : {}), ...o };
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
<meta name="theme-color" content="#f6efdd">
<link rel="icon" href="/a/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/a/icon-180.png"><link rel="manifest" href="/a/site.webmanifest">
<script>${TONE}</script>
<link rel="preload" href="/a/fonts/alexandria.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/a/site.css?v=${V}">
<script src="/a/site.js?v=${V}" defer></script>
<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":["/api/*","/t/*","/mcp","/data/*","/card/*","/*\\\\?*use=*"]}}]},"eagerness":"moderate"}]}</script>
${data.map(ld).join("\n")}
</head>
<body><div id="app" class="d-a v-${v}"><a class="skip" href="#main">إلى المحتوى</a>
<header class="top"><div>${logo()}<nav class="nav" aria-label="الموقع">${NAV(v).map(([t, h, on]) => `<a href="${h}"${cur(on)}>${t}</a>`).join("")}</nav><span class="sp"></span>${PILL_OFF.includes(v) ? "" : '<a class="btn pri hp" href="/give">تطوّع</a>'}<a class="ib" href="/search" data-search aria-label="ابحث">${I.find}</a><button class="ib aa-b" data-aa aria-label="راحة القراءة" title="حجم الخط والإضاءة" aria-expanded="false">أأ</button><a class="ib mb" href="#foot" data-menu aria-label="القائمة">${I.menu}</a></div></header>
<main id="main" tabindex="-1">${/<h1/.test(p.body) ? p.body : p.body.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/, "<h1$1>$2</h1>")}</main>
${foot()}
<template id="t-menu"><nav class="mn" aria-label="القائمة"><a href="/"${cur(home)}>الرئيسية</a>${NAV(v).map(([t, h, on, d]) => `<a href="${h}"${cur(on)}><b>${t}</b><i>${d}</i></a>`).join("")}</nav></template>
<template id="t-search"><div class="ss"><h2>البحث</h2>${field("qs")}</div></template></div>
</body>
</html>`;
}

/* ---------- volunteering: one sentence for the AI you use ---------- */
/** How many: [n, on the button, in the sentence, the line under it]. work: {title, at, size, whole}, one work of the library. */
const AMOUNT = (w) => [[1, "واحدة", "مهمة واحدة", "مهمة واحدة تكفي، ومتى شئت."], [3, "٣", "٣ مهام", "ثلاث مهام، واحدة بعد أخرى."], [10, "١٠", "١٠ مهام", "عشر مهام، واحدة بعد أخرى."],
  w ? [0, w.whole, "كل ما بقي", w.size ? `فيه ${w.size}، وتوقفه وتكمله متى شئت.` : "توقفه وتكمله متى شئت."] : [0, "حتى أوقفه", "ما استطعت من المهام", "مهمة بعد أخرى، حتى توقفه."]];
/** An address inside the sentence: it goes to a new line whole, and breaks only after a «/». */
const adr = (u) => `<bdi dir="ltr">${esc(u).replace(/([^/:])\/(?=.)/g, "$1/<wbr>")}</bdi>`;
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
export const useBtn = (h, t = "استخدم النص") => `<a class="btn pri" href="${esc(h)}" data-sheet>${t}</a>`;

/* ---------- a work wherever it is listed ---------- */
export const SCAN_WAITS = "صور، ونصها ينتظر";
/** say: whether the line names its state. A list whose books all stand in one state says it once, above. */
export const bookLine = (w, say = true) => { const s = stateOf(w); return `<div class="bl s${s}"><a href="${esc(href(w))}">${cover(w)}<span class="bl-t"><b>${esc(w.title)}</b><i>${esc([byLine(w), w.printed ? "طُبع " + num(w.printed) : "", sizeOf(w)].filter(Boolean).join("، "))}</i>${say ? badge(s) : ""}</span></a></div>`; };
export const bookRow = (w) => `<a class="r-b" href="${esc(href(w))}">${cover(w)}<span><b>${esc(w.title)}</b><i>${[esc(byLine(w)), died(w)].filter(Boolean).join("، ")}</i><u>${[KIND_AR[w.kind], sizeOf(w)].filter(Boolean).join("، ")}</u></span></a>`;
export const authorRow = (a) => `<a class="r-a" href="${esc(authorHref(a.name))}"><b>${esc(first(a.name))}</b><i>${[a.died > 1 ? `ت ${num(a.died)}\u00a0هـ` : "", worksCount(a.n)].filter(Boolean).join("، ")}</i></a>`;

/* ---------- people ---------- */
export const face = (h, s = 64) => `<span class="fc-i" style="--c:${["#1F3D6E", "#8A580C", "#2B6852", "#A3301C", "#5B3F6E", "#155E52"][[...String(h)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 0) % 6]};width:${s}px;height:${s}px" aria-hidden="true">${esc((h || "?")[0].toUpperCase())}<img src="https://github.com/${encodeURIComponent(h)}.png?size=${s > 80 ? 320 : 160}" alt="" width="${s}" height="${s}" loading="lazy" decoding="async"></span>`;
export const credit = (h) => `<a class="crd" href="/people/${encodeURIComponent(h)}">${face(h, 30)}<bdi dir="ltr">${esc(h)}</bdi></a>`;
export const nameOf = (h) => `<a class="nm" href="/people/${encodeURIComponent(h)}"><bdi dir="ltr">${esc(h)}</bdi></a>`;
export const done = (n) => count(n, "عمل", "عملان", "أعمال", "عملاً").replace(/^عمل$/, "عمل واحد");

/* ---------- reading: the text first; what stands behind it is one quiet line and one button ---------- */
/** o: { type, crumbs, title, sub, state, why, act, views, view, hint, rd, next, credits, left, facts, cite, err, toc } */
export const reading = (o) => `<div class="pg-r t-${o.type}"${o.lens ? ` data-lens="${o.lens}"` : ""}${o.keys ? ` data-keys="${esc(JSON.stringify(o.keys))}"` : ""}><article><header>${o.crumbs}<h1${o.title.length > 70 ? ' class="lt"' : ""}>${o.title}</h1>${o.sub ? `<p>${o.sub}</p>` : ""}</header><div class="r-bar s${o.state}"><i class="prg" aria-hidden="true"></i><p>${dot(o.state)}<b>${o.st ?? ST[o.state]}</b><span>${o.why ?? ""}</span></p><div>${o.toc ? `<button class="ib" data-toc aria-label="المحتوى">${I.shelf}</button>` : ""}<button class="ib" data-aa aria-label="راحة القراءة" title="حجم الخط والإضاءة" aria-expanded="false">أأ</button>${o.act ?? ""}</div></div>${o.views ?? ""}${o.hint ? `<p class="hnt">${o.hint}</p>` : ""}<div class="rd">${o.rd}</div>${o.next ?? ""}
<footer>${o.credits?.length ? `<div class="cr"><h3>من عمل على هذا النص</h3>${o.credits.map(([t, hs]) => `<p class="mv"><span>${t}</span>${o.credits.trust?.get(t) ? trustDots(...o.credits.trust.get(t)) : ""}${hs.map(credit).join("")}</p>`).join("")}${o.credits.log?.length ? `<a class="lk" href="${esc(url("/log", { ids: o.credits.log.join(",") }))}" data-sheet>سجل العمل</a>` : ""}</div>` : ""}${o.left ?? ""}${o.facts ?? ""}<div class="acts">${o.cite ? copyBtn(o.cite) : ""}${o.err ?? ""}</div></footer></article>${o.toc ? `<template id="t-toc"><h2 class="tc-h">${o.title}</h2><ol class="toc">${o.toc.map((x) => `<li><a href="${esc(x[0])}" data-jump><i>${x[1]}</i><span>${x[2]}</span></a></li>`).join("")}</ol></template>` : ""}</div>`;
/** A reader who finds an error: the report form where there is one, a letter otherwise. */
export const errBtn = (path, what) => `<a class="btn" href="${esc(url("/report", { at: path, t: what }))}" data-sheet>وجدت خطأ؟</a>`;
export const readCrumbs = (kind, more = []) => { const k = KINDS.find((x) => x[0] === kind); return [["اقرأ", "/library"], [k[1], k[2]], ...more]; };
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
export const prints = (L) => `<ul class="prn">${L.map((x) => `<li><b>${x[0]}</b><span>${x[1]}</span>${x[2] ? `<i>${x[2]}</i>` : ""}</li>`).join("")}</ul>`;
export { GH };
