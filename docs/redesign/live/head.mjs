// The <head> of a rebuilt page: the old page's meta, title and links kept; the old stylesheets, inline styles and
// font link replaced by font set B and r.css. Used by the page builders in this folder.
import fs from 'node:fs';
export const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=El+Messiri:wght@400;500;600;700&family=Scheherazade+New:wght@400;500;700&family=Readex+Pro:wght@300;400;500;600;700&family=Lateef:wght@400;600&family=Amiri+Quran&family=Amiri:wght@400;700&display=swap">';
export const CSSV = 1;
export function head(oldHtml, extra = '') {
  const h = oldHtml.replace(/\r\n/g, '\n');
  const start = h.indexOf('<head>') + 6, end = h.indexOf('</head>');
  const keep = h.slice(start, end)
    .replace(/<style[\s\S]*?<\/style>\n?/g, '')
    .split('\n')
    .filter(l => !/<link rel="(stylesheet|preconnect)"/.test(l) && !/<script/.test(l) && l.trim())
    .join('\n');
  return '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n' + keep + '\n' + FONTS + '\n<link rel="stylesheet" href="/r.css?v=' + CSSV + '">\n' + extra + '</head>\n';
}
export function page(file, body, opts = {}) {
  const old = fs.readFileSync(file, 'utf8');
  const html = head(old, opts.head || '') + '<body>\n<div class="app" id="app">\n<script src="/shell.js?v=' + CSSV + '"></script>\n<main id="main">\n' + body.trim() + '\n</main>\n</div>\n' + (opts.scripts || '') + '</body>\n</html>\n';
  fs.writeFileSync(file, html);
}
