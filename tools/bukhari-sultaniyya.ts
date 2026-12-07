// A second edition of Sahih al-Bukhari, beside the JK one (al-Bugha's): the Sultaniyya (Bulaq, al-Matba'a al-Kubra al-Amiriyya, 1311–1313 AH, from al-Yunini's
// manuscript), in the digital copy of Dar Tawq al-Najat's facsimile of it (ed. Muhammad Zuhayr al-Nasir, 1422 AH,
// with Muhammad Fuad Abd al-Baqi's numbers), OpenITI Shamela0001681, pinned below. Its pages are the Sultaniyya's,
// so each narration knows the volume and page it starts on, where its vowels can be read in the print.
//
// The copy is split into narrations as the edition numbers them: «### $ 4 - كتاب الوضوء» is a book, «### | باب …»
// a chapter, «### | 118 - » (or «# 1162 -») opens narration 118. Only markup is taken out: page and manuscript
// marks, «[ص: 7]», and the sura references the facsimile's editor added after a verse («[النساء: 163]»). A Quran
// quotation «{…}» keeps its place as @QB@…@QE@. A number the copy gives with no text (1161–1166 and a few more) is
// kept, empty, with `missing: true`: its text can only come from the print.
//
// The chain and the text: the copy doesn't mark where the text begins, so the break is carried over from the JK
// copy (al-Bugha's), which marks it, by finding the first words of its text in ours; failing that, at the first «.
// The same match links each narration to the same narration of the JK edition (`same`), for the editions pills.
// Writes data/hadith/editions/bukhari-sultaniyya.json.
//   node tools/bukhari-sultaniyya.ts
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { matchKey } from "../packages/core/src/index.ts";
import type { Hadith } from "./hadith-split.ts";

export const SOURCE = {
  repo: "OpenITI/0275AH", commit: "47dfd28db9e158c7101c7df1162d4dc99bb70303",
  path: "data/0256Bukhari/0256Bukhari.Sahih/0256Bukhari.Sahih.Shamela0001681-ara1",
  edition: "الطبعة السلطانية (بولاق، المطبعة الكبرى الأميرية، ١٣١١–١٣١٣ هـ)، عن نسخة اليونيني",
  copy: "دار طوق النجاة، ١٤٢٢ هـ، مصورة عن السلطانية بترقيم محمد فؤاد عبد الباقي، تحقيق محمد زهير بن ناصر الناصر",
};

export interface Narration extends Hadith { page: { v: number; p: number }; to: { v: number; p: number }; missing?: boolean; same?: string }

/** The copy's text without its markup. */
export function cleanSultaniyya(s: string): string {
  return s.replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/\[ص:\s*\d+\]/g, " ")
    .replace(/\[[^\[\]\d]{2,24}:\s*[\d\s،,\-–]+\]/g, " ")
    .replace(/\{\s*([^{}]*?)\s*\}/g, "@QB@$1@QE@")
    .replace(/\s+/g, " ").trim();
}

