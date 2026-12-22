// The addresses the site had before: each goes for good to the page that shows the same text now.
import { COL, asset, href, loadWorks } from "./works.js";
import { url as to } from "./kit.js";
import { taskName } from "./tasks.js";

const PLAIN = { index: "/", partners: "/sources", data: "/use#data", programs: "/use/vowels", quality: "/trust", slips: "/trust/mistakes", review: "/give", reviewers: "/give", indexes: "/library", thanks: "/people#thanks" };
/** Books that were on the site twice, taken off it on 2026-12-22: each address goes to the copy that stayed. */
const TWICE = { "/scans/bsb00118385": "/scans/MS-BSB-CodArab1328", ...Object.fromEntries([3193, 3194, 3195, 3196, 3197, 3198].map((n) => [`/translations/pg-${n}`, "/translations/pg-3199"])) };
const num = (s) => (/^\d{1,9}$/.test(s ?? "") ? Number(s) : 0);

export async function old(url, env) {
  let m = /^\/(?:sources|partners)\/([\w.-]+\.(?:png|svg|webp|jpg))$/.exec(url.pathname); if (m) return "/a/logos/" + m[1];
  if (url.pathname === "/favicon.ico") return "/a/icon-180.png";
  m = /^(\/(?:scans|translations)\/[\w-]+)(?:\/\d+)?$/.exec(url.pathname); if (m && Object.hasOwn(TWICE, m[1])) return TWICE[m[1]];
  const html = url.pathname.endsWith(".html"), name = url.pathname.slice(1).replace(/\.html$/, ""), g = (k) => (url.searchParams.get(k) ?? "").trim(), works = () => loadWorks(env), work = async (id) => { const C = await works(); return C.byId.get(id) ?? C.byId.get("citation/" + id); };
  if (!/^[a-z]{4,12}$/.test(name)) return "";
  if (Object.hasOwn(PLAIN, name)) return PLAIN[name];
  /** The page of a piece of work, from the name the old addresses gave it. */
  const task = async (id, or) => (/^[a-z]+\/[A-Za-z0-9_.\-/]{1,180}$/.test(id) ? taskName(await works(), id)[1] : "") || or;
  switch (name) {
    case "poem": return task(g("id"), "/poetry");
    case "entry": return task(g("id"), "/dictionaries");
    case "text": return g("id") ? task(g("id"), "/library") : to(g("s") === "bio" ? "/narrators" : g("s") === "proverb" ? "/proverbs" : "/library", { q: g("q") });
    case "part": {
      const p = /^citation\/([^/]+)\/part0*(\d+)/.exec(g("id")), w = p && (await work(p[1])); if (!w || w.kind !== "hadith") return task(g("id"), "/books");
      const H = (await asset(env, "/data/hadith-parts.json"))[p[1]], n = H?.n[p[2] - 1]; return n ? `/hadith/${H.c}/${n}` : href(w);
    }
    case "scan": { const p = /^scan\/([^/]+)\/n0*(\d+)$/.exec(g("id")), item = p?.[1] ?? g("item"), n = p ? p[2] : g("n").replace(/^n0*(?=\d)/, ""); return item ? `/scans/${encodeURIComponent(item)}${/^\d{1,5}$/.test(n) ? "/" + n : ""}` : "/scans"; }
    case "translated": return /^[a-z]+-[A-Za-z0-9.-]{1,60}$/.test(g("id")) ? `/translations/${g("id")}${num(g("p")) ? "/" + num(g("p")) : ""}` : to("/translations", { q: g("q"), s: g("s"), l: g("l") });
    case "community": return g("u") ? "/people/" + encodeURIComponent(g("u")) : to("/people", { k: g("b") });
    case "contribute": return to("/give", { k: g("s") });
    case "browse": { const w = g("c") && (await work(g("c"))); return w ? href(w) : "/poetry"; }
    // these names are pages of the site still: only what they were asked for has moved
    case "quran": if (num(g("s"))) return `/quran/${num(g("s"))}`; break;
    case "hadith": {
      if (/^[a-z]+\/[\d-]+$/.test(g("h"))) return "/hadith/" + g("h"); const c = g("c"); if (!c) break; if (!Object.hasOwn(COL, c)) return "/hadith";
      return `/hadith/${c}${num(g("ch")) ? "/c" + num(g("ch")) : num(g("n")) ? "/" + num(g("n")) : ""}`;
    }
    case "books": { const w = g("b") && (await work(g("b"))); if (g("b")) return w ? href(w) : "/books"; break; }
    case "dictionaries": { if (g("q")) return "/word/" + encodeURIComponent(g("q")); const w = g("d") && (await work(g("d"))); if (g("d")) return w ? href(w) + (g("l") ? "/letter/" + encodeURIComponent(g("l")) : "") : "/dictionaries"; break; }
    case "library": { if (g("k") === "tr") return to("/translations", { q: g("q") }); if (["f", "e", "g", "sort"].some((x) => g(x))) return to("/library", { q: g("q"), k: g("k"), h: g("h"), c: num(g("c")) || "" }); break; }
    case "report": if (g("id")) { const n = num(g("n")); return to("/report", { at: (await task(g("kind") === "hadith" && !g("id").startsWith("isnad/") ? "isnad/hadith/" + g("id").replace(/^hadith\//, "") : g("id"), "/")) + (n && g("kind") !== "hadith" ? "#v" + n : "") }); } break;
  }
  return html ? "/" + name + url.search : "";
}
