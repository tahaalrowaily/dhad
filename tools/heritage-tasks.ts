// Tasks from pinned OpenITI books (downloaded to data/cache with the owner's approval, 2026-11-28 and 11-29):
//   bio/…      one per narrator of Ibn Hajar's Taqrib al-Tahdhib (men «### $ N», women «### $$ N»)
//   proverb/…  one per proverb of al-Maydani's Majma' al-Amthal (entries «# | …»)
//   proverb/askari/…  one per numbered proverb of al-Askari's Jamharat al-Amthal
//   node tools/heritage-tasks.ts bio|proverb|askari [from] [count]  → JSON for apps/api/scripts/seed.ts
import { readFileSync } from "node:fs";

export const SOURCES = {
  bio: { file: "data/cache/TaqribTahdhib.JK000121", title: "تقريب التهذيب", author: "ابن حجر العسقلاني", repo: "OpenITI/0875AH", commit: "60c4742b5d77bee2058148bf0f22125727a338a6", path: "data/0852IbnHajarCasqalani/0852IbnHajarCasqalani.TaqribTahdhib/0852IbnHajarCasqalani.TaqribTahdhib.JK000121-ara1.completed" },
  proverb: { file: "data/cache/MajmacAmthal.JK000882", title: "مجمع الأمثال", author: "الميداني", repo: "OpenITI/0525AH", commit: "6290621b58e063ed1aa47ffd0a6fc1630191e7cb", path: "data/0518IbnMuhammadMaydaniNaysaburi/0518IbnMuhammadMaydaniNaysaburi.MajmacAmthal/0518IbnMuhammadMaydaniNaysaburi.MajmacAmthal.JK000882-ara1" },
  askari: { file: "data/cache/prov/JamharatAmthal", title: "جمهرة الأمثال", author: "أبو هلال العسكري", repo: "OpenITI/0400AH", commit: "5bb6966d8df2ed22b1bff5cdbe29bb9c24f3ca29", path: "data/0395AbuHilalCaskari/0395AbuHilalCaskari.JamharatAmthal/0395AbuHilalCaskari.JamharatAmthal.Shamela0006897-ara1.completed" },
};
const LICENSE = "CC BY-NC-SA 4.0";

