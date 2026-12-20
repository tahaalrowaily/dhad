// The project: what it is, how a text is checked, and whose texts they are.
import { GH, I, N, bare, copyBtn, count, esc, factsBox, lineCut, link, more, none, num, pager, seg, url, SCAN2 } from "../kit.js";
import { OPEN } from "../parts.js";
import { badge, dot } from "../kit.js";
import { often } from "../data.js";
import { totals } from "../people.js";
import { href } from "../works.js";
import { never, sign, trustDots } from "../signs.js";

const L = (f) => "/a/logos/" + f;
/* [name, address, logo, logo for the dark tone, what it gives] */
const PARTNERS = [["موسوعة القرآن الكريم", "https://quranenc.com", L("quranenc.svg"), L("quranenc-dark.svg"), "تفسير كل آية في موضعها"], ["موسوعة الأحاديث النبوية", "https://hadeethenc.com", L("hadeethenc.webp"), "", "شرح الأحاديث وفوائدها"], ["دار الإسلام", "https://islamhouse.com", L("islamhouse.svg"), "", "محتوى إسلامي بلغات العالم"], ["جمعية خدمة المحتوى الإسلامي باللغات", "https://islamiccontent.org", L("islamiccontent.png"), L("islamiccontent-dark.png"), "صاحبة الموسوعتين"]];
const LOGOS = [["مشروع تنزيل", "tanzil.svg", "1/1", 46], ["OpenITI", "openiti.png", "296/319", 44], ["أرشيف الإنترنت", "ia.svg", "600/583", 48], ["مكتبة الإسكندرية", "ba.svg", "836/361", 48], ["المجموعات العربية على الإنترنت، جامعة نيويورك", "nyu.png", "330/112", 32], ["مكتبة اللغات والحضارات بباريس", "bulac.svg", "300/79", 28], ["مكتبة جامعة بون", "ulb.png", "480/136", 32], ["ويكي بيانات", "wikidata.svg", "1052/744", 46]];
const mark = (p, alt) => `<img class="${p[3] ? "lt" : /hadeethenc/.test(p[1]) ? "nd" : ""}" src="${p[2]}" alt="${alt}" loading="lazy">${p[3] ? `<img class="dk" src="${p[3]}" alt="${alt}" loading="lazy">` : ""}`;
export const plogos = () => `<div class="lg-p">${[...PARTNERS].reverse().map((p) => `<a href="${p[1]}" target="_blank" rel="noopener">${mark(p, p[0])}</a>`).join("")}</div>`;
export const slogos = () => `<ul class="lg-s">${LOGOS.map((s) => `<li role="img" aria-label="${s[0]}" title="${s[0]}" style="--lg:url('${L(s[1])}');--ar:${s[2]};--h:${s[3]}px"></li>`).join("")}</ul>`;

