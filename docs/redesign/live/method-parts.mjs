// Shared pieces of the «method» group's page builders (quality, slips, data, programs, report, about, partners).
export const GH = 'https://github.com/tahaalrowaily/dhad';
export const sh = (h, right = '', id = '', cls = '') => `<div class="sh"${id ? ` id="${id}"` : ''}><svg class="star"><use href="#star"/></svg><h2${cls ? ` class="${cls}"` : ''}>${h}</h2><span class="line"></span>${right}</div>`;
export const path = (...parts) => '<div class="path"><a href="/">ضاد</a>' + parts.map(p => '<i>/</i>' + (Array.isArray(p) ? `<a href="${p[1]}">${p[0]}</a>` : `<span>${p}</span>`)).join('') + '</div>';
export const head = (h1, lede, extra = '') => `<div class="head"><div><h1>${h1}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}${extra}</div></div>`;
// the partners: their logos alone (home, partners, about); the names are in the images' alt text
const plogo = (href, alt, light, dark, cls = '') => `<a href="${href}" rel="noopener">` + (dark ? `<img class="lt" src="/partners/${light}" alt="${alt}"><img class="dk" src="/partners/${dark}" alt="${alt}">` : `<img class="${cls}" src="/partners/${light}" alt="${alt}">`) + '</a>';
export const partners = `<div class="plogos">
      ${plogo('https://islamiccontent.org', 'جمعية خدمة المحتوى الإسلامي باللغات', 'islamiccontent.png', 'islamiccontent-dark.png')}
      ${plogo('https://islamhouse.com', 'IslamHouse.com', 'islamhouse.svg', '', 'ih')}
      ${plogo('https://hadeethenc.com', 'موسوعة الأحاديث النبوية', 'hadeethenc.webp', '', 'he')}
      ${plogo('https://quranenc.com', 'موسوعة القرآن الكريم', 'quranenc.svg', 'quranenc-dark.svg')}
    </div>`;
export const CREDIT_ALL = `<div id="credit" hidden>البيانات كاملة في <a href="${GH}/tree/main/data/results">GitHub</a>. نص القرآن الكريم من <a href="https://tanzil.net">مشروع تنزيل</a>.</div>`;