/** OpenITI markup out: page and manuscript markers, line joins, paragraph marks. */
export function clean(s: string) {
  return s.replace(/PageV\d+P\d+/g, " ").replace(/\bms\d+\b/g, " ").replace(/~~/g, " ").replace(/^#+\s*/gm, " ").replace(/[|$]/g, " ").replace(/\s+/g, " ").trim();
}

export function bioTasks(raw: string) {
  const body = raw.slice(raw.indexOf("#META#Header#End#")), src = SOURCES.bio, out: any[] = [];
  // Men are «### $ N», the book of women (from 8525, after «آخر كتاب الرجال») «### $$ N».
  const re = /^### \$\$? (\d+) /gm, starts: { n: number; at: number }[] = [];
  const women = body.indexOf("آخر كتاب الرجال");
  for (let m; (m = re.exec(body)); ) if (!m[0].includes("$$") || (women >= 0 && m.index > women)) starts.push({ n: Number(m[1]), at: m.index });
  starts.forEach((s, i) => {
    let end = i + 1 < starts.length ? starts[i + 1].at : body.length;
    const next = body.slice(s.at + 1).search(/^###/m);
    if (next >= 0) end = Math.min(end, s.at + 1 + next);
    const text = clean(body.slice(s.at, end)).replace(/^\d+\s*/, "");
    if (text) out.push({ id: `bio/taqrib/${String(s.n).padStart(4, "0")}`, section: "bio", price: 4, n: s.n, text, book: { title: src.title, author: src.author }, source: { repo: src.repo, commit: src.commit, path: src.path, license: LICENSE } });
  });
  return out;
}

/**
 * The edition marks its proverbs two ways. Up to «أشهر ممن قاد الجمل» each proverb is a «# | » line and its
 * explanation follows on «# » lines. From «أشجى من حمامة» on (the rest of the book) it is the other way round:
 * the proverb is a plain «# » line and the «# | » line after it opens the explanation. Reading the second half
 * the first way cut every entry one proverb late (proverb/maydani/4640 opened with the explanation of «وقعوا في
 * وادي جدبات» and ended with «وقعوا في تحوط»). A chapter heading («الباب …», «فيما أوله …») ends an entry.
 */
const HEADING = /^(?:PageV\d+P\d+\s+)?(الباب|باب|فيما أوله|ما أوله)/;
export function proverbTasks(raw: string) {
  const body = raw.slice(raw.indexOf("#META#Header#End#")), src = SOURCES.proverb, out: any[] = [];
  const later = body.search(/^# أشجى من حمامة\s*$/m);
  if (later < 0) throw new Error("proverbTasks: the line where the edition changes its layout («# أشجى من حمامة») is missing");
  // Chapter 30 is no list of proverbs but sayings of the Prophet ﷺ and the Companions under headings («ومن كلام …»):
  // the proverb entries end at its heading.
  const last = body.indexOf("الباب الثلاثون");
  if (last < 0) throw new Error("proverbTasks: the heading of chapter 30 is missing");
  const starts: { head: string; at: number }[] = [], stops: number[] = [];
  for (const m of body.matchAll(/^# (\| )?(.+)$/gm)) {
    const at = m.index!, line = m[2].trim();
    if (at >= last) break;
    // The first half is read exactly as before, so its entries (and their ids) stay what they were.
    if (at < later) { if (m[1] && !/^(الباب|باب|فيما أوله|ما أوله)/.test(line)) starts.push({ head: clean(m[2]), at }); continue; }
    if (HEADING.test(line)) { stops.push(at); continue; }
    if (!m[1] && !line.startsWith("%")) starts.push({ head: clean(line), at });
  }
  let k = 0;
  starts.forEach((s, i) => {
    let end = i + 1 < starts.length ? starts[i + 1].at : last;
    const next = body.slice(s.at + 1).search(/^### /m);
    if (next >= 0) end = Math.min(end, s.at + 1 + next);
    if (s.at >= later) { const stop = stops.find((x) => x > s.at); if (stop !== undefined) end = Math.min(end, stop); }
    // Once a chapter heading shares the explanation's line («… على السبك PageV02P130 الباب الثاني والعشرون»).
    const slice = body.slice(s.at, end), text = clean(s.at >= later ? slice.replace(/ PageV\d+P\d+ الباب [^\n]*/g, " ") : slice);
    if (text.length < 8 || text.length > 9000 || text.trim() === s.head.trim() || s.head === src.title) return;
    k++;
    out.push({ id: `proverb/maydani/${String(k).padStart(4, "0")}`, section: "proverb", price: 4, proverb: s.head, text, book: { title: src.title, author: src.author }, source: { repo: src.repo, commit: src.commit, path: src.path, license: LICENSE } });
  });
  return out;
}

/**
 * al-Askari's Jamharat al-Amthal numbers its proverbs («### ||| 291 - قولهم باءت عرار بكحل»). One task per
 * number, id proverb/askari/<the book's own number>; the text starts at the proverb (the number and
 * «قولهم» are left out, so the first piece is the proverb) and runs to the next heading.
 */
export function askariTasks(raw: string) {
  const body = raw.slice(raw.indexOf("#META#Header#End#")), src = SOURCES.askari, out: any[] = [];
  const heads = [...body.matchAll(/^### \|+ .*$/gm)];
  heads.forEach((h, i) => {
    const m = /^### \|\|\| ([0-9]+) - (?:قولهم )?(.+)$/.exec(h[0]);
    if (!m) return;
    const end = i + 1 < heads.length ? heads[i + 1].index! : body.length;
    const head = clean(m[2]), text = clean(head + "\n" + body.slice(h.index! + h[0].length, end));
    if (text.length < 8 || text.length > 9000 || text === head) return;
    // The edition repeats a few numbers; the second of a number gets «b».
    let id = `proverb/askari/${m[1].padStart(4, "0")}`;
    while (out.some((t) => t.id === id)) id += "b";
    out.push({ id, section: "proverb", price: 4, proverb: head, text, book: { title: src.title, author: src.author }, source: { repo: src.repo, commit: src.commit, path: src.path, license: LICENSE } });
  });
  return out;
}

if (import.meta.main) {
  const kind = process.argv[2] as keyof typeof SOURCES, from = Number(process.argv[3] ?? 0), count = Number(process.argv[4] ?? 1e9);
  const raw = readFileSync(SOURCES[kind].file, "utf8");
  const tasks = (kind === "bio" ? bioTasks(raw) : kind === "askari" ? askariTasks(raw) : proverbTasks(raw)).slice(from, from + count);
  process.stdout.write(JSON.stringify({ data_version: `${SOURCES[kind].repo}@${SOURCES[kind].commit.slice(0, 7)}`, tasks }));
}
