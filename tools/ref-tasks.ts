// The kinds that read the reference books of tools/ref-books.ts. Each finds our unit in a book by its runs of three
// words (the stretch of the book where most of them stand), and offers that stretch; agents say whether it is
// about this unit and copy the book's words (packages/core/src/links.ts checks the copy):
//   across  «الراوي في كتب أخرى»: a Taqrib narrator's entries in al-Kashif and Tahdhib al-Kamal (by name)
//   nihaya  «من كتب غريب الحديث»: passages of al-Nihaya and Abu Ubayd's Gharib that quote a narration's words
//   sharh   «الربط بالشروح»: a narration's place in its collection's commentary; a diwan verse's in its sharh
//   books   «الإعراب في كتب الإعراب»: a Quran verse's place in al-Nahhas and al-Ukbari
//   node tools/ref-tasks.ts across|nihaya|sharh|books   → data/across/<kind>-tasks.json
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { matchKey, words } from "../packages/core/src/index.ts";
import { refText } from "./ref-books.ts";
import { windowOf } from "./link-tasks.ts";

const chunked = <T>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, k) => xs.slice(k * n, (k + 1) * n));
const idOf = (section: string, base: string, k: number) => `${section}/${base}${k ? "-c" + (k + 1) : ""}`;
const grams = (keys: string[]) => keys.slice(0, Math.max(0, keys.length - 2)).map((_, i) => keys[i] + " " + keys[i + 1] + " " + keys[i + 2]);
const keysOf = (s: string) => matchKey(s).split(" ").filter(Boolean);
const clean = (s: string) => s.replace(/PageV\d+P\d+/g, " ").replace(/^#+ ?\|* ?/gm, "").replace(/\$/g, "").replace(/\s+/g, " ").trim();
const pageAt = (text: string, at: number) => {
  const m = [...text.slice(Math.max(0, at - 30000), at).matchAll(/PageV(\d+)P(\d+)/g)].pop();
  return m ? `V${Number(m[1])}P${Number(m[2]) + 1}` : null;
};

/**
 * Where in a book each unit stands: the book is read once; each unit's runs of three words vote for the stretch of
 * `span` words they fall in; the stretch with most distinct runs wins if it holds `share` of them (and `least`).
 */
export function locate(text: string, units: { id: string; keys: string[] }[], o: { span: number; share: number; least: number; common?: number }) {
  const ws = words(text), need = new Map<string, number[] | null>();
  for (const u of units) for (const g of grams(u.keys)) need.set(g, []);
  for (let i = 0; i + 2 < ws.length; i++) {
    const g = ws[i].key + " " + ws[i + 1].key + " " + ws[i + 2].key, l = need.get(g);
    if (l === undefined || l === null) continue;
    if (l.length >= (o.common ?? 40)) need.set(g, null); else l.push(i); // a formula the book repeats everywhere votes for nothing
  }
  const out = new Map<string, { from: number; to: number; n: number }>();
  for (const u of units) {
    const gs = [...new Set(grams(u.keys))], hits = new Map<number, Set<string>>();
    for (const g of gs) for (const p of need.get(g) ?? []) { const b = Math.floor(p / o.span); for (const k of [b, b - 1]) { const s = hits.get(k) ?? new Set(); s.add(g + "@" + p); hits.set(k, s); } }
    let best: { k: number; n: number; ps: number[] } | null = null;
    for (const [k, s] of hits) {
      const ps = [...s].map((x) => Number(x.split("@")[1])).filter((p) => p >= k * o.span && p < (k + 2) * o.span);
      const distinct = new Set([...s].filter((x) => { const p = Number(x.split("@")[1]); return p >= k * o.span && p < (k + 2) * o.span; }).map((x) => x.split("@")[0])).size;
      if (!best || distinct > best.n) best = { k, n: distinct, ps };
    }
    if (!best || best.n < Math.max(o.least, gs.length * o.share)) continue;
    const from = Math.min(...best.ps), to = Math.max(...best.ps) + 2;
    out.set(u.id, { from: ws[from].start, to: ws[Math.min(ws.length - 1, to)].end, n: best.n });
  }
  return out;
}

const src = (b: any, text: string, at: number) => ({ title: b.title, author: b.author, ref: `ref/${b.key}/${pageAt(text, at) ?? ""}`.replace(/\/$/, "") });

// ---- across: a Taqrib narrator in al-Kashif and Tahdhib al-Kamal
/** Entries of a narrator book: the heading line(s) and text up to the next entry. */
function entriesOf(key: "kashif" | "tahdhib") {
  const { book, text } = refText(key);
  const re = key === "kashif" ? /^### \| \d+-\s*$/gm : /^### \$ \d+ - /gm;
  const starts = [...text.matchAll(re)].map((m) => m.index!);
  return { book, text, entries: starts.map((s, i) => {
    const body = text.slice(s, starts[i + 1] ?? text.length);
    const name = clean(body.replace(re, "")).replace(/^[^:]{0,12}:\s*/, ""); // «د: خليفة …» → the name
    const num = /(\d+)/.exec(body.slice(0, 20))?.[1] ?? String(i + 1);
    return { at: s, num, body, keys: keysOf(name).filter((w) => !/^\d+$/.test(w)).slice(0, 10) };
  }) };
}
/** A name's chain of names: «عبد الله بن عمر بن محمد الأموي» → [عبد الله، عمر، محمد الاموي]. */
const chainOf = (keys: string[]) => keys.join(" ").split(/ (?:بن|ابن|بنت) /);
const nameKeys = (taqrib: string) => keysOf(taqrib.split(/[،,]| ثقة| صدوق| مقبول| من (?:ال|كبار|صغار|اوساط)/)[0]).slice(0, 8);

export function acrossTasks() {
  const bios = JSON.parse(readFileSync("data/heritage/bio-tasks.json", "utf8")).tasks.filter((t: any) => /^bio\/taqrib\//.test(t.id));
  const books = (["kashif", "tahdhib"] as const).map(entriesOf);
  const head = (ks: string[]) => chainOf(ks).slice(0, 2).map((p) => p.split(" ").slice(0, 2).join(" ")).join(" | ");
  const byHead = books.map((b) => { const m = new Map<string, number[]>(); b.entries.forEach((e, i) => { const k = head(e.keys); const l = m.get(k) ?? []; l.push(i); m.set(k, l); }); return m; });
  const tasks: any[] = [];
  for (const t of bios) {
    const ks = nameKeys(t.text);
    if (ks.length < 3) continue;
    const cands: any[] = [];
    books.forEach((b, j) => {
      // Same first three names; ranked by the other words of the name they share (nisba, kunya).
      // The third name must agree too when both give one.
      const mine = chainOf(ks), first = (p?: string) => p?.split(" ")[0];
      const l = (byHead[j].get(head(ks)) ?? []).map((i) => b.entries[i]).filter((e) => { const c = chainOf(e.keys); return !mine[2] || !c[2] || first(c[2]) === first(mine[2]); });
      l.map((e) => ({ e, s: e.keys.filter((w) => ks.includes(w)).length })).sort((x, y) => y.s - x.s).slice(0, 2).forEach(({ e }) => {
        const body = e.body.length > 2400 ? e.body.slice(0, e.body.lastIndexOf(" ", 2400)) : e.body;
        cands.push({ source: { title: b.book.title, author: b.book.author, ref: `ref/${b.book.key}/${e.num}` }, text: clean(body) });
      });
    });
    if (!cands.length || cands.length > 4) continue;
    tasks.push({ id: "across/" + t.id.slice(4), section: "across", price: 3, unit: { id: t.id, title: t.text.split(/\s+/).slice(0, 8).join(" "), text: t.text }, candidates: cands.map((c, i) => ({ id: "c" + (i + 1), ...c })) });
  }
  return tasks;
}

// ---- nihaya: passages of the gharib books that quote a narration's words
const COLLECTIONS = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmad"];
const matns = () => COLLECTIONS.flatMap((c) => (JSON.parse(readFileSync(`data/hadith/${c}.json`, "utf8")).hadiths as any[]).map((h) => ({ id: h.id as string, matn: (h.matn ?? "") as string })));

export function nihayaTasks() {
  const hs = matns();
  const index = new Map<string, number[] | null>();
  hs.forEach((h, i) => { for (const g of new Set(grams(keysOf(h.matn)))) { const l = index.get(g); if (l === null) continue; if (!l) index.set(g, [i]); else if (l.length >= 25) index.set(g, null); else l.push(i); } });
  const byH = new Map<number, any[]>();
  for (const key of ["nihaya", "gharib"]) {
    const { book, text } = refText(key);
    const flat = text.replace(/\n~~/g, "   ").replace(/\n# /g, "   ").replace(/PageV\d+P\d+/g, (m) => " ".repeat(m.length));
    // A passage: one paragraph (a line starting "# " with its "~~" continuations).
    for (const m of text.matchAll(/^# [^\n]*(?:\n~~[^\n]*)*/gm)) {
      const para = m[0].replace(/^# /, "").replace(/\n~~/g, "   "), at = m.index!;
      const quotes = key === "nihaya" ? [...para.matchAll(/«([^»]{12,300})»/g)].map((q) => q[1]) : [para];
      for (const q of quotes) {
        const gs = [...new Set(grams(keysOf(q)))];
        if (gs.length < 2) continue;
        const votes = new Map<number, number>();
        for (const g of gs) for (const i of index.get(g) ?? []) votes.set(i, (votes.get(i) ?? 0) + 1);
        for (const [i, n] of votes) {
          if (n < Math.max(2, Math.min(gs.length, 12) * 0.5)) continue;
          const l = byH.get(i) ?? [];
          if (l.length >= 6 || l.some((c) => c.at0 === at)) continue;
          // The stretch around the quotation in the whole book: al-Nihaya often explains the word in the paragraph
          // before («ومنه الحديث «…»» alone). Same-length blanks keep the places.
          const qi = flat.indexOf(q, at);
          if (qi < 0) continue;
          l.push({ at0: at, gh: key === "gharib", source: src(book, text, at), ...windowOf(flat, qi, qi + q.length, 700, 700) });
          byH.set(i, l);
        }
      }
    }
  }
  const tasks: any[] = [];
  for (const [i, l] of byH) {
    const h = hs[i];
    tasks.push({ id: "nihaya/hadith/" + h.id, section: "nihaya", price: 2, unit: { id: h.id, title: h.id, text: h.matn }, candidates: l.map((c, k) => ({ id: "c" + (k + 1), source: c.source, text: c.text, ...(c.gh ? {} : { at: c.at }) })) });
  }
  return tasks;
}

// ---- sharh: a narration in its collection's commentary; a verse in its diwan's sharh
const COMMENTARY: Record<string, string> = { fath: "bukhari", minhaj: "muslim", awn: "abudawud", tuhfa: "tirmidhi" };
const SHARH_DIWANS: Record<string, string[]> = {
  wahidi: ["0354Mutanabbi.Diwan.JK007610"], // al-Ukbari's file holds only the commentary, not the verses
  tibrizi: ["0001ImruQaysIbnHujr.Diwan.JK007512", "0001TarafaIbnCabd.Diwan.JK007518", "0001ZuhayrIbnAbiSulma.Diwan.JK007516", "0041LabidIbnRabica.Diwan.JK007538", "0001CamrIbnKulthum.Diwan.JK007524", "0001CantaraIbnShaddad.Diwan.JK007526", "0001HarithIbnHilliza.Diwan.JK007505", "0007MaymunIbnQaysAcsha.Diwan.JK007503", "0001NabighaDhubyani.Diwan.JK007511"],
};

export function sharhTasks() {
  const tasks: any[] = [];
  for (const [key, col] of Object.entries(COMMENTARY)) {
    const { book, text } = refText(key);
    const hs = (JSON.parse(readFileSync(`data/hadith/${col}.json`, "utf8")).hadiths as any[]).map((h) => ({ id: h.id as string, keys: keysOf(h.matn ?? "").slice(0, 120) })).filter((h) => h.keys.length >= 6);
    const found = locate(text, hs, { span: 300, share: 0.3, least: 3 });
    for (const h of hs) {
      const f = found.get(h.id);
      if (!f) continue;
      const w = windowOf(text, f.from, Math.min(f.to, f.from + 1600), 150, 900);
      tasks.push({ id: "sharh/hadith/" + h.id, section: "sharh", price: 3, unit: { id: h.id, title: h.id }, candidates: [{ id: "c1", source: src(book, text, f.from), text: clean(w.text) }] });
    }
    console.log(key, col, found.size, "of", hs.length);
  }
  // A poem is in a sharh when a good part of it is there in order (one verse alone is a quotation as evidence).
  const byPoem = new Map<string, { unit: any; cands: any[] }>();
  for (const [key, diwans] of Object.entries(SHARH_DIWANS)) {
    const { book, text } = refText(key);
    for (const dw of diwans) {
      const poems = JSON.parse(readFileSync(`data/openiti/${dw}.meter-tasks.json`, "utf8")).tasks;
      const verses = poems.flatMap((p: any) => p.lines.map((l: any, i: number) => ({ id: p.id + "#" + i, keys: keysOf(l.sadr + " " + l.ajuz) }))).filter((v: any) => v.keys.length >= 6);
      const found = locate(text, verses, { span: 40, share: 0.5, least: 3, common: 8 });
      let n = 0;
      for (const p of poems) {
        const cands: any[] = [];
        p.lines.forEach((l: any, i: number) => {
          const f = found.get(p.id + "#" + i);
          if (!f) return;
          const w = windowOf(text, f.from, f.to, 60, 800);
          cands.push({ source: src(book, text, f.from), text: w.text, at: w.at, line: i + 1 });
        });
        if (cands.length < Math.max(2, p.lines.length * 0.3)) continue;
        n++;
        const x = byPoem.get(p.id) ?? { unit: { id: p.id, title: p.poem?.title ?? p.id }, cands: [] };
        x.cands.push(...cands); byPoem.set(p.id, x);
      }
      console.log(key, dw, n, "poems");
    }
  }
  for (const [id, x] of byPoem) chunked(x.cands, 8).forEach((ch, k) => tasks.push({ id: idOf("sharh", id.replace(/^meter\//, ""), k), section: "sharh", price: 3, unit: x.unit, candidates: ch.map((c, i) => ({ id: "c" + (i + 1), ...c })) }));
  return tasks;
}

// ---- books: a Quran verse in the books of i'rab
export function booksTasks() {
  const verses = readFileSync("data/references/quran-simple-clean.txt", "utf8").split(/\r?\n/).map((l) => l.split("|")).filter((x) => x.length === 3)
    .map(([s, a, t]) => ({ id: `${s.padStart(3, "0")}/${a.padStart(3, "0")}`, keys: keysOf(t ?? "") })).filter((v) => v.keys.length >= 4);
  const byV = new Map<string, any[]>();
  for (const key of ["nahhas", "tibyan"]) {
    const { book, text } = refText(key);
    const found = locate(text, verses, { span: 60, share: 0.5, least: 2, common: 12 });
    let n = 0;
    for (const v of verses) {
      const f = found.get(v.id);
      if (!f) continue;
      // Both books number the verse where they quote it: «(21)», «آية 21». Another verse with the same words is not it.
      const a = String(Number(v.id.split("/")[1])), near = text.slice(Math.max(0, f.from - 120), f.to + 40);
      if (!new RegExp(`\\(${a}\\)|آية ${a}\\b|آية\\s*\\n# ${a}\\]`).test(near)) continue;
      n++;
      const w = windowOf(text, f.from, f.to, 80, 1200);
      const l = byV.get(v.id) ?? []; l.push({ source: src(book, text, f.from), text: clean(w.text).replace(/<\/?span[^>]*>/g, ""), at: undefined }); byV.set(v.id, l);
    }
    console.log(key, n, "of", verses.length);
  }
  const tasks: any[] = [];
  for (const [v, l] of byV) {
    const [s, a] = v.split("/");
    tasks.push({ id: `books/quran/s${s}/v${a}`, section: "books", price: 3, unit: { id: `quran/${v}`, title: `${Number(s)}:${Number(a)}` }, candidates: l.map((c, i) => ({ id: "c" + (i + 1), source: c.source, text: c.text })) });
  }
  return tasks;
}

if (import.meta.main) {
  const what = process.argv[2];
  const make: Record<string, () => any[]> = { across: acrossTasks, nihaya: nihayaTasks, sharh: sharhTasks, books: booksTasks, "difev-hadith": hadithDifevTasks };
  if (!make[what]) { console.error("usage: node tools/ref-tasks.ts across|nihaya|sharh|books"); process.exit(1); }
  const tasks = make[what]();
  writeFileSync(`data/across/${what}-tasks.json`, JSON.stringify({ program: `${what}-0.1.0`, made: new Date().toISOString().slice(0, 10), tasks }) + "\n");
  console.log(what + ":", tasks.length, "tasks,", tasks.reduce((s, t) => s + t.candidates.length, 0), "candidates");
}

// ---- difev for narrations: words two prints of a collection read differently, in the commentaries' quotations
export function hadithDifevTasks() {
  const A = "apps/site/public/data/agreement", FORMULA = /^(حدثنا|حدثني|اخبرنا|اخبرني|انبانا|سمعت|قال|عن|ان|بن|ابن|ابي|ابو)$/;
  const wants: { unit: string; a: string[]; b: string[]; labelB: string; col: string }[] = [];
  for (const col of Object.values(COMMENTARY)) {
    const dir = `${A}/hadith-${col}`, index = JSON.parse(readFileSync(`${dir}/index.json`, "utf8"));
    const labels = new Map<string, string>((index.sources ?? []).map((x: any) => [x.id, x.label]));
    const matn = new Map<string, string[]>((JSON.parse(readFileSync(`data/hadith/${col}.json`, "utf8")).hadiths as any[]).map((h) => [h.id, keysOf(h.matn ?? "")]));
    for (const shard of readdirSync(dir).filter((x) => /^\d+\.json$/.test(x)))
      for (const [unit, u] of Object.entries<any>(JSON.parse(readFileSync(`${dir}/${shard}`, "utf8")))) {
        if (!u.d) continue;
        const ws = matn.get(unit) ?? [];
        for (const [s, pairs] of Object.entries<any>(u.d)) for (const [base, theirs] of (pairs as any[]).slice(0, 4)) {
          if (!base || !theirs) continue;
          const bw = keysOf(base), tw = keysOf(theirs);
          if ([...bw, ...tw].every((w) => FORMULA.test(w))) continue; // the chain's formulas, read either way everywhere
          let at = -1;
          for (let i = 0; i + bw.length <= ws.length && at < 0; i++) if (bw.every((w, j) => ws[i + j] === w)) at = i;
          if (at < 0) continue; // only the text (matn): the commentaries quote the text, not the chain
          const pre = ws.slice(Math.max(0, at - 3), at), post = ws.slice(at + bw.length, at + bw.length + 2);
          const a = [...pre, ...bw, ...post], b = [...pre, ...tw, ...post];
          if (a.length >= 5 && b.length >= 5) wants.push({ unit, a, b, labelB: labels.get(s) ?? s, col });
        }
      }
  }
  const byUnit = new Map<string, any[]>();
  for (const [key, col] of Object.entries(COMMENTARY)) {
    const { book, text } = refText(key), mine = wants.filter((w) => w.col === col);
    const byHead = new Map<string, { w: number; r: "a" | "b" }[]>();
    mine.forEach((x, i) => { for (const r of ["a", "b"] as const) { const k = x[r].slice(0, 4).join(" "); const l = byHead.get(k) ?? []; l.push({ w: i, r }); byHead.set(k, l); } });
    const ws = words(text);
    for (let i = 0; i + 4 <= ws.length; i++) {
      const l = byHead.get(ws[i].key + " " + ws[i + 1].key + " " + ws[i + 2].key + " " + ws[i + 3].key);
      if (!l) continue;
      for (const { w, r } of l) {
        const x = mine[w], ph = x[r];
        if (i + ph.length > ws.length || !ph.every((k, j) => ws[i + j].key === k)) continue;
        const list = byUnit.get(x.unit) ?? [];
        if (list.length >= 6 || list.some((c) => c.readings.a === x.a.join(" ") && Math.abs(c.pos - i) < 400)) continue;
        const win = windowOf(text, ws[i].start, ws[i + ph.length - 1].end, 250, 250);
        list.push({ pos: i, source: src(book, text, ws[i].start), text: win.text, at: win.at, readings: { a: x.a.join(" "), b: x.b.join(" ") }, labels: { a: "النص المعتمد في الموقع", b: x.labelB } });
        byUnit.set(x.unit, list);
      }
    }
    console.log(key, col, mine.length, "differences");
  }
  const tasks: any[] = [];
  for (const [unit, list] of byUnit) chunked(list, 6).forEach((ch, k) => tasks.push({ id: idOf("difev", "hadith/" + unit, k), section: "difev", price: 3, unit: { id: unit, title: unit }, candidates: ch.map(({ pos, ...c }, i) => ({ id: "c" + (i + 1), ...c })) }));
  return tasks;
}
