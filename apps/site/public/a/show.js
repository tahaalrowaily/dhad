/* «كيف نتحقق من كل كلمة؟»: seven short scenes, one for each kind of text, loaded when the reader comes near them.
 * Each kind is checked the way it is built: a printed page by its dots, a verse by its metre, an ayah by what each word is
 * tied to, a hadith by its chain, a word by its root, a quotation by its source, a translation by its original.
 * All tell one story: two AIs work alone, they differ in one point, a third settles it. Every example is true. */
const NS = "http://www.w3.org/2000/svg", EASE = "cubic-bezier(.22,.8,.2,1)", CAM = "cubic-bezier(.65,0,.15,1)", FT = '"Noto Naskh Arabic",serif', FQ = '"Amiri Quran",Amiri,serif', FU = "Alexandria,sans-serif", FL = 'Georgia,"Times New Roman",serif';
const AI = { one: "الذكاء الأول", two: "الذكاء الثاني", ink: "الذكاء الثالث" };
const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];

/* ---------- drawing ---------- */
class Stage {
  constructor(st, R) {
    this.st = st; this.R = R; this.w = st.clientWidth; this.s = this.w < 620; this.h = this.s ? 372 : 430; st.style.height = this.h + "px";
    const was = [...st.children]; this.first = was.some((e) => e.matches(".sh-pg")); st.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 ${this.w} ${this.h}" width="${this.w}" height="${this.h}"></svg>`); this.svg = st.lastChild;
    if (R.fast || this.first) was.forEach((e) => e.remove()); else for (const e of was) e.animate([{ opacity: 0 }], { duration: 240, easing: "ease-out", fill: "forwards" }).finished.finally(() => e.remove()); this.cam = this.g(this.svg); this.top = this.g(this.svg); this.cam.style.cssText = "transform-box:view-box;transform-origin:0 0"; this.at = [0, 0, 1];
  }
  el(name, a = {}, to = this.cam) { const e = document.createElementNS(NS, name); for (const k in a) e.setAttribute(k, a[k]); to.append(e); return e; }
  g(to = this.cam, cls = "") { return this.el("g", cls ? { class: cls } : {}, to); }
  /** A text, set by its middle. o: size, font, cls, to, anchor, weight, dir */
  t(x, y, s, o = {}) { const e = this.el("text", { x, y, class: "sh-t " + (o.cls ?? ""), "text-anchor": o.anchor ?? "middle", "font-size": o.size ?? 20, "font-family": o.font ?? FT, "font-weight": o.weight ?? 400, direction: o.dir ?? "rtl" }, o.to); e.textContent = s; return e; }
  path(d, cls = "", to) { return this.el("path", { d, class: "sh-p " + cls, pathLength: 1 }, to); }
  box(x, y, w, h, r = 8, cls = "", to) { return this.el("rect", { x, y, width: w, height: h, rx: r, class: cls }, to); }
  /** A small name in the colour of the AI it belongs to; x, y: its middle. */
  tag(x, y, who, to = this.top) { const g = this.g(to, "sh-tag c-" + who), t = this.t(0, 0, AI[who], { size: 13.5, font: FU, weight: 500, to: g }), w = t.getBBox().width + 22; g.prepend(this.box(-w / 2, -18, w, 27, 13.5, "", g)); g.setAttribute("transform", `translate(${Math.min(this.w - w / 2 - 1, Math.max(w / 2 + 1, x))} ${y})`); return g; }
  /** Look at a point: it comes to the middle (or to cx, cy), drawn k times as large. */
  look(x, y, k, ms = 1000, cx = this.w / 2, cy = this.h / 2) { const f = (a) => `translate(${a[0]}px,${a[1]}px) scale(${a[2]})`, n = [cx - x * k, cy - y * k, k]; this.R.to(this.cam, [{ transform: f(this.at) }, { transform: f(n) }], { duration: ms, easing: CAM }); this.at = n; }
  back(ms = 1000) { this.R.to(this.cam, [{ transform: `translate(${this.at[0]}px,${this.at[1]}px) scale(${this.at[2]})` }, { transform: "translate(0px,0px) scale(1)" }], { duration: ms, easing: CAM }); this.at = [0, 0, 1]; }
  show(e, delay = 0, ms = 400, y = 8) { for (const x of [e].flat()) x && this.R.to(x, [{ opacity: 0, translate: `0 ${y}px` }, { opacity: 1, translate: "0 0" }], { duration: ms, delay }); return e; }
  hide(e, delay = 0, ms = 300) { for (const x of [e].flat()) x && this.R.to(x, [{ opacity: 0 }], { duration: ms, delay, fill: "forwards" }); }
  /** Drawn, and not seen until its turn. */
  off(e) { for (const x of [e].flat()) this.R.to(x, [{ opacity: 0 }, { opacity: 0 }], { duration: 1 }); return e; }
  dim(e, o = 0.16, ms = 400) { for (const x of [e].flat()) x && this.R.to(x, [{ opacity: o }], { duration: ms, fill: "forwards" }); }
  draw(p, ms = 700, delay = 0) { this.R.to(p, [{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], { duration: ms, delay, easing: "ease-in-out" }); return p; }
  undraw(p, ms = 450) { this.R.to(p, [{ strokeDashoffset: 0 }, { strokeDashoffset: -1 }], { duration: ms, easing: "ease-in", fill: "forwards" }); this.hide(p, ms - 60, 80); }
  pop(e, delay = 0, ms = 420) { for (const x of [e].flat()) { x.style.cssText += ";transform-box:fill-box;transform-origin:center"; this.R.to(x, [{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.12, offset: 0.65 }, { opacity: 1, scale: 1 }], { duration: ms, delay }); } return e; }
  shake(e) { this.R.to(e, [{ translate: "0 0" }, { translate: "-6px 0" }, { translate: "6px 0" }, { translate: "-4px 0" }, { translate: "0 0" }], { duration: 420, easing: "linear" }); }
  /** The yellow that says «trusted», laid behind what it marks, from right to left. */
  mark(e, delay = 0, o = {}) { const L = [e].flat(), b = L.map((x) => x.getBBox()), px = o.px ?? 10, py = o.py ?? 2, x = Math.min(...b.map((a) => a.x)) - px, y = Math.min(...b.map((a) => a.y)) - py + (o.dy ?? 0), w = Math.max(...b.map((a) => a.x + a.width)) + px - x, h = Math.max(...b.map((a) => a.y + a.height)) + py + (o.dh ?? 0) - y; const r = this.box(x, y, w, h, o.r ?? 8, "sh-mark", L[0].parentNode); L[0].parentNode.insertBefore(r, L[0].parentNode.firstChild); r.style.cssText = "transform-box:fill-box;transform-origin:100% 50%"; this.R.to(r, [{ transform: "scaleX(0)" }, { transform: "none" }], { duration: o.ms ?? 600, delay, easing: CAM }); for (const x of L) this.R.to(x, [{ fill: "#111" }], { duration: 250, delay: delay + 120, fill: "forwards" }); return r; }
}
const mid = (e) => { const b = e.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2, b.width, b.height]; };
/** Words set one after another from the right, in one line about the middle. Returns the text elements. */
function row(S, words, y, o = {}) {
  const m = words.map((w) => S.t(0, y, w, o)), W = m.map((e) => e.getBBox().width), gap = o.gap ?? (o.size ?? 20) * 0.32, all = W.reduce((a, b) => a + b, 0) + gap * (m.length - 1), k = o.fit && all > o.fit ? o.fit / all : 1;
  if (k < 1) { m.forEach((e) => e.remove()); return row(S, words, y, { ...o, size: (o.size ?? 20) * k, gap: gap * k, fit: 0 }); }
  let x = (o.cx ?? S.w / 2) + all / 2; m.forEach((e, i) => { const at = o.dir === "ltr" ? S.w - x + all - all : 0; e.setAttribute("x", x - W[i] / 2 + at * 0); x -= W[i] + gap; }); return m;
}

