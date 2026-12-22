// The page of an author or a poet: when, what is here of his, who lived in his time, and what others wrote of him.
import { HOST, N, bare, count, crumbs, esc, more, num, url } from "../kit.js";
import { authorAt, authorHref, authorNamed, cent, centName, died, first, foreign, href, keep, worksCount } from "../works.js";
import { bookLine } from "../parts.js";
import { DOOR, doorHead } from "../doors.js";

const MANY = { diwan: ["ديوانه", "دواوينه"], book: ["كتابه", "كتبه"], dictionary: ["معجمه", "معاجمه"], hadith: ["كتابه في الحديث", "كتبه في الحديث"], proverbs: ["كتابه في الأمثال", "كتبه في الأمثال"], narrators: ["كتابه في الرواة", "كتبه في الرواة"], scan: ["طبعة قديمة", "طبعات قديمة"] };
/** Books of others whose title names him: his commentators, his critics, those who wrote his life. Only a name that is his alone in a title is looked for. */
function about(C, who, name) {
  const k = bare(name), W = k.split(" "); if (k.length < 5 || (W.length === 1 ? !k.startsWith("ال") : W.length > 3)) return [];
  const own = new Set(C.W.filter((w) => w.who === who).map((w) => bare(w.title)));
  return C.W.filter((w) => w.who !== who && w.lead === w.i && w.author && !own.has(bare(w.title)) && (" " + bare(w.title) + " ").includes(" " + k + " ")).sort((a, b) => (a.died || 9999) - (b.died || 9999)).slice(0, 12);
}
/** The words that tell one man from another: his name without «أبو»، «ابن»، «محمد» and the like. */
const PLAIN = new Set("ابو ابن بن ابي عبد الله محمد احمد علي حسن حسين الحسن الحسين عمر عثمان الدين الرحمن ابراهيم يحيي يوسف شمس جمال جلال شهاب".split(" "));
const kin = (a) => new Set(bare(a).split(" ").filter((x) => x.length > 2 && !PLAIN.has(x)));
/** Those who died near him, each at its place on a line of years. */
function near(C, who, year) {
  const A = new Map(); for (const w of C.W) if (w.who && w.died > 1 && !foreign(w) && Math.abs(w.died - year) <= 40) { const a = A.get(w.who) ?? { name: w.who, died: w.died, n: 0, w: -99 }; a.n++; a.w = Math.max(a.w, w.weight); A.set(w.who, a); }
  const me = A.get(who), seen = [], L = [...A.values()].filter((a) => a.name !== who).sort((a, b) => b.w - a.w || b.n - a.n)
    // one man under two names («ابن جني»، «أبو الفتح عثمان بن جني») stands on the line once
    .filter((a) => { const k = kin(a.name); if (seen.some(([d, s]) => d === a.died && [...k].some((x) => s.has(x)))) return false; seen.push([a.died, k]); return true; }), take = (f) => L.filter(f).slice(0, 4); return me ? [...take((a) => a.died < year), ...take((a) => a.died >= year), me].sort((a, b) => a.died - b.died || (a.name === who ? -1 : 0)) : [];
}
export function author({ C }, key) {
  const who = authorAt(C, key); if (!who) return null;
  const W = C.W.filter((w) => w.who === who && w.lead === w.i).sort((a, b) => b.weight - a.weight), all = C.W.filter((w) => w.who === who), name = first(who), full = who.split("،").map((x) => x.trim()).filter(Boolean).reverse().join(" "), one = W.find((w) => w.died > 0), year = one && !foreign(one) ? one.died : 0, poet = W.some((w) => w.kind === "diwan");
  const G = new Map(); for (const w of W) (G.get(w.kind) ?? G.set(w.kind, []).get(w.kind)).push(w); const kinds = [...G].sort((a, b) => Object.keys(MANY).indexOf(a[0]) - Object.keys(MANY).indexOf(b[0])), E = year > 1 ? near(C, who, year) : [], O = about(C, who, name);
  const when = year > 1 ? `توفي سنة ${num(year)}\u00a0هـ، في ${centName(cent(one))}` : year === 1 ? "من شعراء الجاهلية" : "", say = [full !== name ? full : "", when].filter(Boolean).join("، "), h = authorHref(who), LIM = 12;
  const list = kinds.map(([k, L]) => `<section class="wrap sec"><header class="s-h"><h2>${(MANY[k] ?? MANY.book)[L.length > 1 ? 1 : 0]}${k === "scan" && L.length === 1 ? " لكتابه" : k === "scan" ? " لكتبه" : ""}</h2>${L.length > LIM ? more(url("/library", { a: who, k, all: 1 }), "كلها، " + N(L.length)) : ""}</header><div class="bls">${L.slice(0, LIM).map((w) => bookLine(w, false, "", false)).join("")}</div></section>`).join("\n");
  return { view: "door", og: "profile", ttl: 86400, path: h, title: name, trail: [["ضاد", "/"], ["أبواب العربية", "/library"], [DOOR.people.t, DOOR.people.h], [name]],
    desc: `${[full, when].filter(Boolean).join("، ")}. ${worksCount(W.length)} هنا للقراءة والاستخدام بلا مقابل: ${W.slice(0, 4).map((w) => w.title).join("، ")}.`,
    ld: { "@context": "https://schema.org", "@type": "Person", name, ...(full !== name ? { alternateName: full } : {}), url: HOST + h, ...(poet ? { jobTitle: "شاعر" } : {}) },
    body: `${doorHead("people", { cls: "sm pt", crumbs: crumbs([[DOOR.people.t, DOOR.people.h], [esc(name)]]), title: esc(name), say: esc(say), more: `<p class="tp-n">${worksCount(W.length)} في ضاد${all.length > W.length ? `، و${count(all.length - W.length, "نسخة أخرى", "نسختان أخريان", "نسخ أخرى", "نسخة أخرى")}` : ""}</p>` })}
${list}
${O.length ? `<section class="wrap sec"><header class="s-h"><h2>كُتب عنه وعن كتبه</h2><p class="lede">بترتيب وفاة أصحابها.</p></header><ol class="ages abt">${O.map((w) => `<li><small>${died(w) || "بلا تاريخ"}</small><b><a href="${esc(href(w))}">${esc(w.title)}</a></b><p>${esc(first(w.author))}</p></li>`).join("")}</ol></section>` : ""}
${E.length > 2 ? `<section class="wrap sec"><header class="s-h"><h2>من توفي في زمانه</h2>${more(`/authors?c=${cent(one)}#list`, "كل من توفي في " + centName(cent(one)))}</header><ol class="era">${E.map((a) => `<li${a.name === who ? ' class="me"' : ""}><i></i><b>${a.name === who ? esc(first(a.name)) : `<a href="${esc(authorHref(a.name))}">${esc(first(a.name))}</a>`}</b><span>ت ${num(a.died)}\u00a0هـ</span></li>`).join("")}</ol></section>` : ""}` };
}
/** The addresses authors had before: /library?a=… leads to the page of that author. */
export async function moved({ env, C, q }) {
  const former = C.who.has(q.a) ? {} : await keep(env, "/data/site/former.json").catch(() => ({})), who = authorNamed(C, q.a, former);
  return C.W.some((w) => w.who === who) ? new Response(null, { status: 301, headers: { location: authorHref(who), "cache-control": "public, max-age=3600" } }) : null;
}
