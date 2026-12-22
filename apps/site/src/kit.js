// Small helpers every page uses: text, numbers, counted nouns, marks, addresses.
import { LETTERS } from "./letters.js";

export const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const num = (s) => String(s).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
export const N = (n) => num(String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, "٬"));
export const latin = (s) => String(s ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
export const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;
/** Letters only, with the hamzas, the final yaa and the taa marbuta made one: for comparing and searching, never for showing. */
export const bare = (s) => String(s ?? "").replace(MARKS, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
export const bareWord = (w) => String(w).replace(/[\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g, "").replace(/ٱ/g, "ا");
export const plainLine = (s) => String(s ?? "").replace(/[\u064b-\u0652\u0670\u0640]/g, "");
/** [one, two, few, many]: «قصيدتان»، «٣ قصائد»، «١٢ قصيدة»، «١٠٠ قصيدة». */
export const count = (n, one, two, few, many, hund = one.replace(/ واحدة?$/, "")) => (n === 1 ? one : n === 2 ? two : N(n) + " " + (n % 100 >= 3 && n % 100 <= 10 ? few : n % 100 > 10 ? many : hund));
export const cutAt = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s\S*$/, "") + "…" : s);
export const HOST = "https://dhadproject.org";
export const GH = "https://github.com/tahaalrowaily/dhad";
export const REPO_FILE = (repo, commit, path) => `https://github.com/${repo}/blob/${commit}/${path}`;
export const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
export const monthOf = (ym) => MONTHS[+String(ym).slice(5, 7) - 1];
export const day = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s ?? "")); return m ? `${num(+m[3])} ${MONTHS[+m[2] - 1]} ${num(m[1])}` : ""; };

/** An address with its choices: url("/library", { k: "book", page: 2 }). Empty choices are left out. */
export const url = (path, q) => {
  const p = Object.entries(q ?? {}).filter(([, v]) => v !== "" && v != null && v !== false).map(([k, v]) => k + "=" + encodeURIComponent(v).replace(/%20/g, "+")).join("&");
  return path + (p ? "?" + p : "");
};
export const link = (href, t) => `<a class="lk" href="${esc(href)}"${/^https?:/.test(href) && !href.startsWith(HOST) ? ' target="_blank" rel="noopener"' : ""}>${t}</a>`;

/** Hand-drawn marks, one stroke weight. */
export const I = {
  find: '<svg viewBox="0 0 24 24"><circle cx="13" cy="11" r="6.5"/><path d="m8 16-5 5"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><path d="M9 9h11v11H9z"/><path d="M15 9V4H4v11h5"/></svg>', home: '<svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v9h-5.5v-6h-5v6H4z"/></svg>', doors: '<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>', play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>', go: '<svg viewBox="0 0 24 24"><path d="M19 12H5m6-6-6 6 6 6"/></svg>', back: '<svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
  shelf: '<svg viewBox="0 0 24 24"><path d="M4 20h16M6 20V6h4v14M10 20V9h4v11M15 20 13.8 8l3.9-.6L19 20"/></svg>', plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  again: '<svg viewBox="0 0 24 24" class="i-go"><path d="M5 12a7 7 0 1 0 2.4-5.3M5 4.5v4h4"/></svg>', pause: '<svg viewBox="0 0 24 24" class="i-ps"><path d="M9 6v12M15 6v12"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>', ok: '<svg viewBox="0 0 24 24"><path d="m5 13 4.5 4.5L19 7"/></svg>', people: '<svg viewBox="0 0 24 24"><circle cx="15" cy="8" r="3.6"/><path d="M8.5 20c0-4 2.6-6.2 6.5-6.2s6.5 2.2 6.5 6.2M9 11.4A3.3 3.3 0 1 1 9.4 5M2.5 19c0-3 1.4-5 4-5.5"/></svg>', menu: '<svg viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/></svg>',
};
/** One letter of the doors, the project's name («name»), or the ض whose dot is its mark («dad»). */
export const letter = (k, c = "") => `<svg${c ? ` class="${c}"` : ""} viewBox="0 0 ${LETTERS[k].w} 1000" aria-hidden="true">${LETTERS[k].d.map((d, i) => `<path${i ? ' class="d"' : ""} d="${d}"/>`).join("")}</svg>`;
/** One dot for each AI that read the same: none yet is a hollow one. Its words always stand beside it. */
export const dot = (n = 1) => (n ? `<span class="dts" aria-hidden="true">${'<i class="dt"></i>'.repeat(Math.min(3, n))}</span>` : '<i class="dt o" aria-hidden="true"></i>');
export const TRUST = ["ينتظر أول قراءة", "قرأه ذكاء واحد", "اتفق عليه ذكاءان", "حسمه ذكاء ثالث"];
export const trust = (n, t) => `<span class="tr">${dot(n)}${t ?? TRUST[Math.min(3, n)]}</span>`;
/** One spine for each source: solid when it counts, hollow when it waits or names no edition. */
export const spine = (n = 1, open = 0) => `<span class="sps" aria-hidden="true">${Array.from({ length: Math.min(6, n) + open }, (_, i) => `<i class="sp1${i >= Math.min(6, n) ? " o" : ""}" style="--h:${[1, 0.82, 0.93, 0.76][i % 4]}"></i>`).join("")}</span>`;
export const stands = (n, t) => `<span class="tr">${spine(Math.max(1, n))}${t}</span>`;
/** 0 waits, 1 read by one AI, 2 open to everyone. */
export const ST = ["ينتظر متطوّعاً", "كُتب، وينتظر التحقق", "جاهز للقراءة"];
export const badge = (s, t = ST[s]) => `<span class="tr bdg s${s}">${s === 2 && t === ST[2] ? spine(1) : dot(s)}${t}</span>`;

