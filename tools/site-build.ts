// Joins the site's style sheets, draws the covers' patterns, and gives the pages their version: node tools/site-build.ts
//   apps/site/styles/*.css → apps/site/public/a/site.css ; apps/site/src/version.js (a hash, so a browser never keeps an old sheet)
// tools/test/site-data.test.ts says when they no longer match the sources.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { motifCss } from "../apps/site/src/works.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../apps/site");
const SHEETS = ["fonts", "base", "site", "loop", "look", "pages", "done", "books", "live"];
export const css = () => SHEETS.map((f) => fs.readFileSync(path.join(root, "styles", f + ".css"), "utf8").replace(/\r/g, "")).join("\n") + "\n" + motifCss() + "\n";
const script = (f: string) => fs.readFileSync(path.join(root, "public/a", f), "utf8").replace(/\r/g, "");
export const version = (sheet: string) => crypto.createHash("sha256").update(sheet + script("site.js") + script("show.js")).digest("hex").slice(0, 10);
export const versionFile = (v: string) => `// Written by tools/site-build.ts: changes with the style sheet and the script.\nexport const V = "${v}";\n`;
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const sheet = css(); fs.writeFileSync(path.join(root, "public/a/site.css"), sheet);
  const v = version(sheet); fs.writeFileSync(path.join(root, "src/version.js"), versionFile(v));
  console.log("site.css", (sheet.length / 1024).toFixed(0), "KB, version", v);
}
