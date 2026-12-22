// Using the texts: in a site, in a program, with an AI, as files. And the programs that vowel Arabic, measured.
import { GH, HOST, I, copyBtn, count, crumbs, day, dot, esc, link, more, num } from "../kit.js";
import { takeBox } from "../parts.js";
import { DOOR, lt } from "../doors.js";
import { api, maybe } from "../data.js";
import { AZM } from "../famous.js";
import { siteView } from "./home.js";
import { refHref, refName } from "./library.js";
import { lic } from "./about.js";

const API = [["/api/verify?text=", "من أين جاء هذا البيت أو الحديث؟"], ["/api/poem/{id}", "قصيدة بوزنها ومصادرها"], ["/api/hadith?id=", "حديث برواته ومواضعه"], ["/api/lookup?word=", "كلمة في كل المعاجم"], ["/mcp", "للذكاء الاصطناعي الذي تستخدمه"]];
const TRIES = ["الخيل والليل والبيداء تعرفني", "إنما الأعمال بالنيات", "قل هو الله أحد"];
const sec = (t, body, { say = "", id = "", go = "" } = {}) => `<section class="wrap sec"${id ? ` id="${id}"` : ""}><header class="s-h"><h2>${t}</h2>${go}${say ? `<p class="lede">${say}</p>` : ""}</header>${body}</section>`;
/** The answer to «where is this from?», drawn inside the page or as a page of its own. */
async function found(c, text) {
  const d = await api(c.env, "/api/verify?text=" + encodeURIComponent(text.slice(0, 400))), M = d?.matches ?? [], AT = { poem: "poetry", hadith: "hadith", quran: "quran" };
  if (!M.length) return `<p class="ver-0">${dot(0)}لم نجده في نصوص ضاد. قد يكون في كتاب لم نصل إليه بعد، وهذا لا يعني أنه غير صحيح.</p>`;
  // A verse of the Quran and a hadith come before a poem that quotes their words.
  const L = [...M].sort((a, b) => ["quran", "hadith", "poem"].indexOf(a.kind) - ["quran", "hadith", "poem"].indexOf(b.kind));
  return L.slice(0, 3).map((m) => { const h = refHref(c.C, m.id), [a, b] = String(m.display).split(/\s*…\s*/), src = refName(c.C, m.id, String(m.source ?? "").replace(/\s*\([^()]*\)\s*$/, "")), door = AT[m.kind] ?? "books", in_ = `${lt(door)}<div><p>${m.kind === "quran" ? "﴿" : ""}${esc(m.kind === "poem" ? [a, b].filter(Boolean).join(" … ") : m.display)}${m.kind === "quran" ? "﴾" : ""}</p><span>${src}</span></div><b>${m.kind === "poem" ? "كما في الديوان" : "كما في المصدر"}</b>`; return h ? `<a class="d-${door}" href="${esc(h)}">${in_}</a>` : `<div class="ver-r d-${door}">${in_}</div>`; }).join("") + (M.length > 3 ? `<p class="ver-0">ووُجد في ${count(M.length - 3, "موضع آخر", "موضعين آخرين", "مواضع أخرى", "موضعاً آخر")}.</p>` : "");
}
const SPELL = [["الإختصار", "الاختصار"], ["إختبار", "اختبار"], ["الإختراع", "الاختراع"]];
const OSS = [["الكلمات تظهر بترتيب معكوس", "NousResearch/hermes-agent", "https://github.com/NousResearch/hermes-agent/issues/157750"], ["الحروف العربية تظهر متفرّقة", "NousResearch/hermes-agent", "https://github.com/NousResearch/hermes-agent/issues/29047"], ["مؤشر الكتابة يقف في غير موضعه", "microsoft/vscode", "https://github.com/microsoft/vscode/issues/319371"]];
const DATA = [["النتائج المقبولة", "ملف لكل نوع من العمل", GH + "/tree/main/data/results"], ["فهرس المكتبة", "كل عمل بمؤلفه وسنته", HOST + "/data/catalog.json"], ["ما تختلف فيه الطبعات", "موضعاً موضعاً", GH + "/tree/main/apps/site/public/data/agreement"], ["المدقق الإملائي", "بصيغة Hunspell", GH + "/tree/main/data/spell"], ["كل شيء", "الشيفرة والنصوص والنتائج", GH]];

