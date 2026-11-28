// Rules for proposed sources (a diwan, a book, a reference text). A source is taken only from a trusted
// host, at a fixed version, so the text it gives cannot change after it was checked. These are the
// checks a program can make; a maintainer still decides what is added.

export interface SourceInfo {
  host: "openiti" | "wikisource" | "archive" | "hindawi";
  pinned: boolean;            // the address names a fixed version
  fetchUrl: string;           // where the text (or its record) can be read for the checks
  key: string;                // what makes two proposals the same source
  hint?: string;              // how to fix an address that is not pinned
}

/** Reads a proposed address. Returns null for hosts that are not on the list. */
export function sourceInfo(raw: string): SourceInfo | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const path = decodeURIComponent(u.pathname);

  // OpenITI on GitHub: github.com/OpenITI/<repo>/blob/<commit>/data/... or raw.githubusercontent.com/OpenITI/<repo>/<commit>/data/...
  let m = (u.hostname === "github.com" ? /^\/OpenITI\/([^/]+)\/blob\/([^/]+)\/(data\/.+)$/ : u.hostname === "raw.githubusercontent.com" ? /^\/OpenITI\/([^/]+)\/([^/]+)\/(data\/.+)$/ : null)?.exec(path);
  if (m) {
    const [, repo, ref, file] = m, pinned = /^[0-9a-f]{40}$/.test(ref);
    return {
      host: "openiti", pinned, key: `openiti:${file}`,
      fetchUrl: `https://raw.githubusercontent.com/OpenITI/${repo}/${ref}/${file}`,
      ...(pinned ? {} : { hint: "Use the address of a fixed commit (press y on the GitHub page to get it), not a branch name." }),
    };
  }
  if (u.hostname === "ar.wikisource.org") {
    const oldid = u.searchParams.get("oldid");
    const pinned = !!oldid && /^\d+$/.test(oldid);
    return {
      host: "wikisource", pinned, key: `wikisource:${oldid ?? path}`,
      fetchUrl: pinned ? `https://ar.wikisource.org/w/index.php?oldid=${oldid}&action=raw` : `https://ar.wikisource.org${u.pathname}`,
      ...(pinned ? {} : { hint: "Use the page's permanent link (Tools, Permanent link), which names a fixed revision with oldid=." }),
    };
  }
  m = /^\/(?:details|download)\/([^/]+)/.exec(path);
  if (u.hostname === "archive.org" && m) {
    // An archive.org item keeps its identifier; its record says what it holds.
    return { host: "archive", pinned: true, key: `archive:${m[1]}`, fetchUrl: `https://archive.org/metadata/${m[1]}` };
  }
  m = /^\/books\/(\d+)\/?/.exec(path);
  if ((u.hostname === "www.hindawi.org" || u.hostname === "hindawi.org") && m) {
    return { host: "hindawi", pinned: true, key: `hindawi:${m[1]}`, fetchUrl: `https://www.hindawi.org/books/${m[1]}/` };
  }
  return null;
}

/** The share of letters in a text that are Arabic letters (markup and Latin count against it). */
export function arabicShare(text: string): number {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (!letters.length) return 0;
  return letters.filter((c) => c >= "ء" && c <= "ي").length / letters.length;
}
