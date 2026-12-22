// What can be heard: whole books read aloud by LibriVox volunteers, and single words said by volunteers of Lingua Libre (tools/audio.ts
// makes the lists). The sound is played from where it is kept, and only when someone asks for it.
import { I, bare, count, esc, few, num } from "./kit.js";
import { href, keep } from "./works.js";

const MIN = ["دقيقة واحدة", "دقيقتان", "دقائق", "دقيقة"], HOUR = ["ساعة واحدة", "ساعتان", "ساعات", "ساعة"];
/** ٣:٤٦, and ١:٠٠:١٠ for an hour. */
export const clock = (s) => num([...(s >= 3600 ? [Math.floor(s / 3600)] : []), Math.floor((s % 3600) / 60), s % 60].map((x, i) => (i ? String(x).padStart(2, "0") : x)).join(":"));
const long = (s) => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return [h ? count(h, ...HOUR) : "", m ? count(m, ...MIN) : ""].filter(Boolean).join(" و"); };
const mp3 = (item, f) => `https://archive.org/download/${item}/${encodeURIComponent(f)}`;
const book = async (env, w) => (await keep(env, "/data/audio.json").catch(() => null))?.[w.id] ?? null;
const two = `<i class="pl" aria-hidden="true">${I.play}</i><i class="pa" aria-hidden="true">${I.pause}</i>`;

/** The whole book read aloud, under its name: one player, and the chapters to choose from. */
export async function hearBook(env, w) {
  const a = await book(env, w); if (!a) return "";
  const P = a.parts, all = P.reduce((n, p) => n + p.s, 0), by = [...new Set(P.map((p) => p.by).filter(Boolean))];
  return `<section class="wrap sec" id="listen"><header class="s-h"><h2>استمع إليه</h2><span class="nt">${long(all)}${by.length === 1 ? `، بصوت <bdi>${esc(by[0])}</bdi>` : `، بأصوات ${count(by.length, "متطوّع واحد", "متطوّعَين", "متطوّعين", "متطوّعاً", "متطوّع")}`}</span></header>
<div class="aud" data-aud="${esc(href(w))}" data-title="${esc(w.title)}"><div class="aud-p"><button type="button" class="aud-b" data-ap aria-label="شغّل" aria-pressed="false">${two}</button><div class="aud-n"><b data-ac>${esc(P[0].t)}</b><input type="range" min="0" max="${P[0].s}" value="0" step="1" aria-label="موضع الاستماع"><p><time data-an>${clock(0)}</time><button type="button" data-ar="1">السرعة <b>${num(1)}</b></button><time data-al>${clock(P[0].s)}</time></p></div></div>
${few(P.map((p, i) => `<li><a href="${esc(mp3(a.item, p.f))}" data-ai="${i}" data-s="${p.s}"${i ? "" : ' aria-current="true"'}><i>${num(i + 1)}</i><span><b>${esc(p.t)}</b>${by.length > 1 && p.by ? `<small><bdi>${esc(p.by)}</bdi></small>` : ""}</span><time>${clock(p.s)}</time></a></li>`), "الفصول كلها", { tag: "ol", cls: "aud-l" })}
<p class="nt">التسجيل ملك عام، سجّله متطوّعو <a class="lk" href="${esc(a.page)}" target="_blank" rel="noopener">LibriVox</a>. وقد تختلف طبعتهم عن النسخة المعروضة هنا في مواضع.</p></div></section>`;
}
/** From a part of a book to the place where it is heard. */
export const hearChip = async (env, w) => ((await book(env, w)) ? `<a class="chip" href="${esc(href(w))}#listen">${I.play}استمع إلى الكتاب</a>` : "");

const LIC = { 0: ["CC0", "https://creativecommons.org/publicdomain/zero/1.0/"], b: ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"], s: ["CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/"], t: ["CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0/"] };
/** A word said aloud, with whoever says it. */
export async function sayWord(env, s) {
  const k = bare(s).trim(); if (!/^[ء-ي]+$/.test(k)) return "";
  const at = async (w) => (w.length > 1 ? (await keep(env, `/data/audio-words/${w.codePointAt(0).toString(16)}.json`).catch(() => null))?.[w] : null), L = (await at(k)) ?? (await at("ال" + k)) ?? (/^ال./.test(k) ? await at(k.slice(2)) : null);
  if (!L?.length) return "";
  return `<ul class="sayw">${L.map(([w, by, l, h, f]) => { const n = encodeURIComponent(f.replace(/ /g, "_") + ".wav"); return `<li><button type="button" class="chip" data-say="https://upload.wikimedia.org/wikipedia/commons/transcoded/${h}/${n}/${n}.mp3" aria-label="اسمع «${esc(w)}»">${I.sound}${esc(w)}</button><small>بصوت <a href="https://commons.wikimedia.org/wiki/File:${n}" target="_blank" rel="noopener"><bdi>${esc(by)}</bdi></a>، <a href="${LIC[l][1]}" target="_blank" rel="noopener"><bdi dir="ltr">${LIC[l][0]}</bdi></a></small></li>`; }).join("")}</ul>`;
}
