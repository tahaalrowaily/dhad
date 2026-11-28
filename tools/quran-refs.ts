// Turns the Tanzil text into reference rows for the quotes table, for seeding:
//
//   node tools/quran-refs.ts [data/references/quran-simple-clean.txt] > quran-refs.json
//   node apps/api/scripts/seed.ts quran-refs.json > .seed.sql
//
// The verse text is copied exactly as Tanzil gives it; nothing is changed or retyped.

import { loadQuran } from "./citation-tasks.ts";

const file = process.argv[2] ?? "data/references/quran-simple-clean.txt";
const quotes = loadQuran(file).map((v) => ({
  id: v.id, kind: "quran", display: v.text,
  source: `القرآن الكريم ${v.id.slice(6)}، نص تنزيل (tanzil.net)`, label: "reference",
}));
if (quotes.length !== 6236) { console.error(`expected 6236 verses, found ${quotes.length}`); process.exit(1); }
process.stdout.write(JSON.stringify({ quotes }));
