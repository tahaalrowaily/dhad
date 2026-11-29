// The baseline vowel-marking program: each word gets the vowelling it had most often in the accepted
// verses (table.json); a word never seen is left bare. Hemistichs on stdin, one per line; the same
// lines vowelled on stdout. No dependencies.
import { readFileSync } from "node:fs";

const table = JSON.parse(readFileSync(new URL("table.json", import.meta.url), "utf8"));
const input = readFileSync(0, "utf8").replace(/\r/g, "").split("\n");
if (input.at(-1) === "") input.pop();
process.stdout.write(input.map((line) => line.split(" ").map((w) => table[w] ?? w).join(" ")).join("\n") + "\n");