const SITE_OF = { "مكتبة الإسكندرية": "https://www.bibalex.org", "مكتبة جامعة نيويورك": "https://dlib.nyu.edu/aco/", "مكتبة جامعة بون": "https://www.ulb.uni-bonn.de", "مكتبة اللغات والحضارات (BULAC) في باريس": "https://www.bulac.fr", "مكتبة ولكم في لندن": "https://wellcomecollection.org", "مكتبة جامعة برنستون": "https://library.princeton.edu", "مكتبة جامعة تورنتو": "https://library.utoronto.ca", "مكتبة جامعة كولومبيا": "https://library.columbia.edu", "مكتبة الجامعة الأمريكية في بيروت": "https://www.aub.edu.lb/Libraries", "مكتبة الجامعة الأمريكية بالقاهرة": "https://library.aucegypt.edu" };
const BOOKS = ["كتاب", "كتابان", "كتب", "كتاباً"];
/** Every source, in four groups, drawn from the data: it stays one tidy list when hundreds are added. [group, name, what, how much, address] */
function list(C, shelf) {
  const typed = C.W.filter((w) => ["book", "diwan", "hadith", "dictionary"].includes(w.kind)).length;
  return [
    ...PARTNERS.map((p) => ["p", p[0], p[4], "", p[1], p]),
    ["t", "مشروع تنزيل", "نص القرآن الكريم، كما هو", "١١٤ سورة", "https://tanzil.net"], ["t", "OpenITI", "الدواوين والكتب والمعاجم وكتب الحديث", N(typed) + " عمل", "https://openiti.org"], ["t", "الموسوعة القرآنية", "التفاسير القديمة", "", "https://quranpedia.net"], ["t", "مشروع غوتنبرغ", "كتب من لغات العالم للترجمة", "", "https://www.gutenberg.org"], ["t", "ويكي مصدر", "كتب بلغات كثيرة للترجمة", "", "https://wikisource.org"], ["t", "دليل الكتب المفتوحة", "كتب حديثة أذِن أصحابها بنشرها وترجمتها", "", "https://www.doabooks.org"],
    ...C.extra.libs.filter(([t]) => !/^(مكتبة أمريكية|مكتبة أوروبية)$/.test(t)).map(([t, n]) => ["s", t, "صور كتب مطبوعة", count(n, ...BOOKS), SITE_OF[t] ?? ""]),
    ["r", "ويكي بيانات", "سنوات وفاة المؤلفين وروابط الأعلام", "", "https://www.wikidata.org"], ["r", "أرشيف الإنترنت", "يحفظ صور أكثر الكتب الممسوحة ضوئياً", "", "https://archive.org"], ["r", "المكتبة المفتوحة", "أغلفة كتب وبياناتها", "", "https://openlibrary.org"],
  ];
}
export const sourcesCount = (C, shelf) => list(C, shelf).length;
const GROUP = { p: "الشركاء", t: "نصوص مكتوبة", s: "كتب ممسوحة ضوئياً", r: "مراجع وحفظ" };
const pcards = (G) => `<div class="pcs">${G.map((x) => `<a href="${x[4]}" target="_blank" rel="noopener"><span>${mark(x[5], "")}</span><b>${x[1]}</b><i>${x[2]}</i></a>`).join("")}</div>`;
const LIC = [["القرآن الكريم", "CC BY 3.0 بشروط مشروع تنزيل: ينقل كما هو مع ذكر المصدر"], ["الدواوين والكتب والمعاجم", "CC BY-NC-SA 4.0: لا يسمح بالاستخدام التجاري"], ["شروح الأحاديث والتفسير", "تُنقل بنصها مع ذكر المصدر"], ["الكتب الممسوحة ضوئياً", "كتب انتهت حقوق نشرها، وصورها في مواقع مكتباتها"], ["شيفرة الموقع", "MIT"]];
const RULES = [["الحروف مقفلة", "لا يُقبل حرف زائد أو ناقص عن المصدر. التشكيل يضاف، والنص لا يعاد كتابته."], ["الوزن بقواعد العروض", "كل بيت يُقطَّع، ويُقبل إن وافق بحراً بتفعيلاته المعروفة."], ["الاقتباس حرفاً بحرف", "يُقص من الكتاب بموضعه، ويُطابق بالآية أو البيت."], ["القرآن والحديث لا يُكتبان", "يؤخذ النص من مصدره المعتمد، ولا يكتب الذكاء الاصطناعي آية ولا حديثاً."], ["لا حكم على حديث", "ولا يُربط اسم في السند براوٍ إلا بلا لبس."], ["النحو من كتبه", "كل إعراب يُفحص بقواعد الآجرومية وألفية ابن مالك."], ["صفحة الكتاب مرتين", "تُقبل إذا كتبها اثنان كلٌّ على حدة فجاء النصان واحداً."], ["اختبار خفي", "تُحجب اقتباسات معروفة ليُرى هل يجدها من يبحث عنها."], ["إعادة الفحص", "إذا تغيّر برنامج الفحص أُعيد فحص كل ما قُبل من قبل."]];
const NEVER = [["لا نولّد نصاً تراثياً", "نجمع ما وُجد ونتحقق منه. والترجمة وحدها يكتبها الذكاء الاصطناعي، وتُعرض بجانب أصلها."], ["لا نغيّر قرآناً ولا حديثاً", "ولا نحكم على صحة حديث ولا نفتي."], ["لا مال ولا إعلانات", "ولا بيع للبيانات."], ["لا نص بلا مصدر", "ومصادر الدين عندنا كتب أهل السنة المعتمدة."]];
const tabs = (v) => seg([["about", "المشروع", "/about"], ["trust", "كيف نتحقق؟", "/trust"], ["sources", "الشركاء والمصادر", "/sources"]], v, "عن ضاد").replace(/ data-keep/g, "");
const wrap = (v, body) => `<div class="pg-a">${tabs(v)}${body}</div>`;

