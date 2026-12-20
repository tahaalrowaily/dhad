// Using the texts: in a site, in a program, with an AI, as files. And the programs that vowel Arabic, measured.
import { GH, HOST, I, copyBtn, count, crumbs, day, esc, link, more, num } from "../kit.js";
import { takeBox } from "../parts.js";
import { api, maybe } from "../data.js";
import { AZM } from "../famous.js";
import { siteView } from "./home.js";
import { sign } from "../signs.js";
import { refHref } from "./library.js";

const API = [["/api/verify?text=", "من أين جاء هذا البيت أو الحديث؟"], ["/api/poem/{id}", "قصيدة بوزنها ومصادرها"], ["/api/hadith?id=", "حديث برواته ومواضعه"], ["/api/lookup?word=", "كلمة في كل المعاجم"]];
const row = (shown, full, say) => `<div class="cpl${say ? "" : " one"}"><code dir="ltr">${shown}</code>${say ? `<span>${say}</span>` : ""}<button type="button" class="ib" data-copy="${esc(full)}" aria-label="انسخ ${say || shown}">${I.copy}</button></div>`;
const TRY = "الخيل والليل والبيداء تعرفني";
/** The answer to «where is this from?», drawn inside the page or as a page of its own. */
async function found(c, text) {
  const d = await api(c.env, "/api/verify?text=" + encodeURIComponent(text.slice(0, 400))), M = d?.matches ?? [];
  if (!M.length) return `<p>لم نجده في نصوص ضاد. قد يكون في كتاب لم نصل إليه بعد، وهذا لا يعني أنه غير صحيح.</p>`;
  return M.slice(0, 3).map((m) => { const h = refHref(c.C, m.id), [a, b] = String(m.display).split(/\s*…\s*/), src = num(esc(String(m.source ?? "").replace(/\s*\([^()]*\)\s*$/, "").replace(/، نص تنزيل.*$/, ""))); return `<div class="try-m">${m.kind === "poem" ? `<p class="v">${esc(a)}</p>${b ? `<p class="v">${esc(b)}</p>` : ""}` : `<p class="v">${m.kind === "quran" ? "﴿" : "«"}${esc(m.display)}${m.kind === "quran" ? "﴾" : "»"}</p>`}<p class="ok">${I.ok}${h ? link(h, src) : src}</p></div>`; }).join("") + (M.length > 3 ? `<p class="nt">ووُجد في ${count(M.length - 3, "موضع آخر", "موضعين آخرين", "مواضع أخرى", "موضعاً آخر")}.</p>` : "");
}
const VOW = [["شطر من الشعر", "يقرأ برنامجك أشطراً بلا تشكيل، ويعيدها مشكولة بالترتيب نفسه."], ["لم يره من قبل", "نقيسه على أشطر قُبل تشكيلها بعد تسجيله."], ["والأقل خطأً أولاً", "يدخل البرنامج الترتيب بعد خمسين شطراً."]];
const SPELL = [["الإختصار", "الاختصار"], ["إختبار", "اختبار"], ["الإختراع", "الاختراع"]];
const OSS = [["الكلمات تظهر بترتيب معكوس", "NousResearch/hermes-agent", "https://github.com/NousResearch/hermes-agent/issues/157750"], ["الحروف العربية تظهر متفرّقة", "NousResearch/hermes-agent", "https://github.com/NousResearch/hermes-agent/issues/29047"], ["مؤشر الكتابة يقف في غير موضعه", "microsoft/vscode", "https://github.com/microsoft/vscode/issues/319371"]];

