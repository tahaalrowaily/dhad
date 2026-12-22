// What every reading page needs: the parsing of a word, quotations with the address of their book, the prints of a
// text side by side, and the names of those who worked on it.
import { bare, count, crumbs, day, esc, num, pairs, part, stands } from "./kit.js";
import { COL } from "./works.js";
import { bq, prints, srcList } from "./parts.js";
import { asset, keep } from "./works.js";
import { links, maybe, often } from "./data.js";

/** A sheet's content when the script asks for it (?frag=1); the same content as a page of its own otherwise. */
export const sheetOr = (c, html, o) => (c.frag ? html : { view: "read", robots: "noindex,follow", og: "article", ttl: 3600, desc: o.title, ...o, body: `<div class="wrap alone">${crumbs(o.crumbs)}${/<h[12]/.test(html) ? "" : `<h1 class="al-h">${esc(o.title)}</h1>`}${html}</div>` });

/* ---------- words ---------- */
/** Notes an agent wrote in English are not shown: what is for the reader is Arabic. */
export const arabic = (s) => { const t = String(s ?? "").trim(); return (t.match(/[ء-ي]/g) ?? []).length > (t.match(/[A-Za-z]/g) ?? []).length ? t : ""; };
/** «و: حرف عطف؛ قدر: اسم مجرور، مخفوض بالكسرة» → the parts of one word, each with what it is. */
export function irabOf(line) {
  return String(line).split("؛ ").map((p) => { const k = p.indexOf(": "); return k < 0 ? ["", p] : [p.slice(0, k), p.slice(k + 2)]; });
}
/** One row for each word as it stands in the text: [word, its parsing]. */
export const irabRow = (word, line) => { const P = irabOf(line); return [esc(word), P.length < 2 ? esc(P[0][1]) : P.map(([w, r]) => `<span class="ir-p"><b>${esc(w)}</b> ${esc(r)}</span>`).join("")]; };
export const rootName = (r) => String(r).replace(/^ء/, "أ");
export const MARK = { person: "علم", place: "مكان", tribe: "قبيلة", book: "كتاب", group: "جماعة", day: "يوم من أيام العرب", simile: "تشبيه", metaphor: "استعارة", metonymy: "كناية", antithesis: "طباق", contrast: "مقابلة", wordplay: "جناس" };