export function about() {
  const dev = [["الشيفرة والبيانات", GH], ["ما أُنجز وما يأتي", GH + "/blob/main/ROADMAP.md"], ["النقاش والأسئلة", GH + "/discussions"], ["كيف تُتخذ القرارات", GH + "/blob/main/GOVERNANCE.md"], ["مدونة السلوك", GH + "/blob/main/CODE_OF_CONDUCT.md"], ["الإبلاغ عن ثغرة", GH + "/blob/main/SECURITY.md"]];
  return { view: "about", path: "/about", title: "عن المشروع", desc: OPEN + ": من يعمل فيه، وما لا نفعله، وكيف تتواصل معنا.", ttl: 3600, body: wrap("about", `<header><h1>${OPEN}</h1><p>نصوص العربية الكبرى موجودة رقمياً، لكن أكثرها بلا تشكيل يوثق به، ولا مصدر لكل اقتباس. وملايين الصفحات صورٌ لا يصل إليها البحث. والذكاء الاصطناعي يستطيع أن يساعد في هذا العمل الكبير، لكنه يخطئ. فبُني ضاد على قاعدة واحدة: لا يُفتح نص إلا بعد التحقق منه.</p></header>
<div class="p-2"><section class="sec"><h2>من يعمل فيه؟</h2><p class="tx">يديره متطوّع واحد، ويعمل فيه كل من أعار مهمةً لذكائه الاصطناعي. وكلما كبر المجتمع دُعي المساهمون الدائمون ليشرفوا على أقسامه.</p>${more("/people", "المساهمون")}</section>
<section class="sec"><h2>ما لا نفعله</h2><dl class="nv">${NEVER.map((x, i) => `<div class="mv">${never(i)}<dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join("")}</dl></section></div>
<section class="sec"><h2>للمطوّرين</h2><div class="lks">${dev.map((x) => link(x[1], x[0])).join("")}</div></section>
<section class="sec" id="contact"><h2>تواصل معنا</h2><p class="tx">للأسئلة والاقتراحات والشراكات. وللخطأ في نص، البلاغ من صفحته أسرع.</p><a class="ml" href="mailto:hello@dhadproject.org" dir="ltr">hello@dhadproject.org</a></section>`) };
}

/* mistakes the machine found in the books: what the copy has, and what the source has */
async function diffs(env) {
  const S = (await often(env, "/api/slips", 3600e3))?.slips ?? [], seen = new Set(), out = [];
  for (const s of S) {
    const kind = String(s.ref).split("/")[0]; if (kind === "quran" || (kind === "edition" && s.class !== "dots") || !s.book_words || !s.ref_words) continue;
    const k = s.book_words + "|" + s.ref_words; if (seen.has(k)) continue; seen.add(k);
    const before = String(s.before ?? "").trim().replace(/^.*\d+ - /, "").split(" ").slice(-7).join(" "), after = String(s.after ?? "").trim().split(" ").slice(0, 5).join(" ");
    if (/[#%@]|ms\d|Page/.test(before + after)) continue; out.push(`<p><span class="v">${esc(before)} <em>${esc(s.book_words)}</em> ${esc(after)}</span><i>${kind === "poem" ? "في الديوان" : "في نسخة أخرى"}: <b>${esc(s.ref_words)}</b></i></p>`); if (out.length >= 5) break;
  }
  return out.join("");
}
export async function trust({ env }) {
  const t = await totals(env), d = await diffs(env), w = (A, odd) => A.map((x, i) => `<td class="${i < odd ? "odd" : ""}">${x}</td>`).join("");
  return { view: "trust", path: "/trust", title: "كيف نتحقق؟", desc: "كيف يُتحقق من كل نص في ضاد: يقرؤه ذكاءان مستقلان، ويفحصه برنامج قواعده منشورة، وما اختلفا فيه يحسمه ثالث.", ttl: 600, body: wrap("trust", `<header><h1>كيف نعرف أن النص صحيح؟</h1><p>لا نكتفي برأي واحد: يقرؤه ذكاءان، كلٌّ وحده، ويفحصه برنامج قواعده منشورة. وكلما اتفق ذكاء آخر، زادت الثقة.</p></header>
<ol class="stp mv"><li>${trustDots(0)}${badge(0)}<p>النص صورة، أو مكتوب بلا تشكيل ولا مصدر.</p></li><li>${trustDots(1)}${badge(1)}<p>أنجزه ذكاء متطوّع، ومرّ بالفحص الآلي.</p></li><li>${trustDots(2)}${badge(2, "موثوق")}<p>اتفق عليه ذكاءان، ويُعرض باسمي صاحبيهما ومع مصادره.</p></li></ol>
<section class="sec vr"><div><h2>وإذا اختلفت الطبعات؟</h2><p class="tx">نعرض الاختلاف في موضعه، ولا نخفيه. هذا أشهر بيت للمتنبي، وقد طُبع سنة ١٨٦١ هكذا:</p></div><div>${lineCut(28.9, "البيت في طبعة ١٨٦١: فالخيل والليل والبيداء تعرفني، والحرب والضرب والقرطاس والقلم", SCAN2, [0.19, 0.62], [0.5, 0.3], [0.195, 0.3])}<table class="col vr-t"><tbody><tr><th scope="row">طبعة ١٨٦١</th>${w(["والحرب", "والضرب", "والقرطاس", "والقلم"], 2)}</tr><tr><th scope="row">نص الديوان عندنا</th>${w(["والسيف", "والرمح", "والقرطاس", "والقلم"], 2)}</tr></tbody></table></div></section>
<section class="sec" id="rules"><h2>ما يفحصه البرنامج</h2><div class="rls">${RULES.map((r) => `<details><summary>${r[0]}<i></i></summary><p>${r[1]}</p></details>`).join("")}</div></section>
<div class="p-2">${t.ok ? `<section class="sec"><h2>ما مرّ بالفحص</h2><div class="okn"><p><b>${N(t.ok)}</b>عمل قُبل</p><p><b>${N(t.no)}</b>رُدّ مع السبب</p></div></section>` : ""}${d ? `<section class="sec"><h2>أخطاء محتملة وجدناها في الكتب</h2><div class="dfs">${d}</div>${more("/trust/mistakes", "كل ما وجدناه")}</section>` : ""}</div>`) };
}
/* every possible mistake the machine found, book by book */
const MK = { quran: ["آيات", "في المصحف"], poem: ["أبيات", "في الديوان"], edition: ["طبعات", "في طبعة أخرى"] };
export async function mistakes({ env, C, q }) {
  const S = [], at = "/trust/mistakes", per = 60; for (let a = 0, i = 0; i < 8; i++) { const r = await often(env, "/api/slips" + (a ? "?after=" + a : ""), 3600e3); S.push(...(r?.slips ?? [])); if (!r?.next) break; a = r.next; }
  const kind = (s) => String(s.ref).split("/")[0], all = S.filter((s) => MK[kind(s)] && s.book_words && s.ref_words), k = MK[q.k] ? q.k : "", L = all.filter((s) => !k || kind(s) === k).sort((a, b) => (a.task_id < b.task_id ? -1 : a.task_id > b.task_id ? 1 : a.start - b.start)), p = Math.min(Math.max(1, Math.ceil(L.length / per)), Math.max(1, +q.page || 1));
  const clean = (t) => String(t ?? "").replace(/PageV\d+P\d+|\bms\d+\b|[#%@~|]+/g, " ").replace(/\s+/g, " ").trim(), tail = (t) => clean(t).replace(/^.*\d+ - /, "").split(" ").slice(-8).join(" "), start = (t) => clean(t).split(" ").slice(0, 6).join(" ");
  const by = new Map(); for (const s of L.slice((p - 1) * per, p * per)) { const b = s.task_id.split("/")[1]; by.set(b, [...(by.get(b) ?? []), s]); }
  const row = (w, s) => { const n = Number((/part0*(\d+)/.exec(s.task_id) ?? [])[1]) || 1; return `<li><span class="v">… ${esc(tail(s.before))} <em>${esc(s.book_words)}</em>${/^[،.؛:؟!)]/.test(start(s.after)) ? "" : " "}${esc(start(s.after))}\u00a0…</span><i>${MK[kind(s)][1]} <b>${esc(s.ref_words)}</b></i>${w ? `<a class="lk" href="${esc(href(w))}/${n}">الجزء ${num(n)}</a>` : ""}</li>`; };
  return { view: "trust", path: at, robots: k || p > 1 ? "noindex,follow" : "", title: "أخطاء محتملة في الكتب", desc: "مواضع يخالف فيها الكتاب ما ينقله من آية أو بيت، أو تختلف فيها طبعتان. وجدها البرنامج، ولم يُغيَّر في النص شيء.", ttl: 3600, trail: [["ضاد", "/"], ["كيف نتحقق؟", "/trust"], ["أخطاء محتملة"]],
    body: wrap("trust", `<header><h1>أخطاء محتملة في الكتب</h1><p>مواضع يخالف فيها الكتاب ما ينقله، أو تختلف فيها طبعتان. وقد يكون الفرق رواية أخرى أو قراءة لا خطأً، فلا نغيّر في النص شيئاً.</p></header>
<nav class="sts mk-n" aria-label="نوع الاختلاف">${[["", "الكل"], ...Object.keys(MK).map((x) => [x, MK[x][0]])].map(([v, t]) => `<a href="${url(at, { k: v })}" data-keep${k === v ? ' aria-current="page"' : ""}>${t}<i>${N(all.filter((s) => !v || kind(s) === v).length)}</i></a>`).join("")}</nav>
${[...by].map(([b, R]) => { const w = C.byId.get("citation/" + b) ?? C.byId.get(b); return `<section class="sec"><h2>${w ? `<a href="${esc(href(w))}">${esc(w.title)}</a>` : "كتاب"}<i>${N(L.filter((s) => s.task_id.split("/")[1] === b).length)}</i></h2><ul class="mkl">${R.map((s) => row(w, s)).join("")}</ul></section>`; }).join("") || none("لا شيء هنا الآن")}${pager(L.length, per, p, (x) => url(at, { k, page: x > 1 ? x : "" }))}`) };
}
export async function sources({ env, C, q }) {
  const shelf = (await often(env, "/api/shelf"))?.total ?? 0, all = list(C, shelf), g = GROUP[q.g] ? q.g : "", s = bare(q.q), R = all.filter((x) => (!g || x[0] === g) && (!s || bare(x[1] + " " + x[2]).includes(s))), lim = g || s || q.more ? 999 : 8, ks = Object.keys(GROUP).filter((k) => R.some((x) => x[0] === k));
  const rows = ks.length ? ks.map((k) => { const G = R.filter((x) => x[0] === k); return `<section class="sg-g mv"><h2>${{ t: sign("book"), s: sign("scan"), r: sign("dict") }[k] ?? ""}${GROUP[k]}<i>${N(G.length)}</i></h2>${k === "p" ? pcards(G) : `<ul>${G.slice(0, lim).map((x) => `<li><b>${x[4] ? link(x[4], x[1]) : x[1]}</b><span>${x[2]}</span><u>${x[3]}</u></li>`).join("")}</ul>`}${G.length > lim ? `<a class="more" href="/sources?more=1" data-keep>البقية، ${N(G.length - lim)}${I.go}</a>` : ""}</section>`; }).join("") : none("ليس بين مصادرنا", "جرّب اسماً أقصر.");
  return { view: "sources", path: "/sources", robots: q.g || q.q || q.more ? "noindex,follow" : "", title: "الشركاء والمصادر", desc: "شركاء ضاد ومصادره: من أين جاء كل نص وكل صورة كتاب، وترخيص كل مصدر.", ttl: 3600, body: wrap("sources", `<header><h1>الشركاء والمصادر</h1><p>كل نص يُعرض باسم صاحبه، ورابط مصدره في موضعه.</p></header>
<form class="sf srq" role="search" action="/sources"><button class="sf-g" aria-label="ابحث">${I.find}</button><input type="search" name="q" aria-label="ابحث في المصادر" placeholder="ابحث في ${N(all.length)} مصدراً" value="${esc(q.q ?? "")}"></form>
<nav class="sts" aria-label="نوع المصدر">${[["", "الكل"], ...Object.entries(GROUP)].map(([v, t]) => `<a href="${url("/sources", { g: v })}" data-keep${g === v ? ' aria-current="page"' : ""}>${t}<i>${N(all.filter((x) => !v || x[0] === v).length)}</i></a>`).join("")}</nav><div id="srcs">${rows}</div>
<div class="p-2"><section class="sec"><h2>التراخيص</h2>${factsBox(LIC, " lic")}</section><section class="sec"><h2>كن شريكاً</h2><p class="tx">يُعرض نصك كما هو، باسمك ورابطك في كل موضع، وبشروطك. ونريك أين يخالف غيره كلمةً بكلمة.</p><div class="acts"><a class="btn" href="/about#contact">راسلنا</a></div></section></div>`) };
}
export { dot, copyBtn };
