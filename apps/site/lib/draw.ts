// The drawing engine of the link-preview cards, the same at the edge and in the tests.
import type { Measure } from "./card.ts";

/** Resvg: the engine's class; fonts: the files' bytes. */
export function drawer(Resvg: any, fonts: Uint8Array[]) {
  const font = { fontBuffers: fonts, defaultFontFamily: "IBM Plex Sans Arabic Medium", loadSystemFonts: false }, known = new Map<string, number>();
  const measure: Measure = (svg) => {
    let w = known.get(svg);
    if (w === undefined) { const r = new Resvg(svg, { font }), b = r.getBBox(); w = b?.width ?? 0; b?.free?.(); r.free?.(); if (known.size > 2000) known.clear(); known.set(svg, w!); }
    return w!;
  };
  return { measure, png: (svg: string): Uint8Array => { const r = new Resvg(svg, { font }), p = r.render(), out = p.asPng(); p.free?.(); r.free?.(); return out; } };
}

/** A JPEG as a data address with its size; null for anything else. */
export function shotOf(b: Uint8Array | null): { src: string; w: number; h: number } | null {
  if (!b || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let w = 0, h = 0;
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xff) { i++; continue; }
    const k = b[i + 1];
    if (k >= 0xc0 && k <= 0xcf && k !== 0xc4 && k !== 0xc8 && k !== 0xcc) { h = b[i + 5] * 256 + b[i + 6]; w = b[i + 7] * 256 + b[i + 8]; break; }
    i += 2 + b[i + 2] * 256 + b[i + 3];
  }
  if (!w || !h) return null;
  let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return { src: "data:image/jpeg;base64," + btoa(s), w, h };
}