export function splitSultaniyya(text: string): Narration[] {
  const body = text.includes("#META#Header#End#") ? text.split("#META#Header#End#")[1] : text;
  const paras: string[] = [];
  for (const raw of body.split(/\r?\n/)) {
    if (raw.startsWith("~~") && paras.length) paras[paras.length - 1] += " " + raw.slice(2);
    else if (raw.startsWith("#")) paras.push(raw);
  }
  const out: Narration[] = [], seen = new Map<number, number>();
  let book = "", chapter = "", ch = 0, cur: Narration | null = null, started = false, bookNext = false;
  let v = 1, p = 1;
  // Page marks move the place; a mark inside a narration's text extends where it ends.
  const pages = (s: string) => {
    for (const m of s.matchAll(/PageV(\d+)P(\d+)|\[ص:\s*(\d+)\]/g)) {
      if (m[1] && m[2] !== "000") { const nv = Number(m[1]), np = Number(m[2]); if (nv >= v && nv <= 9 && np < 400) { v = nv; p = np; } }
      else if (m[3]) { const np = Number(m[3]); if (np < 400) p = np; }
      if (cur) cur.to = { v, p };
    }
  };
  const open = (n: number) => {
    const k = (seen.get(n) ?? 0) + 1;
    seen.set(n, k);
    cur = { id: `bukhari-sultaniyya/${n}${k > 1 ? "-" + k : ""}`, n, k, pos: out.length + 1, ch, book, chapter, isnad: "", matn: "", page: { v, p }, to: { v, p } };
    out.push(cur);
  };
  for (const para of paras) {
    const head = /^###\s*([|$])\s*(.*)$/.exec(para);
    const plain = head ? "" : para.replace(/^#+\s*/, "");
    if (head) {
      const t = head[2].trim();
      const num = /^(\d+)(?:\s+ms\d+)?\s*-\s*(.*)$/.exec(t);
      if (head[1] === "$") { started = true; book = cleanSultaniyya(t.replace(/^\d+\s*-\s*/, "")); bookNext = !book; chapter = ""; ch++; cur = null; pages(para); continue; }
      if (!started) {
        // Before the first «$» book: the facsimile's preface, then «1 - / باب / بدء الوحي», the first book.
        if (/^بدء الوحي/.test(t)) { started = true; book = "كتاب بدء الوحي"; chapter = ""; ch++; }
        pages(para);
        continue;
      }
      if (num) { open(Number(num[1])); if (num[2]) (cur as Narration).isnad = cleanSultaniyya(num[2]); pages(para); continue; }
      if (/^\[ص:\s*\d+\]$/.test(t)) { pages(para); continue; }
      chapter = cleanSultaniyya(t); ch++; cur = null; pages(para); continue;
    }
    if (!started) { pages(para); continue; }
    // «### $ 19 -» with the book's name on the next line: «# كتاب التهجد».
    if (bookNext) { bookNext = false; const t = cleanSultaniyya(plain); if (/^(كتاب|أبواب|باب)/.test(t)) { book = t; pages(para); continue; } }
    const bare = /^(\d+)\s*-\s*$/.exec(plain);
    if (bare) { open(Number(bare[1])); pages(para); continue; }
    pages(para);
    const c = cleanSultaniyya(plain);
    if (!c) continue;
    if (!cur) { if (out.length) { /* a line after a heading, outside a narration (a chapter's verse or note) */ } continue; }
    const n: Narration = cur;
    n.isnad = (n.isnad + " " + c).trim();   // the whole text for now; split below
  }
  for (const h of out) if (!matchKey(h.isnad)) { h.missing = true; h.isnad = ""; }
  return out;
}

/** Splits each narration's text into chain and text where the JK copy does (see the header). */
export function carryBreaks(list: Narration[], jk: Hadith[]): { fromJk: number; fromQuote: number; none: number } {
  const starts = new Map<string, number[]>();
  for (const [i, h] of jk.entries()) {
    const w = matchKey(h.matn.replace(/@Q[BE]@/g, " ")).split(" ").filter(Boolean);
    if (w.length < 4 || !h.isnad) continue;
    const key = w.slice(0, 4).join(" ");
    starts.set(key, [...(starts.get(key) ?? []), i]);
  }
  let fromJk = 0, fromQuote = 0, none = 0;
  for (const h of list) {
    if (h.missing) continue;
    const text = h.isnad, tokens = text.split(" ");
    const keys = tokens.map((t) => matchKey(t.replace(/@Q[BE]@/g, " ")));
    // The words with their token index, punctuation-only tokens left out.
    const words: { w: string; t: number }[] = [];
    keys.forEach((k, t) => k.split(" ").filter(Boolean).forEach((w) => words.push({ w, t })));
    let at = -1;
    for (let i = 3; i + 4 <= words.length && at < 0; i++) {
      const key = words.slice(i, i + 4).map((x) => x.w).join(" ");
      const c = starts.get(key);
      const near = (c ?? []).filter((j) => Math.abs(jk[j].n - h.n) < 700).sort((a, b) => Math.abs(jk[a].n - h.n) - Math.abs(jk[b].n - h.n));
      if (near.length) { at = words[i].t; h.same = jk[near[0]].id; }
    }
    if (at > 0) { fromJk++; }
    else {
      const q = tokens.findIndex((t, i) => i >= 3 && t.includes("«"));
      if (q > 0) { at = q; fromQuote++; } else { none++; continue; }
    }
    h.isnad = tokens.slice(0, at).join(" ").trim();
    h.matn = tokens.slice(at).join(" ").trim();
  }
  for (const h of list) if (!h.matn && !h.missing) { h.matn = h.isnad; h.isnad = ""; }
  return { fromJk, fromQuote, none };
}

if (import.meta.main) {
  const file = SOURCE.path.split("/").pop()!, local = `data/cache/books/${file}`;
  if (!existsSync(local)) {
    const url = `https://raw.githubusercontent.com/${SOURCE.repo}/${SOURCE.commit}/${SOURCE.path}`;
    writeFileSync(local, execFileSync("curl", ["-sL", "-A", "dhad-tools", url], { maxBuffer: 1 << 28 }));
  }
  const list = splitSultaniyya(readFileSync(local, "utf8"));
  const jk: Hadith[] = JSON.parse(readFileSync("data/hadith/bukhari.json", "utf8")).hadiths;
  const r = carryBreaks(list, jk);
  mkdirSync("data/hadith/editions", { recursive: true });
  writeFileSync("data/hadith/editions/bukhari-sultaniyya.json", JSON.stringify({ collection: "bukhari", edition: "sultaniyya", title: "صحيح البخاري", source: SOURCE, hadiths: list }) + "\n");
  console.error(`linked to the same narration of the JK edition: ${list.filter((h) => h.same).length}`);
  const nums = new Set(list.map((h) => h.n)), gaps = [...Array(7563).keys()].map((i) => i + 1).filter((n) => !nums.has(n));
  console.error(`صحيح البخاري (السلطانية): ${list.length} narrations, ${list.filter((h) => h.missing).length} without text in the copy, numbers absent: ${gaps.length} (${gaps.slice(0, 12).join(", ")}${gaps.length > 12 ? "…" : ""})`);
  console.error(`chain/text break: ${r.fromJk} from the JK copy, ${r.fromQuote} at the first «, ${r.none} not found (text only)`);
  console.error(`books: ${new Set(list.map((h) => h.book)).size}; pages: v${list[0].page.v}p${list[0].page.p} … v${list.at(-1)!.page.v}p${list.at(-1)!.page.p}`);
}
