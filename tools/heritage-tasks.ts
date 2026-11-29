// Tasks from pinned OpenITI books (downloaded to data/cache with the owner's approval, 2026-11-28 and 11-29):
//   bio/…      one per narrator of Ibn Hajar's Taqrib al-Tahdhib (entries «### $ N»)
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
  const re = /^### \$ (\d+) /gm, starts: { n: number; at: number }[] = [];
  for (let m; (m = re.exec(body)); ) starts.push({ n: Number(m[1]), at: m.index });
  starts.forEach((s, i) => {
    let end = i + 1 < starts.length ? starts[i + 1].at : body.length;
    const next = body.slice(s.at + 1).search(/^###/m);
    if (next >= 0) end = Math.min(end, s.at + 1 + next);
    const text = clean(body.slice(s.at, end)).replace(/^\d+\s*/, "");
    if (text) out.push({ id: `bio/taqrib/${String(s.n).padStart(4, "0")}`, section: "bio", price: 4, n: s.n, text, book: { title: src.title, author: src.author }, source: { repo: src.repo, commit: src.commit, path: src.path, license: LICENSE } });
  });
  return out;
}

export function proverbTasks(raw: string) {
  const body = raw.slice(raw.indexOf("#META#Header#End#")), src = SOURCES.proverb, out: any[] = [];
  const re = /^# \| (.+)$/gm, starts: { head: string; at: number }[] = [];
  for (let m; (m = re.exec(body)); ) if (!/^(الباب|باب|فيما أوله|ما أوله)/.test(m[1].trim())) starts.push({ head: clean(m[1]), at: m.index });
  let k = 0;
  starts.forEach((s, i) => {
    let end = i + 1 < starts.length ? starts[i + 1].at : body.length;
    const next = body.slice(s.at + 1).search(/^### /m);
    if (next >= 0) end = Math.min(end, s.at + 1 + next);
    const text = clean(body.slice(s.at, end));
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