/* ================= صفحة: from the whole printed page down to one dot ================= */
const SADR = ["على", "قدر", "أهل", "العزم", "تأتي", "العزائم"];
async function scan(S, R, say, D) {
  const ph = S.h - 12, pw = ph * 1200 / 1622, px = (S.w - pw) / 2, py = 4, u = 0.29 * pw / 1000, lx = px + 0.49 * pw, ly = py + (0.552 - 0.0195) * ph, dim = [];
  const card = S.box(px, py, pw, ph, 4, "sh-card"), im = S.el("image", { href: D.pic, x: px, y: py, width: pw, height: ph, class: "sh-im" }), L = S.el("g", { transform: `translate(${lx} ${ly}) scale(${u})`, class: "sh-ink" });
  const W = D.line.map((l) => S.el("path", { d: l[3] }, L)), z = W[5]; if (!S.first) S.show([card, im, L], 0, 450, 0); await R.wait(1250);
  /* down to the line */
  const k1 = (S.w * (S.s ? 0.94 : 0.8)) / (0.9 * 1000 * u), y1 = S.s ? 78 : 104; S.look(lx + 485 * u, ly + D.h * u / 2, k1, 1250, S.w / 2, y1); S.hide([card, im], 450, 600); await R.wait(1200); say(0);
  const size = S.s ? 25 : 54, rows = [["one", "العزائم", S.s ? 180 : 232], ["two", "العرائم", S.s ? 256 : 330]].map(([who, last, y], j) => { const t = row(S, [...SADR.slice(0, 5), last], y, { size, cls: "c-" + who, to: S.top, fit: S.w - 16, gap: size * 0.34 }); S.show(S.tag(S.w / 2, y - size * (S.s ? 1.35 : 1.12), who), j * 350); t.forEach((e, i) => S.show(e, 150 + j * 350 + i * 190, 300)); return t; });
  await R.wait(2100); say(1);
  /* where they are one, the colour goes; the word they differ in stays */
  rows.forEach((t) => S.dim(t.slice(0, 5), 0.18)); S.dim(W.slice(0, 5), 0.2); await R.wait(800);
  const tags = $$(".sh-tag", S.top); S.hide([...rows.flat(), ...tags], 0, 300); S.hide(W.slice(0, 5), 0, 500);
  const b = z.getBBox(), k2 = Math.min(S.w * 0.6 / (b.width * u), (S.s ? 170 : 230) / (b.height * u)), zy = S.s ? 112 : 138; S.look(lx + (b.x + b.width / 2) * u, ly + (b.y + b.height / 2) * u, k2, 1100, S.w / 2, zy);
  const dx = S.w / 2 + (118 - b.x - b.width / 2) * u * k2, dy = zy + (90 - b.y - b.height / 2) * u * k2; await R.wait(1000); const ring = S.el("circle", { cx: dx, cy: dy, r: S.s ? 12 : 16, class: "sh-ring" }, S.top); S.pop(ring);
  await R.wait(450); const c = choose(S, R, "ز", "ر", S.h - (S.s ? 78 : 88), { big: 1, h: S.s ? 80 : 96 }); await R.wait(1500); say(2); c.third(); R.to(ring, [{ scale: 1 }, { scale: 1.35 }, { scale: 1 }], { duration: 500, iterations: 2 }); await R.wait(1500);
  S.hide([ring, ...c.all], 0, 300); W.slice(0, 5).forEach((e) => R.to(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 500 })); S.look(lx + 485 * u, ly + D.h * u / 2, k1, 1000, S.w / 2, S.s ? 110 : 130); await R.wait(950);
  const f = row(S, SADR, S.s ? 248 : 312, { size: S.s ? 30 : 64, to: S.top, fit: S.w - 30, gap: S.s ? 9 : 19 }); S.show(f, 0, 350); S.mark(f, 250, { dy: S.s ? 3 : 7, dh: S.s ? 1 : 2 }); await R.wait(700); say(3);
}
/** Two answers side by side, each with the AI that gave it; then the third joins the first. */
function choose(S, R, a, b, y, o = {}) {
  const w = o.w ?? (S.s ? Math.min(158, S.w / 2 - 8) : 220), h = o.h ?? (S.s ? 70 : 84), gap = S.s ? 10 : 22, all = [];
  const one = (txt, who, x, delay) => { const g = S.g(S.top, "sh-op c-" + who), r = S.box(x - w / 2, y - h / 2, w, h, 16, "", g), t = S.t(x, y + (o.big ? (S.s ? 22 : 28) : 22), txt, { size: o.big ? (S.s ? 42 : 54) : S.s ? 23 : 31, to: g }), n = S.tag(x, y - h / 2 + 2, who, g); t.setAttribute("y", y + (o.big ? (S.s ? 7 : 8) : S.s ? 19 : 22)); all.push(g); S.show(g, delay, 420, 14); return { g, r, t, n, x }; };
  const A = one(a, "one", S.w / 2 + w / 2 + gap / 2, 0), B = one(b, "two", S.w / 2 - w / 2 - gap / 2, o.wait ?? 450);
  return { A, B, all, third() { const n = S.tag(A.x, y + h / 2 + 7, "ink"); all.push(n); S.R.to(n, [{ opacity: 0, translate: "0 34px" }, { opacity: 1, translate: "0 0" }], { duration: 520 }); S.R.to(A.r, [{ fill: "var(--mark)", stroke: "var(--mark)" }], { duration: 300, delay: 480, fill: "forwards" }); S.R.to(A.t, [{ fill: "#111" }], { duration: 300, delay: 480, fill: "forwards" }); S.dim(B.g, 0.32, 500); } };
}

