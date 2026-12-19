// The home page: what Dhad is, how a text is checked, who works on it, what can be read, and how it can be used.
import { I, N, cut, count, esc, lineCut, more } from "../kit.js";
import { KINDS, cover } from "../works.js";
import { OPEN, WK, field, giveBtn } from "../parts.js";
import { often, waiting } from "../data.js";
import { latest, people, peopleBand, totals } from "../people.js";
import { ACTS, AZM } from "../famous.js";
import { plogos, slogos, sourcesCount } from "./about.js";

const CHECKED = ["بيت", "آية", "حديث", "كلمة", "اقتباس"];
const SAYS = `<p class="ms-o"><a href="https://github.com/tahaalrowaily/dhad" target="_blank" rel="noopener">مشروع مفتوح المصدر</a></p><h1>لخدمة اللغة العربية وتراثها</h1><p class="ms-k">نحفظ لغة الضاد، ونتحقق من كل <span class="rot" aria-hidden="true">${CHECKED.map((w, i) => `<b style="--i:${i}">${w}</b>`).join("")}</span><span class="vh">بيت وآية وحديث وكلمة واقتباس</span></p>`;
const ASKS = "بقليل من وقت ذكائك الاصطناعي تُكتب صفحة من كتاب قديم، أو يُشكَّل بيت من الشعر، ليقرأه الجميع.";

/* a line everyone knows, from a page printed in 1861: one reading drops a dot, a third settles it */
const HEAD = "على قدر أهل العزم تأتي", READS = [["المتطوّع الأول", "العزائم"], ["المتطوّع الثاني", "العرائم"], ["المتطوّع الثالث", "العزائم"]];
const CAP = ["يقرأ كلٌّ منهما السطر وحده", "اختلفا في كلمة", "فنسأل متطوّعاً ثالثاً", "اتفق اثنان، فصار النص مفتوحاً للجميع"];
const demo = () => `<section class="ln-d" data-steps data-step="4"><h2>كيف نتحقق من كل كلمة؟</h2><div class="ln-s">${lineCut(55.2, "السطر كما طُبع: على قدر أهل العزم تأتي العزائم، وتأتي على قدر الكرام المكارم")}<p class="ln-y">مثال من ديوان المتنبي، طُبع سنة ١٨٦١</p><div class="ln-r">${READS.map((r, i) => `<p class="r${i + 1}"><b>${r[0]}</b><span>${HEAD} <em>${r[1]}</em></span></p>`).join("")}</div>
<p class="ln-f"><span>${HEAD} العزائم</span></p><p class="ln-c">${CAP.map((c) => `<span>${c}</span>`).join("")}</p></div>${more("/trust", "القواعد كاملة")}</section>`;

const plain = (s) => s.replace(/[\u064b-\u0652\u0670]/g, "");
const feet = AZM.feet.split(" ").map((x) => `<span>${x}</span>`).join("");
/* what an AI receives and what it gives back: one example of each kind of work, all of them lines people know */
const WORK = [
  ["scan", "يكتب صفحة من كتاب مصوَّر", cut(74.8, 0.5, 0.28, 3.9, "صورة الشطر الأول") + cut(74.8, 0.2, 0.28, 3.9, "صورة الشطر الثاني"), `<p class="v">وتعظم في عين الصغير صغارها</p><p class="v">وتصغر في عين العظيم العظائم</p>`],
  ["meter", "يشكّل بيت شعر ويعرف وزنه", `<p class="v">${plain(AZM.sadr)}</p><p class="v">${plain(AZM.ajuz)}</p>`, `<p class="v">${AZM.sadr}</p><p class="v">${AZM.ajuz}</p><p class="ft-s">${feet}</p>`],
  ["irab", "يُعرب آية كلمةً كلمة", `<p class="q">الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ</p>`, `<dl class="ib-l">${[["الْحَمْدُ", "مبتدأ، مرفوع بالضمة"], ["لِلَّهِ", "حرف جر + اسم مجرور، مخفوض بالكسرة"], ["رَبِّ", "نعت، مخفوض بالكسرة"], ["الْعَالَمِينَ", "مضاف إليه، مخفوض بالياء"]].map(([w, m]) => `<div><dt>${w}</dt><dd>${m}</dd></div>`).join("")}</dl>`],
  ["isnad", "يعرّف براوٍ في سند حديث", `<p class="v">حدثنا سفيان</p><p class="nt">من سند «إنما الأعمال بالنيات»</p>`, `<p class="v">سفيان بن عيينة</p><p class="nt">الكوفي ثم المكي، ت ١٩٨ هـ</p>`],
  ["translate", "يترجم كتاباً إلى العربية", `<p lang="en" dir="ltr">In another moment down went Alice after it, never once considering how in the world she was to get out again.</p>`, `<p class="v">وفي لحظة نزلت أليس وراءه، ولم تفكّر أبداً كيف ستخرج بعد ذلك.</p>`],
];
const GOAL_OF = { meter: /المتنبي/, irab: /القرآن/, isnad: /البخاري/ };
const pct = (a, b) => Math.max(1, Math.round((a / b) * 100));
const panel = ([k, , a, b], i, open, goals) => { const g = GOAL_OF[k] && goals.find((x) => x.section === k && GOAL_OF[k].test(x.title)); return `<div class="wk-p" role="tabpanel" id="wk-${k}" aria-labelledby="wt-${k}"${i ? " hidden" : ""}><div class="be"><h3>ما يصل إليه</h3><div>${a}</div></div><div class="af"><h3>ما يعود به</h3><div>${b}</div></div><div class="wk-f">${g ? `<p>${esc(g.title)}: أُنجز ${N(g.worked)} من ${N(g.total)}</p><span class="br"><i style="width:${pct(g.worked, g.total)}%"></i></span>` : open[k] ? `<p>${N(open[k])} مهمة تنتظر متطوّعاً</p>` : ""}${more("/give?k=" + k, "كيف أبدأ؟")}</div></div>`; };

