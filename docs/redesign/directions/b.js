/* ---------- ب  الممشى: you walk. Fourteen gates, one for each century; the books of each stand between them. ----------
   Scrolling is walking. A touched book comes to the hand, opens, and its page becomes the screen. */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = c => `rgb(${c.map(Math.round)})`;
/* the light of the walk: each century its own wall, neighbours close in hue, the far light always warm */
const LIGHT = [["#3d2a56", "#ffe0bd", "#cf5f3b"], ["#2b3f7a", "#ffe6cf", "#e08a3c"], ["#0f5a70", "#fff0cf", "#d25a38"], ["#0c6157", "#fff1c9", "#d8622f"], ["#2d6b3f", "#fdf3c4", "#e0a52c"], ["#75690f", "#ffeeb8", "#b8402a"], ["#a8551c", "#ffdfa0", "#1f6a66"], ["#8f302a", "#ffcf9c", "#e0a13c"], ["#6c1f46", "#f9c3ab", "#e58a5a"], ["#39246a", "#dcbcd6", "#e0708a"], ["#172b62", "#b3c0e6", "#6c98d8"], ["#0f4b74", "#b3d8ea", "#e0a24a"], ["#0c5e5f", "#d3ecdf", "#d8683c"], ["#12614a", "#fff3d2", "#d99a29"]].map(k => k.map(hex));
const lightAt = c => { c = Math.max(1, Math.min(14, c)) - 1; const n = Math.min(12, Math.floor(c)), t = c - n, night = comfort.tone === "night" ? .5 : 0, [w, h, s] = LIGHT[n].map((v, j) => mixc(v, LIGHT[n + 1][j], t)); return [mixc(w, h, .45), h, w, mixc(h, [255, 255, 255], .25), s, mixc(w, h, .3)].map(v => mixc(v, [6, 9, 18], night)); };
const DEEP = 10.4, PXU = 185, FIRST = 9.6;
const FAMED = /المتنبي|الجاحظ|سيبويه|الخليل|الأصمعي|ابن المقفع|البخاري|مسلم|مالك|الشافعي|أحمد بن حنبل|الترمذي|الطبري|ابن قتيبة|المبرد|أبو تمام|البحتري|ابن الرومي|المعري|ابن سينا|ابن حزم|الغزالي|الحريري|الزمخشري|ابن رشد|ابن طفيل|ابن بطوطة|ابن جبير|ابن خلدون|ابن خلكان|ياقوت|ابن منظور|ابن كثير|الذهبي|ابن القيم|ابن تيمية|السيوطي|ابن حجر|المقريزي|القلقشندي|الفيروزآبادي|الزبيدي|شوقي|حافظ|البارودي|جرجي|الثعالبي|ابن النديم|المسعودي|البيروني|الرازي|النابغة|زهير|عنترة|امرؤ القيس|الأعشى|الخنساء|حسان|جرير|الفرزدق|النووي|ابن الأثير|القزويني|الإدريسي|الجبرتي|الشوكاني|العاملي|الطهطاوي|الأخطل|ذو الرمة|بشار|أبو نواس|أبو العتاهية|عمر بن أبي ربيعة|الكندي|ابن عبد ربه|الأصفهاني|ابن جني|الفارسي|التوحيدي|ابن زيدون|البغدادي|السمعاني|ابن الجوزي|ابن خفاجة/;
const B = {
  at: 0,
  shelf() {
    if (B.books) return B.books; B.books = []; const by = Array.from({ length: 15 }, () => []); CAT.forEach((r, i) => by[cent(r) - 1].push(i));
    const q = CAT.findIndex(r => KINDS[r[3]] === "quran");
    for (let c = 1; c <= 14; c++) {
      const L = by[c - 1], ok = L.filter(i => CAT[i][0].length < 36 && !/الجزء|المجلد|ال ?[\da-z]/.test(CAT[i][0])), real = L.filter(i => REAL(CAT[i]) && !(REAL(CAT[i]) === "dict" && i !== 3886)), pic = L.filter(i => B.pic(CAT[i]) && !real.includes(i)), fam = ok.filter(i => FAMED.test(CAT[i][1]) && !real.includes(i) && !pic.includes(i)), rest = ok.filter(i => !fam.includes(i) && !real.includes(i) && !pic.includes(i)), pick = [...real, ...pic], used = {}, names = {};
      const add = (a, n) => { const st = Math.max(1, Math.floor(a.length / n)); for (let o = 0; o < st && pick.length < 14; o++) for (let j = o; j < a.length && pick.length < 14; j += st) { const r = CAT[a[j]]; if (used[r[1]] >= 2 || names[r[0]]) continue; used[r[1]] = (used[r[1]] || 0) + 1; names[r[0]] = 1; pick.push(a[j]); } };
      add(fam, 10); add(rest, 14); if (c === 1) pick.unshift(q); pick.length = Math.min(pick.length, 14);
      pick.forEach((i, j) => B.books.push({ i, side: j % 2 ? 1 : -1, z: FIRST + (c - 1) * DEEP + 1.7 + Math.floor(j / 2) * 1.12 + (j % 2) * .56, c }));
    }
    return B.books;
  },
  pic: r => D.pics.covers.find(c => c[0] === r[0] || (c[0].length > 14 && r[0].startsWith(c[0])) || (c[0] === "ديوان النابغة الذبياني" && r[0] === c[0] && !isText(r))),
  imgs: {},
  /* a cover is drawn once, by kind, then only scaled */
  cover(i) {
    if (B.imgs[i]) return B.imgs[i]; const r = CAT[i], k = KINDS[r[3]], W = 260, H = 378, cv = document.createElement("canvas"); cv.width = W; cv.height = H; B.imgs[i] = cv; const x = cv.getContext("2d"), pc = B.pic(r), cloth = CLOTH[r[4] < 0 ? 7 : r[4]]; x.direction = "rtl"; x.textAlign = "center";
    if (pc && !isText(r)) { const im = new Image(); im.onload = () => { const s = Math.max(W / im.width, H / im.height); x.drawImage(im, (W - im.width * s) / 2, 0, im.width * s, im.height * s); B.dirty = true; }; im.src = pc[2]; x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); return cv; }
    const lines = (t, f, w, n) => { x.font = f; const o = []; let l = ""; for (const a of t.split(" ")) { const b = l ? l + " " + a : a; if (x.measureText(b).width > w && l) { o.push(l); l = a; } else l = b; } o.push(l); if (o.length > n) { o.length = n; o[n - 1] += "…"; } return o; };
    const author = String(r[1]).split("،")[0].slice(0, 24);
    if (k === "quran") { x.fillStyle = "#0d4a3c"; x.fillRect(0, 0, W, H); x.strokeStyle = "#e8c15a"; x.lineWidth = 5; x.strokeRect(16, 16, W - 32, H - 32); x.lineWidth = 1.5; x.strokeRect(25, 25, W - 50, H - 50); x.fillStyle = "#f3d57c"; x.font = "400 52px Amiri"; x.fillText("القرآن", W / 2, 180); x.fillText("الكريم", W / 2, 246); return cv; }
    if (!isText(r)) { x.fillStyle = "#f3ecd9"; x.fillRect(0, 0, W, H); x.strokeStyle = "#2a241a"; x.lineWidth = 1.6; x.strokeRect(14, 14, W - 28, H - 28); x.fillStyle = "#2a241a"; const L = lines(r[0], "700 31px Amiri", W - 52, 5); L.forEach((l, j) => x.fillText(l, W / 2, 92 + j * 43)); x.fillRect(W / 2 - 26, 92 + L.length * 43 - 8, 52, 1.6); x.font = "400 21px Amiri"; x.fillText(author, W / 2, 92 + L.length * 43 + 26); if (r[6]) x.fillText(num(r[6]), W / 2, H - 32); return cv; }
    x.fillStyle = cloth; x.fillRect(0, 0, W, H); x.fillStyle = "rgba(0,0,0,.16)"; x.fillRect(W - 18, 0, 18, H); x.fillStyle = "#fff";
    if (k === "diwan") { x.globalAlpha = .34; for (let j = 0; j < 7; j++) { x.fillRect(30, 224 + j * 18, 82, 5); x.fillRect(130, 224 + j * 18, 82, 5); } x.globalAlpha = 1; } else if (k === "dictionary") { x.globalAlpha = .2; x.font = "600 330px 'Reem Kufi'"; x.fillText("ض", 110, 360); x.globalAlpha = 1; } else if (k === "hadith") { x.globalAlpha = .5; for (let j = 0; j < 6; j++) { x.beginPath(); x.arc(W / 2 - 9, 236 + j * 21, 5, 0, 7); x.fill(); if (j < 5) x.fillRect(W / 2 - 10, 236 + j * 21, 2, 21); } x.globalAlpha = 1; } else { x.globalAlpha = .55; x.fillRect(28, 222, W - 76, 2); x.globalAlpha = 1; }
    lines(r[0], "600 34px 'Reem Kufi'", W - 56, 3).forEach((l, j) => x.fillText(l, W / 2 - 9, 66 + j * 48)); x.font = "500 20px 'IBM Plex Sans Arabic'"; x.fillText(author, W / 2 - 9, H - 24); return cv;
  },
  bar: () => `<div class="b-bar"><button class="b-fnd" data-index>${I.find}<span>ابحث عن كتاب أو مؤلف</span></button><button data-give>شارك</button><button data-aa aria-label="راحة القراءة" aria-expanded="false">أأ</button></div>`,
  home() {
    B.shelf();
    return `<main class="b-walk"><canvas class="b-cv" role="img" aria-label="ممشى من أربعة عشر باباً، لكل قرن باب، والكتب بينها. الفهرس يعرضها قائمة."></canvas><div class="b-hi"><h1>امشِ في تراث العربية</h1><p>مرّر لتمشي. المس كتاباً لتفتحه.</p></div><div class="b-end" hidden><h2>ما بعد هذا ينتظر من يكتبه</h2><button class="btn pri" data-give>اكتب صفحة</button></div>
    <div class="b-foot"><nav class="b-dial" aria-label="القرون">${ORD.map((o, i) => `<button data-c="${i + 1}" aria-label="القرن ${o}"><i></i><span>${num(i + 1)}</span></button>`).join("")}</nav>${B.bar()}</div><div class="b-len" style="height:${(FIRST + 14 * DEEP + 4.5) * PXU}px"></div></main>`;
  },
  zc: c => FIRST + (c - 1) * DEEP - (c === 1 ? 0 : .4),
  bindHome() {
    const cv = $(".b-cv"), x = cv.getContext("2d"), hi = $(".b-hi"), end = $(".b-end"), dial = $$(".b-dial button"), hits = []; let W, H, dp, f, cam = B.at, now = 0, hov = -1, last = "", live = true; B.dirty = true;
    const size = () => { W = cv.clientWidth; H = cv.clientHeight; dp = Math.min(2, devicePixelRatio || 1); cv.width = W * dp; cv.height = H * dp; f = Math.max(H * .92, Math.min(W * .86, H * 1.25)); B.dirty = true; }; const ro = new ResizeObserver(size); ro.observe(cv); size(); scrollTo(0, B.at * PXU);
    const bx = () => W < 700 ? .47 : Math.min(1.25, .62 + W / H * .3), EYE = 1.12, HOR = () => H * (W < 700 ? .43 : .47), P = (X, Y, d) => [W / 2 + X * f / d, HOR() + (EYE - Y) * f / d];
    const OW = 1.62, SH = 1.75, AH = 3.15, curve = []; const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; }; for (let i = 0; i <= 11; i++) { const t = i / 11; curve.push([-bez(OW, OW * 1.22, OW * .62, 0, t), bez(SH, SH + .62, AH - .34, AH, t)]); }
    const all = [...curve, ...curve.slice(0, -1).reverse().map(p => [-p[0], p[1]])], outer = all.map(p => [p[0] * 1.2, SH * .82 + (p[1] - SH * .82) * 1.2]);
    const hole = (d, pts = all) => { let p = P(-OW * .96, 0, d); x.moveTo(...p); x.lineTo(...P(-OW * .96, SH - .02, d)); pts.forEach(q => x.lineTo(...P(q[0], q[1], d))); x.lineTo(...P(OW * .96, SH - .02, d)); x.lineTo(...P(OW * .96, 0, d)); x.closePath(); };
    const poly = (pts, c) => { x.fillStyle = c; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); };
    const fog = d => Math.pow(Math.max(0, Math.min(1, (d - 2) / 30)), .78) * .84;
    function gate(c, d, hor) {
      const L = lightAt(c), k = fog(d), wall = mixc(L[2], hor, k), s1 = mixc(L[3], hor, k), s2 = mixc(L[4], hor, k);
      x.fillStyle = rgb(mixc(wall, [0, 0, 0], .3)); x.beginPath(); { const ring = (q, rev) => { const p = [[-OW * .96, 0], [-OW * .96, SH - .02], ...all, [OW * .96, SH - .02], [OW * .96, 0]].map(v => P(v[0], v[1], q)); return rev ? p.reverse() : p; }; [...ring(d), ...ring(d + .55, 1)].forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); }
      x.fillStyle = rgb(wall); x.beginPath(); x.rect(0, 0, W, Math.min(H, P(0, 0, d)[1])); hole(d); x.fill("evenodd");
      for (let i = 0; i < all.length - 1; i++) poly([P(...all[i], d), P(...all[i + 1], d), P(...outer[i + 1], d), P(...outer[i], d)], rgb(i % 2 ? s1 : s2));
      const s = f / d; const la = c === 1 ? Math.max(0, Math.min(1, (cam - 2) / 1.5)) : 1; if (s > 14 && la) { x.globalAlpha = la; const fs = .4 * s, [tx, ty] = P(0, AH + .98, d); x.fillStyle = rgb(s1); x.textAlign = "center"; x.direction = "rtl"; x.font = `600 ${fs}px "Reem Kufi"`; x.fillText("القرن " + ORD[c - 1], tx, ty); x.globalAlpha = 1; }
    }
    function tiles(hor) {
      const yh = HOR(), step = 1.3, z0 = Math.floor(cam / step) * step; for (let r = 18; r >= 0; r--) { const z = z0 + r * step, d = z - cam; if (d < .5) continue; const L = lightAt(1 + (z - FIRST) / DEEP), k = fog(d), c = rgb(mixc(mixc(L[5], L[3], .3), hor, k)), n = Math.ceil(W / 2 / (f / d) / step) + 1; x.strokeStyle = c; x.lineWidth = Math.max(.6, Math.min(3, 5 / d)); if (d > 15) continue; for (let q = -n; q <= n; q++) { const cx = q * step, R = step * .46; x.beginPath(); for (let a = 0; a <= 16; a++) { const g = a * Math.PI / 8, m = a % 2 ? R * .765 : R, dz = d + Math.sin(g) * m; if (dz < .42) { x.beginPath(); break; } const p = P(cx + Math.cos(g) * m, 0, dz); a ? x.lineTo(...p) : x.moveTo(...p); } x.stroke(); } }
    }
    function book(b, d, hor, idx) {
      const s = f / d, w = .62, h = .9, base = .3, cxx = b.side * bx() + (b.z * 7.3 % 1 - .5) * .1, X0 = cxx - w / 2, X1 = cxx + w / 2, k = fog(d), L = lightAt(b.c), near = W < 700 ? 1.75 : 1.3, al = d < near * 1.2 ? Math.max(0, (d - near) / (near * .2)) : 1; if (al <= 0) return; x.globalAlpha = al; const lift = idx === hov ? .05 : 0, th = .17, st = mixc(mixc(L[3], L[2], .18), hor, k);
      const inn = b.side < 0 ? X1 + .09 : X0 - .09, o0 = X0 - .09, o1 = X1 + .09; x.fillStyle = `rgba(0,0,0,${.22 * (1 - k)})`; const sh = P(cxx, 0, d + .12); x.beginPath(); x.ellipse(sh[0], sh[1], w * .78 * s, Math.max(1, .13 * s), 0, 0, 7); x.fill();
      poly([P(inn, 0, d), P(inn, 0, d + .36), P(inn, base, d + .36), P(inn, base, d)], rgb(mixc(st, [0, 0, 0], .3))); poly([P(o0, base, d), P(o1, base, d), P(o1, base, d + .36), P(o0, base, d + .36)], rgb(mixc(st, [255, 255, 255], .25))); poly([P(o0, 0, d), P(o1, 0, d), P(o1, base, d), P(o0, base, d)], rgb(st));
      const d2 = d + .07, y0 = base + lift, e = b.side < 0 ? X1 : X0, cl = hex(CLOTH[CAT[b.i][4] < 0 ? 7 : CAT[b.i][4]]), ed = b.side > 0 ? [238, 230, 208] : isText(CAT[b.i]) ? mixc(cl, [0, 0, 0], .3) : [214, 203, 176]; poly([P(e, y0, d2), P(e, y0, d2 + th), P(e, y0 + h, d2 + th), P(e, y0 + h, d2)], rgb(mixc(ed, hor, k)));
      const a = P(X0, y0 + h, d2), z = P(X1, y0, d2); x.drawImage(B.cover(b.i), a[0], a[1], z[0] - a[0], z[1] - a[1]); if (k > .02) { x.globalAlpha = al * k; x.fillStyle = rgb(hor); x.fillRect(a[0], a[1], z[0] - a[0], z[1] - a[1]); } x.globalAlpha = 1; if (d < 9 && al > .5) hits.push([idx, a[0], a[1], z[0], z[1]]);
    }
    function draw() {
      const cc = 1 + (cam - FIRST) / DEEP, L = lightAt(cc + .9), hor = L[1]; hits.length = 0; x.setTransform(dp, 0, 0, dp, 0, 0); const yh = HOR(), g = x.createLinearGradient(0, 0, 0, yh); g.addColorStop(0, rgb(L[0])); g.addColorStop(1, rgb(hor)); x.fillStyle = g; x.fillRect(0, 0, W, yh + 1);
      const sun = x.createRadialGradient(W / 2, yh - H * .07, 0, W / 2, yh - H * .07, H * .34); sun.addColorStop(0, rgb(mixc(hor, [255, 255, 255], .75))); sun.addColorStop(.28, rgb(mixc(hor, [255, 255, 255], .6))); sun.addColorStop(.3, rgb(hor).replace(")", ",.75)").replace("rgb", "rgba")); sun.addColorStop(1, rgb(hor).replace(")", ",0)").replace("rgb", "rgba")); x.fillStyle = sun; x.fillRect(0, 0, W, yh + 1);
      const fl = x.createLinearGradient(0, yh, 0, H); fl.addColorStop(0, rgb(hor)); fl.addColorStop(.34, rgb(mixc(L[5], hor, .42))); fl.addColorStop(1, rgb(L[5])); x.fillStyle = fl; x.fillRect(0, yh, W, H - yh); tiles(hor);
      const list = []; for (let c = 1; c <= 14; c++) { const d = FIRST + (c - 1) * DEEP - cam; if (d > .3 && d < 36) list.push([d, 0, c]); } B.books.forEach((b, i) => { const d = b.z - cam; if (d > .6 && d < 26) list.push([d, 1, b, i]); }); list.sort((p, q) => q[0] - p[0]).forEach(o => o[1] ? book(o[2], o[0], hor, o[3]) : gate(o[2], o[0], hor));
      const n = Math.max(1, Math.min(14, Math.floor(1 + (cam - FIRST + 3) / DEEP))); if (n !== now) { now = n; dial.forEach((b, i) => b.setAttribute("aria-current", i + 1 === n)); }
      hi.style.opacity = Math.max(0, 1 - cam / 2.2); hi.style.visibility = cam > 2.2 ? "hidden" : ""; const fin = cam > FIRST + 14 * DEEP - 4.5; if (end.hidden === fin) end.hidden = !fin;
    }
    const tick = () => { if (!cv.isConnected) { ro.disconnect(); return; } const t = scrollY / PXU; cam = calm ? t : cam + (t - cam) * .14; if (Math.abs(t - cam) < .002) cam = t; const key = cam.toFixed(4) + hov; if (key !== last || B.dirty) { last = key; B.dirty = false; draw(); } if (live) B.at = t; requestAnimationFrame(tick); }; tick(); document.fonts?.ready.then(() => { B.imgs = {}; B.dirty = true; });
    const hit = e => { const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; for (let i = hits.length; i--;) { const h = hits[i], p = Math.max(0, (44 - (h[3] - h[1])) / 2); if (X >= h[1] - p && X <= h[3] + p && Y >= h[2] - p && Y <= h[4] + p) return h; } };
    const land = $(".b-walk"); land.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const h = e.target.closest("button,a") ? null : hit(e); hov = h ? h[0] : -1; land.style.cursor = h ? "pointer" : ""; }); land.addEventListener("click", e => { if (e.target.closest("button,a,.b-foot,.b-end")) return; const h = hit(e); if (h) B.take(B.books[h[0]].i, h.slice(1)); });
    $(".b-dial").onclick = e => { const b = e.target.closest("[data-c]"); if (b) B.walk(B.zc(+b.dataset.c) - (+b.dataset.c > 1 ? 1.4 : 2.6)); };
    B.stopAt = () => { live = false; }; if (B.then) { const g = B.then; B.then = null; g(); }
  },
  walk(z, done) { const a = scrollY, b = Math.max(0, z * PXU), t0 = performance.now(), T = calm ? 1 : Math.min(1500, 500 + Math.abs(b - a) / 14); const go = t => { const p = Math.min(1, (t - t0) / T), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; scrollTo(0, a + (b - a) * e); if (p < 1 && $(".b-cv")) requestAnimationFrame(go); else setTimeout(() => done?.(), calm ? 0 : 260); }; requestAnimationFrame(go); },
  /* the book in the hand: it comes forward, its cover turns to the right as an Arabic book opens, and the page grows to the screen */
  take(i, r) {
    const go = () => { const re = REAL(CAT[i]); if (re) location.hash = "#b/read/" + re; else B.leaf(i); }; if (calm) return go(); if ($(".b-fly")) return;
    const w = document.createElement("div"); w.className = "b-fly"; w.innerHTML = `<div class="pg"></div><div class="cv2"></div>`; const c = document.createElement("canvas"), s = B.cover(i); c.width = s.width; c.height = s.height; c.getContext("2d").drawImage(s, 0, 0); $(".cv2", w).append(c); document.body.append(w);
    const top = 52, tw = Math.min(innerWidth * .62, 300), th = tw * 378 / 260, sx = (r[2] - r[0]) / tw; w.style.cssText = `width:${tw}px;height:${th}px;left:${innerWidth / 2 - tw / 2}px;top:${(innerHeight + top) / 2 - th / 2}px`; const b = w.getBoundingClientRect(), dx = (r[0] + r[2]) / 2 - (b.left + b.width / 2), dy = (r[1] + r[3]) / 2 + top - (b.top + b.height / 2);
    w.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sx})` }, { transform: "none" }], { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" }).finished.then(() => { $(".cv2", w).animate([{ transform: "perspective(1400px) rotateY(0)" }, { transform: "perspective(1400px) rotateY(150deg)" }], { duration: 620, easing: "cubic-bezier(.5,.1,.3,1)", fill: "forwards" }); const g = Math.max(innerWidth / tw, innerHeight / th) * 1.25; $(".pg", w).animate([{ transform: "none" }, { transform: `scale(${g})` }], { duration: 520, delay: 330, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" }).finished.then(() => { go(); w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: "forwards" }).finished.then(() => w.remove()); }); });
  },
  /* the title page of a book whose text is not in this prototype */
  leaf(i) { const r = CAT[i], w = document.createElement("div"), t = TYPE_OF[KINDS[r[3]]]; $(".b-leaf")?.remove(); w.className = "b-leaf"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.innerHTML = `<button class="b-back" data-shut>${I.back}<span>أعده إلى مكانه</span></button><div class="b-lp"><p>${r[4] >= 0 ? HALLS[r[4]][0] : ""}</p><h1>${esc(r[0])}</h1><p class="b-lpa">${esc(r[1])}</p><p>${[r[2] > 1 ? "ت " + num(r[2]) + " هـ" : "", size(r), r[6] ? "طُبع " + num(r[6]) : ""].filter(Boolean).join("، ")}</p><a class="btn pri" href="#b/read/${t}">اقرأ مثالاً: ${TYPES.find(x => x[0] === t)[1]}</a><p class="b-lpn">نص هذا الكتاب ليس في النموذج.</p></div>`; $("#app").append(w); document.documentElement.classList.add("held"); $("[data-shut]", w).focus({ preventScroll: true }); },
  /* from the index: walk to the book, then open it */
  meet(i) {
    const r = CAT[i], c = cent(r), go = () => { if (c === 15 || calm) { const re = REAL(r); if (re) location.hash = "#b/read/" + re; else B.leaf(i); return; } let b = B.books.find(x => x.i === i); if (!b) { b = B.books.filter(x => x.c === c && !REAL(CAT[x.i]))[4] || B.books.find(x => x.c === c); b.i = i; B.dirty = true; } B.walk(b.z - 2.5, () => { const cv = $(".b-cv"); if (!cv) return; const W = cv.clientWidth, H = cv.clientHeight, w = W * .4; B.take(i, [W / 2 + b.side * W * .18 - w / 2, H * .3, W / 2 + b.side * W * .18 + w / 2, H * .3 + w * 1.45]); }); };
    if (S.v === "home") go(); else { B.then = go; location.hash = "#b/home"; }
  },
  read(t) {
    const m = META[t];
    return `<div class="b-rw"><main><article class="b-pg t-${t}"><header class="b-rh"><button class="b-back" data-shut>${I.back}<span>أغلق الكتاب</span></button><span>${{ poem: "١٢٣", scan: "٣٠", prose: "٣٦" }[t] || ""}</span></header><div class="b-tt"><h1>${m.t}</h1><p>${[m.by, m.in].filter(Boolean).join("، ")}</p></div><div class="rd">${t === "scan" ? T.scan("wipe") : T[t]()}</div><footer class="b-col"><p>${m.facts.map(f => `${f[0]}: ${f[1]}`).join("<br>")}</p><button class="btn" data-copy="${esc(m.cite)}">${I.copy}<span class="lb">انسخ المصدر</span></button></footer></article></main></div>
    <nav class="b-tl" aria-label="أدوات القراءة"><i class="b-pr" aria-hidden="true"></i><button data-shut>أغلق</button><button data-toc>المحتوى</button><button data-index>الفهرس</button><button data-aa aria-label="راحة القراءة" aria-expanded="false">أأ</button></nav>`;
  },
  bindRead() {
    const bar = $(".b-tl"), pr = $(".b-pr"); let y = scrollY, acc = 0;
    const f = () => { if (!bar.isConnected) return removeEventListener("scroll", f); const n = scrollY, max = document.documentElement.scrollHeight - innerHeight, d = n - y; pr.style.transform = `scaleX(${max > 0 ? Math.min(1, n / max) : 1})`; acc = d > 0 === acc > 0 ? acc + d : d; if (n < 200 || n >= max - 80 || acc < -30) bar.classList.remove("hid"); else if (acc > 60) { bar.classList.add("hid"); $(".cmf-w")?.remove(); } y = n; };
    addEventListener("scroll", f, { passive: true }); f(); bar.addEventListener("focusin", () => bar.classList.remove("hid"));
  },
  open(kind, i) {
    const u = $(`[data-u="${kind}:${i}"]`), had = u?.classList.contains("on"); $$(".b-in").forEach(x => x.remove()); $$(".on[data-u]").forEach(x => x.classList.remove("on")); if (!u || had) return;
    u.classList.add("on"); const b = document.createElement(kind === "poem" ? "li" : "div"); b.className = "b-in"; b.innerHTML = study(kind, i); (kind === "quran" ? $(".mus") : u).after(b);
    requestAnimationFrame(() => { const r = b.getBoundingClientRect(); if (r.bottom > innerHeight - 80) scrollBy({ top: Math.min(r.bottom - innerHeight + 100, r.top - 160), behavior: calm ? "auto" : "smooth" }); });
  },
  toc() {
    const m = META[S.t], jump = (k, i, s) => `<li><button data-jump="${k}:${i}">${s}</button></li>`;
    sheet(`<div class="b-toc"><h2>${m.t}</h2><ul>${S.t === "quran" ? D.quran.map((v, i) => jump("quran", i, "الآية " + num(v.n))).join("") : S.t === "poem" ? D.poem.lines.map((l, i) => jump("poem", i, `<span>${num(i + 1)}</span>${bareLine(l[0])}`)).join("") : S.t === "prose" ? D.prose.paras.map((p, i) => jump("prose", i, esc(String(p.find(x => typeof x === "string")).slice(0, 40).replace(/\s\S*$/, "")) + "…")).join("") : m.facts.map(f => `<li><p><span>${f[0]}</span>${f[1]}</p></li>`).join("")}</ul></div>`);
  },
  give: () => `<div class="b-rw gv"><main><article class="b-pg"><header class="b-rh"><button class="b-back" data-shut>${I.back}<span>إلى الممشى</span></button></header><div class="b-tt"><h1>خذ كتاباً، وأعده نصاً</h1></div><div class="b-gc"><section><h2>راجع سطراً بنفسك</h2>${checkCard(1)}</section><section><h2>أعط وكيلك كتاباً</h2><div class="b-row b-pick">${D.pics.covers.map((c, i) => `<button class="b-cvb" data-pick="${i}" aria-pressed="${!i}"><span class="cv"><img src="${c[2]}" alt=""></span><b>${c[0]}</b></button>`).join("")}</div>${agentBox()}</section><section><h2>تعرف كتاباً ليس هنا؟</h2>${srcBox()}</section></div></article></main></div>`,
  bindGive() {
    const set = i => { const c = D.pics.covers[i], s = `اقرأ https://dhadproject.org/join.txt واتبعه، واعمل على كتاب «${c[0]}».`; $$("[data-pick]").forEach(b => b.setAttribute("aria-pressed", b.dataset.pick == i)); $(".agent code").textContent = s; $(".agent [data-copy]").dataset.copy = s; };
    $(".b-pick").onclick = e => { const b = e.target.closest("[data-pick]"); if (b) set(b.dataset.pick); }; set(0);
  },
  bind() { ({ home: B.bindHome, give: B.bindGive, read: B.bindRead })[S.v]?.(); }, leave() { B.stopAt?.(); B.stopAt = null; },
  click(t) {
    if (t.closest("[data-give]")) { location.hash = "#b/give"; return true; } if (t.closest("[data-toc]")) { B.toc(); return true; }
    if (t.closest("[data-shut]")) { const l = $(".b-leaf"); if (l) { l.remove(); document.documentElement.classList.remove("held"); } else location.hash = "#b/home"; return true; }
    const j = t.closest("[data-jump]"); if (j) { const s = j.dataset.jump; closeSheet(true); $(`[data-u="${s}"]`).scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); return true; }
  },
};
