// The indexes page (apps/site/public/indexes.html): each kind of text in the order its own books use, worked out
// from the task files in the repository.
//   node tools/indexes.ts            → apps/site/public/data/indexes.json
// - dictionaries: the dictionaries ordered by the LAST letter of the root (the bab), then the first (the fasl): for
//   each bab and fasl, how many roots and the first entry's number. Maqayis goes by the first letter, so it is left out.
// - books: each prose book's parts, with the verses and Quran quotations found in each.
// - tabaqat: Taqrib al-Tahdhib's twelve generations, by the words Ibn Hajar uses («من الثالثة»), and the companions.
// (Proverbs are left out: the proverb field of the Maydani tasks is not always the proverb, so its first letter is not
//  its chapter.)
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const read = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const AB = "أبتثجحخدذرزسشصضطظعغفقكلمنهوي";
const fold = (s: string) => String(s || "").replace(/[ً-ْٰـ]/g, "");
const letter = (c: string) => (/[ءأإآئؤا]/.test(c) ? "أ" : c === "ى" ? "ي" : c === "ة" ? "ه" : c);

export function indexes(root = ".") {
  const tasks = (dir: string) => readdirSync(join(root, dir)).filter((f) => /^tasks-\d+\.json$/.test(f)).sort().flatMap((f) => read(join(root, dir, f)).tasks as any[]);
  const dictionaries = [["lisan", "لسان العرب"], ["taj", "تاج العروس"], ["qamus", "القاموس المحيط"], ["sihah", "الصحاح"]].map(([dir, title]) => {
    const cells: Record<string, [number, number]> = {};
    let base = "", roots = 0;
    for (const t of tasks("data/dictionaries/" + dir)) {
      base = t.id.split("/")[1];
      const r = [...fold(t.root)].map(letter).filter((c) => AB.includes(c));
      if (r.length < 2) continue;
      const k = r[r.length - 1] + r[0], n = Number(t.id.split("/e")[1]);
      if (!cells[k]) cells[k] = [0, n];
      cells[k][0]++; roots++;
    }
    return { dir, title, id: base, roots, cells };
  });
  const catalog = read(join(root, "apps/site/public/data/catalog.json")).works as any[];
  const books = catalog.filter((w) => w.kind === "book").map((w) => {
    const base = w.id.split("/")[1], f = join(root, "data/citation", base + ".citation-tasks.json");
    if (!existsSync(f)) return null;
    const parts = (read(f).tasks as any[]).map((t) => { let p = 0, q = 0; for (const x of t.found ?? []) x.kind === "quran" ? q++ : x.kind === "poem" ? p++ : 0; return [p, q]; });
    return { id: w.id, title: w.title, author: w.author, parts };
  }).filter(Boolean);
  const TB = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة", "الحادية عشرة", "الثانية عشرة"];
  const re = new RegExp("من (?:كبار |صغار |أوساط |رؤوس )?(?:الطبقة )?(" + TB.slice().sort((a, b) => b.length - a.length).join("|") + ")");
  const tabaqat = TB.map(() => 0);
  for (const b of read(join(root, "data/heritage/bio-tasks.json")).tasks as any[]) {
    const m = re.exec(b.text);
    if (m) tabaqat[TB.indexOf(m[1])]++;
    else if (/صحابي|صحابية|له صحبة|لها صحبة/.test(b.text)) tabaqat[0]++;
  }
  return { made: new Date().toISOString().slice(0, 10), dictionaries, books, tabaqat };
}

if (import.meta.main) {
  const ix = indexes();
  writeFileSync("apps/site/public/data/indexes.json", JSON.stringify(ix) + "\n");
  console.log(ix.dictionaries.map((d) => `${d.dir} ${d.roots}`).join(", "), `books ${ix.books.length}`, `tabaqat ${ix.tabaqat.join(" ")}`);
}