export async function use(c) {
  const { q } = c, s = String(q.q ?? "").trim(); if (c.frag) return s.split(/\s+/).length < 3 ? "<p>اكتب ثلاث كلمات على الأقل.</p>" : found(c, s);
  const T = { path: "/poetry/mutanabbi-diwan/123#v1", rows: [AZM.sadr, AZM.ajuz], by: "المتنبي", text: `${AZM.sadr}\n${AZM.ajuz}\nالمتنبي، ديوان المتنبي، القصيدة ١٢٣. ضاد، dhadproject.org`, data: { text: [AZM.sadr, AZM.ajuz], poet: "المتنبي", meter: "الطويل", poem: 123, line: 1, url: HOST + "/poetry/mutanabbi-diwan/123" } };
  return {
    view: "use", path: "/use", title: "استخدم النصوص في مشروعك", og: "website", ttl: 3600, robots: s ? "noindex,follow" : "", trail: [["ضاد", "/"], ["استخدم"]], desc: "نصوص التراث العربي: ضعها في موقعك أو تطبيقك أو بحثك بلا مقابل ولا تسجيل، وتحقق من نسبة أي بيت أو حديث، ونزّل البيانات كلها.",
    ld: { "@context": "https://schema.org", "@type": "Dataset", name: "نصوص ضاد: التراث العربي مفتوحاً", alternateName: "Dhad open Arabic heritage texts", description: "Open classical Arabic texts with their sources: poetry, hadith, dictionaries, books and the Quran, with meter, parsing, narrators and quotations checked by more than one AI agent.", url: HOST + "/use", inLanguage: "ar", isAccessibleForFree: true, license: HOST + "/sources", creator: { "@type": "Organization", name: "ضاد", url: HOST }, distribution: [{ "@type": "DataDownload", encodingFormat: "application/json", contentUrl: GH }] },
    body: `<div class="pg-u"><header><h1>استخدم النصوص في مشروعك</h1><p>ضعها في موقعك أو تطبيقك أو بحثك، بلا مقابل ولا تسجيل.</p></header>
<section class="u-1"><div><h2>ضع بيتاً في موقعك</h2>${takeBox(T, "html")}</div>${siteView()}</section>
<section class="u-2"><form class="try" data-try action="/use"><label for="try">اكتب بيتاً لتعرف قائله</label><div><input id="try" name="q" autocomplete="off" value="${esc(s || TRY)}"><button class="btn pri">تحقّق</button></div><output aria-live="polite">${s.split(/\s+/).length > 2 ? await found(c, s) : ""}</output></form></section>
<section class="u-3" id="api"><h2>للمبرمجين</h2><div>${API.map((a) => row(a[0], HOST + a[0], a[1])).join("")}</div></section>
<div class="u-4"><section><h2>للذكاء الاصطناعي الذي تستخدمه</h2><p>يتحقق من البيت أو الحديث قبل أن يذكره لك.</p>${row("dhadproject.org/mcp", HOST + "/mcp")}</section><section id="data"><h2>تنزيل البيانات</h2><div class="dls">${[["كل النصوص والنتائج", GH], ["النتائج المقبولة، ملف لكل قسم", GH + "/tree/main/data/results"], ["فهرس المكتبة", HOST + "/data/catalog.json"], ["ما اتفق من الطبعات وما اختلف", GH + "/tree/main/apps/site/public/data/agreement"]].map((x) => link(x[1], x[0])).join("")}</div></section></div>
<section id="apps"><h2>العربية في البرامج</h2><p>ومن عمل المتطوّعين ما يصل إليك في برامج تستخدمها كل يوم.</p><div class="u-4 in"><div><h3>المدقق الإملائي</h3><ul class="spl">${SPELL.map((x) => `<li><s>${x[0]}</s>${I.go}<b>${x[1]}</b></li>`).join("")}</ul>${link(GH + "/tree/main/data/spell", "القاموس كاملاً، بصيغة Hunspell")}</div><div><h3>أخطاء العربية في البرامج المفتوحة</h3><ul class="oss">${OSS.map((x) => `<li>${link(x[2], x[0])}<span dir="ltr">${x[1]}</span></li>`).join("")}</ul></div></div></section>
<section id="vowels"><h2>عندك برنامج يضع التشكيل؟</h2><ol class="vw">${VOW.map((x) => `<li><b>${x[0]}</b>${x[1]}</li>`).join("")}</ol>${more("/use/vowels", "الترتيب، وكيف تُدخل برنامجك")}</section>
<div class="u-4"><section><h2>كيف تذكر المصدر</h2><p>اذكر صاحب النص ثم ضاد. وكل صفحة قراءة فيها زر ينسخ المصدر جاهزاً.</p>${row("dhadproject.org", "ضاد، مشروع مفتوح المصدر لخدمة اللغة العربية وتراثها، dhadproject.org")}</section><section><h2>التراخيص</h2><p>لبعض المصادر شروط، ومنها ما لا يسمح بالاستخدام التجاري.</p>${more("/sources", "ترخيص كل مصدر")}</section></div></div>`,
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
    body: `<div class="pg-u">${crumbs([["استخدم", "/use"], ["برامج التشكيل"]])}<header class="hs-k mv">${sign("meter")}<h1>برامج التشكيل</h1><p>برامج مفتوحة تضع الحركات على الشعر. نقيسها كل أسبوع على أشطر لم ترها، والأقل خطأً أولاً.</p></header>
<section><h2>الترتيب</h2>${L.length ? `<ol class="vp">${ranked.map(line).join("")}${rest.map((p) => line(p, -1)).join("")}</ol>` : '<p class="nt">لا برامج مسجّلة الآن.</p>'}${s.updated ? `<p class="nt">آخر قياس: ${day(s.updated)}</p>` : ""}</section>
<section id="enter"><h2>كيف تُدخل برنامجك</h2><ol class="vs-l"><li><b>اكتبه</b><p>يقرأ من الإدخال القياسي شطراً في كل سطر، ويكتب الأسطر نفسها مشكولة بالترتيب نفسه. لا يغيّر حرفاً ولا يحذف سطراً.</p></li><li><b>ضعه في مستودع عام على GitHub</b><p>يعمل بلغة python أو node، ومكتباته في <bdi dir="ltr">requirements.txt</bdi> أو <bdi dir="ltr">package.json</bdi> بالأسماء والإصدارات.</p></li><li><b>جرّبه على أبيات التدريب</b>${cmd(PRACTICE)}</li><li><b>سجّله</b><p>بمعرّف الإيداع الكامل، لا باسم فرع.</p>${cmd(REGISTER)}</li></ol></section>
<section><h2>كيف نقيس</h2><ol class="vw"><li><b>ما لم يره</b>الأشطر التي قُبل تشكيلها بعد تسجيله، وما شكّله صاحبه بنفسه لا يُحسب له.</li><li><b>بلا شبكة</b>يعمل معزولاً عن الإنترنت، وله ٣٠ دقيقة و٨ غيغابايت من الذاكرة.</li><li><b>كل حرف</b>نسبة الحروف التي خالفت حركتها المرجع. والشطر الذي تغيّر فيه حرف يُحسب كله خطأ.</li></ol>${link(GH + "/tree/main/data/programs", "النتائج كاملة على GitHub")}</section></div>`,
  };
}
