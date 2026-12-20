// Runs SQL on the live D1 database through wrangler (wrangler d1 execute --remote --command).
// On Windows npx is a .cmd, which runs only through a shell, and the shell would split and expand the SQL
// (spaces, quotes, %). So there npm's own npx-cli.js is run with node, without a shell, and the SQL is passed as
// one argument. (--file would avoid the shell too, but it runs as an import, which holds the database while it runs.)
// Wrangler signs in with OAuth; the API token in the environment lacks D1, so it is left out.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";

export function d1(sql: string) {
  wrangler(["d1", "execute", "dhad", "--remote", "--command", sql]);
}

/** Runs one wrangler command from apps/api, signed in with OAuth. */
export function wrangler(cmd: string[]) {
  const env = { ...process.env }; delete env.CLOUDFLARE_API_TOKEN;
  const args = ["-y", "wrangler@4", ...cmd];
  const opts = { cwd: new URL("../apps/api/", import.meta.url), env, stdio: "inherit" as const };
  if (process.platform !== "win32") return void execFileSync("npx", args, opts);
  const npx = join(dirname(process.execPath), "node_modules", "npm", "bin", "npx-cli.js");
  // npx itself starts wrangler through cmd.exe, which takes about 8,000 letters with their escapes; a wrangler that npx
  // has already fetched is started directly, and takes 32,000.
  const kept = join(process.env.LOCALAPPDATA ?? "", "npm-cache", "_npx");
  for (const d of existsSync(kept) ? readdirSync(kept) : []) {
    const w = join(kept, d, "node_modules", "wrangler"), js = join(w, "bin", "wrangler.js");
    if (existsSync(js) && JSON.parse(readFileSync(join(w, "package.json"), "utf8")).version.startsWith("4.")) return void execFileSync(process.execPath, [js, ...cmd], opts);
  }
  if (!existsSync(npx)) throw new Error(`npx-cli.js not found at ${npx}: run the SQL with wrangler by hand.`);
  execFileSync(process.execPath, [npx, ...args], opts);
}
