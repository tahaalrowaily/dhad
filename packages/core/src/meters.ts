// The sixteen meters (البحور) as slots of allowed feet, and a matcher that splits a
// hemistich's 0/1 string into feet. First draft of the meter table: it lists the common
// variations (الزحافات والعلل) and needs a one-time review by a prosody expert before launch.

export interface Foot { key: string; ar: string; p: string }

const F = (key: string, ar: string, p: string): Foot => ({ key, ar, p });

export const FEET: Record<string, Foot> = Object.fromEntries([
  F("faulun", "فعولن", "11010"), F("faulu", "فعولُ", "1101"), F("fau", "فعو", "110"),
  F("mafailun", "مفاعيلن", "1101010"), F("mafailun_q", "مفاعلن", "110110"), F("mafailu", "مفاعيلُ", "110101"),
  F("failun", "فاعلن", "10110"), F("failun_k", "فعِلن", "1110"), F("falun", "فعْلن", "1010"),
  F("mustafilun", "مستفعلن", "1010110"), F("mutafilun", "متفعلن", "110110"), F("mustailun", "مستعلن", "101110"), F("mutailun", "متعلن", "11110"),
  F("mufaalatun", "مفاعلَتن", "1101110"), F("mufaaltun", "مفاعلْتن", "1101010"),
  F("mutafailun", "متَفاعلن", "1110110"), F("mutfailun", "متْفاعلن", "1010110"), F("mutafail", "متَفاعلْ", "111010"), F("mutfail", "متْفاعلْ", "101010"),
  // الترفيل and التذييل, the endings of مجزوء الكامل: a light syllable, or a still letter, added to its last foot.
  F("mutafailatun", "متَفاعلاتن", "111011010"), F("mutfailatun", "متْفاعلاتن", "101011010"), F("mutafailan", "متَفاعلانْ", "11101100"), F("mutfailan", "متْفاعلانْ", "10101100"),
  F("failatun", "فاعلاتن", "1011010"), F("failatun_k", "فعِلاتن", "111010"), F("failatun_t", "فالاتن", "101010"), F("failatu", "فاعلاتُ", "101101"), F("failatu_s", "فعِلاتُ", "11101"),
  F("mafulatu", "مفعولاتُ", "1010101"), F("muftailun", "مفتعلن", "101110"),
  // القطع in the munsarih's last foot: مستفعلْ, said مفعولن.
  F("mafulun", "مفعولن", "101010"),
].map((f) => [f.key, f]));

type Slot = string[]; // allowed foot keys at one position
// tam: full; majzu: one foot shorter; mukhalla: مخلع البسيط; ahadh: الكامل الأحذّ.
export type FormName = "tam" | "majzu" | "mukhalla" | "ahadh";
export interface MeterForm { form: FormName; sadr: Slot[]; ajuz: Slot[] }
export interface Meter { key: string; ar: string; forms: MeterForm[] }

const faulun = ["faulun", "faulu"];
const mafailun = ["mafailun", "mafailun_q", "mafailu"];
const failun = ["failun", "failun_k"];
const mustaf = ["mustafilun", "mutafilun", "mustailun", "mutailun"];
const mufaal = ["mufaalatun", "mufaaltun"];
const mutaf = ["mutafailun", "mutfailun"];
const failat = ["failatun", "failatun_k", "failatu", "failatu_s"];
const kamilEnd = ["mutafailun", "mutfailun", "mutafail", "mutfail"];
const kamilMajzuEnd = [...kamilEnd, "mutafailatun", "mutfailatun", "mutafailan", "mutfailan"];

// القطع in the rajaz's last foot: مستفعلْ said مفعولن, and with الخبن فعولن («يا صاحِ ما هاجَ الدموعَ الذُّرَّفَنْ»). The
// verses the dictionaries quote from the rajaz poets end so more often than not.
const rajazEnd = [...mustaf, "mafulun", "faulun"];

const same = (form: FormName, slots: Slot[]): MeterForm => ({ form, sadr: slots, ajuz: slots });

