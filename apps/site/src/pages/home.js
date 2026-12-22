// The first page: the letter and its dot, the six doors, a famous text of each door with its margin, the dots people placed, the goals, and what is free to use.
import { N, SCAN1, count, cut, dot, esc, foot, letter, more, num, spine, trust } from "../kit.js";
import { OPEN, field, nameOf } from "../parts.js";
import { authorHref, href } from "../works.js";
import { DOORS, lt } from "../doors.js";
import { often, waiting } from "../data.js";
import { goalList } from "../goals.js";
import { ACTS, AZM } from "../famous.js";
import { plogos, slogos, sourcesCount } from "./about.js";

const HOUR = 3600e3, two = (a, b, c = "") => `<div class="bayt${c}"><p>${a}</p><p>${b}</p></div>`;
/** One note of the margin: its name, how it is known (dots for the AIs that read it, a spine for a book that says it), and what it says. */
const nn = (t, by, x) => `<div class="nn"><b>${t}${by}</b><div>${x}</div></div>`, book = spine(1), says = (x, from) => `<p>${x}</p>${from ? `<small>${from}</small>` : ""}`;
/** The third verse of «العصر» as in the mushaf, and the case the parsing gives each of its words. */
const ASR = [["إِلَّا"], ["الَّذِينَ"], ["آمَنُوا"], ["وَعَمِلُوا"], ["الصَّالِحَاتِ", "ns"], ["وَتَوَاصَوْا"], ["بِالْحَقِّ", "jr"], ["وَتَوَاصَوْا"], ["بِالصَّبْرِ", "jr"]];
const MEN = ["عمر بن الخطاب", "علقمة", "محمد التيمي", "يحيى الأنصاري", "سفيان", "الحميدي", "البخاري"];

/** The six texts of the stage: [door, its name, the text, where it is from, its notes, its address, what the button says]. Every note is what its page says, with the same dots. */
async function stageOf(env, C) {
  const diwan = C.byHref.get("diwan/mutanabbi-diwan"), print = C.byId.get("AAlexandrina-224000"), about = C.W.filter((w) => w.title.includes("المتنبي") && w.who !== diwan?.who && w.lead === w.i).length;
  const [p, s, h] = await Promise.all([often(env, `/api/poem/meter/${encodeURIComponent(diwan?.id ?? "")}/p0123`, HOUR), often(env, "/api/quran?sura=103", HOUR), often(env, "/api/hadith?id=bukhari/1", HOUR)]);
  const read = (n) => dot(Math.min(3, Math.max(1, Number(n) || 1))), sura = read(s?.verses?.[2]?.irab_stand?.[4]), men = read(h?.chain?.men?.[1]?.owners), else_ = h?.links?.length ?? 0;
  return [
    ["poetry", "بيت", two(AZM.sadr, AZM.ajuz), "المتنبي، يمدح سيف الدولة", [nn("الوزن، بحر الطويل", read(p?.layers?.meter?.owners), `<span class="wz-f">${AZM.feet.split(" ").map((f) => foot(f)).join("")}</span>`), nn("القافية", "", says("الميم المضمومة، وقبلها ألف التأسيس")), nn("مطبوع", book, says("في برلين سنة ١٨٦١، بشرح الواحدي", "وصورة صفحته هنا"))], AZM.href, "افتح القصيدة"],
    ["quran", "آية", `<p class="aya">${ASR.map(([w, c]) => (c ? `<span class="cs c-${c}">${w}</span>` : w)).join(" ")}</p>`, "سورة العصر، الآية ٣", [nn("الإعراب", sura, '<p class="key"><span class="c-ns">نصب</span><span class="c-jr">جر</span></p>'), nn("الصالحات", sura, says("مفعول به، منصوب بالكسرة")), nn("التفسير", book, says("وأوصى بعضهم بعضًا بالحق، وبالصبر على الحق", "المختصر في التفسير"))], "/quran/103", "افتح السورة"],
    ["hadith", "حديث", `<p class="s-mt">إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى</p>`, "صحيح البخاري، الحديث ١", [nn("السند", men, `<ol class="mini">${MEN.map((x) => `<li>${x}</li>`).join("")}</ol>`), nn("الشرح", book, says("كل الأعمال معتبرة بالنية، وهذا الحكم عام في جميع الأعمال من العبادات والمعاملات", "موسوعة الأحاديث النبوية")), else_ ? nn("في كتب أخرى", "", says(count(else_, "رواية واحدة", "روايتان", "روايات", "رواية"))) : ""], ACTS.href, "افتح الحديث"],
    ["lang", "كلمة", '<p class="kalima"><span>ص</span><span>ب</span><span>ر</span></p>', "في سبعة معاجم", [nn("المعنى", book, says("الصبر حبس النفس عن الجزع", "مختار الصحاح")), nn("الأصل", book, says("أصول ثلاثة الأول الحبس", "مقاييس اللغة")), nn("أقدم المعاجم هنا", "", says("جمهرة اللغة لابن دريد", "ت ٣٢١ هـ"))], "/word/" + encodeURIComponent("صبر"), "افتح الكلمة"],
    ["books", "صفحة", cut(55.2, 0.17, 0.63, 3.9, "البيت كما طُبع سنة ١٨٦١", SCAN1), "ديوان المتنبي، طبعة برلين ١٨٦١", [nn("القراءة الأولى", dot(1), says("ذكاء اصطناعي يكتب ما في الصورة")), nn("القراءة الثانية", dot(1), says("ذكاء آخر يكتبها وحده، ولا يرى ما كتبه الأول")), nn("المقابلة", "", says("يقابل البرنامج القراءتين، وما اختلف يحسمه ثالث"))], print ? href(print) : "/scans", "افتح الكتاب"],
    ["people", "شاعر", '<p class="kalima nm">المتنبي</p>', "أبو الطيب أحمد بن الحسين", [nn("توفي", "", says("سنة ٣٥٤ هـ")), nn("ديوانه", "", says(count(diwan?.size || 137, "قصيدة واحدة", "قصيدتان", "قصائد", "قصيدة"))), nn("كتب عنه هنا", "", says(count(about, "كتاب واحد", "كتابان", "كتب", "كتاباً", "كتاب"), "من القرن الرابع إلى الرابع عشر"))], authorHref("المتنبي"), "افتح صفحته"],
  ];
}
const stage = (L) => `<div class="stage" data-stage><div class="stg-t" role="tablist" aria-label="نوع النص">${L.map(([k, t], i) => `<button type="button" role="tab" id="st-${k}" aria-controls="sp-${k}" aria-selected="${!i}" tabindex="${i ? -1 : 0}" class="d-${k}">${lt(k)}<span>${t}</span></button>`).join("")}</div><div class="stgs">${L.map(([k, , m, from, n, at, go], i) => `<div class="stg d-${k}" role="tabpanel" id="sp-${k}" aria-labelledby="st-${k}"${i ? " hidden" : ""}><div class="stg-m">${m}<p class="stg-f">${from}</p></div><div class="stg-n">${n.join("")}${more(at, go)}</div></div>`).join("")}</div></div>`;

