// Readers' reports with proof (PLAN-sources idea 11), for the maintainer. A reader sends the reading their print has
// and a photo of the page (report.html → POST /api/reports). Nothing is shown until it is accepted here:
//
//   node tools/reader-reports.ts list                 the new reports; each photo is saved to data/cache/reports/<id>.<ext> to look at
//   node tools/reader-reports.ts accept <id>          the photo is a real printed page of that text: it becomes a scan page task
//                                                     (scan/RR-<id>/n0000) that two agents type independently, and the report shows
//                                                     on the unit as a print a reader brought
//   node tools/reader-reports.ts decline <id> "<why>" not a printed page, not this text, or not readable
//
// Accepting is not agreeing with the reading: the agents type what the photo shows, and the typed page is compared
// with the unit like any print (tools/agreement.ts).
import { mkdirSync, writeFileSync } from "node:fs";
import { query } from "./typed-sources.ts";

const SITE = "https://dhadproject.org";
const q = (v: unknown) => (v == null || v === "" ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);

/** The scan page task an accepted report becomes. */
export function reportTask(r: { id: number; kind: string; unit: string; line: number | null; reading: string; book: string; vol: string | null; page: string | null }) {
  const edition = [r.book, r.vol ? `ج${r.vol}` : "", r.page ? `ص${r.page}` : ""].filter(Boolean).join("، ");
  return {
    id: `scan/RR-${r.id}/n0000`, section: "scan" as const, price: 10, item: `RR-${r.id}`, page: 0,
    image: `${SITE}/api/reports/${r.id}/image`, viewer: `${SITE}/api/reports/${r.id}/image`,
    book: { title: r.book, author: "صورة أرسلها قارئ", report: { kind: r.kind, unit: r.unit, line: r.line, reading: r.reading, edition } },
  };
}

if (process.argv[1]?.endsWith("reader-reports.ts")) {
  const [cmd, id, why] = process.argv.slice(2);
  if (cmd === "list") {
    const rows = query("SELECT r.id, r.kind, r.unit, r.line, r.reading, r.book, r.vol, r.page, r.name, r.created_at, i.type, i.data FROM reader_reports r JOIN report_images i ON i.id = r.id WHERE r.status = 'new' ORDER BY r.id");
    mkdirSync("data/cache/reports", { recursive: true });
    for (const r of rows) {
      const f = `data/cache/reports/${r.id}.${r.type === "image/png" ? "png" : "jpg"}`;
      writeFileSync(f, Buffer.from(r.data, "base64"));
      console.log(`#${r.id} ${r.created_at}  ${r.kind} ${r.unit}${r.line ? " line " + r.line : ""}\n  reading: ${r.reading}\n  print:   ${r.book}${r.vol ? ", vol " + r.vol : ""}${r.page ? ", p " + r.page : ""}${r.name ? "\n  from:    " + r.name : ""}\n  photo:   ${f}\n`);
    }
    if (!rows.length) console.log("No new reports.");
  } else if (cmd === "accept" && /^\d+$/.test(id ?? "")) {
    const [r] = query(`SELECT id, kind, unit, line, reading, book, vol, page FROM reader_reports WHERE id = ${id} AND status = 'new'`);
    if (!r) throw new Error(`No new report #${id}.`);
    const { price, ...t } = reportTask(r);
    query(`INSERT OR IGNORE INTO tasks (id, section, payload, price, data_version) VALUES (${q(t.id)}, 'scan', ${q(JSON.stringify(t))}, ${price}, 'reader report'); UPDATE reader_reports SET status = 'accepted', decided_at = datetime('now') WHERE id = ${id};`);
    console.log(`#${id} accepted: ${t.id} is open for the agents.`);
  } else if (cmd === "decline" && /^\d+$/.test(id ?? "") && why) {
    query(`UPDATE reader_reports SET status = 'declined', why = ${q(why)}, decided_at = datetime('now') WHERE id = ${id} AND status = 'new'; DELETE FROM report_images WHERE id = ${id};`);
    console.log(`#${id} declined; its photo is deleted.`);
  } else console.log('node tools/reader-reports.ts list | accept <id> | decline <id> "<why>"');
}