/** Names and their meanings, two columns. */
export const pairs = (L) => `<dl class="wd">${L.map(([w, m]) => `<div><dt>${w}</dt><dd>${m}</dd></div>`).join("")}</dl>`;
export const irabList = (L) => `<dl class="irb">${L.map(([w, m]) => `<div><dt>${w}</dt><dd>${m}</dd></div>`).join("")}</dl>`;
export const factsBox = (L, cls = "") => `<dl class="fx${cls}">${L.filter(Boolean).map((f) => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join("")}</dl>`;
export const fold = (t, body, sub = "") => `<details class="od"><summary><b>${t}</b>${sub ? `<span>${sub}</span>` : ""}</summary><div>${body}</div></details>`;
export const part = (t, body, say = "") => `<section class="bs">${t ? `<h2>${t}</h2>` : ""}${say ? `<p class="nt">${say}</p>` : ""}${body}</section>`;
export const none = (t, p = "", a = "") => `<div class="none"><h2>${t}</h2>${p ? `<p>${p}</p>` : ""}${a}</div>`;
export const rootChips = (L) => { const u = [...new Map(L.filter((x) => x && x[1]).map((x) => [x[1], x[0]]))]; return u.length ? `<p class="rts"><span>الجذور</span>${u.map(([r, w]) => `<a href="/word/${encodeURIComponent(r)}" title="${esc(w)}">${r.split("").join(" ")}</a>`).join("")}</p>` : ""; };

/** The strip of «how do you want to see it»: each choice an ordinary link. */
export const seg = (L, on, label = "طريقة العرض") => (L.length < 2 ? "" : `<nav class="seg" aria-label="${label}">${L.map(([v, t, h]) => `<a href="${esc(h)}" data-keep${v === on ? ' aria-current="true"' : ""}>${t}</a>`).join("")}</nav>`);
export const crumbs = (L) => `<nav class="crm" aria-label="مكانك">${L.filter(Boolean).map(([t, h]) => (h ? `<a href="${esc(h)}">${t}</a>` : `<span aria-current="page">${t}</span>`)).join("")}</nav>`;
export const copyBtn = (s, t = "انسخ المصدر", cls = "btn") => `<button type="button" class="${cls}" data-copy="${esc(s)}">${I.copy}<span class="lb">${t}</span></button>`;
export const more = (href, t) => `<a class="more" href="${esc(href)}">${t}${I.go}</a>`;

