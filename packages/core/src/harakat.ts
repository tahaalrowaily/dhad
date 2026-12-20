// «نقل التشكيل» (harakat): a scanned page whose letters two owners already agreed on («كتابة الصفحة») is typed
// again with the vowels the print gives. The letters must stay exactly the agreed ones; only marks are added.
// Two owners who give the same marks agree. A page printed without vowels is said so ({ plain: true }).

import { matchKey, stripMarks } from "./normalize.ts";
import { checkScanSubmission, noSpaces } from "./transcribe.ts";

export const HARAKAT_CHECKER_VERSION = "harakat-0.1.0";
export const MIN_MARKS = 0.15; // marks per letter for a page called vowelled (a fully vowelled print has ~0.8)
const reject = (reason: string) => ({ verdict: "REJECTED" as const, reason, checker: HARAKAT_CHECKER_VERSION });
const MARKS = /[ً-ْٰ]/g;

export interface HarakatTask { id: string; section: "harakat"; page: string; image: string; book?: any }

/** The marks a text carries, kept with their letters (hamza forms folded, as the letters were compared). */
export const vowelled = (s: string) => String(s ?? "").normalize("NFC").replace(/[آأإٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
  .replace(/[^ء-يً-ْٰ\s]/g, " ").replace(/\s+/g, " ").trim();

/** `agreed`: the letters key of the page as two owners typed it (the scan checker's key), or null if not settled. */
export function checkHarakat(task: HarakatTask, sub: any, agreed: string | null) {
  if (sub?.task !== task.id) return reject(`submission is for task ${sub?.task}, not ${task.id}`);
  if (!agreed) return reject("this page's letters are not agreed yet; it waits for «كتابة الصفحة»");
  if (sub.plain === true) return { verdict: "ACCEPTED" as const, checker: HARAKAT_CHECKER_VERSION, output: { plain: true, key: "plain" } };
  const scan = checkScanSubmission({ id: task.id, section: "scan", item: "", page: 0, image: task.image, book: { title: "" } } as any, { ...sub, task: task.id });
  if (scan.verdict !== "ACCEPTED") return reject(scan.reason);
  if (noSpaces((scan.output as any).key) !== noSpaces(agreed)) return reject("the letters differ from the page as agreed («كتابة الصفحة»): keep every letter and word as typed there, and only add the marks the print shows");
  const all = [...(sub.verses ?? []).flatMap((v: any) => [v.sadr, v.ajuz ?? ""]), ...(sub.notes ?? []).map((n: any) => n.text), ...(sub.prose ?? [])].join(" ");
  const letters = stripMarks(all).replace(/[^ء-ي]/g, "").length, marks = (all.match(MARKS) ?? []).length;
  if (letters && marks / letters < MIN_MARKS) return reject(`only ${marks} marks for ${letters} letters: give the vowels the print shows, or { "plain": true } if the page is printed without them`);
  const lines = [...(sub.verses ?? []).map((v: any) => "v:" + vowelled(v.sadr) + "|" + vowelled(v.ajuz ?? "")), ...(sub.notes ?? []).map((n: any) => `n${n.n}:` + vowelled(n.text)), ...(sub.prose ?? []).map((p: any) => "p:" + vowelled(p))];
  return { verdict: "ACCEPTED" as const, checker: HARAKAT_CHECKER_VERSION, output: { marks, letters, lines, key: lines.join("\n") } };
}

export { matchKey };