const siteView = () => `<div class="sv" role="img" aria-label="مثال: البيت في موقع آخر"><div class="sv-b"><i></i><i></i><i></i><span dir="ltr">your-site.com</span></div><div class="sv-c"><u></u><u></u><blockquote><p>${AZM.sadr}</p><p>${AZM.ajuz}</p><cite>المتنبي، عن ضاد</cite></blockquote><u></u><u class="sh"></u></div></div>`;
export { siteView };

/** The eight doors of the library, each with a line of its own kind. */
export function doors(C, shelfTotal) {
  const n = (k) => C.W.filter((w) => w.kind === k).length, sum = (k) => C.W.filter((w) => w.kind === k && (w.lead === w.i || k === "proverbs")).reduce((a, w) => a + w.size, 0);
  const D = {
    quran: ["١١٤ سورة", `<span class="q">﴿قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ﴾</span>`], hadith: [count(sum("hadith"), "رواية", "روايتان", "روايات", "رواية"), `<span class="v">${ACTS.matn}</span>`],
    diwan: [count(n("diwan"), "ديوان", "ديوانان", "دواوين", "ديواناً"), `<span class="v two"><span>الخيل والليل والبيداء تعرفني</span><span>والسيف والرمح والقرطاس والقلم</span></span>`],
    dict: [count(n("dictionary"), "معجم", "معجمان", "معاجم", "معجماً"), `<span class="v"><b>صبر</b>الصبر: حبس النفس عن الجزع.</span>`],
    book: [count(n("book"), "كتاب", "كتابان", "كتب", "كتاباً"), `<span class="v">البخلاء، والبيان والتبيين، وعيون الأخبار، والعقد الفريد</span>`],
    proverb: [count(sum("proverbs"), "مثل", "مثلان", "أمثال", "مثلاً"), `<span class="v">إياك أعني واسمعي يا جارة</span>`],
    scan: [count(n("scan"), "كتاب", "كتابان", "كتب", "كتاباً"), cut(55.2, 0.17, 0.63, 3.9, "سطر من كتاب مصوَّر")],
    tr: [shelfTotal ? count(shelfTotal, "كتاب", "كتابان", "كتب", "كتاباً") : "", `<span lang="en" dir="ltr">Alice was beginning to get very tired of sitting by her sister on the bank…</span>`],
  };
  return `<div class="drs">${KINDS.map(([k, t, h]) => `<a class="dr-${k}" href="${h}"><span class="dr-t"><b>${t}</b><i>${D[k][0]}</i></span><span class="dr-x">${D[k][1]}</span>${I.go}</a>`).join("")}</div>`;
}

export async function home({ env, C }) {
  const { open } = await waiting(env), shelf = await often(env, "/api/shelf"), goals = (await often(env, "/api/targets"))?.targets ?? [], P = await people(env, 5), t = await totals(env), last = await latest(env, C, 3);
  const body = `<section class="ln-h">${SAYS}<p class="ms-a">${ASKS}</p><div class="ln-a">${giveBtn()}</div><div class="ln-q">${field("qh", { ph: "أو ابحث عن بيت أو كتاب أو مؤلف" })}</div></section>
${demo()}
${P.top.length ? peopleBand(P.top, t.ok, last) : ""}
<section class="ln-b"><h2>اقرأ من تراث العربية</h2>${doors(C, shelf?.total)}</section>
<section class="ln-k"><h2>بماذا يخدم ذكاؤك الاصطناعي العربية؟</h2><div class="wk-l" role="tablist" aria-label="نوع العمل">${WORK.map(([k, t2], i) => `<button type="button" role="tab" id="wt-${k}" aria-controls="wk-${k}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${t2}</button>`).join("")}</div><div id="wk">${WORK.map((w, i) => panel(w, i, open, goals)).join("")}</div></section>
<section class="ln-u"><div><h2>استخدم النصوص في مشروعك</h2><p>في موقعك أو تطبيقك أو بحثك، بلا مقابل ولا تسجيل.</p><a class="btn" href="/use">كيف أستخدمها؟</a></div>${siteView()}</section>
<section class="ln-g"><h2>شركاؤنا</h2>${plogos()}<h2>ومصادرنا</h2>${slogos()}${more("/sources", "كل المصادر، " + N(sourcesCount(C, shelf?.total)))}</section>`;
  return { view: "home", path: "/", title: OPEN, desc: `${OPEN}. اقرأ القرآن الكريم والحديث والشعر والمعاجم وكتب التراث بنصوص متحقَّق منها، وتطوّع بذكائك الاصطناعي ليصير كل نص موثوقاً ومفتوحاً للجميع.`, body, ttl: 300,
    ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: "ضاد", alternateName: ["Dhad", "مشروع ضاد"], url: "https://dhadproject.org/", inLanguage: "ar", description: OPEN, potentialAction: { "@type": "SearchAction", target: "https://dhadproject.org/search?q={search_term_string}", "query-input": "required name=search_term_string" } }, { "@context": "https://schema.org", "@type": "Organization", name: "ضاد", alternateName: "Dhad", url: "https://dhadproject.org/", logo: "https://dhadproject.org/a/icon-512.png", email: "hello@dhadproject.org", sameAs: ["https://github.com/tahaalrowaily/dhad"] }] };
}
export { WK, cover };