/** Numbered pages: first, last, and those around the one shown. at(n) gives a page's address. */
export function pager(total, per, p, at) {
  const last = Math.ceil(total / per); if (last < 2) return "";
  const set = [...new Set([1, p - 1, p, p + 1, last])].filter((x) => x >= 1 && x <= last).sort((a, b) => a - b); let h = "", b = 0;
  for (const x of set) { if (x - b > 1) h += "<span>…</span>"; h += `<a href="${esc(at(x))}"${x === p ? ' aria-current="page"' : ""} aria-label="الصفحة ${num(x)}">${N(x)}</a>`; b = x; }
  return `<nav class="pgr" aria-label="الصفحات">${p > 1 ? `<a class="nx" rel="prev" href="${esc(at(p - 1))}">${I.back}<span>السابق</span></a>` : ""}${h}${p < last ? `<a class="nx" rel="next" href="${esc(at(p + 1))}"><span>التالي</span>${I.go}</a>` : ""}</nav>`;
}
/** The one before and the one after, named. */
export const beside = (a, b, label) => (a || b ? `<nav class="nx-s" aria-label="${label}">${a ? `<a rel="prev" href="${esc(a[0])}"><i>${a[2] ?? "السابق"}</i><b>${a[1]}</b></a>` : "<span></span>"}${b ? `<a class="to" rel="next" href="${esc(b[0])}"><i>${b[2] ?? "التالي"}</i><b>${b[1]}</b></a>` : "<span></span>"}</nav>` : "");

/** A line of a printed page, cut from its picture (only the ink: the paper is left out, so it sits on any page colour): y the middle of the line, x from the left edge, w its width, all parts of a hundred. */
const PH = 1622 / 1200;
export const SCAN1 = "/a/img/mutanabbi-1861-548.webp", SCAN2 = "/a/img/mutanabbi-1861-484.webp";
export const cut = (y, x, w, h = 4, alt = "السطر في الصورة", pic = SCAN1, cls = "cut") => `<span class="${cls}" role="img" aria-label="${alt}" style="aspect-ratio:${(w / ((h / 100) * PH)).toFixed(3)}"><img src="${pic}" alt="" loading="lazy" decoding="async" style="width:${(100 / w).toFixed(2)}%;left:${((-x / w) * 100).toFixed(2)}%;transform:translateY(${-(y - h / 2)}%)"></span>`;
/** A whole line on a wide screen; its two halves, one under the other, on a phone. */
export const lineCut = (y, alt, pic = SCAN1, w = [0.17, 0.63], a = [0.49, 0.29], b = [0.19, 0.29]) => cut(y, ...w, 3.9, alt, pic, "cut w") + `<span class="nw">${cut(y, ...a, 3.9, alt + "، الشطر الأول", pic)}${cut(y, ...b, 3.9, "الشطر الثاني", pic)}</span>`;