/* ================= بيت: the syllables must fit the metre ================= */
const FEET = [["فعولن", [["عَ", 0], ["لَى", 1], ["قَدْ", 1]]], ["مفاعيلن", [["رِ", 0], ["أَهْ", 1], ["لِلْ", 1], ["عَزْ", 1]]], ["فعولن", [["مِ", 0], ["تَأْ", 1], ["تِلْ", 1]]], ["مفاعلن", [["عَ", 0], ["زَا", 1], ["ئِ", 0], ["مُو", 1]]]];
async function meter(S, R, say, D) {
  const verse = row(S, D.sadr, S.s ? 62 : 96, { size: S.s ? 33 : 66, fit: S.w - 12 }); S.show(verse, 0, 450); await R.wait(700); say(0);
  const SH = S.s ? 25 : 35, LO = S.s ? 47 : 65, H = S.s ? 46 : 62, G = S.s ? 4 : 6, FG = S.s ? 18 : 24, lines = S.s ? [[0, 1], [2, 3]] : [[0, 1, 2, 3]], slot = [], names = [];
  lines.forEach((ln, li) => {
    const w = ln.reduce((a, f) => a + FEET[f][1].reduce((b, s) => b + (s[1] ? LO : SH) + G, -G), 0) + FG * (ln.length - 1); let x = (S.w + w) / 2; const y = S.s ? 118 + li * 108 : 188;
    for (const f of ln) { const x0 = x; for (const [t, l] of FEET[f][1]) { const sw = l ? LO : SH; x -= sw; slot.push({ x, y, w: sw, l, t, f, hole: S.box(x, y, sw, H, 9, "sh-hole") }); x -= G; } const c = (x0 + x + G) / 2; names[f] = S.t(c, y + H + (S.s ? 27 : 34), FEET[f][0], { size: S.s ? 15 : 19, font: FU, weight: 500, cls: "mute" }); x -= FG - G; }
  });
  slot.forEach((s, i) => S.show(s.hole, i * 35, 300, 0)); S.show(names, 200);
  const tile = (x, y, w, t, cls = "", k = 1) => { const g = S.g(S.cam, "sh-tile " + cls); S.box(x + 1.5, y + 1.5, w - 3, H - 3, 8, "", g); S.t(x + w / 2, y + H * 0.64, t, { size: (S.s ? 18 : 25) * k, to: g }); return g; };
  const T = slot.map((s, i) => (i === 2 ? null : tile(s.x, s.y, s.w, s.t))); T.forEach((g, i) => g && R.to(g, [{ opacity: 0, translate: "0 -60px" }, { opacity: 1, translate: "0 0" }], { duration: 420, delay: 450 + i * 95, easing: "cubic-bezier(.3,1.25,.5,1)" })); await R.wait(2150); say(1);
  /* one place is left: the first fills it, the second brings two short beats where the metre wants a long one */
  const s = slot[2], k = S.s ? 1.9 : 2.3, cy = S.s ? 190 : 235; S.look(s.x + s.w / 2 + (S.s ? 16 : 26), s.y + H / 2, k, 950, S.w / 2, cy); S.hide(verse, 0, 350); T.forEach((g, i) => g && i > 2 && S.dim(g, S.s && slot[i].f > 1 ? 0 : 0.25)); if (S.s) S.hide([...slot.filter((x) => x.f > 1).map((x) => x.hole), names[2], names[3]]); await R.wait(900);
  const X = S.w / 2 - (S.s ? 16 : 26) * k, up = cy - H * k / 2 - 16, n1 = S.show(S.tag(X, up, "one")), a = tile(s.x, s.y, s.w, "قَدْ", "c-one"); R.to(a, [{ opacity: 0, translate: "0 -50px" }, { opacity: 1, translate: "0 0" }], { duration: 480 }); await R.wait(1150);
  S.hide(n1); R.to(a, [{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: "0 -50px" }], { duration: 300 }); await R.wait(260);
  const n2 = S.show(S.tag(X, up, "two")), b1 = tile(s.x + s.w - SH, s.y, SH, "قَ", "c-two"), b2 = tile(s.x + s.w - SH * 2 - 2, s.y, SH, "دَ", "c-two"); for (const [j, b] of [b1, b2].entries()) R.to(b, [{ opacity: 0, translate: "0 -50px" }, { opacity: 1, translate: "0 0" }], { duration: 420, delay: j * 170 });
  await R.wait(620); R.to(s.hole, [{ stroke: "var(--two)" }], { duration: 150, fill: "forwards" }); S.shake(b1); S.shake(b2); await R.wait(1150); say(2);
  S.hide(n2); for (const b of [b1, b2]) R.to(b, [{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: "0 46px" }], { duration: 380, easing: "ease-in" }); await R.wait(300); R.to(s.hole, [{ stroke: "var(--line2)" }], { duration: 150, fill: "forwards" });
  const n3 = S.show(S.tag(X, up, "ink")), z = tile(s.x, s.y, s.w, "قَدْ"); R.to(z, [{ opacity: 0, translate: "0 -50px" }, { opacity: 1, translate: "0 0" }], { duration: 480, easing: "cubic-bezier(.3,1.35,.5,1)" }); await R.wait(1100);
  S.hide(n3); S.back(900); [...T, ...slot.map((x) => x.hole), ...names].forEach((g) => g && R.to(g, [{ opacity: 1 }], { duration: 500, fill: "forwards" })); R.to(verse[0], [{ opacity: 1 }], { duration: 1, fill: "forwards" }); verse.forEach((e) => R.to(e, [{ opacity: 1 }], { duration: 500, fill: "forwards" })); await R.wait(900);
  T[2] = z; T.forEach((g, i) => { R.to($("rect", g), [{ fill: "var(--mark)" }], { duration: 220, delay: i * 85, fill: "forwards" }); R.to($("text", g), [{ fill: "#111" }], { duration: 220, delay: i * 85, fill: "forwards" }); R.to(g, [{ translate: "0 0" }, { translate: "0 -7px" }, { translate: "0 0" }], { duration: 300, delay: i * 85 }); }); await R.wait(1250); say(3);
}