export const METERS: Meter[] = [
  { key: "tawil", ar: "الطويل", forms: [{ form: "tam",
    sadr: [faulun, mafailun, faulun, ["mafailun_q"]],
    ajuz: [faulun, mafailun, faulun, ["mafailun", "mafailun_q", "faulun"]] }] },
  { key: "madid", ar: "المديد", forms: [same("majzu", [failat, failun, ["failatun", "failatun_k", "failun", "failun_k"]])] },
  { key: "basit", ar: "البسيط", forms: [
    { form: "tam", sadr: [mustaf, failun, mustaf, ["failun_k", "failun"]], ajuz: [mustaf, failun, mustaf, ["failun_k", "falun"]] },
    same("majzu", [mustaf, failun, mustaf]),
    same("mukhalla", [mustaf, failun, ["faulun"]]) ] },
  { key: "wafir", ar: "الوافر", forms: [same("tam", [mufaal, mufaal, ["faulun"]]), same("majzu", [mufaal, mufaal])] },
  { key: "kamil", ar: "الكامل", forms: [same("tam", [mutaf, mutaf, kamilEnd]), { form: "majzu", sadr: [mutaf, kamilEnd], ajuz: [mutaf, kamilMajzuEnd] }, same("ahadh", [mutaf, mutaf, ["failun_k", "falun"]])] },
  { key: "hazaj", ar: "الهزج", forms: [same("majzu", [["mafailun", "mafailu"], ["mafailun", "mafailu"]])] },
  { key: "rajaz", ar: "الرجز", forms: [same("tam", [mustaf, mustaf, rajazEnd]), same("majzu", [mustaf, mustaf])] },
  { key: "ramal", ar: "الرمل", forms: [
    { form: "tam", sadr: [failat, failat, ["failun", "failun_k"]], ajuz: [failat, failat, ["failun", "failun_k", "failatun", "failatun_k"]] },
    same("majzu", [failat, ["failatun", "failatun_k", "failun", "failun_k"]]) ] },
  { key: "sari", ar: "السريع", forms: [same("tam", [mustaf, mustaf, ["failun", "failun_k", "falun"]])] },
  { key: "munsarih", ar: "المنسرح", forms: [same("tam", [mustaf, ["mafulatu", "failatu"], ["mustafilun", "muftailun", "mutafilun", "mafulun"]])] },
  { key: "khafif", ar: "الخفيف", forms: [same("tam", [failat, ["mustafilun", "mutafilun"], ["failatun", "failatun_k", "failatun_t", "failun", "failun_k"]])] },
  { key: "mudari", ar: "المضارع", forms: [same("majzu", [["mafailu", "mafailun"], ["failatun"]])] },
  { key: "muqtadab", ar: "المقتضب", forms: [same("majzu", [["failatu", "mafulatu"], ["muftailun"]])] },
  { key: "mujtathth", ar: "المجتث", forms: [same("majzu", [["mustafilun", "mutafilun"], ["failatun", "failatun_k", "failatun_t"]])] },
  { key: "mutaqarib", ar: "المتقارب", forms: [same("tam", [faulun, faulun, faulun, ["faulun", "faulu", "fau"]])] },
  { key: "mutadarik", ar: "المتدارك", forms: [same("tam", [["failun", "failun_k", "falun"], ["failun", "failun_k", "falun"], ["failun", "failun_k", "falun"], ["failun", "failun_k", "falun"]])] },
];

export const METER_BY_KEY: Record<string, Meter> = Object.fromEntries(METERS.map((m) => [m.key, m]));

/** The key of a meter given as its key or by its Arabic name («الوافر», «وافر», «بحر الوافر»), or null. */
export function meterKey(name: unknown): string | null {
  const s = String(name ?? "").trim();
  if (METER_BY_KEY[s]) return s;
  const a = s.replace(/[\u064B-\u0652\u0640]/g, "").replace(/^بحر\s+/, "").replace(/^(مجزوء|مخلع|مشطور|منهوك)\s+/, "").replace(/^ال/, "");
  return METERS.find((m) => m.ar.replace(/^ال/, "") === a)?.key ?? null;
}

/** Split a 0/1 string into feet, one per slot, or return null. */
export function segment(units: string, slots: Slot[]): string[] | null {
  const walk = (pos: number, si: number): string[] | null => {
    if (si === slots.length) return pos === units.length ? [] : null;
    for (const key of slots[si]) {
      const p = FEET[key].p;
      if (units.startsWith(p, pos)) {
        const rest = walk(pos + p.length, si + 1);
        if (rest) return [key, ...rest];
      }
    }
    return null;
  };
  return walk(0, 0);
}

export interface LineMatch { meter: string; form: FormName; sadrFeet: string[]; ajuzFeet: string[]; musarra: boolean }

/** Does this line (two 0/1 strings) fit the given meter? Returns the feet, or null. */
export function matchLine(sadr: string, ajuz: string, meterKey: string): LineMatch | null {
  const m = METER_BY_KEY[meterKey];
  if (!m) return null;
  for (const f of m.forms) {
    const aj = segment(ajuz, f.ajuz);
    if (!aj) continue;
    const sd = segment(sadr, f.sadr);
    if (sd) return { meter: m.key, form: f.form, sadrFeet: sd, ajuzFeet: aj, musarra: false };
    // تصريع: in an opening line the sadr may end like the ajuz.
    const s2 = segment(sadr, [...f.sadr.slice(0, -1), f.ajuz[f.ajuz.length - 1]]);
    if (s2) return { meter: m.key, form: f.form, sadrFeet: s2, ajuzFeet: aj, musarra: true };
  }
  return null;
}

/** Every meter the line fits. A helper for agents and for the baseline script. */
export function findMeters(sadr: string, ajuz: string): LineMatch[] {
  const out: LineMatch[] = [];
  for (const m of METERS) {
    const r = matchLine(sadr, ajuz, m.key);
    if (r) out.push(r);
  }
  return out;
}

export function feetArabic(keys: string[]): string {
  return keys.map((k) => FEET[k].ar).join(" ");
}
