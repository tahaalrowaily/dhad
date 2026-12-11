// The Mecca newspapers on archive.org (its "Serials in Microfilm" scans), for the transcription section: each issue
// is one scanned item, and the issues of one paper in one span of years show as one entry, the issues under it
// (the list groups items of the same title, author, year and press; scan.html labels them «العدد N»).
//   القبلة (1916–1924, the paper of the Sharif's government in Mecca), أم القرى (from 1924, the government paper),
//   بريد الحجاز (Jeddah, 1924–1925).
// Only issues out by the end of PD_YEAR are taken (public domain in the US). أم القرى's reel «1928-1931» runs past
// that year; its issues 182–314 are also scanned one by one with their dates (1928-06-15…1930), and those are taken.
// Two scans of one issue (an id and the same id with «_0») are one issue; the first is kept.
// Writes the issues into data/scans/items.json (in place of any taken before), with genre "periodical".
//   node tools/scan-papers.ts
import { readFileSync, writeFileSync } from "node:fs";
import { PD_YEAR } from "./scan-harvest.ts";

const UA = { "user-agent": "dhad-site/0.1 (https://dhadproject.org)" };

export const PAPERS = [
  { collection: "pub_al-giblah", title: "جريدة القبلة", press: "مكة المكرمة" },
  { collection: "pub_umm-al-qura", title: "جريدة أم القرى", press: "مكة المكرمة" },
  { collection: "pub_barid-al-hijaz", title: "جريدة بريد الحجاز", press: "جدة" },
];

/** The span of years and the issue number an identifier gives: sim_umm-al-qura_1924-1926_85_0 → 1924-1926, 85. */
export function issueOf(id: string): { years: string; first: number; last: number; issue: number; dup: boolean } | null {
  const m = id.match(/^sim_[a-z-]+_(\d{4})(?:-(\d{4}|\d\d-\d\d))?(?:_\d+-\d+)?_(\d+)(_0)?$/);
  if (!m) return null;
  const first = Number(m[1]), dated = m[2] && m[2].includes("-"), last = m[2] && !dated ? Number(m[2]) : first;
  return { years: last > first ? `${first}-${last}` : String(first), first, last, issue: Number(m[3]), dup: !!m[4] };
}

async function issues(collection: string): Promise<{ identifier: string; imagecount: number }[]> {
  const url = `https://archive.org/advancedsearch.php?q=collection%3A${collection}&fl%5B%5D=identifier&fl%5B%5D=imagecount&rows=10000&output=json`;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${collection}: ${r.status}`);
  return (await r.json()).response.docs;
}

if (import.meta.main) {
  const items: any[] = [];
  for (const p of PAPERS) {
    const byIssue = new Map<number, any>();
    const docs = (await issues(p.collection)).map((d) => ({ ...d, at: issueOf(d.identifier) })).filter((d) => d.at && Number(d.imagecount) > 0)
      // Issues dated one by one first, then whole reels; a plain id before its «_0» twin.
      .sort((a, b) => Number(b.at!.first === b.at!.last) - Number(a.at!.first === a.at!.last) || Number(a.at!.dup) - Number(b.at!.dup) || a.identifier.localeCompare(b.identifier));
    for (const d of docs) if (d.at!.last <= PD_YEAR && !byIssue.has(d.at!.issue)) byIssue.set(d.at!.issue, d);
    const kept = [...byIssue.values()].sort((a, b) => a.at.issue - b.at.issue);
    for (const d of kept) items.push({ id: d.identifier, source: "sim", title: p.title, author: "", year: d.at.years, press: p.press, pages: Number(d.imagecount), issue: d.at.issue, genre: "periodical" });
    console.error(`${p.title}: ${kept.length} issues (${kept[0]?.at.issue}–${kept.at(-1)?.at.issue}), ${kept.reduce((a, d) => a + Number(d.imagecount), 0)} pages`);
  }
  const file = "data/scans/items.json", cur = JSON.parse(readFileSync(file, "utf8"));
  const { items: old, ...rest } = cur;
  const all = [...(old as any[]).filter((x) => x.source !== "sim"), ...items];
  writeFileSync(file, "{\n" + Object.entries(rest).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join("") +
    ' "items": [\n' + all.map((x) => "  " + JSON.stringify(x)).join(",\n") + "\n ]\n}\n");
  console.error(`${items.length} issues written to ${file}`);
}