/* ================= آية: what each word is tied to ================= */
async function irab(S, R, say) {
  const y = S.s ? 196 : 228, w = row(S, ["الْحَمْدُ", "لِلَّهِ", "رَبِّ", "الْعَالَمِينَ"], y, { size: S.s ? 37 : 82, font: FQ, fit: S.w - 14, gap: S.s ? 17 : 52 }), X = w.map((e) => mid(e)[0]), base = y + (S.s ? 34 : 66), over = y - (S.s ? 50 : 100);
  S.show(w, 0, 500); await R.wait(900); say(0);
  const e = S.s ? 5 : 11, under = (i, j, d) => `M${X[i] + e} ${base}C${X[i] + e} ${base + d} ${X[j] - e} ${base + d} ${X[j] - e} ${base}`, lab = (i, j, d, t, cls = "", up = 0) => { const g = S.g(S.cam, "sh-lab " + cls), e = S.t((X[i] + X[j]) / 2, up ? over - d * 0.75 + 7 : base + d * 0.75 + 7, t, { size: S.s ? 17 : 25, to: g }), b = e.getBBox(); g.prepend(S.box(b.x - 7, b.y + b.height * 0.12, b.width + 14, b.height * 0.8, 7, "", g)); return g; };
  const d1 = S.s ? 58 : 92, d2 = S.s ? 98 : 92, d3 = S.s ? 58 : 92, done = [];
  for (const [i, j, d, t] of [[1, 0, d2, "جار ومجرور"], [2, 1, d1, "نعت"]]) { const g = S.g(S.cam), a = S.path(under(i, j, d), "c-one mix", g), b = S.path(under(i, j, d), "c-two mix", g); S.draw(a, 600); S.draw(b, 600, 330); const L = lab(i, j, d, t); g.append(L); S.show(L, 650); done.push(g); await R.wait(850); }
  /* the last word: two answers, each a tie to another word */
  const blue = S.path(under(3, 2, d3), "c-one"), up = S.s ? 52 : 84, red = S.path(`M${X[3]} ${over}C${X[3]} ${over - up} ${X[1]} ${over - up} ${X[1]} ${over}`, "c-two"), zx = (X[1] + X[3]) / 2, zy = y, mx = S.s ? zx : S.w / 2; S.off([blue, red]);
  S.look(zx, y, 1, 800, mx, zy); S.dim([w[0], ...done], 0.14); await R.wait(700); const lb = lab(3, 2, d3, "مضاف إليه", "c-one"), lr = S.off(lab(3, 1, up, "نعت", "c-two", 1)), to = (x) => mx + x - zx, yb = base + d3 * 0.75 + (S.s ? 34 : 44), yr = over - up * 0.75 - (S.s ? 22 : 30);
  const n1 = S.tag(to((X[2] + X[3]) / 2), yb, "one"); S.draw(blue, 650); S.show([lb, n1], 450); await R.wait(1000); const n2 = S.tag(to((X[1] + X[3]) / 2), yr, "two"); S.draw(red, 650); S.show([lr, n2], 450); say(1); await R.wait(1700); say(2);
  const ink = S.path(under(3, 2, d3), "c-ink"), n3 = S.tag(to((X[2] + X[3]) / 2), yb, "ink"); S.cam.append(lb); S.hide(n1, 0, 200); S.show(n3, 150); S.draw(ink, 750, 150); await R.wait(950); S.undraw(red); S.hide([lr, n2]); const t = $("text", lb); R.to(t, [{ fill: "var(--ink)" }], { duration: 200, fill: "forwards" }); await R.wait(700);
  S.hide([n3, blue]); S.back(850); [w[0], ...done].forEach((e) => R.to(e, [{ opacity: 1 }], { duration: 500, fill: "forwards" })); await R.wait(800);
  [...done.map((g) => $(".sh-lab", g)), lb].forEach((g, i) => { R.to($("rect", g), [{ fill: "var(--mark)" }], { duration: 260, delay: i * 190, fill: "forwards" }); R.to($("text", g), [{ fill: "#111" }], { duration: 260, delay: i * 190, fill: "forwards" }); }); await R.wait(750); say(3);
}

