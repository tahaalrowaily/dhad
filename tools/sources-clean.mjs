// The printed copies in data/sources/inventory.json were found by words of the title alone, so «الأعشى» brought
// «صبح الأعشى» and «الحيوان» brought «حياة الحيوان الكبرى». Every pair was read on 2026-12-19; the rules below keep
// the copies of the work itself (a commentary that prints the whole text counts) and leave the other books out.
//   node tools/sources-clean.mjs      cleans the inventory in place (run again after tools/sources-inventory.mjs)
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const NONE = /(?!)/;
/** Work (author.title of its id) → { keep: only these titles } or { drop: all but these }. */
export const RULES = {
  "0001AbuTalibCabdManaf.Diwan": { keep: NONE },
  "0007MaymunIbnQaysAcsha.Diwan": { keep: NONE },
  "0040CaliIbnAbiTalib.Diwan": { keep: NONE },
  "0090AkhtalShacir.Diwan": { drop: /سيرته/ },
  "0090RaciNumayriShacir.Diwan": { keep: /شعر الراعي/ },
  "0110JarirShacir.Diwan": { keep: /ديوان جرير/ },
  "0198AbuNuwasShacir.Diwan": { keep: NONE },
  "0204Shafici.Diwan": { keep: NONE },
  "0231AbuTamam.Diwan": { keep: NONE },
  "0296IbnMuctazz.Diwan": { keep: /ديوان/ },
  "0321IbnDuraydAzdi.Diwan": { keep: NONE },
  "0398BadicZamanHamadhani.Diwan": { keep: NONE },
  "0428MihyarDaylami.Diwan": { keep: /ديوان/ },
  "0449AbuCalaMacarri.Diwan": { keep: NONE },
  "0463IbnZaydun.Diwan": { keep: /ديوان/ },
  "0583SibtIbnTacawidhiShacir.Diwan": { keep: /ديوان/ },
  "0632SharafDinIbnFarid.Diwan": { drop: /تائية/ },
  "0638IbnCarabi.Diwan": { keep: NONE },
  "1143CabdGhaniNabulusi.Diwan": { keep: NONE },
  "1285IbnMushrifShacir.Diwan": { keep: /ديوان ابن مشرف/ },
  "1339MuhammadTaymur.Diwan": { keep: NONE },
  "0255Jahiz.Hayawan": { keep: NONE },
  "0276IbnQutaybaDinawari.CuyunAkhbar": { drop: /موائد العوائد/ },
  "0276IbnQutaybaDinawari.ShicrWaShucara": { keep: /الشعر والشعراء/ },
  "0328IbnCabdRabbih.CiqdFarid": { drop: /الملك السعيد|للملك|التجويد|مختار/ },
  "0337QudamaIbnJacfar.NaqdShicr": { keep: NONE },
  "0362AbuFarajIsbahani.Aghani": { keep: NONE },
  "0395AbuHilalCaskari.DiwanMacani": { keep: NONE },
  "0296IbnMuctazz.Badic": { keep: NONE },
  "0316IbnSarrajNahwi.UsulFiNahw": { keep: NONE },
  "0626YaqutHamawi.MucjamBuldan": { drop: /المستدرك|منجم/ },
  "0241IbnHanbal.Musnad": { keep: NONE },
  "0711IbnManzurIfriqi.LisanCarab": { drop: /تصحيح|النخب|دراية/ },
  "0817MajdDinFiruzabadi.QamusMuhit": { drop: /تصحيح/ },
  "0518IbnMuhammadMaydaniNaysaburi.MajmacAmthal": { drop: /فرائد/ },
};
/** Rules for works whose ids were not typed by heart: found by their title and author in the inventory. */
const BY_NAME = [
  [/^ديوان الأعشى$/, { keep: NONE }], [/^ديوان علي بن أبي طالب$/, { keep: NONE }], [/^ديوان أبو العلاء المعري$/, { keep: NONE }],
  [/^ديوان ابن شهاب$/, { keep: NONE }], [/^ديوان توفيق$/, { keep: NONE }], [/^ديوان عزيز$/, { keep: NONE }], [/^أسرار البلاغة$/, { keep: NONE }],
  [/^صحيح$/, { keep: /^الجامع الصحيح$/ }], [/^صحيح البخاري/, { drop: /شرح|التجريد/ }],
];
export function clean(inv) {
  const gone = [];
  for (const w of inv) {
    const rule = RULES[w.id.replace(/^\w+\//, "").split(".").slice(0, 2).join(".")] ?? BY_NAME.find(([re]) => re.test(String(w.title).split(" :: ")[0].trim()))?.[1];
    if (!rule) continue;
    const ok = (x) => { const t = String(x.title).replace(/_/g, " ").replace(/^\d+\s*-?\s*/, "").trim(), y = rule.keep ? rule.keep.test(t) : !rule.drop.test(t); if (!y) gone.push([w.title, t]); return y; };
    if (w.scans) w.scans = w.scans.filter(ok);
    if (w.archive?.printedByDate) w.archive.printedByDate = w.archive.printedByDate.filter(ok);
  }
  return gone;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = "data/sources/inventory.json", inv = JSON.parse(fs.readFileSync(f, "utf8")), gone = clean(inv);
  fs.writeFileSync(f, JSON.stringify(inv, null, 1));
  console.log(gone.length + " pairs left out");
}