export async function use(c) {
  const { q } = c, s = String(q.q ?? "").trim(); if (c.frag) return s.split(/\s+/).length < 3 ? "<p>اكتب ثلاث كلمات على الأقل.</p>" : found(c, s);
  const T = { path: "/poetry/mutanabbi-diwan/123#v1", rows: [AZM.sadr, AZM.ajuz], by: "المتنبي", text: `${AZM.sadr}\n${AZM.ajuz}\nالمتنبي، ديوان المتنبي، القصيدة ١٢٣. ضاد، dhadproject.org`, data: { text: [AZM.sadr, AZM.ajuz], poet: "المتنبي", meter: "الطويل", poem: 123, line: 1, url: HOST + "/poetry/mutanabbi-diwan/123" } }, ask = s || TRIES[0];
  return {
    view: "use", path: "/use", title: "استخدم النصوص في مشروعك", og: "website", ttl: 3600, robots: s ? "noindex,follow" : "", trail: [["ضاد", "/"], ["استخدم النصوص"]], desc: "نصوص التراث العربي: ضعها في موقعك أو تطبيقك أو بحثك بلا مقابل ولا تسجيل، وتحقق من نسبة أي بيت أو حديث، ونزّل البيانات كلها.",
    ld: { "@context": "https://schema.org", "@type": "Dataset", name: "نصوص ضاد: التراث العربي مفتوحاً", alternateName: "Dhad open Arabic heritage texts", description: "Open classical Arabic texts with their sources: poetry, hadith, dictionaries, books and the Quran, with meter, parsing, narrators and quotations checked by more than one AI agent.", url: HOST + "/use", inLanguage: "ar", isAccessibleForFree: true, license: HOST + "/sources", creator: { "@type": "Organization", name: "ضاد", url: HOST }, distribution: [{ "@type": "DataDownload", encodingFormat: "application/json", contentUrl: GH }] },
    body: `<div class="wrap page-h"><h1>استخدم النصوص</h1><p class="lede">ضعها في موقعك أو تطبيقك أو بحثك، بلا مقابل ولا تسجيل.</p></div>
<section class="wrap us">${takeBox(T, "html")}${siteView()}</section>
${sec("من أين هذا القول؟", `<form class="ver" data-try action="/use"><div class="sf"><input name="q" autocomplete="off" aria-label="البيت أو الحديث أو الآية" value="${esc(ask)}"><button class="sf-g" aria-label="ابحث">${I.find}</button></div><div class="chips">${TRIES.map((t) => `<a class="chip" href="/use?q=${encodeURIComponent(t)}" data-tryit>${t}</a>`).join("")}</div><output aria-live="polite">${ask.split(/\s+/).length > 2 ? await found(c, ask).catch(() => "") : ""}</output></form>`, { say: "اكتب بيتاً أو حديثاً أو آية، ونخبرك من أين هو.", id: "verify" })}
<div class="wrap sec w-g"><section id="api"><h2>للمبرمجين</h2><ul class="api">${API.map(([p, t]) => `<li><code dir="ltr">${p}</code><span>${t}</span><button type="button" class="ib" data-copy="${esc(HOST + p)}" aria-label="انسخ عنوان: ${t}">${I.copy}</button></li>`).join("")}</ul></section><section id="data"><h2>البيانات كلها</h2><ul class="api dat">${DATA.map(([t, w, h]) => `<li>${link(h, t)}<span>${w}</span></li>`).join("")}</ul></section></div>
<div class="wrap sec w-g" id="apps"><section><h2>المدقق الإملائي</h2><p class="lede">كلمات يكثر الخطأ فيها، في قاموس يعمل داخل برامج الكتابة.</p><ul class="spl">${SPELL.map((x) => `<li><s>${x[0]}</s>${I.go}<b>${x[1]}</b></li>`).join("")}</ul>${more(GH + "/tree/main/data/spell", "القاموس كاملاً")}</section><section><h2>العربية في البرامج المفتوحة</h2><p class="lede">أخطاء في برامج يستخدمها الملايين، ينتظر إصلاحها متطوّعاً.</p><ul class="api">${OSS.map((x) => `<li>${link(x[2], x[0])}<span dir="ltr">${x[1]}</span></li>`).join("")}</ul></section></div>
${sec("عندك برنامج يضع التشكيل؟", "", { say: "نقيس البرامج المفتوحة كل أسبوع على أشطر لم ترها، ونرتبها بالأقل خطأً.", go: more("/use/vowels", "الترتيب، وكيف تُدخل برنامجك"), id: "vowels" })}
${sec("بشرط واحد: اذكر المصدر", lic(), { say: "صاحب النص، ثم ضاد. وكل صفحة قراءة فيها زر ينسخ المصدر جاهزاً." })}`,
  };
}