/* ---------- a passage of another book ---------- */
/** The address of a passage the API names: a part of a book, an entry, a narrator, a hadith, a poem. */
export function refAt(C, ref) {
  let m = /^(citation\/[^/]+)\/part0*(\d+)/.exec(ref ?? ""); if (m) { const w = C.byId.get(m[1]); return !w ? "" : w.kind === "hadith" ? "" : `/books/${w.slug}/${m[2]}`; }
  m = /^dict\/([^/]+)\/(e\d+(?:-p\d+)?)/.exec(ref ?? ""); if (m) { const w = C.byId.get(m[1]); return w ? `/dictionaries/${w.slug}/${m[2]}` : ""; }
  m = /^bio\/taqrib\/0*(\d+)/.exec(ref ?? ""); if (m) return "/narrators/" + m[1];
  m = /^(?:hadith\/)?([a-z]+)\/(\d[\d-]*)$/.exec(ref ?? ""); if (m && COL[m[1]]) return `/hadith/${m[1]}/${m[2]}`;
  m = /^(?:meter|poem)\/([^/]+)\/p0*(\d+)/.exec(ref ?? ""); if (m) { const w = C.byId.get(m[1]); return w ? `/poetry/${w.slug}/${m[2]}` : ""; }
  m = /^proverb\/(maydani|askari)\/0*(\d+)/.exec(ref ?? ""); if (m) return `/proverbs/${m[1]}/${m[2]}`;
  return "";
}
/** A confirmed link as a quotation: the book's own words, its name, its author, its address. */
export const linkQ = (C, l, hit) => { const m = /^(citation\/[^/]+|dict\/[^/]+)/.exec(l.source?.ref ?? ""), w = m && C.byId.get(m[1].replace(/^dict\//, "")); return { t: [l.quote, l.found].filter(Boolean).join(" "), b: l.source?.title ?? w?.title ?? "كتاب", a: l.source?.author ?? (w ? w.author.split("،")[0] : ""), d: w?.died ?? 0, h: refAt(C, l.source?.ref), hit }; };
/** Asks for one kind of link only where that kind has any accepted work at all: most texts have none yet. */
export async function linksOf(env, kind, base) {
  const q = (await often(env, "/api/quality"))?.bySection ?? []; if (!q.some((x) => x.section === kind && x.verdict === "ACCEPTED")) return [];
  return links(env, `${kind}/${base}`);
}
export const quotes = (C, L, title, say = "") => (L.length ? part(title, L.map((l) => bq(linkQ(C, l))).join(""), say) : "");

/* ---------- the same text in other prints (tools/agreement.ts) ---------- */
const libNo = (s) => num(String(s).replace(/ \(([A-Za-z]+)0*(\d+)[A-Za-z0-9]*\)$/, " رقم $2"));
const atPage = (at) => (at?.v && at.v > 1 ? `ج ${num(at.v)}، ` : "") + (at?.p ? `ص ${num(at.p)}` : "");
const shardOf = (id) => Math.floor(Number((/\d+/.exec(String(id).split("/").pop()) ?? [0])[0]) / 250);
/** { agree, differs, rows }: rows for prints(). Two files of one print count as one. */
export async function printsFor(env, kind, key, id, { quran = false } = {}) {
  const base = quran ? "/data/agreement/quran-all/" : `/data/agreement/${kind}-${key}/`, I = await keep(env, base + "index.json").catch(() => null), none = { agree: 0, differs: 0, rows: [], diffs: [] }; if (!I?.sources?.length) return none;
  const u = (await asset(env, base + (quran ? String(id).split("/")[1] : shardOf(id)) + ".json").catch(() => null))?.[id]; return u?.s ? rowsOf(I.sources, u) : none;
}
/** The same for a book compared with its other prints from the files on GitHub (tools/book-versions.ts), one part at a time. */
export async function comparedFor(env, id, n) { const c = await often(env, `/api/compared?of=${encodeURIComponent(id)}&part=${n}`, 3600e3).catch(() => null); return c?.at?.s && c.sources?.length ? rowsOf(c.sources, c.at) : { agree: 0, differs: 0, rows: [], diffs: [] }; }
/** What each print says of a unit. A print that is ours typed a second time is named, and does not count as another. */
function rowsOf(sources, u) {
  const by = new Map(); for (const s of sources) by.set(s.lineage || s.id, [...(by.get(s.lineage || s.id) ?? []), s]);
  const out = { agree: 0, differs: 0, rows: [], diffs: [] };
  for (const g of by.values()) {
    const s = ["a", "d", "x"].map((st) => g.find((x) => u.s[x.id] === st)).find(Boolean); if (!s) continue;
    const st = u.s[s.id], name = esc(libNo(s.label)), at = atPage(u.at?.[s.id]);
    if (st === "a") { if (!s.same_print) out.agree++; out.rows.push([name, s.same_print ? "طبعتنا نفسها كُتبت مرة أخرى، وتوافق نصنا" : "توافق نصنا حرفاً بحرف", at]); } else if (st === "d") {
      const raw = u.d?.[s.id] ?? [], d = raw.map(([a, b]) => [tidy(a), tidy(b)]).filter(([a, b]) => a !== b), n = Math.max(d.length, (u.dn?.[s.id] ?? raw.length) - (raw.length - d.length)); out.differs++; out.rows.push([name, `تختلف في ${count(n, "موضع واحد", "موضعين", "مواضع", "موضعاً")}`, at]); out.diffs.push([name, d, n]);
    } else out.rows.push([name, "لم يجده البرنامج فيها", ""]);
  }
  return out;
}
function tidy(x) { return String(x ?? "").replace(/~~|PageV\d+P\d+|\bms\d+\b|[#%|]/g, " ").replace(/([ء-ي])\d+/g, "$1").replace(/\s+/g, " ").trim(); }
/** The prints, then each difference as a pair: here, and there. */
export function printsPart(P, title = "الطبعات") {
  if (!P.rows.length) return "";
  const pair = ([a, b]) => `<tr><td>${a ? esc(a) : '<span class="nt">ليست هنا</span>'}</td><td>${b ? esc(b) : '<span class="nt">ليست فيها</span>'}</td></tr>`;
  return part(title, prints(P.rows) + P.diffs.filter((x) => x[1].length).map(([n, d, k]) => `<table class="fmt dft"><thead><tr><th>هنا</th><th>${n}</th></tr></thead><tbody>${d.map(pair).join("")}</tbody></table>${k > d.length ? `<p class="nt">وهذه أول ${num(d.length)} من ${num(k)}.</p>` : ""}`).join(""));
}
/** One difference: what is here, and what the other print has in its place. */
const diffRow = ([a, b]) => `<li><span>${a ? esc(a) : '<i>ليست هنا</i>'}</span><b>${b ? esc(b) : '<i>ليست فيها</i>'}</b></li>`;
/** The differences of a part that fall in one paragraph (its words, folded): those whose words here are found in it. A phrase that differs the same way again and again is said once. */
export function diffsIn(P, text) {
  const T = " " + bare(text) + " ", one = (d) => [...new Map(d.map((x) => [x.join("|"), x])).values()];
  return P.diffs.map(([n, d, k]) => { const L = one(d), here = L.filter(([a]) => a && bare(a).length > 2 && T.includes(" " + bare(a) + " ")); return { n, k, here: here.slice(0, 8), some: L.filter((x) => !here.includes(x)).slice(0, 5) }; }).filter((x) => x.k);
}
export const diffList = (L) => `<ul class="dfs"><li class="dfh"><span>هنا</span><b>هناك</b></li>${L.map(diffRow).join("")}</ul>`;
/** The sources of a text in its margin: the one shown here, the other prints with what each says of it, then those volunteers found. */
const WORTH = { scan: "صورة الصفحة", print: "مطبوع يُذكر", copy: "نسخة لا تذكر طبعتها، فلا تُحسب" };
export function sourcesOf(P, mine, found) {
  const L = [mine, ...P.rows.map(([n, s, at]) => [n, [s, at].filter(Boolean).join("، "), !/^لم يجده/.test(s)])].filter(Boolean);
  const ed = (e) => [e?.editor, e?.press, e?.year && num(e.year)].filter(Boolean).map((x) => esc(x)).join("، "), host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
  const F = (found?.sources ?? []).map((f) => [f.title ? esc(f.title) : ed(f.edition) || `<bdi dir="ltr">${esc(host(f.url))}</bdi>`, [f.title ? ed(f.edition) : "", f.page ? "الصورة " + num(f.page) : "", WORTH[f.worth] ?? "", `وجده ${(f.by ?? []).map((h) => `<bdi dir="ltr">${esc(h)}</bdi>`).join("، ")}`].filter(Boolean).join("، "), f.worth !== "copy", /^https:\/\//.test(f.url ?? "") ? f.url : ""]);
  return srcList(L) + (F.length ? `<h4>وجدها المتطوّعون</h4>${srcList(F)}` : "") + P.diffs.filter((x) => x[1].length).slice(0, 3).map(([n, d]) => `<h4>${n}</h4>${diffList(d.slice(0, 6))}`).join("");
}
/** Why the text can be trusted, in one line. */
export const standsOn = (P, whole) => stands(P.agree + 1, whyOf(P, whole));
export const whyOf = (P, whole = "نص رقمي كامل") => (P.agree ? (P.agree === 1 ? "طبعتان تتفقان على نصه" : `${count(P.agree + 1, "طبعة", "طبعتان", "طبعات", "طبعة")} تتفق على نصه`) : P.differs ? "الاختلاف بين طبعاته مبيَّن في موضعه" : whole);

/* ---------- who worked on it ---------- */
/** ids: { "what it is called": [task ids] } → [[what, [names]]], the latest accepted work first. */
export async function workers(env, ids) {
  const all = Object.values(ids).flat().filter(Boolean).slice(0, 12); if (!all.length) return [];
  const H = await maybe(env, "/api/history?ids=" + all.map(encodeURIComponent).join(",")), by = new Map((H?.items ?? []).map((i) => [i.task, [...new Set(i.submissions.filter((s) => s.verdict === "ACCEPTED").map((s) => s.owner))]]));
  const out = byName(Object.entries(ids).map(([t, L]) => [t, [...new Set(L.flatMap((x) => by.get(x) ?? []))]]).filter((x) => x[1].length));
  const it = new Map((H?.items ?? []).map((i) => [i.task, i])), met = (L) => { const I = L.map((x) => it.get(x)).filter((i) => i && by.get(i.task)?.length); return I.length ? [Math.min(...I.map((i) => by.get(i.task).length)), I.some((i) => i.status !== "done" && by.get(i.task).length > 1)] : null; };
  return Object.assign(out, { log: all.filter((x) => by.get(x)?.length), trust: new Map(Object.entries(ids).map(([t, L]) => [t, met(L)])) }); // the tasks, for the record of who did what and when
}
/** Work done by the same people is one line: «التشكيل، والشرح، والإعراب»  name. */
export function byName(L) { const m = new Map(); for (const [t, hs] of L) { const k = hs.join("|"), x = m.get(k) ?? [[], hs]; x[0].push(t); m.set(k, x); } return [...m.values()].map(([t, hs]) => [t.join("، "), hs]); }
export { day, pairs };