/** Two wordings side by side: what the first does not have is set in a soft box. */
export function differing(a, b) {
  const x = String(a).split(/\s+/).slice(0, 700), y = String(b).split(/\s+/).slice(0, 700), n = x.length, m = y.length, bx = x.map(bare), by = y.map(bare);
  const t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = bx[i] === by[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const o = []; let i = 0, j = 0;
  while (j < m) { if (i < n && bx[i] === by[j]) { o.push([y[j], 0]); i++; j++; } else if (i < n && t[i + 1][j] >= t[i][j + 1]) i++; else { o.push([y[j], by[j] ? 1 : 0]); j++; } }
  return o.reduce((h, [w, d], k) => h + (k ? " " : "") + (d && !(k && o[k - 1][1]) ? '<em class="df">' : "") + esc(w) + (d && !o[k + 1]?.[1] ? "</em>" : ""), "");
}

/* ---------- what is known of a word, shown on the word itself ---------- */
/** Ways of looking at one text: [key, name]; the first shows the text alone. The script shows the bar; without it the text reads as it is. */
export const lenses = (L, on = L[0]?.[0], go = []) => (L.length < 2 && !go.length ? "" : `<div class="lz" role="toolbar" aria-label="ما يظهر على النص"${L.length < 2 ? "" : " hidden"}>${L.length < 2 ? "" : L.map(([k, t]) => `<button type="button" data-lens="${k}" aria-pressed="${k === on}">${t}</button>`).join("")}${go.map(([t, h]) => `<a class="lz-go" href="${esc(h)}" data-keep>${t}</a>`).join("")}</div>`);
const LETTER = { ا: "[اأإآٱء]", أ: "[اأإآٱ]", إ: "[اأإآٱ]", آ: "[اأإآٱ]", ٱ: "[اأإآٱ]", ي: "[يىئ]", ى: "[يىئ]", ه: "[هة]", ة: "[هة]", و: "[وؤ]" };
const MARKS_OPT = "[\\u064b-\\u0652\\u0670\\u0640\\u06e1]*";
/** Where a word stands in a text, with or without its vowels, the hamza written either way; never inside a place already taken. */
export function findWord(t, w, taken = []) {
  const L = [...bareWord(String(w)).replace(/[^\p{L}\s]/gu, "").trim()]; if (L.length < 2) return null;
  const body = L.map((ch) => (/\s/.test(ch) ? "\\s+" : (LETTER[ch] ?? ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) + MARKS_OPT)).join("");
  for (const re of [new RegExp(`(?<![\\p{L}\\p{M}])${body}(?![\\p{L}])`, "gu"), ...(L.length > 3 ? [new RegExp(body, "gu")] : [])]) {
    let m; while ((m = re.exec(t))) { const s = m.index, e = s + m[0].length; if (!taken.some(([a, b]) => s < b && e > a)) return [s, e]; }
  }
  return null;
}
/** A text with its marks: items { t: the words, a: the opening tag }. The Quran inside keeps its brackets and is never marked. */
export function marked(t, items = []) {
  const R = [...String(t).matchAll(/﴿[^﴾]*﴾/g)].map((m) => [m.index, m.index + m[0].length, '<q class="qa">', "</q>"]);
  for (const x of items) { const r = findWord(t, x.t, R); if (r) R.push([r[0], r[1], x.a, "</span>"]); }
  R.sort((a, b) => a[0] - b[0]); let o = "", at = 0;
  for (const [s, e, a, z] of R) { o += esc(t.slice(at, s)) + a + esc(t.slice(s, e)) + z; at = e; }
  return o + esc(t.slice(at));
}
/** One mark: k the lens it belongs to, m what it says when touched, c its colour. */
export const mk = (k, m, c = "") => `<span class="mk k-${k}" data-k="${k}" data-m="${esc(m)}"${c ? ` style="--c:${c}"` : ""} tabindex="-1">`;
/** The colours of the kinds of figures of speech, and of the kinds of names: one colour a kind, the same on every page. */
export const HUE = { simile: "var(--h1)", metaphor: "var(--h2)", metonymy: "var(--h3)", antithesis: "var(--h4)", contrast: "var(--h4)", wordplay: "var(--h5)", person: "var(--h2)", place: "var(--h3)", tribe: "var(--h1)", book: "var(--h5)", group: "var(--h1)", day: "var(--h4)" };
/** The key under a marked text: each kind with its colour, shown only while its lens is on. */
export const lensKey = (k, L) => (L.length ? `<p class="lzk lzk-${k}">${[...new Map(L)].map(([t, c]) => `<span style="--c:${c}">${t}</span>`).join("")}</p>` : "");
/** A thing said about one line, set beside it on a wide page and under it on a phone. */
export const margin = (main, note) => (note ? `<div class="mg"><div class="mg-t">${main}</div><aside class="mg-n">${note}</aside></div>` : main);
/** The state of a word in its sentence from its parsing: raised, set, drawn, or cut short. */
export const CASE = (s) => (/مجزوم|جزمه|الجزم/.test(s) ? "jz" : /مرفوع|رفعه|الرفع|في محل رفع/.test(s) ? "rf" : /منصوب|نصبه|النصب|في محل نصب/.test(s) ? "ns" : /مجرور|جره|الجر|في محل جر/.test(s) ? "jr" : "bn");
/** A short name for what the parsing says the word is: the words before the first «،» or «:». */
const roleOf = (s) => String(s).replace(/^[\s«»"]+/, "").split(/[،,:؛.(+]|\s(?:مرفوع|منصوب|مجرور|مجزوم|مبني|وعلامة)\s/)[0].trim().split(/\s+/).slice(0, 3).join(" ");
/** Words in a row, each with what is known of it under it: the parsing, coloured by its case, the whole parsing when touched. */
export const wordRow = (L, font = "q") => `<div class="wr wr-${font}">${L.map(([w, s]) => { const c = CASE(s); return `<span class="wr-w c-${c}" tabindex="0" title="${esc(s)}"><b>${esc(w)}</b><small>${esc(roleOf(s))}</small><i>${esc(s)}</i></span>`; }).join("")}</div>`;
export const CASE_KEY = '<p class="wr-k"><span class="c-rf">رفع</span><span class="c-ns">نصب</span><span class="c-jr">جر</span><span class="c-jz">جزم</span><span class="c-bn">مبني أو لا محل له</span></p>';
/** A text with marks that may sit one inside another: spans [start, end, opening tag, closing tag?] counted in the text. One that crosses another is left out; the Quran inside is never marked. */
export function spanned(t, S = []) {
  t = String(t); const Q = [...t.matchAll(/﴿[^﴾]*﴾/g)].map((m) => [m.index, m.index + m[0].length, '<q class="qa">', "</q>"]), K = [...Q];
  for (const r of S.filter((r) => r && r[1] > r[0] && r[1] <= t.length).sort((a, b) => a[0] - b[0] || b[1] - a[1])) {
    if (Q.some(([a, b]) => r[0] < b && r[1] > a)) continue;
    if (K.some(([a, b]) => r[0] < b && r[1] > a && !((r[0] >= a && r[1] <= b) || (a >= r[0] && b <= r[1])))) continue;
    K.push([r[0], r[1], r[2], r[3] ?? "</span>"]);
  }
  const ev = K.flatMap((r, i) => [[r[0], 1, i, r[1] - r[0]], [r[1], 0, i, r[1] - r[0]]]).sort((x, y) => x[0] - y[0] || x[1] - y[1] || (x[1] ? y[3] - x[3] || x[2] - y[2] : x[3] - y[3] || y[2] - x[2]));
  let o = "", at = 0; for (const [p, open, i] of ev) { o += esc(t.slice(at, p)); at = p; o += open ? K[i][2] : K[i][3]; }
  return o + esc(t.slice(at));
}
/** A part that opens and closes: its name, one line of what is in it, and the part itself. */
export const foldOpen = (id, t, body, sub = "", open = false) => (body ? `<details class="od fo" id="${id}"${open ? " open" : ""}><summary><b>${t}</b>${sub ? `<span>${sub}</span>` : ""}</summary><div>${body}</div></details>` : "");

/** A chain of men as one line of circles, from the book's author to the last; above each the year he died, under it his name. */
export const chainLine = (N) => (N.length < 2 ? "" : `<ol class="cl" style="--n:${N.length}">${N.map((m, i) => `<li${m.pb ? ' class="cl-p"' : ""}>${m.href ? `<a href="${esc(m.href)}">` : "<span>"}<small>${m.year ? num(m.year) : ""}</small><i>${m.pb ? "" : num(i + 1)}</i><b>${esc(m.name)}</b>${m.href ? "</a>" : "</span>"}</li>`).join("")}</ol>`);
/** The beats of the feet of Arabic verse: a dot a moving letter alone, a bar a moving letter with a still one. */
const BEATS = { "فعولن": "sll", "فعولُ": "sls", "فعو": "sl", "مفاعيلن": "slll", "مفاعلن": "slsl", "مفاعيلُ": "slls", "فاعلن": "lsl", "فعِلن": "ssl", "فعلن": "ssl", "فاعلاتن": "lsll", "فعلاتن": "ssll", "فاعلاتُ": "lsls", "فالاتن": "lll", "مستفعلن": "llsl", "متفعلن": "slsl", "مستعلن": "lssl", "مفتعلن": "lssl", "مفاعلتن": "slssl", "متفاعلن": "sslsl", "مفعولات": "llls", "مفعولن": "lll", "فعْلن": "ll", "فاعلْ": "ls", "فعولْ": "sll" };
export const foot = (f, odd) => { const p = BEATS[f] ?? BEATS[f.replace(/[\u064b-\u0652]/g, "")] ?? ""; return `<span class="tf${odd ? " odd" : ""}"${odd ? ' title="تغيّرت عن أكثر ما في القصيدة"' : ""}>${p ? `<span class="bt" aria-hidden="true">${[...p].map((c) => `<i class="${c}"></i>`).join("")}</span>` : ""}<small>${esc(f)}</small></span>`; };
