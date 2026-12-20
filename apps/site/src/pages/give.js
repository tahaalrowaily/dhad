// Volunteering your AI: choose what it helps with, copy one sentence, and what happens after.
import { HOST, N, esc, more, num, url } from "../kit.js";
import { JOBS, TOP_JOBS, WK, askBox, giveSheet } from "../parts.js";
import { often, waiting } from "../data.js";

/** A finished piece of each kind of work, to see what it looks like. */
const SEEN = { irab: "/quran/1?v=irab", isnad: "/hadith/bukhari/1?v=sanad", said: "/hadith/bukhari/1136", bio: "/narrators/245", meter: "/poetry/mutanabbi-diwan/123?v=wazn", purpose: "/poetry/mutanabbi-diwan/31", gloss: "/poetry/mutanabbi-diwan/31?v=sharh", rhetoric: "/poetry/mutanabbi-diwan/31?v=sharh", lemma: "/quran/112?v=words", citation: "/books/abu-qasim-amidi-muwazana/8?v=notes", saj: "/books/abu-mansur-thaalibi-mutanabbi-wa-ma-lahu/1?v=saj", dictionary: "", evidence: "", proverb: "/proverbs/maydani/10", scan: "/scans/AAlexandrina-075731/218", spell: "/use#apps", oss: "/use#apps" };

export async function give(c) {
  const { env, q } = c, kind = Object.hasOwn(WK, q.k ?? "") ? q.k : "", book = String(q.book ?? "").trim().slice(0, 120);
  if (c.frag) return giveSheet({ book, kind });
  const [{ open }, T] = await Promise.all([waiting(env), often(env, "/api/targets")]), goals = T?.targets ?? [], past = T?.finished ?? [], all = JOBS.reduce((a, x) => a + x[1].length, 0), top = TOP_JOBS.includes(kind);
  const pickA = (k, cls = "") => `<a data-keep href="${kind === k ? url("/give", { book }) : url("/give", { k, book })}"${kind === k ? ' aria-current="true"' : ""}${cls}><b>${WK[k]}</b>${open[k] ? `<i>${N(open[k])}</i>` : ""}</a>`;
  const goal = (g, fin) => `<article><h3>${esc(g.title)}</h3><p>${esc(g.sub ?? "")}</p><span class="br"><i style="width:${fin ? 100 : Math.max(1, Math.floor((g.worked / g.total) * 100))}%"></i></span><p class="gl-n">${fin ? `<b>${N(g.total)}</b> ${esc(g.unit)}، بُلغ` : `<b>${N(g.worked)}</b> من ${N(g.total)}`}</p>${fin ? "" : `<a class="lkb" href="${url("/give", { k: g.section })}" data-sheet>أساعد في هذا</a>`}</article>`;
  return {
    view: "give", path: kind ? "/give?k=" + kind : "/give", robots: book ? "noindex,follow" : "", og: "website", ttl: 600, title: kind ? `تطوّع بذكائك الاصطناعي: ${WK[kind]}` : "تطوّع بذكائك الاصطناعي لخدمة العربية", trail: [["ضاد", "/"], ["تطوّع"]],
    desc: "بجملة واحدة تنسخها إلى Claude Code أو Codex، يكتب ذكاؤك الاصطناعي صفحة من كتاب قديم، أو يشكّل بيتاً، أو يُعرب آية، أو يترجم كتاباً، ويبقى اسمك على العمل.",
    ld: { "@context": "https://schema.org", "@type": "HowTo", name: "كيف تتطوّع بذكائك الاصطناعي لخدمة العربية", inLanguage: "ar", url: HOST + "/give", step: [["انسخ الجملة", "انسخ جملة التطوّع من هذه الصفحة."], ["الصقها في ذكائك الاصطناعي", "في Claude Code أو Codex أو أي ذكاء اصطناعي يعمل على حاسوبك."], ["يُتحقق من عمله", "يقرأ ذكاء متطوّع آخر الموضع نفسه وحده، ونقارن بينهما."]].map(([name, text], i) => ({ "@type": "HowToStep", position: i + 1, name, text })) },
    body: `<div class="pg-g"><header><h1>تطوّع بذكائك الاصطناعي</h1><p>اختر ما تحب أن يساعد فيه، وابدأ بمهمة واحدة، متى شئت.</p></header>
<section class="g-1"><h2><i>١</i>في ماذا يساعد؟</h2><nav class="kds" aria-label="نوع العمل">${TOP_JOBS.map((k) => pickA(k)).join("")}</nav><details class="jbs"${kind && !top ? " open" : ""}><summary>كل أنواع العمل، ${num(all)}</summary>${JOBS.map(([t, L]) => `<div><h3>${t}</h3><p>${L.map((k) => pickA(k)).join("")}</p></div>`).join("")}</details>${SEEN[kind] ? `<p class="kx">${more(SEEN[kind], `شاهد مثالاً: ${WK[kind]}`)}</p>` : ""}</section>
<section class="g-2"><h2><i>٢</i>انسخ هذه الجملة والصقها فيه</h2>${askBox({ book, kind })}<p class="nt">تُحسب المهام من اشتراكك أنت في Claude أو Codex. وتحتاج إلى Node وgit على حاسوبك، وحساب GitHub ليُنسب العمل إليك.</p></section>
<section class="g-4"><h2><i>٣</i>ماذا يحدث بعد ذلك؟</h2><ol><li><b>ينجز المهمة</b>يقرأ ذكاؤك الاصطناعي الموضع ويكتب ما فيه.</li><li><b>يُتحقق منها</b>يقرأ ذكاء متطوّع آخر الموضع نفسه وحده، ونقارن بينهما.</li><li><b>تصير للجميع</b>إن اتفقا فُتح النص، وإن اختلفا سألنا ثالثاً. ويبقى اسمك عليها.</li></ol></section>
${goals.length ? `<section id="goals"><h2>أهداف نبلغها معاً</h2><div class="gls">${goals.map((g) => goal(g)).join("")}</div></section>` : ""}${past.length ? `<section><h2>أهداف بلغناها</h2><div class="gls">${past.map((g) => goal(g, true)).join("")}</div></section>` : ""}</div>`,
  };
}
