// The live site's stylesheet, from the approved prototype: node docs/redesign/live/build.mjs
// r.css = the prototype's base and screens (its own chrome and the font sets not chosen left out), then the
// live-only rules in live.css. The theme in effect is data-mode on <html> (shell.js), so the prototype's
// [data-theme="dark"] becomes [data-mode="dark"].
import fs from 'node:fs';
const here = new URL('.', import.meta.url);
const src = f => fs.readFileSync(new URL('../src/' + f, here), 'utf8').replace(/\r\n/g, '\n');
let css = src('1-base.css') + '\n' + src('2-screens.css');
css = css.split('\n').filter(l => !/^(\.proto|body\.phone|\[data-fonts="[ac]"\])/.test(l) && !/^\.proto select/.test(l)).join('\n');
css = css.replace(/\[data-theme="dark"\]/g, '[data-mode="dark"]').replace(/\[data-theme="light"\]/g, '[data-mode="light"]');
// font set B is the site's
css += '\n:root{--f-ui:\'Readex Pro\',system-ui,sans-serif;--f-title:\'El Messiri\',\'Readex Pro\',sans-serif;--f-text:\'Scheherazade New\',\'Amiri\',serif;--f-scribe:\'Lateef\',\'Scheherazade New\',serif;--f-mono:ui-monospace,\'SF Mono\',Menlo,Consolas,monospace}\n';
// live.css first, then each page group's own file (live-<group>.css), in name order
for (const f of ['live.css', ...fs.readdirSync(here).filter(f => /^live-.+\.css$/.test(f)).sort()]) css += '\n/* ================= ' + f + ' ================= */\n' + fs.readFileSync(new URL(f, here), 'utf8');
// The whole site keeps to a few steps, whatever a page's own sheet says: what the site itself says in 12 14 16 18 20 24 32
// 40, corners in 4 8 12 and the pill, and nothing heavier than semibold. Old texts (the reading fonts) keep their sizes.
const near = (n, steps) => steps.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) || Math.abs(b - n) === Math.abs(a - n) && b > a ? b : a));
const UI = [12, 14, 16, 18, 20, 24, 32, 40], READ = [12, 14, 16, 18, 20, 22, 24, 28, 32, 40];
css = css.replace(/font(-size)?:([^;}]*)/g, (m, size, v) => {
  if (/clamp|calc|min\(|max\(|cqi|inherit/.test(v)) return m.replace(/(^font:(?:italic )?)700/, '$1600');
  const steps = /--f-(text|quran|scribe)/.test(v) || size ? READ : UI;
  const w = /--f-(text|quran|scribe)/.test(v) ? v : v.replace(/^(\s*)700 /, '$1600 ');
  return 'font' + (size ?? '') + ':' + w.replace(/(\d+(?:\.\d+)?)px/, (p, n) => (n < 9 || n > 46 ? p : near(+n, steps) + 'px'));
}).replace(/font-weight:(?:700|800|bold)/g, 'font-weight:600');
// code beside text is a little smaller than it, and never under 12
css = css.replace(/([^{}]*\b(?:code|kbd|pre)\b[^{}]*\{[^}]*font-size:)(0?\.\d+em)/g, '$1max(12px,$2)');
css = css.replace(/border-radius:([^;}]*)/g, (m, v) => 'border-radius:' + v.replace(/(\d+(?:\.\d+)?)px/g, (p, n) => (n <= 3 || n >= 99 ? p : near(+n, [4, 8, 12]) + 'px')));
css = css.replace(/--r:\s*\d+px/g, '--r:12px');
const out = new URL('../../../apps/site/public/r.css', here);
fs.writeFileSync(out, '/* ضاد — generated from docs/redesign (the approved prototype) by docs/redesign/live/build.mjs. Do not edit here. */\n' + css);
console.log('r.css', css.length);
