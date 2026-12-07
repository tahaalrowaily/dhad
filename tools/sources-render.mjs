// Turns data/sources/inventory.json into docs/SOURCES-INVENTORY.md: every work the site reads, with the sources of
// it we could add, grouped by kind.
//   node tools/sources-render.mjs
import fs from "node:fs";
const inv = JSON.parse(fs.readFileSync("data/sources/inventory.json", "utf8"));
const KIND = { hadith: "كتب الحديث", dict: "المعاجم", book: "كتب النثر", heritage: "التراجم والأمثال", diwan: "الدواوين" };
const esc = (s) => String(s ?? "").replace(/\|/g, "/").replace(/\s+/g, " ").trim();
const lines = [
  "# Sources inventory: every work, and the sources of it we could add",
  "",
  "Built by `tools/sources-inventory.mjs` (read " + new Date().toISOString().slice(0, 10) + "), rendered by `tools/sources-render.mjs`.",
  "For each work the site reads: the other OpenITI versions (Shia-library copies left out), the printed copies among",
  "our scans, and archive.org copies whose date is up to 1927 (or 1345 AH). An archive.org hit is found by title",
  "words and must be checked before it's used: it may be a commentary or another work with a similar title.",
  "",
];
const total = { works: 0, withAny: 0, openiti: 0, scans: 0, archive: 0 };
for (const k of Object.keys(KIND)) {
  const ws = inv.filter((w) => w.kind === k);
  if (!ws.length) continue;
  lines.push(`## ${KIND[k]} (${ws.length})`, "", "| Work | Ours | Other OpenITI versions | In our scans | archive.org up to 1927 |", "| --- | --- | --- | --- | --- |");
  for (const w of ws.sort((a, b) => a.id.localeCompare(b.id))) {
    const o = w.openiti.map((v) => `${v.v.split(".")[2].replace(/-ara\d.*/, "")}${v.ed ? ": " + esc(v.ed).slice(0, 50) : ""}`).join("<br>");
    const s = w.scans.map((x) => `${x.id} (${x.year || "?"})`).join("<br>");
    const a = w.archive.printedByDate.slice(0, 6).map((x) => `${x.id} (${x.year})`).join("<br>") + (w.archive.printedByDate.length > 6 ? `<br>… ${w.archive.printedByDate.length - 6} more` : "");
    lines.push(`| ${esc(w.title)}<br><small>${esc(w.author)}</small> | ${w.id.split(".")[2] ?? ""} | ${o || "—"} | ${s || "—"} | ${a || "—"} |`);
    total.works++; if (w.openiti.length || w.scans.length || w.archive.printedByDate.length) total.withAny++;
    total.openiti += w.openiti.length; total.scans += w.scans.length; total.archive += w.archive.printedByDate.length;
  }
  lines.push("");
}
lines.splice(7, 0, `**${total.withAny} of ${total.works} works have at least one more source**: ${total.openiti} OpenITI versions, ${total.scans} copies in our scans, ${total.archive} archive.org candidates.`, "");
fs.writeFileSync("docs/SOURCES-INVENTORY.md", lines.join("\n") + "\n");
console.error(total);