/* ================= حديث: a chain of men, and one link that could be two ================= */
const MEN = ["الحميدي", "سفيان", "يحيى بن سعيد", "محمد بن إبراهيم", "علقمة", "عمر بن الخطاب"];
async function isnad(S, R, say) {
  const inside = (e) => { const b = e.getBBox(), d = b.x < 1 ? 1 - b.x : b.x + b.width > S.w - 1 ? S.w - 1 - b.x - b.width : 0; e.setAttribute("x", Number(e.getAttribute("x")) + d); };
  const y = S.s ? 170 : 205, pad = S.s ? 34 : 84, step = (S.w - pad * 2) / 5, X = MEN.map((_, i) => S.w - pad - i * step), links = [], dots = [], names = [];
  const matn = S.t(S.w / 2, S.s ? 338 : 372, "«إنما الأعمال بالنيات وإنما لكل امرئ ما نوى»", { size: S.s ? 17 : 29 }), mb = matn.getBBox(); if (mb.width > S.w - 8) matn.setAttribute("font-size", (S.s ? 17 : 29) * (S.w - 8) / mb.width);
  MEN.forEach((n, i) => { if (i) links.push(S.path(`M${X[i - 1]} ${y}L${X[i]} ${y}`, "c-line")); }); MEN.forEach((n, i) => { dots.push(S.el("circle", { cx: X[i], cy: y, r: S.s ? 8 : 12, class: "sh-dot" })); names.push(S.t(X[i], S.s ? (i % 2 ? y + 34 : y - 20) : y + 46, n, { size: S.s ? (S.w < 330 ? 12.8 : 15.5) : 23 })); inside(names[i]); });
  links.forEach((l, i) => S.draw(l, 260, i * 170)); dots.forEach((d, i) => S.pop(d, i * 170, 350)); names.forEach((n, i) => S.show(n, 60 + i * 170)); S.show(matn, 700); await R.wait(1300); say(0);
  /* the two go along the chain together, and stop at one name */
  for (const [who, dly] of [["one", 0], ["two", 320]]) dots.forEach((d, i) => { if (i === 1) return; const r = S.el("circle", { cx: X[i], cy: y, r: S.s ? (who === "one" ? 12 : 15.5) : who === "one" ? 18 : 24, class: "sh-o c-" + who }); S.pop(r, dly + i * 200, 320); S.hide(r, 1900); R.to(d, [{ fill: "var(--ink)" }], { duration: 200, delay: dly + i * 200, fill: "forwards" }); }); await R.wait(2100);
  const k = S.s ? 1.0 : 1.25, cx = S.w / 2, far = S.s ? S.w * 0.36 : S.w * 0.31, x0 = cx + far, x1 = cx - far, yy = S.s ? 182 : 205;
  S.hide([names, dots, links, matn].flat(), 0, 380); say(1); await R.wait(350);
  const T = S.top, up = yy - (S.s ? 62 : 78), dn = yy + (S.s ? 62 : 78);
  const who2 = (x, n) => { const e = S.t(x, yy + (S.s ? 6 : 9), n, { size: S.s ? 17 : 28, to: T }); e.style.cssText = "transform-box:fill-box;transform-origin:center"; inside(e); return [e]; }, H = who2(x0, "الحميدي"), Y = who2(x1, "يحيى بن سعيد"); S.show([...H, ...Y], 0, 400, 0);
  const cur = (xa, xb, yb) => { const s = yy + (yb > yy ? 1 : -1) * (S.s ? 19 : 28); return `M${xa} ${s}C${xa} ${yb} ${xa} ${yb} ${xb} ${yb}`; }, card = (yv, n, d, who) => { const g = S.g(T, "sh-op c-" + who), w = S.s ? 142 : 250, h = S.s ? 66 : 92; S.box(cx - w / 2, yv - h / 2, w, h, 16, "", g); S.t(cx, yv + (S.s ? 4 : 6), n, { size: S.s ? 19.5 : 30, to: g }); S.t(cx, yv + (S.s ? 24 : 34), d, { size: S.s ? 13 : 15.5, font: FU, cls: "mute", to: g }); S.tag(cx, yv - h / 2 + 3, who, g); return { g, l: cx - w / 2, r: cx + w / 2 }; };
  const a = card(up, "سفيان بن عيينة", "ت ١٩٨ هـ", "one"), al = [S.path(cur(x0, a.r, up), "c-one", T), S.path(cur(x1, a.l, up), "c-one", T)]; T.prepend(...al); S.show(a.g, 100, 420, 12); al.forEach((p) => S.draw(p, 600, 380)); await R.wait(1250);
  const b = card(dn, "سفيان الثوري", "ت ١٦١ هـ", "two"), bl = [S.path(cur(x0, b.r, dn), "c-two dash", T), S.path(cur(x1, b.l, dn), "c-two", T)]; T.prepend(...bl); S.show(b.g, 0, 420, 12); S.draw(bl[1], 600, 280); S.show(bl[0], 420, 400, 0); await R.wait(1500); say(2);
  /* the third opens the book of narrators: al-Humaydi was the closest of Ibn Uyayna's students */
  const q = S.g(T, "sh-q"), qt = S.t(0, 0, "«أجلّ أصحاب ابن عيينة»", { size: S.s ? 16 : 21, to: q }), qs = S.t(0, S.s ? 20 : 25, "تقريب التهذيب", { size: S.s ? 12.5 : 14, font: FU, cls: "mute", to: q }), qw = Math.max(qt.getBBox().width, qs.getBBox().width), qx = S.s ? S.w - qw / 2 - 4 : x0, qy = S.s ? 46 : 80; for (const e of [qt, qs]) e.setAttribute("x", qx); qt.setAttribute("y", qy); qs.setAttribute("y", qy + (S.s ? 20 : 25)); const n3 = S.tag(qx, qy - (S.s ? 24 : 34), "ink"); S.show([q, n3], 0, 500, -10); R.to(H[0], [{ scale: 1 }, { scale: 1.2 }, { scale: 1 }], { duration: 600, delay: 300 }); await R.wait(1500);
  S.hide([b.g, bl[0]]); S.undraw(bl[1]); R.to($("rect", a.g), [{ fill: "var(--mark)", stroke: "var(--mark)" }], { duration: 300, fill: "forwards" }); $$(":scope>text", a.g).forEach((t) => R.to(t, [{ fill: "#111" }], { duration: 300, fill: "forwards" })); await R.wait(1250);
  /* back: the whole chain, every man known */
  S.hide([a.g, ...al, ...H, ...Y, q, n3], 0, 350); await R.wait(330); names[1].textContent = "سفيان بن عيينة"; if (S.s) names[1].setAttribute("font-size", S.w < 330 ? 12.8 : 15); inside(names[1]); [names, dots, links, matn].flat().forEach((e) => R.to(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: "forwards" })); await R.wait(450);
  MEN.forEach((_, i) => { R.to(dots[i], [{ fill: "var(--mark)", stroke: "var(--ink)" }], { duration: 200, delay: i * 110, fill: "forwards" }); R.to(dots[i], [{ scale: 1 }, { scale: 1.5 }, { scale: 1 }], { duration: 360, delay: i * 110 }); }); await R.wait(1300); say(3);
}

