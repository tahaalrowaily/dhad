// The reference books the last task kinds read (docs/PLAN-open-kinds.md, «Books needed and not yet held»): the
// narrator books, the books of hadith gharib, the hadith and diwan commentaries, the books of Quran i'rab. Each is
// a pinned OpenITI download (repository commit recorded in data/ref-books.json), read by tools/ref-tasks.ts.
// They are not cut into citation tasks: agents see only the stretch a task needs.
//   node tools/ref-books.ts
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

export interface RefBook { key: string; repo: string; path: string; title: string; author: string; died: number; file?: string; commit?: string }
const d = (repo: string, author: string, version: string) => `data/${author}/${version.split(".").slice(0, 2).join(".")}/${version}`;
export const REF_BOOKS: RefBook[] = [
  { key: "kashif", repo: "0750AH", path: d("0750AH", "0748Dhahabi", "0748Dhahabi.Kashif.Shamela0002171-ara1"), title: "الكاشف", author: "الذهبي", died: 748 },
  { key: "tahdhib", repo: "0750AH", path: d("0750AH", "0742Mizzi", "0742Mizzi.TahdhibKamal.Shamela0003722-ara1.mARkdown"), title: "تهذيب الكمال", author: "المزي", died: 742 },
  { key: "nihaya", repo: "0625AH", path: d("0625AH", "0606IbnAthirMajdDin", "0606IbnAthirMajdDin.NihayaFiGharib.Shamela0023691-ara1"), title: "النهاية في غريب الحديث والأثر", author: "ابن الأثير", died: 606 },
  { key: "gharib", repo: "0225AH", path: d("0225AH", "0224QasimIbnSallam", "0224QasimIbnSallam.GharibHadith.Shamela0001309-ara1"), title: "غريب الحديث", author: "أبو عبيد القاسم بن سلام", died: 224 },
  { key: "fath", repo: "0875AH", path: d("0875AH", "0852IbnHajarCasqalani", "0852IbnHajarCasqalani.FathBari.Shamela0001673-ara1"), title: "فتح الباري", author: "ابن حجر العسقلاني", died: 852 },
  { key: "minhaj", repo: "0700AH", path: d("0700AH", "0676Nawawi", "0676Nawawi.MinhajFiSharhMuslim.Shamela0001711-ara1"), title: "المنهاج شرح صحيح مسلم", author: "النووي", died: 676 },
  { key: "awn", repo: "1350AH", path: d("1350AH", "1329MuhammadAshrafCazimabadi", "1329MuhammadAshrafCazimabadi.CawnMacbud.Shamela0005760-ara1"), title: "عون المعبود", author: "العظيم آبادي", died: 1329 },
  { key: "tuhfa", repo: "1375AH", path: d("1375AH", "1353IbnCabdRahimMubarakfuri", "1353IbnCabdRahimMubarakfuri.TuhfatAhwadhi.Shamela0021662-ara1"), title: "تحفة الأحوذي", author: "المباركفوري", died: 1353 },
  { key: "wahidi", repo: "0475AH", path: d("0475AH", "0468IbnAhmadWahidiNaysaburi", "0468IbnAhmadWahidiNaysaburi.SharhDiwanMutanabbi.Shamela0000754-ara1"), title: "شرح ديوان المتنبي", author: "الواحدي", died: 468 },
  { key: "ukbari", repo: "0625AH", path: d("0625AH", "0616MuhibbDinCukbari", "0616MuhibbDinCukbari.SharhDiwanMutanabbi.Shamela0006908-ara1"), title: "شرح ديوان المتنبي", author: "العكبري", died: 616 },
  { key: "tibrizi", repo: "0525AH", path: d("0525AH", "0502IbnCaliTabriziShaybani", "0502IbnCaliTabriziShaybani.SharhQasaid.Shamela0037488-ara1"), title: "شرح القصائد العشر", author: "الخطيب التبريزي", died: 502 },
  { key: "nahhas", repo: "0350AH", path: d("0350AH", "0338AbuJacfarNahhas", "0338AbuJacfarNahhas.IcrabQuran.Shamela0023587-ara1"), title: "إعراب القرآن", author: "أبو جعفر النحاس", died: 338 },
  { key: "tibyan", repo: "0625AH", path: d("0625AH", "0616MuhibbDinCukbari", "0616MuhibbDinCukbari.TibyanFiIcrabQuran.Shamela0022928-ara1"), title: "التبيان في إعراب القرآن", author: "العكبري", died: 616 },
];
const PINS = "data/ref-books.json";

/** The pinned list (with commits), or the list above if not yet downloaded. */
export function refBooks(): RefBook[] { return existsSync(PINS) ? JSON.parse(readFileSync(PINS, "utf8")) : REF_BOOKS; }

/** A book's body as plain text: header and library marks out, page marks kept (PageV01P023), verse halves as « ... ». */
export function refText(key: string) {
  const b = refBooks().find((x) => x.key === key)!;
  const raw = readFileSync("data/cache/books/" + b.path.split("/").pop(), "utf8");
  const body = raw.includes("#META#Header#End#") ? raw.split("#META#Header#End#")[1] : raw;
  return { book: b, text: body.replace(/^#META#.*$/gm, " ").replace(/\bms\d+\b/g, " ").replace(/~~/g, " ").replace(/%~%/g, " ... ").replace(/\r/g, "") };
}

if (import.meta.main) {
  mkdirSync("data/cache/books", { recursive: true });
  const heads = new Map<string, string>();
  const out: RefBook[] = [];
  for (const b of REF_BOOKS) {
    const sha = heads.get(b.repo) ?? execFileSync("gh", ["api", `repos/OpenITI/${b.repo}/commits/HEAD`, "--jq", ".sha"], { encoding: "utf8" }).trim();
    heads.set(b.repo, sha);
    const file = b.path.split("/").pop()!, local = "data/cache/books/" + file;
    if (!existsSync(local)) {
      const r = await fetch(`https://raw.githubusercontent.com/OpenITI/${b.repo}/${sha}/${b.path}`, { headers: { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" } });
      if (!r.ok) { console.error("download failed", r.status, file); continue; }
      writeFileSync(local, Buffer.from(await r.arrayBuffer()));
    }
    out.push({ ...b, file, commit: sha });
    console.log(b.key, (readFileSync(local).length / 1e6).toFixed(1), "MB");
  }
  writeFileSync(PINS, JSON.stringify(out, null, 1) + "\n");
}