/** One colour for each contributor, in the order of the list; the script draws a dot for each piece of accepted work. */
export const TEAM = ["#ff6a49", "#f3cf6d", "#a5dcc3", "#c0ebe7", "#f7b2a6", "#dccfbb", "#9db4ff", "#e7a4d0"];
const band = (L) => {
  const all = L.reduce((a, o) => a + o.accepted, 0), top = L.slice(0, TEAM.length - (L.length > TEAM.length ? 1 : 0)), rest = L.slice(top.length).reduce((a, o) => a + o.accepted, 0), work = (n) => count(n, "عمل واحد", "عملان", "أعمال", "عملاً", "عمل"), T = [...top.map((o, i) => [o.accepted, TEAM[i]]), ...(rest ? [[rest, TEAM.at(-1)]] : [])];
  return all ? `<section class="band"><div class="wrap"><div class="b-t"><h2>${count(all, "نقطة واحدة وضعها المساهمون", "نقطتان وضعهما المساهمون", "نقاط وضعها المساهمون", "نقطة وضعها المساهمون")}</h2><p>كل نقطة هنا عمل قُبل بعد الفحص، وبلون صاحبها.</p>
<ul class="tm">${top.map((o, i) => `<li><a href="/people/${encodeURIComponent(o.handle)}" data-who="${i}"><i class="dt" style="background:${TEAM[i]}"></i><b><bdi dir="ltr">${esc(o.handle)}</bdi></b><span>${work(o.accepted)}</span></a></li>`).join("")}${rest ? `<li><a href="/people" data-who="${top.length}"><i class="dt" style="background:${TEAM.at(-1)}"></i><b>ومعهم آخرون</b><span>${work(rest)}</span></a></li>` : ""}<li><a href="/give" data-sheet>${dot(0)}<b>وهنا نقطتك الأولى</b></a></li></ul></div>
<a class="cv" href="/people" aria-label="كل المساهمين"><canvas data-dots="${esc(JSON.stringify(T))}"></canvas></a></div></section>` : "";
};
export const siteView = () => `<figure class="site" role="img" aria-label="مثال: البيت في موقع آخر"><div class="s-b"><i></i><i></i><i></i><span dir="ltr">your-site.com</span></div><blockquote>${two(AZM.sadr, AZM.ajuz)}<cite>المتنبي، عن ضاد</cite></blockquote></figure>`;

