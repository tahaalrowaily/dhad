// Human reviewers (PLAN-sources idea 7), for the maintainer. People apply on reviewers.html; GOVERNANCE.md says how
// they are chosen. Approving one makes a signing key, printed once here: the maintainer gives it to the reviewer
// in person or by their own mail. Only its hash is stored.
//
//   node tools/reviewers.ts list                      the applications waiting, with their proof and contact
//   node tools/reviewers.ts approve <id>              approve, and print the reviewer's key (once)
//   node tools/reviewers.ts decline <id> "<why>"
//   node tools/reviewers.ts withdraw <id> "<why>"     an approved reviewer stops: their reviews stay, marked by date
//   node tools/reviewers.ts rekey <id>                a lost key: a new one, the old one stops working
import { createHash, randomBytes } from "node:crypto";
import { query } from "./typed-sources.ts";

const q = (v: unknown) => (v == null || v === "" ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
const FIELD: Record<string, string> = { poetry: "الشعر", hadith: "الحديث", language: "اللغة" };

/** A new signing key and its hash (the API hashes the key the same way: sha256 hex). */
export function newKey() {
  const key = "dhad-rv-" + randomBytes(18).toString("base64url");
  return { key, hash: createHash("sha256").update(key).digest("hex") };
}

if (process.argv[1]?.endsWith("reviewers.ts")) {
  const [cmd, id, why] = process.argv.slice(2);
  const num = /^\d+$/.test(id ?? "") ? Number(id) : 0;
  if (cmd === "list") {
    const rows = query("SELECT id, name, title, field, proof, contact, created_at FROM reviewers WHERE status = 'applied' ORDER BY id");
    for (const r of rows) console.log(`#${r.id} ${r.created_at}  ${r.name}, ${r.title} (${FIELD[r.field] ?? r.field})\n  proof:   ${r.proof.replace(/\n/g, "\n           ")}\n  contact: ${r.contact}\n`);
    if (!rows.length) console.log("No applications waiting.");
  } else if ((cmd === "approve" || cmd === "rekey") && num) {
    const { key, hash } = newKey();
    const was = cmd === "approve" ? "applied" : "approved";
    const [r] = query(`SELECT name FROM reviewers WHERE id = ${num} AND status = '${was}'`);
    if (!r) throw new Error(`No ${was} reviewer #${num}.`);
    query(`UPDATE reviewers SET status = 'approved', key_hash = ${q(hash)}, decided_at = COALESCE(decided_at, datetime('now')) WHERE id = ${num}`);
    console.log(`#${num} ${r.name} ${cmd === "approve" ? "approved" : "has a new key"}. Their key (shown this once; give it to them yourself):\n\n  ${key}\n\nThey paste it once on https://dhadproject.org/review.html, and it stays in their browser.`);
  } else if ((cmd === "decline" || cmd === "withdraw") && num && why) {
    const from = cmd === "decline" ? "applied" : "approved", to = cmd === "decline" ? "declined" : "withdrawn";
    query(`UPDATE reviewers SET status = '${to}', why = ${q(why)}, key_hash = NULL, decided_at = datetime('now') WHERE id = ${num} AND status = '${from}'`);
    console.log(`#${num} ${to}.`);
  } else console.log('node tools/reviewers.ts list | approve <id> | decline <id> "<why>" | withdraw <id> "<why>" | rekey <id>');
}
