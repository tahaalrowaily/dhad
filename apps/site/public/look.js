// Dhad: the drawings and small behaviours of the redesign (from tools/mockups/mock.js).
// Pages render from the API, so everything here can run again on new content: call dhadLook(root) after a render.
// Drawings come from small data attributes: .seal[data-src][data-ag][data-st], [data-feet], [data-w], [data-c],
// [data-medal], .ring[data-pct]. Popovers: [data-pop="id"]. The evidence drawer: [data-ev="id"] opens .ev#id.
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var AR = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var I = {
    print: '<path d="M6 4h11a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2z"/><path d="M6 18a2 2 0 0 1 2-2h11"/><path d="M10 8h6M10 11h4"/>',
    ms: '<path d="M4 5h12v15H4z"/><path d="M16 5l4 3.5v7L16 19"/><path d="M7 9h6M7 12h6M7 15h4"/>',
    scan: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4"/><circle cx="11" cy="11" r="1.8"/><path d="M9 18l2.5-2.5 2 2 1.5-1.5 2 2"/>',
    digital: '<rect x="3.5" y="4.5" width="17" height="11.5" rx="2"/><path d="M9 20h6M12 16v4M7.5 8.5h9M7.5 11.5h5"/>',
    quote: '<path d="M3.5 6h7.5v12H6a2.5 2.5 0 0 1-2.5-2.5z"/><path d="M13 6h7.5v9.5A2.5 2.5 0 0 1 18 18h-5z"/><path d="M6.5 10h2M15.5 10h2"/>',
    agent: '<rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9.5 15h5"/><path d="M3 11v3M21 11v3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    fork: '<path d="M12 21v-7M12 14L6.5 6.5M12 14l5.5-7.5"/><circle cx="6" cy="5" r="1.8"/><circle cx="18" cy="5" r="1.8"/>',
    lamp: '<path d="M9 18h6M10 21h4"/><path d="M12 3c3 2.2 5 4.5 5 7.5a5 5 0 0 1-10 0C7 7.5 9 5.2 12 3z"/><path d="M12 9.5c.9.8 1.5 1.7 1.5 2.8a1.5 1.5 0 0 1-3 0c0-1.1.6-2 1.5-2.8z"/>',
    star: '<path d="M12 2.5l2.7 3.2 4.1-.4-.4 4.1 3.1 2.6-3.1 2.6.4 4.1-4.1-.4L12 21.5l-2.7-3.2-4.1.4.4-4.1L2.5 12l3.1-2.6-.4-4.1 4.1.4z"/>',
    dashed: '<circle cx="12" cy="12" r="6" stroke-dasharray="2 3"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
    quill: '<path d="M20 4C11 5 6 11 5 20"/><path d="M20 4c-1 6-5 10-11 11"/><path d="M5 20l3-3"/>',
    root: '<path d="M12 3v8M12 11l-6 5M12 11l6 5M12 11v9"/><circle cx="12" cy="3" r="1.5"/><circle cx="6" cy="17" r="1.5"/><circle cx="18" cy="17" r="1.5"/>',
    chain: '<circle cx="6" cy="6" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M7.6 7.6l2.8 2.8M13.6 13.6l2.8 2.8"/>',
    person: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
    shield: '<path d="M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    play: '<path d="M8 5.5v13l10-6.5z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    share: '<circle cx="6" cy="12" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M8 11l8-4M8 13l8 4"/>',
    size: '<path d="M4 18L9 6l5 12M5.8 14h6.4"/><path d="M15.5 18l3-7 3 7M16.4 16h4.2"/>',
    vowel: '<path d="M5 9l5-2M14 9l5-2"/><path d="M4 18c2-3 4-3 6 0s4 3 6 0 4-3 4-3"/>',
    focus: '<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/><circle cx="12" cy="12" r="2.5"/>',
    line: '<path d="M3 12h18"/><path d="M3 7h18M3 17h18" opacity=".35"/>',
    gift: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18v-0M12 9v11M12 9c-1.5-4-6-4-6-1.5S10 9 12 9zM12 9c1.5-4 6-4 6-1.5S14 9 12 9z"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M9.5 17h5"/>',
    flame: '<path d="M12 21c-4 0-6-2.8-6-6 0-4 3.5-5.5 3.5-9 2.5 1.5 4 3.5 4 6 .8-.7 1.5-1.8 1.5-3 1.8 1.5 3 3.7 3 6 0 3.2-2 6-6 6z"/>',
    map: '<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
    api: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    meter: '<path d="M3 15h3l2-6 3 10 3-14 2 10h5"/>',
    seal: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5" stroke-dasharray="2.5 2"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" />',
    sprout: '<path d="M12 21v-8"/><path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-3.5 2.5-6 7-6 0 4-2.5 6-7 6z"/>',
    lock: '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5h4"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    zin: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.6-4.6M8 10.5h5M10.5 8v5"/>',
    zout: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.6-4.6M8 10.5h5"/>',
    fit: '<rect x="5" y="4" width="14" height="16" rx="1.5"/><path d="M9 9l-2-2M15 9l2-2M9 15l-2 2M15 15l2 2"/>',
    chev: '<path d="M7 10l5 5 5-5"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5S14.5 17.9 12 20.5C9.5 17.9 8.4 15.1 8.4 12S9.5 6.1 12 3.5z"/>',
    pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    layers: '<path d="M12 4l8.5 4.5L12 13 3.5 8.5z"/><path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"/>',
    tag: '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.4"/>',
    print2: '<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>',
    arrow: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    next: '<path d="M15 6l-6 6 6 6"/>',
    prev: '<path d="M9 6l6 6-6 6"/>'
  };
  window.dhadLookIcons = I;
  // One sprite with every symbol a page may ask for; symbols ui.js already drew are left as they are.
  function sprite() {
    var have = {}, s = "";
    $$("symbol[id^='i-']").forEach(function (x) { have[x.id] = 1; });
    for (var k in I) if (!have["i-" + k]) s += '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + I[k] + "</symbol>";
    if (!$("#lvl")) s = '<defs><linearGradient id="lvl" x1="0" x2="1"><stop offset="0" stop-color="#A47A2C"/><stop offset="1" stop-color="#1E4C8F"/></linearGradient></defs>' + s;
    if (s) document.body.insertAdjacentHTML("afterbegin", '<svg xmlns="' + NS + '" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">' + s + "</svg>");
  }
  function icon(k, cls) { return '<svg class="ic ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + k + '"/></svg>'; }
  window.ICON = window.ICON || icon;

  // ---- Seal «ختم». Outer ring: independent sources (of 5). Inner ring: agents agreeing (of 3). Centre: the state.
  function arc(cx, cy, r, a0, a1) {
    var p = function (a) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    var s = p(a0), e = p(a1), big = a1 - a0 > Math.PI ? 1 : 0;
    return "M" + s[0].toFixed(2) + " " + s[1].toFixed(2) + "A" + r + " " + r + " 0 " + big + " 1 " + e[0].toFixed(2) + " " + e[1].toFixed(2);
  }
  var GLYPH = { ok: "check", fork: "fork", lone: "lamp", std: "star", new: "dashed" };
  function drawSeal(el) {
    if (el.dataset.drawn) return; el.dataset.drawn = 1;
    var size = +el.dataset.size || 56, src = Math.min(5, +el.dataset.src || 0), ag = Math.min(3, +el.dataset.ag || 0), st = el.dataset.st || "ok";
    var k = Math.min(1, size / 56), c = size / 2, r1 = c - 3 * k, r2 = c - 9.5 * k, rc = c - 15 * k, h = "", big = Math.max(1, size / 90);
    var seg = function (n, of, r, cls, w) {
      var out = "", gap = 0.22, step = (Math.PI * 2) / of;
      for (var i = 0; i < of; i++) {
        var a0 = -Math.PI / 2 + i * step + gap / 2, a1 = a0 + step - gap;
        out += '<path class="arc ' + (i < n ? cls : "off") + '" stroke-width="' + w + '" d="' + arc(c, c, r, a0, a1) + '" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" style="transition-delay:' + (i * 0.12) + 's"/>';
      }
      return out;
    };
    if (size > 70) { r1 = c - 4 * big; r2 = c - 12 * big; rc = c - 19 * big; }
    h += seg(src, 5, r1, "src", size > 70 ? 4.5 * big : 3.6 * k);
    h += seg(ag, 3, r2, "ag", size > 70 ? 3.6 * big : 2.8 * k);
    h += '<circle class="core" cx="' + c + '" cy="' + c + '" r="' + rc + '"/>';
    var g = rc * 1.15;
    h += '<svg class="st-' + st + '" x="' + (c - g / 2) + '" y="' + (c - g / 2) + '" width="' + g + '" height="' + g + '" viewBox="0 0 24 24"><g class="glyph" stroke="currentColor">' + I[GLYPH[st] || "check"] + "</g></svg>";
    el.insertAdjacentHTML("afterbegin", '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + " " + size + '" aria-hidden="true">' + h + "</svg>");
  }
  function fillSeal(el) { $$(".arc", el).forEach(function (p) { p.style.strokeDashoffset = 0; }); }

  // ---- Witnesses: readings on top, sources below, a thread from each source to what it reads.
  function drawWitness(el) {
    if (el.dataset.drawn) return; el.dataset.drawn = 1;
    var d = JSON.parse(el.dataset.w), W = 400, H = 210, rs = d.readings, srcs = [];
    rs.forEach(function (r, i) { r.src.forEach(function (s) { srcs.push({ name: s.n, icon: s.i || "print", r: i, cls: r.cls }); }); });
    var rx = function (i) { return W - (W / (rs.length + 1)) * (i + 1); }, sx = function (i) { return W - (W / (srcs.length + 1)) * (i + 1); };
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var h = "";
    srcs.forEach(function (s, i) {
      var x1 = sx(i), y1 = 150, x2 = rx(s.r), y2 = 62, len = Math.hypot(x2 - x1, y2 - y1) * 1.25;
      h += '<path class="thread" style="--len:' + len + ";transition-delay:" + (0.2 + i * 0.15) + 's;stroke:' + (s.cls === "b" ? "var(--warn)" : "var(--gold-line)") + '" d="M' + x1 + " " + y1 + " C" + x1 + " " + (y1 - 50) + " " + x2 + " " + (y2 + 50) + " " + x2 + " " + y2 + '"/>';
    });
    rs.forEach(function (r, i) {
      var x = rx(i), w = Math.min(W / rs.length - 8, Math.max(70, r.w.length * 13 + 34));
      h += '<rect class="bub ' + r.cls + '" x="' + (x - w / 2) + '" y="22" width="' + w + '" height="40" rx="20"/><text x="' + x + '" y="49" text-anchor="middle" font-size="' + (r.w.length > 14 ? 15 : 20) + '">' + esc(r.w) + "</text>";
      if (r.note) h += '<text class="lab" x="' + x + '" y="14" text-anchor="middle">' + esc(window.dhadArText ? window.dhadArText(r.note) : r.note) + "</text>";
    });
    srcs.forEach(function (s, i) {
      var x = sx(i);
      h += '<g transform="translate(' + (x - 17) + ',150)"><rect width="34" height="34" rx="9" fill="var(--sheet)" stroke="var(--rule)"/><svg x="6" y="6" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + (s.cls === "b" ? "var(--warn)" : "var(--gold-line)") + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (I[s.icon] || I.print) + "</svg></g>";
      h += '<text class="lab" x="' + x + '" y="200" text-anchor="middle">' + esc(s.name) + "</text>";
    });
    el.innerHTML = '<svg class="witness" viewBox="0 0 ' + W + " " + H + '">' + h + "</svg>";
  }

  // ---- Medals
  var TIER = { bronze: ["#C58B55", "#8C5A2E"], silver: ["#C9D0D8", "#7D8793"], gold: ["#E7C26A", "#A8782A"], rare: ["#5E86C8", "#1E3F7A"], season: ["#7FC08A", "#2E6A39"] };
  function drawMedal(el) {
    if (el.dataset.drawn) return; el.dataset.drawn = 1;
    var t = TIER[el.dataset.tier || "gold"] || TIER.gold, g = el.dataset.g || "star", id = "m" + Math.random().toString(36).slice(2, 7);
    var star = function (r, rot) { var p = []; for (var i = 0; i < 16; i++) { var a = rot + (i * Math.PI) / 8, rr = i % 2 ? r * 0.8 : r; p.push((50 + rr * Math.cos(a)).toFixed(1) + "," + (50 + rr * Math.sin(a)).toFixed(1)); } return p.join(" "); };
    el.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + t[0] + '"/><stop offset="1" stop-color="' + t[1] + '"/></linearGradient></defs>' +
      '<polygon points="' + star(47, 0) + '" fill="url(#' + id + ')"/><polygon points="' + star(47, 0) + '" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/>' +
      '<circle cx="50" cy="50" r="30" fill="var(--sheet)" stroke="' + t[1] + '" stroke-width="2"/><circle cx="50" cy="50" r="25.5" fill="none" stroke="' + t[0] + '" stroke-width="1" stroke-dasharray="2 2.5"/>' +
      '<svg x="35" y="35" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="' + t[1] + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (I[g] || I.star) + "</svg></svg>");
  }

  // ---- Meter beats: data-feet='[{"n":"فعولن","p":"SLL"}]' (L long, S short).
  function drawBeats(el) {
    if (el.dataset.drawn) return; el.dataset.drawn = 1;
    var feet = JSON.parse(el.dataset.feet);
    el.innerHTML = feet.map(function (f) { return '<span class="ft">' + f.p.split("").map(function (c) { return '<b class="' + c + '"></b>'; }).join("") + "<small>" + f.n + "</small></span>"; }).join("");
  }
  window.playBeats = function (btn) {
    var el = $(btn.dataset.for), bs = $$("b", el), i = 0;
    if (!el || el._t) return; bs.forEach(function (b) { b.classList.remove("lit"); });
    var step = function () { if (i > 0) bs[i - 1].classList.remove("lit"); if (i >= bs.length) { el._t = null; return; } bs[i].classList.add("lit"); var d = bs[i].classList.contains("L") ? 360 : 180; i++; el._t = setTimeout(step, d); };
    step();
  };

  // ---- Constellation: data-c='{"hub":"...","nodes":[{"t":"...","w":2,"href":"..."}]}'
  function drawConst(el) {
    if (el.dataset.drawn) return; el.dataset.drawn = 1;
    // Only a constellation's JSON: other pages use data-c for their own filters (slips: data-c="dots").
    var d; try { d = JSON.parse(el.dataset.c); } catch (e) { return; }
    if (!d || !Array.isArray(d.nodes)) return;
    var W = 360, H = 230, cx = W / 2, cy = H / 2, h = "", n = d.nodes.length;
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    d.nodes.forEach(function (nd, i) {
      var a = -Math.PI / 2 + (i * 2 * Math.PI) / n + 0.3, r = 82 + (i % 2) * 14, x = cx + r * 1.45 * Math.cos(a), y = cy + r * Math.sin(a);
      var dot = '<circle class="node" cx="' + x + '" cy="' + y + '" r="' + (6 + (nd.w || 0)) + '"/><text x="' + x + '" y="' + (y + 22) + '" text-anchor="middle">' + esc(nd.t) + "</text>";
      h += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x + '" y2="' + y + '"/>' + (nd.href ? '<a href="' + esc(nd.href) + '">' + dot + "</a>" : dot);
    });
    h += '<circle class="hub" cx="' + cx + '" cy="' + cy + '" r="15"/><text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" style="fill:#fff;font-weight:600">' + esc(d.hub) + "</text>";
    el.innerHTML = '<svg class="const" viewBox="0 0 ' + W + " " + H + '">' + h + "</svg>";
  }

  // ---- Level ring
  function drawRing(el) {
    if (el.dataset.drawn) return; el.dataset.drawn = 1;
    var s = +el.dataset.size || 150, r = s / 2 - 8, C = 2 * Math.PI * r;
    el.insertAdjacentHTML("afterbegin", '<svg width="' + s + '" height="' + s + '" style="transform:rotate(-90deg)" aria-hidden="true"><circle class="bg" cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '"/><circle class="fg" cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" data-to="' + C * (1 - (+el.dataset.pct || 0) / 100) + '"/></svg>');
  }

  // ---- Reveal: animate things the first time they come into view.
  function countUp(el) {
    if (el._c) return; el._c = 1; var to = +el.dataset.count, t0 = performance.now(), dur = reduce ? 1 : 1300;
    // Hold the final number's width from the start: a count that widens moves everything beside it.
    el.textContent = AR(to) + (el.dataset.suf || ""); el.style.fontVariantNumeric = "tabular-nums";
    if (getComputedStyle(el).display === "inline") el.style.display = "inline-block";
    el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + "px";
    (function f(t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = AR(Math.round(to * e)) + (el.dataset.suf || ""); if (k < 1) requestAnimationFrame(f); })(t0);
  }
  function reveal(el) {
    el.classList.add("in");
    if (el.classList.contains("seal")) fillSeal(el);
    $$(".seal", el).forEach(fillSeal);
    if (el.dataset.count) countUp(el);
    $$("[data-count]", el).forEach(countUp);
    $$(".ring .fg", el).concat(el.matches && el.matches(".ring") ? $$(".fg", el) : []).forEach(function (c) { c.style.strokeDashoffset = c.dataset.to; });
    $$(".witness", el).forEach(function (w) { w.classList.add("in"); });
    if (el.classList.contains("tiles")) $$("i[data-t]", el).forEach(function (t, i) { setTimeout(function () { t.className = t.dataset.t; }, i * 6); });
  }
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } }); }, { threshold: 0, rootMargin: "0px 0px -8% 0px" }) : null;  // by its top edge, not a share of its height: a block taller than the screen still shows

  function look(root) {
    root = root || document;
    $$(".seal", root).forEach(drawSeal);
    $$("[data-w]", root).forEach(drawWitness);
    $$("[data-medal]", root).forEach(drawMedal);
    $$("[data-feet]", root).forEach(drawBeats);
    $$("[data-c]", root).forEach(drawConst);
    $$(".ring", root).forEach(drawRing);
    $$(".rv,.bar,.seal,.chain,[data-count],.ring,.tiles,.witness-box,.m-card,.quest", root).forEach(function (el) {
      if (el._lk) return; el._lk = 1;
      if (el.closest(".ev,.pop")) return;
      var r = el.getBoundingClientRect();
      if (!io || (r.top < innerHeight && r.bottom > 0)) { setTimeout(function () { reveal(el); }, 40); return; }
      io.observe(el);
    });
    $$("[data-tabs]", root).forEach(function (g) {
      if (g._lk) return; g._lk = 1;
      $$(".tabs button", g).forEach(function (b) {
        b.addEventListener("click", function () {
          $$(".tabs button", g).forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
          $$(".tabpane", g).forEach(function (p) { p.classList.toggle("on", p.id === b.dataset.tab); if (p.id === b.dataset.tab) { look(p); $$(".bar,.seal,.rv,[data-count],.ring", p).forEach(reveal); } });
        });
      });
    });
  }
  window.dhadLook = look;

  // ---- Builders: the same pieces the mockups use, as HTML strings.
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var ST = { ok: "موثّق", fork: "تختلف المصادر", lone: "مصدر واحد", std: "النص المعتمد", new: "لم يُفحص بعد" };
  var AVC = ["#1E4C8F", "#8A6420", "#2E6A39", "#9A2D2B", "#5B3F6E", "#155E52"];
  var hue = function (h) { var n = 0; for (var i = 0; i < h.length; i++) n = (n * 31 + h.charCodeAt(i)) % 997; return AVC[n % AVC.length]; };
  var B = {
    esc: esc, ST: ST,
    seal: function (src, ag, st, size, ev, label) { return '<button type="button" class="seal" data-src="' + (src || 0) + '" data-ag="' + (ag || 0) + '" data-st="' + (st || "new") + '" data-size="' + (size || 46) + '"' + (ev ? ' data-ev="' + ev + '"' : "") + ' aria-label="' + esc(label || "الدليل: " + ST[st || "new"]) + '"></button>'; },
    sealLine: function (src, ag, st, title, sub, ev) { return '<button type="button" class="seal-line"' + (ev ? ' data-ev="' + ev + '"' : "") + ">" + '<span class="seal" data-src="' + src + '" data-ag="' + ag + '" data-st="' + st + '" data-size="40" aria-hidden="true"></span><span class="t"><b class="st-' + st + '">' + esc(title) + "</b><span>" + esc(sub) + "</span></span></button>"; },
    av: function (h) { return '<a class="av" href="/community.html?u=' + encodeURIComponent(h) + '" style="background:' + hue(h) + '" title="@' + esc(h) + '">' + esc((h[0] || "?").toUpperCase()) + (window.dhadPhoto ? dhadPhoto(h) : "") + "</a>"; },
    src: function (ic, name, sub, rd, cls, href) { var t = href ? "a" : "div"; return "<" + t + ' class="srccard"' + (href ? ' href="' + esc(href) + '"' + (/^https?:/.test(href) ? ' rel="noopener"' : "") : "") + '><span class="obj">' + icon(ic, "big") + "</span><div><b>" + esc(name) + "</b><span>" + (sub || "") + "</span></div>" + (rd ? '<span class="rd ' + (cls || "") + '">' + esc(rd) + "</span>" : "<span></span>") + "</" + t + ">"; },
    checks: function (list) { return '<ul class="checks">' + list.map(function (x) { return '<li class="' + (x[0] ? "" : "w") + '">' + icon(x[0] ? "check" : "fork") + "<span>" + x[1] + "</span></li>"; }).join("") + "</ul>"; },
    cite: function (t) { if (window.dhadCiteCredit && t.indexOf(window.dhadCiteCredit) < 0) t = t.replace(/\.?\s*$/, "") + window.dhadCiteCredit + "."; return '<div class="cite" dir="rtl"' + (window.dhadCiteCredit ? ' data-credit="1"' : "") + '>' + esc(t) + '</div><button type="button" class="chip" style="margin-top:8px" data-copy-cite="' + esc(t) + '">' + icon("copy") + " انسخ</button>"; },
    effort: function (n) { return '<span class="effort" title="الجهد">' + [1, 2, 3, 4].map(function (i) { return '<i class="' + (i <= n ? "on" : "") + '"></i>'; }).join("") + "</span>"; },
    sep: '<div class="m-sep"><svg viewBox="0 0 24 24" class="ic"><use href="#i-star"/></svg></div>',
    bar: function (parts, h) { return '<div class="bar" style="height:' + (h || 8) + 'px">' + parts.map(function (p) { return '<i class="' + p[0] + '" style="--w:' + p[1] + '%"></i>'; }).join("") + "</div>"; },
    rtools: function (vow) { return '<div class="rtools m-chrome-dim" role="toolbar" aria-label="أدوات القراءة"><button type="button" data-act="minus" aria-label="خط أصغر">' + icon("size") + '<span class="lbl">−</span></button><button type="button" data-act="plus" aria-label="خط أكبر"><span class="lbl">+</span></button>' + (vow === false ? "" : '<span class="sep"></span><button type="button" data-act="vowels" aria-pressed="false">' + icon("vowel") + '<span class="lbl">التشكيل</span></button>') + '<span class="sep"></span><button type="button" data-act="guide">' + icon("line") + '<span class="lbl">مسطرة</span></button><button type="button" data-act="focus">' + icon("focus") + '<span class="lbl">تركيز</span></button></div>'; },
    // The evidence drawer: made once per id, its content replaced on each call.
    drawer: function (id, title, sealHtml, body) {
      var d = document.getElementById(id);
      if (!d) { d = document.createElement("aside"); d.className = "ev"; d.id = id; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); document.body.appendChild(d); }
      d.setAttribute("aria-label", title);
      d.innerHTML = '<div class="grab" aria-hidden="true"></div><div class="hd">' + (sealHtml || "") + "<h3>" + esc(title) + '</h3><button type="button" class="x" aria-label="إغلاق">×</button></div><div class="bd">' + body + "</div>";
      return d;
    },
    pop: function (id, html) {
      var p = document.getElementById(id);
      if (!p) { p = document.createElement("div"); p.className = "pop"; p.id = id; p.setAttribute("role", "dialog"); document.body.appendChild(p); }
      if (html != null) p.innerHTML = html;
      return p;
    },
    // Names of a work's sources, from /data/sources.json: the copy shown first, then the others found.
    // A title cut mid-way (an unclosed bracket at its end) loses the dangling part.
    tidy: function (t) { t = String(t || "").trim(); var o = (t.match(/\(/g) || []).length, c = (t.match(/\)/g) || []).length; if (o > c) t = t.replace(/\s*\([^()]*$/, ""); return t.replace(/[\s،,:\-]+$/, ""); },
    sources: function (workId, shown) {
      var out = [shown || ["digital", "النسخة المعروضة", ""]];
      var e = (window.dhadSources || {})[workId] || {};
      (e.o || []).forEach(function (v) { out.push(["digital", "نسخة رقمية أخرى في OpenITI", '<bdi dir="ltr">' + esc(v) + "</bdi>"]); });
      (e.s || []).forEach(function (x) { out.push(["scan", B.tidy(x[1]) || "مطبوع مصوّر", "مصوّر في مكتبتنا" + (x[2] ? "، طبعة " + String(x[2]).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }) : ""), "/scan.html?item=" + encodeURIComponent(x[0])]); });
      (e.a || []).forEach(function (x) { out.push(["print", B.tidy(x[1]) || "مطبوع", "على archive.org، " + AR(x[2]) + "، لم يُفحص بعد", "https://archive.org/details/" + encodeURIComponent(x[0])]); });
      return out;
    },
    loadSources: function () { if (window.dhadSourcesP) return window.dhadSourcesP; window.dhadSourcesP = fetch("/data/sources.json").then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { window.dhadSources = j; return j; }).catch(function () { window.dhadSources = {}; return {}; }); return window.dhadSourcesP; },
    count: function (n, one, two, few, many) { return n === 1 ? one : n === 2 ? two : AR(n) + " " + (n % 100 >= 3 && n % 100 <= 10 ? few : (n >= 100 && n % 100 < 3 ? one.replace(/ واحد[ةا]?$/, "") : many)); }
  };
  window.dhadL = B;
  document.addEventListener("click", function (e) { var c = e.target.closest("[data-copy-cite]"); if (!c) return; var t = c.getAttribute("data-copy-cite"); if (window.dhadCopy) window.dhadCopy(t, "نُسخ الاستشهاد"); else { try { navigator.clipboard.writeText(t); } catch (x) {} toast("نُسخ الاستشهاد"); } });
  window.dhadLookReveal = reveal;
  window.AR = window.AR || AR;

  var tt;
  function toast(m) { if (window.dhadToast) return window.dhadToast(m); var t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); } t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 1800); }

  function once() {
    sprite();
    // Evidence drawer «الدليل»
    var scrim = document.createElement("div"); scrim.className = "scrim"; document.body.appendChild(scrim);
    var open = null, opener = null;
    var close = function () { if (!open) return; open.classList.remove("on"); scrim.classList.remove("on"); open = null; if (opener) { try { opener.focus(); } catch (x) {} opener = null; } };
    window.dhadEvClose = close;
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ev]");
      if (b) {
        var d = document.getElementById(b.dataset.ev); if (!d) return;
        e.preventDefault(); close(); open = d; opener = b; d.classList.add("on"); scrim.classList.add("on");
        if (d.parentNode !== document.body) document.body.appendChild(d);
        look(d);
        setTimeout(function () { reveal(d); $$(".rv,.seal,.witness-box,.bar,.chain", d).forEach(reveal); var x = $(".x", d); if (x) x.focus(); }, 250);
        return;
      }
      if (e.target.closest(".ev .x")) close();
    });
    scrim.addEventListener("click", close);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { close(); hidePop(); } });

    // Popovers for words and differences
    var cur = null;
    function hidePop() { if (cur) { cur.classList.remove("on"); cur = null; } $$(".readable .on,[data-pop].on").forEach(function (x) { x.classList.remove("on"); }); }
    window.dhadPopHide = hidePop;
    // A marked word also opens its card on hover (a mouse), and the card stays while the pointer is on it.
    var hov = null, hovT = 0, HOVER = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (HOVER) {
      document.addEventListener("mouseover", function (e) {
        var t = e.target.closest(".readable .w[data-pop],.w.mw[data-pop]");
        if (t) { clearTimeout(hovT); if (hov !== t) { hovT = setTimeout(function () { hov = t; openPop(t); }, 160); } return; }
        if (e.target.closest(".pop")) { clearTimeout(hovT); return; }
        if (hov) { clearTimeout(hovT); hovT = setTimeout(function () { if (hov) { hov = null; hidePop(); } }, 260); }
      });
    }
    document.addEventListener("click", function (e) {
      var t = e.target.closest("[data-pop]");
      if (!t) { if (!e.target.closest(".pop")) hidePop(); return; }
      e.preventDefault();
      if (hov === t && cur) { hov = null; return; }
      hov = null; openPop(t);
    });
    document.addEventListener("keydown", function (e) { var t = e.target.closest && e.target.closest(".w.mw[data-pop]"); if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openPop(t); } });
    function openPop(t) {
      var p = document.getElementById(t.dataset.pop); if (!p) return;
      if (cur === p && t.classList.contains("on")) { hidePop(); return; }
      hidePop(); cur = p; t.classList.add("on");
      if (p.parentNode !== document.body) document.body.appendChild(p);
      if (p._fill) p._fill(t);
      var r = t.getBoundingClientRect(), w = Math.min(340, innerWidth - 30), left = Math.max(15, Math.min(innerWidth - w - 15, r.left + r.width / 2 - w / 2));
      p.style.left = left + scrollX + "px"; p.style.top = r.bottom + scrollY + 10 + "px"; p.classList.add("on");
      $$(".seal", p).forEach(function (s) { drawSeal(s); fillSeal(s); }); $$("[data-w]", p).forEach(function (w) { drawWitness(w); setTimeout(function () { $$(".witness", w).forEach(function (x) { x.classList.add("in"); }); }, 50); });
    }

    // Reading tools: size, vowels, focus, line guide. Size and vowels are kept between visits.
    var root = document.documentElement, store = new WeakMap(), fs = +localStorage.getItem("dhad-fs") || 1.32, vowels = localStorage.getItem("dhad-vowels") !== "0";
    if (fs !== 1.32) root.style.setProperty("--fs", fs + "rem");
    var strip = function () {
      $$(".readable").forEach(function (r) {
        var w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), n;
        while ((n = w.nextNode())) { if (!store.has(n)) store.set(n, n.nodeValue); n.nodeValue = vowels ? store.get(n) : store.get(n).replace(/[ً-ْٰ]/g, ""); }
      });
    };
    window.dhadVowels = function () { if (!vowels) strip(); };
    document.addEventListener("click", function (e) {
      var b = e.target.closest(".rtools [data-act]"); if (!b) return;
      var a = b.dataset.act;
      if (a === "plus" || a === "minus") { fs = Math.max(1.05, Math.min(2.1, fs + (a === "plus" ? 0.12 : -0.12))); root.style.setProperty("--fs", fs + "rem"); localStorage.setItem("dhad-fs", fs); toast("حجم الخط " + AR(Math.round(fs * 100 / 1.32)) + "٪"); }
      if (a === "vowels") { vowels = !vowels; localStorage.setItem("dhad-vowels", vowels ? "1" : "0"); b.classList.toggle("on", !vowels); b.setAttribute("aria-pressed", !vowels); strip(); toast(vowels ? "التشكيل ظاهر" : "التشكيل مخفي، والنص كما هو"); }
      if (a === "focus") { document.body.classList.toggle("focus"); b.classList.toggle("on"); toast(document.body.classList.contains("focus") ? "وضع القراءة: النص وحده" : "عادت الصفحة"); }
      if (a === "guide") { document.body.classList.toggle("guide-on"); b.classList.toggle("on"); }
      document.dispatchEvent(new Event("dhad:refit")); // verses set in columns measure their halves again
    });
    $$(".rtools [data-act='vowels']").forEach(function (b) { b.classList.toggle("on", !vowels); });
    var guide = document.createElement("div"); guide.className = "guide"; document.body.appendChild(guide);
    document.addEventListener("mousemove", function (e) { if (document.body.classList.contains("guide-on")) guide.style.top = e.clientY - 18 + "px"; });

    // Selection menu on readable text: copy with the source, look the word up, link to this place.
    var sm = document.createElement("div"); sm.className = "selmenu";
    sm.innerHTML = '<button type="button" data-s="copy">' + icon("copy") + ' انسخ مع المصدر</button><button type="button" data-s="look">' + icon("book") + ' المعنى</button><button type="button" data-s="share">' + icon("share") + " رابط</button>";
    document.body.appendChild(sm);
    document.addEventListener("mouseup", function (e) {
      if (e.target.closest(".selmenu")) return;
      setTimeout(function () {
        var s = getSelection(); if (!s || s.isCollapsed || !s.anchorNode || !s.anchorNode.parentElement || !s.anchorNode.parentElement.closest(".readable")) { sm.classList.remove("on"); return; }
        var r = s.getRangeAt(0).getBoundingClientRect(); sm.style.left = Math.max(10, r.left + r.width / 2 - 140 + scrollX) + "px"; sm.style.top = r.top + scrollY - 46 + "px"; sm.classList.add("on");
      }, 10);
    });
    sm.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var s = getSelection(), txt = s.toString().trim(), host = s.anchorNode && s.anchorNode.parentElement.closest("[data-cite]");
      var cite = host ? host.dataset.cite : (document.querySelector("[data-cite]") || {}).dataset ? (document.querySelector("[data-cite]") || { dataset: {} }).dataset.cite || "ضاد" : "ضاد";
      var put = function (t, m) { if (window.dhadCopy) window.dhadCopy(t, m); else { try { navigator.clipboard.writeText(t); } catch (x) {} toast(m); } };
      if (b.dataset.s === "copy") put(txt + "\n— " + cite + "\n" + location.href, "نُسخ النص ومعه مصدره");
      if (b.dataset.s === "look") { var w = txt.split(/\s+/)[0].replace(/[ً-ْٰـ]/g, ""); location.href = "/search?q=" + encodeURIComponent(w); }
      if (b.dataset.s === "share") put(location.href, "نُسخ رابط هذا الموضع");
      sm.classList.remove("on");
    });

    // Chips: a group where one is on.
    document.addEventListener("click", function (e) {
      var c = e.target.closest("[data-chips] .chip"); if (!c) return;
      if (c.tagName === "A" && c.getAttribute("href") && c.getAttribute("href")[0] !== "#") return;
      e.preventDefault(); var g = c.closest("[data-chips]"); $$(".chip", g).forEach(function (x) { x.classList.toggle("on", x === c); x.setAttribute("aria-pressed", x === c); });
      g.dispatchEvent(new CustomEvent("chip", { detail: c.dataset }));
    });

    // Reading progress
    var pr = $(".progress");
    if (pr) addEventListener("scroll", function () { var h = document.documentElement; pr.style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + "%"; }, { passive: true });


    look(document);
  }

  // Home: the rotating word and the showcase move together; each word shows its kind of text.
  window.dhadShow = function () {
    var rot = $("#rot"), show = $(".show");
    if (!rot && !show) return;
    var words = rot ? $$("span", rot) : [], scenes = show ? $$(".scene", show) : [], dots = show ? $$(".dots button", show) : [];
    if (!scenes.length) return;
    var i = 0, paused = false, timer = show && $(".timer", show), tl = show && $(".tl", show);
    var go = function (n) {
      var prev = i; i = (n + scenes.length) % scenes.length;
      if (words.length) { words[prev % words.length].classList.remove("on"); words[prev % words.length].classList.add("leave"); var w = words[i % words.length]; w.classList.remove("leave"); w.classList.add("on"); rot.classList.remove("redraw"); void rot.offsetWidth; rot.classList.add("redraw"); }
      scenes.forEach(function (s, k) { s.classList.toggle("on", k === i); s.setAttribute("aria-hidden", k !== i); }); dots.forEach(function (d, k) { d.classList.toggle("on", k === i); d.setAttribute("aria-pressed", k === i); });
      if (tl) tl.textContent = scenes[i].dataset.label || "";
      if (timer) { timer.classList.remove("run"); void timer.offsetWidth; if (!paused) timer.classList.add("run"); }
      look(scenes[i]); $$(".seal", scenes[i]).forEach(fillSeal);
      scenes[i].dispatchEvent(new Event("sceneon"));
      // Each scene gets its full time, also after a dot is pressed.
      clearTimeout(tick); if (!reduce) tick = setTimeout(next, dur);
    };
    var dur = +(show && show.dataset.dur) || 6000, tick = 0;
    var next = function () { if (!paused && !document.hidden && !(show && show.dataset.hover)) go(i + 1); else tick = setTimeout(next, 1000); };
    dots.forEach(function (d, k) { d.addEventListener("click", function () { go(k); }); });
    var pp = show && $(".pp", show);
    if (pp) pp.addEventListener("click", function () { paused = !paused; pp.textContent = paused ? "▶ تابع" : "❚❚ أوقف"; if (timer) timer.classList.toggle("run", !paused); });
    if (show) { show.addEventListener("mouseenter", function () { if (timer) timer.style.animationPlayState = "paused"; show.dataset.hover = 1; }); show.addEventListener("mouseleave", function () { if (timer) timer.style.animationPlayState = "running"; delete show.dataset.hover; }); }
    go(0);
    if (reduce && pp) { paused = true; pp.textContent = "▶ تابع"; }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", once); else once();
})();