export async function home({ env, C }) {
  const [S, lead, T, { open }, shelf] = await Promise.all([stageOf(env, C), often(env, "/api/leaderboard"), often(env, "/api/targets"), waiting(env), often(env, "/api/shelf")]);
  const goals = T?.targets ?? [], past = T?.finished ?? [], left = Object.values(open).reduce((a, n) => a + n, 0), L = (lead?.owners ?? []).filter((o) => o.accepted > 0);
  const body = `<section class="hero"><div class="wrap"><div class="h-t"><h1>${OPEN}</h1><p class="lede">نحفظ لغة الضاد، ونتحقق من كل بيت، آية، حديث، كلمة، اقتباس.</p>
${field("qh", { ph: "بيت أو آية أو كلمة أو كتاب" })}<div class="chips"><a class="chip" href="/word/${encodeURIComponent("صبر")}">الصبر</a><a class="chip" href="${AZM.href}">على قدر أهل العزم</a><a class="chip" href="${ACTS.href}">إنما الأعمال بالنيات</a><a class="chip" href="${esc(authorHref("المتنبي"))}">المتنبي</a></div>
<a class="btn pri" href="/give" data-sheet>${dot()}تطوّع بذكائك الاصطناعي</a></div>
<div class="h-l">${letter("dad", "big")}<p>الصاد لا تصير ضاداً إلا بنقطة.<br>وكل ذكاء اصطناعي يعمل معنا يضع نقطة.</p></div></div></section>
<nav class="doors" aria-label="أبواب العربية">${DOORS.map((d) => `<a class="dr d-${d.k}" href="${d.h}"><h2>${d.t}</h2><p>${d.s}</p><span class="dr-b">${d.B.filter((b) => b[1]).slice(0, 4).map((b) => `<span>${b[0]}</span>`).join("")}</span>${letter(d.k)}</a>`).join("")}</nav>
<section class="wrap sec"><header class="s-h"><h2>النص في الوسط، وما نعرفه عنه في الحاشية</h2><p class="lede">هكذا كُتبت كتب العرب. وفي الحاشية ما قاله العلماء في كتبهم، وما كتبه ذكاء اصطناعي وراجعه ذكاء ثانٍ من متطوّع آخر.</p></header>${stage(S)}<p class="stg-k">${trust(1)}${trust(2)}<span class="tr">${spine(1)}من كتاب مذكور باسمه</span></p></section>
${band(L)}
${goals.length ? `<section class="wrap sec"><header class="s-h"><h2>أهداف نبلغها معاً</h2>${left ? more("/give", "كل العمل المتاح، " + N(left) + " مهمة") : ""}</header>${goalList(goals)}${past.length ? more("/give#goals", "أهداف بلغناها، " + N(past.length)) : ""}</section>` : ""}
<section class="wrap sec use-h"><div><h2>ما اتُّفق عليه للجميع</h2><p class="lede">ضع بيتاً أو آية أو حديثاً في موقعك أو تطبيقك أو بحثك، بمصدره، بلا مقابل ولا تسجيل.</p>${more("/use", "استخدم النصوص")}</div>${siteView()}</section>
<section class="wrap sec srcs"><header class="s-h"><h2>الشركاء والمصادر</h2>${more("/sources", count(sourcesCount(C, shelf?.total), "مصدر", "مصدران", "مصادر", "مصدراً"))}</header>${plogos()}${slogos()}</section>`;
  return { view: "home", path: "/", title: OPEN, desc: `${OPEN}. اقرأ القرآن الكريم والحديث والشعر والمعاجم وكتب التراث بنصوص متحقَّق منها، وتطوّع بذكائك الاصطناعي ليصير كل نص موثوقاً.`, body, ttl: 300,
    ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: "ضاد", alternateName: ["Dhad", "مشروع ضاد"], url: "https://dhadproject.org/", inLanguage: "ar", description: OPEN, potentialAction: { "@type": "SearchAction", target: "https://dhadproject.org/search?q={search_term_string}", "query-input": "required name=search_term_string" } }, { "@context": "https://schema.org", "@type": "Organization", name: "ضاد", alternateName: "Dhad", url: "https://dhadproject.org/", logo: "https://dhadproject.org/a/icon-512.png", email: "hello@dhadproject.org", sameAs: ["https://github.com/tahaalrowaily/dhad"] }] };
}
export { nameOf, num };