/* ---------- the programs that vowel Arabic, measured on lines they had not seen ---------- */
const MIN = 50, pct = (x) => (x == null ? "" : num((x * 100).toFixed(1)).replace(".", "٫") + "٪");
const scores = { at: 0, d: null };
async function measured(env) { // written weekly to the repository by the program that runs them
  if (scores.d && Date.now() - scores.at < 3600e3) return scores.d;
  try { const r = await (env.OUT ?? fetch)("https://raw.githubusercontent.com/tahaalrowaily/dhad/main/data/programs/scores.json", { headers: { "user-agent": "dhad-site" }, signal: AbortSignal.timeout(4000) }); if (r.ok) { scores.d = await r.json(); scores.at = Date.now(); } } catch { /* the list is shown without its numbers */ }
  return scores.d ?? { programs: [] };
}
const PRACTICE = "node tools/vowel-programs.ts practice --out practice\npython3 vowel.py < practice/input.txt > out.txt\nnode tools/vowel-programs.ts check practice/reference.txt out.txt";
const REGISTER = `curl -X POST ${HOST}/api/programs \\\n  -H "Authorization: Bearer $GITHUB_TOKEN" -H "content-type: application/json" \\\n  -d '{"name":"my vowels","repo":"you/vowels","commit":"<40 letters>","dir":"","run":"python3 vowel.py","image":"python"}'`;
const cmd = (s) => `<div class="cmd"><pre dir="ltr" tabindex="0"><code>${esc(s)}</code></pre>${copyBtn(s, "انسخ")}</div>`;
export async function vowels({ env }) {
  const [s, reg] = await Promise.all([measured(env), maybe(env, "/api/programs")]), by = new Map((s.programs ?? []).map((p) => [p.id, p])), L = (reg?.programs ?? []).map((p) => ({ ...p, ...by.get(p.id) })), on = (p) => p.hidden && p.hidden_lines >= MIN, ranked = L.filter(on).sort((a, b) => a.hidden.der - b.hidden.der), rest = L.filter((p) => !on(p));
  const line = (p, i) => `<li${i < 0 ? ' class="off"' : ""}><i>${i < 0 ? "" : num(i + 1)}</i><div><b>${esc(p.name.replace(/\s*\(baseline\)/, ""))}</b><span>${link(`https://github.com/${p.repo}/tree/${p.commit}${p.dir ? "/" + p.dir : ""}`, `<bdi dir="ltr">${esc(p.repo)}</bdi>`)}</span></div><div class="vp-n">${i < 0 ? `<span>${p.error ? "تعذّر تشغيله" : p.scored_at ? "يدخل الترتيب بعد خمسين شطراً" : "لم يُقَس بعد"}</span>` : `<b>${pct(p.hidden.der)}</b><u style="--w:${p.hidden.der.toFixed(3)}"></u><span>من الحروف أخطأ في حركتها، على ${count(p.hidden_lines, "شطر", "شطرين", "أشطر", "شطراً")}</span>`}</div></li>`;
  return {
    view: "use", path: "/use/vowels", title: "برامج التشكيل، أيها أقل خطأً؟", og: "website", ttl: 3600, trail: [["ضاد", "/"], ["استخدم", "/use"], ["برامج التشكيل"]], desc: "برامج مفتوحة تضع الحركات على الشعر العربي، نقيسها كل أسبوع على أشطر لم ترها، ونرتبها بالأقل خطأً. وكيف تُدخل برنامجك.",
    body: `<div class="wrap page-h">${crumbs([["استخدم النصوص", "/use"], ["برامج التشكيل"]])}<h1>برامج التشكيل</h1><p class="lede">برامج مفتوحة تضع الحركات على الشعر. نقيسها كل أسبوع على أشطر لم ترها، والأقل خطأً أولاً.</p></div>
<section class="wrap">${L.length ? `<ol class="vp">${ranked.map(line).join("")}${rest.map((p) => line(p, -1)).join("")}</ol>` : `<p class="ver-0">${dot(0)}لا برامج مسجّلة الآن.</p>`}${s.updated ? `<p class="ver-0">آخر قياس: ${day(s.updated)}</p>` : ""}</section>
<div class="wrap ag sec"><section id="enter"><h2>كيف تُدخل برنامجك</h2><ol class="stp">${[["اكتبه", "يقرأ من الإدخال القياسي شطراً في كل سطر، ويكتب الأسطر نفسها مشكولة بالترتيب نفسه. لا يغيّر حرفاً ولا يحذف سطراً.", ""], ["ضعه في مستودع عام على GitHub", "يعمل بلغة python أو node، ومكتباته في <bdi dir=\"ltr\">requirements.txt</bdi> أو <bdi dir=\"ltr\">package.json</bdi> بالأسماء والإصدارات.", ""], ["جرّبه على أبيات التدريب", "", PRACTICE], ["سجّله", "بمعرّف الإيداع الكامل، لا باسم فرع.", REGISTER]].map(([t, p, x]) => `<li><div><h3>${t}</h3>${p ? `<p>${p}</p>` : ""}${x ? cmd(x) : ""}</div></li>`).join("")}</ol></section>
<section><h2>كيف نقيس</h2><ul class="rul"><li><h3>ما لم يره</h3><p>الأشطر التي قُبل تشكيلها بعد تسجيله، وما شكّله صاحبه بنفسه لا يُحسب له.</p></li><li><h3>بلا شبكة</h3><p>يعمل معزولاً عن الإنترنت، وله ٣٠ دقيقة و٨ غيغابايت من الذاكرة.</p></li><li><h3>كل حرف</h3><p>نسبة الحروف التي خالفت حركتها المرجع. والشطر الذي تغيّر فيه حرف يُحسب كله خطأ.</p></li></ul>${more(GH + "/tree/main/data/programs", "النتائج كاملة على GitHub")}</section></div>`,
  };
}
