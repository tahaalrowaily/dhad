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
const out = new URL('../../../apps/site/public/r.css', here);
fs.writeFileSync(out, '/* ضاد — generated from docs/redesign (the approved prototype) by docs/redesign/live/build.mjs. Do not edit here. */\n' + css);
console.log('r.css', css.length);
