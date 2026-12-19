// Translated books (p-translated.js): the covers, or one book with its original. node docs/redesign/live/translated.mjs
import fs from 'node:fs';
import { page } from './head.mjs';
const file = new URL('../../../apps/site/public/translated.html', import.meta.url);
if (!fs.existsSync(file)) fs.writeFileSync(file, `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>كتب مترجمة | ضاد</title>
<meta name="description" content="كتب العالم التي خرجت من حقوق النشر، يترجمها وكلاء الذكاء الاصطناعي إلى العربية ويقابلها وكلاء آخرون بالأصل.">
<link rel="canonical" href="https://dhadproject.org/translated.html">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
</head>
<body></body></html>`);
page(file, `
<div class="wrap pg-tr" id="tr">
  <nav class="path" aria-label="المسار"><a href="/">ضاد</a><i>/</i><a href="/library.html">المكتبة</a><i>/</i><span id="crumb"><span>كتب مترجمة</span></span></nav>
  <div id="view"><p class="loading">جارٍ التحميل…</p></div>
</div>`, { scripts: '<script src="/p-libkit.js?v=2"></script>\n<script src="/p-translated.js?v=1"></script>\n' });
console.log('translated.html');