/* ================= كلمة: a word goes back to its root ================= */
async function word(S, R, say) {
  const big = S.t(S.w / 2, S.s ? 88 : 112, "ميزان", { size: S.s ? 74 : 108 }); S.show(big, 0, 500); await R.wait(1000); say(0);
  const L = ["م", "ي", "ز", "ا", "ن"], sz = S.s ? 54 : 84, gp = S.s ? 8 : 14, all = 5 * sz + 4 * gp, ty = S.s ? 34 : 34, X = L.map((_, i) => (S.w + all) / 2 - sz / 2 - i * (sz + gp));
  const tile = (x, y, t, cls = "", to = S.cam) => { const g = S.g(to, "sh-let " + cls); S.box(x - sz / 2, y, sz, sz, 14, "", g); S.t(x, y + sz * 0.64, t, { size: sz * 0.56, to: g }); return g; };
  const T = L.map((t, i) => tile(X[i], ty, t)); S.hide(big, 0, 260); T.forEach((g, i) => R.to(g, [{ opacity: 0, translate: `${S.w / 2 - X[i]}px 0` }, { opacity: 1, translate: "0 0" }], { duration: 620 })); await R.wait(900);
  /* each takes three letters, and takes them differently */
  const r3 = (cx) => [1, 0, -1].map((d) => cx + d * (sz + gp)), yA = S.s ? 170 : 206, half = S.s ? 0 : S.w / 4, rw = (3 * sz + 2 * gp) / 2, pick = (who, from, to, cx, y, dly) => { const C = r3(cx); return from.map((i, j) => { const g = tile(C[j], y, L[i], "c-" + who, S.top); R.to(g, [{ opacity: 0, translate: `${X[i] - C[j]}px ${ty - y}px` }, { opacity: 1, translate: "0 0" }], { duration: 650, delay: dly + j * 150 }); if (to[j] !== L[i]) { const t = $("text", g); R.later(dly + j * 150 + 760, () => { t.textContent = to[j]; }); R.to(g, [{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 360, delay: dly + j * 150 + 640 }); g.style.cssText += ";transform-box:fill-box;transform-origin:center"; } return g; }); };
  const cA = S.s ? S.w / 2 : S.w / 2 + half * 0.82, cB = S.s ? S.w / 2 : S.w / 2 - half * 0.82, yB = S.s ? yA + sz + 44 : yA;
  const A = pick("one", [1, 2, 4], ["و", "ز", "ن"], cA, yA, 0), n1 = S.show(S.tag(S.s ? cA + rw - 20 : cA, yA - (S.s ? 7 : 22), "one"), 0); await R.wait(1500);
  const B = pick("two", [0, 1, 2], ["م", "ي", "ز"], cB, yB, 0), n2 = S.show(S.tag(S.s ? cB + rw - 20 : cB, yB - (S.s ? 7 : 22), "two"), 0); await R.wait(1250); say(1); await R.wait(1300); say(2);
  /* the dictionary says what the word was */
  S.dim([...B, n2], 0.22); S.hide(T, 0, 300); const q = S.t(S.w / 2, S.s ? 62 : 84, "«أصله مِوْزان، انقلبت الواو ياءً»", { size: S.s ? 22 : 36, to: S.top }), qs = S.t(S.w / 2, S.s ? 90 : 120, "الصحاح، الجوهري", { size: S.s ? 13.5 : 15, font: FU, cls: "mute", to: S.top }), n3 = S.tag(S.w / 2, S.s ? 26 : 32, "ink"); S.show([n3, q, qs], 250, 500, -10); await R.wait(2200);
  S.hide([...B, n1, n2, n3, q, qs], 0, 300); const C = r3(S.w / 2), top = S.s ? 60 : 62; A.forEach((g, j) => { R.to(g, [{ translate: "0 0" }, { translate: `${C[j] - r3(cA)[j]}px ${top - yA}px` }], { duration: 750, easing: CAM }); R.to($("rect", g), [{ fill: "var(--mark)", stroke: "var(--mark)" }], { duration: 300, delay: 400, fill: "forwards" }); R.to($("text", g), [{ fill: "#111" }], { duration: 300, delay: 400, fill: "forwards" }); }); await R.wait(700);
  /* and the root gathers its family */
  const fam = ["ميزان", "موازين", "وزن", "زِنة"], fy = S.s ? 262 : 320, fx = fam.map((_, i) => S.w / 2 + (1.5 - i) * (S.s ? (S.w - 70) / 3.2 : 190)), y0 = top + sz + 6; fam.forEach((f, i) => { const p = S.path(`M${S.w / 2} ${y0}C${S.w / 2} ${(y0 + fy) / 2} ${fx[i]} ${(y0 + fy) / 2} ${fx[i]} ${fy - (S.s ? 34 : 46)}`, "c-line", S.top); S.draw(p, 500, i * 90); S.show(S.t(fx[i], fy, f, { size: S.s ? 26 : 42, to: S.top }), 300 + i * 90); }); await R.wait(950); say(3);
}

/* ================= اقتباس: a quotation finds where it came from ================= */
async function quote(S, R, say, D) {
  const words = "ولا تجعل يدك مغلولة إلى عنقك".split(" "), ay = "وَلَا تَجْعَلْ يَدَكَ مَغْلُولَةً إِلَىٰ عُنُقِكَ".split(" "), size = S.s ? 26 : 50, qy = S.s ? 64 : 92;
  const lead = S.t(S.w / 2, S.s ? 24 : 34, "في «البخلاء»، الجاحظ", { size: S.s ? 14 : 16, font: FU, cls: "mute", to: S.top }), Q = row(S, words, qy, { size, fit: S.w - 14, gap: size * 0.3, to: S.top }); S.show(lead); S.show(Q, 100, 500); await R.wait(800);
  /* the 114 suras, each as tall as it is long */
  const n = 114, bw = S.w / n, floor = S.h - (S.s ? 14 : 16), mx = S.s ? 92 : 130, bars = D.ayat.map((c, i) => { const h = 5 + Math.sqrt(c / 286) * mx, e = S.box(S.w - (i + 1) * bw + bw * 0.14, floor - h, bw * 0.72, h, Math.min(2, bw * 0.3), "sh-bar"); e.style.cssText = "transform-box:fill-box;transform-origin:50% 100%"; R.to(e, [{ transform: "scaleY(0)" }, { transform: "none" }], { duration: 420, delay: i * 5 }); return { e, x: S.w - (i + 0.5) * bw, y: floor - h }; }); await R.wait(750); say(0);
  for (const [who, ids, d] of [["one", [2, 55, 111, 35, 8, 16], 0], ["two", [70, 17, 90, 5, 40, 24], 130]]) ids.forEach((i, j) => { const e = bars[i].e; R.to(e, [{ fill: "var(--line2)" }, { fill: `var(--${who})`, offset: 0.3 }, { fill: j === 5 ? `var(--${who})` : "var(--line2)" }], { duration: 330, delay: d + j * 260, fill: "forwards" }); }); await R.wait(1900); say(1);
  /* closer: two suras */
  const A = bars[16], B = bars[24], k = S.s ? 7.2 : 4.2, cx = (A.x + B.x) / 2, ky = S.s ? 1.15 : 0.95; R.to(S.cam, [{ transform: "translate(0px,0px) scale(1,1)" }, { transform: `translate(${S.w / 2 - cx * k}px,${S.h + 2 - floor * ky}px) scale(${k},${ky})` }], { duration: 1050, easing: CAM }); bars.forEach((b, i) => i !== 16 && i !== 24 && S.dim(b.e, 0.45)); S.hide(lead, 0, 250);
  const Q2 = Q, sx = (b) => S.w / 2 + (b.x - cx) * k, sy = (b) => S.h + 2 + (b.y - floor) * ky; await R.wait(950);
  const lab = (b, t, who, dly) => { const x = sx(b), y = S.s ? 206 : 266, p = S.path("M0 0", "c-" + who, S.top), g = S.g(S.top, "sh-op c-" + who), w = S.s ? 128 : 190, h = S.s ? 50 : 60, X = Math.min(S.w - w / 2 - 3, Math.max(w / 2 + 3, x + (who === "one" ? 1 : -1) * (S.s ? 34 : 34))); p.setAttribute("d", `M${S.w / 2} ${qy + (S.s ? 18 : 30)}C${S.w / 2} ${qy + (S.s ? 60 : 84)} ${X} ${qy + (S.s ? 30 : 40)} ${X} ${y - h - 14}`); const q = S.path(`M${x} ${y}L${x} ${sy(b) - 2}`, "c-" + who, S.top); S.draw(q, 350, dly + 500); S.box(X - w / 2, y - h, w, h, 14, "", g); S.t(X, y - h / 2 + (S.s ? 7 : 8), t, { size: S.s ? 19 : 27, to: g }); S.tag(X, y - h + 1, who, g); S.draw(p, 600, dly); S.show(g, dly + 350); return { p, g, q, X, y }; };
  const a = lab(A, "الإسراء ٢٩", "one", 0), b = lab(B, "الفرقان ٦٧", "two", 450); await R.wait(2000); say(2);
  /* the third lays the ayah under the quotation, word against word */
  S.hide([b.p, b.g, b.q, a.p], 0, 300); R.to(B.e, [{ fill: "var(--line2)", opacity: 0.45 }], { duration: 300, fill: "forwards" }); const V = ay.map((t, i) => S.t(Number(Q2[i].getAttribute("x")), qy + (S.s ? 50 : 76), t, { size: Number(Q2[i].getAttribute("font-size")) * 0.92, font: FQ, to: S.top })), n3 = S.tag(a.X, a.y + 13, "ink"); S.show(n3); V.forEach((e, i) => R.to(e, [{ opacity: 0, translate: "0 70px" }, { opacity: 1, translate: "0 0" }], { duration: 520, delay: 150 + i * 110 })); await R.wait(1400);
  S.mark(Q2, 0, { dy: size * 0.12, dh: size * 0.02, ms: 1000 }); await R.wait(1250); R.to($("rect", a.g), [{ fill: "var(--mark)", stroke: "var(--mark)" }], { duration: 300, fill: "forwards" }); R.to($(":scope>text", a.g), [{ fill: "#111" }], { duration: 300, fill: "forwards" }); await R.wait(500); say(3);
}

/* ================= ترجمة: every phrase is tied to its original ================= */
async function translate(S, R, say) {
  const E = ["In another moment", "down went Alice after it,", "never once considering", S.s ? ["how in the world she", "was to get out again."] : "how in the world she was to get out again."], A = ["وما هي إلا لحظة", "حتى نزلت أليس وراءه،", "ولم يخطر ببالها", "كيف ستخرج من هناك."], es = S.s ? 13.6 : 22, as = S.s ? 20 : 34, y0 = S.s ? 52 : 70, dy = S.s ? 82 : 98, mE = S.s ? 4 : 34, mA = S.w - (S.s ? 8 : 36), en = [], ar = [], Y = E.map((_, i) => y0 + i * dy);
  E.forEach((t, i) => { const L = [t].flat(), g = S.g(); L.forEach((x, j) => S.t(mE, Y[i] + (j - (L.length - 1) / 2) * es * 1.4 + es * 0.32, x, { size: es, font: FL, anchor: "start", dir: "ltr", to: g })); en.push(g); }); S.show(en, 0, 500); await R.wait(700); say(0);
  A.forEach((t, i) => ar.push(S.t(mA, Y[i] + as * 0.32, t, { size: as, anchor: "start", cls: i === 2 ? "c-ink" : "" }))); S.off(ar);
  const thr = (i, cls, x) => { const b = en[i].getBBox(), xa = b.x + b.width + (S.s ? 7 : 16), xb = x ?? ar[i].getBBox().x - (S.s ? 7 : 16); return S.path(`M${xa} ${Y[i]}C${(xa + xb) / 2} ${Y[i] - 9} ${(xa + xb) / 2} ${Y[i] + 9} ${xb} ${Y[i]}`, cls); };
  /* the first writes: three phrases, and leaves one out */
  const n1 = S.show(S.tag(mA - 60, S.s ? 18 : 22, "one")), P = []; for (const i of [0, 1, 3]) { S.show(ar[i], 0, 420); await R.wait(380); } S.hide(n1, 200); await R.wait(350);
  /* the second ties each phrase to its original */
  const n2 = S.show(S.tag(S.w / 2, S.s ? 18 : 22, "two")); for (const i of [0, 1]) { P[i] = thr(i, "c-two"); S.draw(P[i], 380); await R.wait(380); }
  const gapX = mA - (S.s ? 118 : 210), loose = S.path(`M${en[2].getBBox().x + en[2].getBBox().width + (S.s ? 7 : 16)} ${Y[2]}Q${(gapX + en[2].getBBox().width) / 2} ${Y[2] + 4} ${gapX} ${Y[2]}`, "c-two dash"), hole = S.box(gapX, Y[2] - (S.s ? 21 : 32), mA - gapX, S.s ? 42 : 64, 11, "sh-gap"); P[3] = thr(3, "c-two"); S.draw(P[3], 380); S.off([loose, hole]); await R.wait(250); S.show(loose, 0, 350, 0); S.show(hole, 120, 350, 0); say(1);
  S.hide(n2); S.dim([en[0], en[1], en[3], ar[0], ar[1], ar[3], P[0], P[1], P[3]], 0.16); S.shake(hole); const sy = Y[2], hx = (gapX + mA) / 2, n4 = S.tag(hx, sy - (S.s ? 30 : 56), "two"); S.show(n4, 250); await R.wait(1600); say(2);
  S.hide(n4, 0, 200); const n3 = S.show(S.tag(hx, sy - (S.s ? 30 : 56), "ink"), 150); R.to(ar[2], [{ opacity: 1, clipPath: "inset(-20% 0 -20% 100%)" }, { opacity: 1, clipPath: "inset(-20% 0 -20% -5%)" }], { duration: 850, delay: 250, easing: "linear", fill: "forwards" }); await R.wait(1000); S.hide([hole, loose]); P[2] = thr(2, "c-ink"); S.draw(P[2], 450); await R.wait(750);
  S.hide(n3); [en, ar, P].flat().forEach((e) => R.to(e, [{ opacity: 1 }], { duration: 450, fill: "forwards" })); P.forEach((p) => R.to(p, [{ stroke: "var(--ink)" }], { duration: 400, delay: 300, fill: "forwards" })); await R.wait(800); ar.forEach((e, i) => S.mark(e, i * 170, { dy: S.s ? 3 : 5, dh: S.s ? -1 : -2, ms: 420, px: S.s ? 7 : 11 })); await R.wait(950); say(3);
}

/* ---------- the words under the scenes ---------- */
const PLAY = { scan, meter, irab, isnad, word, quote, translate };
const SAY = {
  scan: ["ذكاءان يقرآن السطر، كلٌّ وحده", "اختلفا في نقطة", "ذكاء ثالث يقرأ الكلمة"],
  meter: ["ذكاءان يشكّلان البيت ويزنانه", "اختلفا في حركة تكسر الوزن", "ذكاء ثالث يزن البيت"],
  irab: ["ذكاءان يُعربان الآية، كلٌّ وحده", "اختلفا في إعراب «العالمين»", "ذكاء ثالث يُعربها"],
  isnad: ["ذكاءان يعرّفان برواة الحديث", "اختلفا: أيّ سفيان هذا؟", "ذكاء ثالث يرجع إلى تراجم الرواة"],
  word: ["ذكاءان يردّان الكلمة إلى جذرها", "اختلفا في الجذر", "ذكاء ثالث يرجع إلى المعجم"],
  quote: ["ذكاءان يبحثان عن مصدر الاقتباس", "اختلفا في السورة", "ذكاء ثالث يقابل النص كلمةً بكلمة"],
  translate: ["الذكاء الأول يترجم، والثاني يقابل بالأصل", "وجد الثاني جملة ساقطة", "ذكاء ثالث يكملها"],
};
/** What two have agreed on, and so what is trusted more: never the hadith or the Quran themselves, but the work done on them. */
const DONE = { scan: "النص", meter: "التشكيل", irab: "الإعراب", isnad: "التعريف", word: "الجذر", quote: "المصدر" };
class Run {
  constructor(fast) { this.fast = fast; this.A = []; this.T = []; this.dead = false; this.run = false; }
  wait(ms) { if (this.fast) return Promise.resolve(); return new Promise((ok, no) => { if (this.dead) return no(0); this.T.push(setTimeout(() => (this.dead ? no(0) : ok()), ms)); }); }
  later(ms, f) { if (this.fast) return f(); this.T.push(setTimeout(() => this.dead || f(), ms)); }
  to(e, f, o = {}) { if (!e || !f.length) return; const a = e.animate(f, { duration: 500, easing: EASE, fill: "both", ...o, ...(this.fast ? { duration: 1, delay: 0, iterations: 1 } : {}) }); if (this.fast) a.finish(); this.A.push(a); return a; }
  stop() { this.dead = true; this.T.forEach(clearTimeout); this.A.forEach((a) => a.pause()); }
}

/** box: the section. D: the traced line, the page's picture, the verse with its marks, the length of each sura. */
export default function start(box, D, calm) {
  const st = $(".sh-st", box), tabs = $$("[role=tab]", box), cap = $(".sh-c", box), bar = $(".sh-b", box), go = $("[data-play]", box), kinds = tabs.map((t) => t.dataset.k); let R, now = kinds[0], width = 0; go.hidden = calm;
  const caption = (k, i) => { cap.textContent = i < 3 ? SAY[k][i] : k === "translate" ? "عمل فيها ثلاثة، فصارت أوثق" : `اتفق اثنان، فصار ${DONE[k]} أوثق`; R.to(cap, [{ opacity: 0, translate: "0 6px" }, { opacity: 1, translate: "0 0" }], { duration: 350 }); trust(i); };
  /* how much it is trusted: one part for each AI that agrees, and it goes on growing */
  const trust = (i) => { const n = [0, 1, 1, 2][i]; $$("i", bar).forEach((e, j) => e.classList.toggle("on", j < n)); if (i === 3) { R.later(1500, () => { cap.textContent = "وكلما اتفق ذكاء آخر، زادت الثقة"; R.to(cap, [{ opacity: 0, translate: "0 6px" }, { opacity: 1, translate: "0 0" }], { duration: 350 }); }); for (let j = 2; j < 6; j++) R.later(1500 + (j - 1) * 260, () => $$("i", bar)[j].classList.add("on")); } };
  const halt = () => { R?.stop(); box.classList.remove("run"); go.setAttribute("aria-label", "أعد العرض"); };
  async function run(k, auto, fast = calm) {
    halt(); now = k; width = innerWidth; $$("[data-say]", box).forEach((p) => { p.hidden = p.dataset.say !== k; }); $("#sh-p", box).setAttribute("aria-labelledby", "sh-" + k); tabs.forEach((t) => { const on = t.dataset.k === k; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; if (on && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.parentNode.scrollTo({ left: t.offsetLeft - t.parentNode.clientWidth / 2 + t.offsetWidth / 2, behavior: calm ? "auto" : "smooth" }); });
    const r = (R = new Run(fast)); cap.textContent = ""; $$("i", bar).forEach((e) => e.classList.remove("on")); if (!fast) { box.classList.add("run"); go.setAttribute("aria-label", "أوقف العرض"); } const had = st.querySelector("svg:not(.sh-0)"), S = new Stage(st, r);
    try { if (had) await r.wait(200); await PLAY[k](S, r, (i) => caption(k, i), D); if (fast) return; await r.wait(5200); } catch (e) { if (e) console.error(k, e); return; }
    const next = kinds[kinds.indexOf(k) + 1]; if (auto && next) run(next, true); else { box.classList.remove("run"); go.setAttribute("aria-label", "أعد العرض"); }
  }
  box.addEventListener("click", (e) => { const t = e.target.closest("[role=tab]"); if (t) return void run(t.dataset.k, false); if (e.target.closest("[data-play]")) box.classList.contains("run") ? (halt(), run(now, false, true)) : run(now, true); });
  box.addEventListener("show-tab", (e) => run(e.detail, false));
  let rz; addEventListener("resize", () => { if (innerWidth === width) return; clearTimeout(rz); rz = setTimeout(() => run(now, false, true), 150); });
  let seen = false; const o = new IntersectionObserver((x) => { const on = x[0].isIntersecting && x[0].intersectionRatio > 0.5; if (on && !seen) { seen = true; run(now, true); } else if (!x[0].isIntersecting && box.classList.contains("run")) { halt(); run(now, false, true); } }, { threshold: [0, 0.55] });
  (document.fonts ? Promise.all(['400 30px "Noto Naskh Arabic"', '400 30px "Amiri Quran"', "500 14px Alexandria"].map((f) => document.fonts.load(f, "ضاد"))) : Promise.resolve()).finally(() => o.observe(box)); return { run };
}
