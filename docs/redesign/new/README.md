# ضاد من جديد

A prototype of the whole site, designed from scratch. Plain HTML, CSS and JavaScript with no build step.

- Open `index.html` from any local server.
- `data.js` holds the samples. `build.mjs` writes it from the live site.
- One file per group of pages: `home.js`, `read.js` (poem, sura, hadith), `map.js` (doors, word, page, poet, proverb, metres, search), `give.js` (volunteer, agents, people, use, about).
- `sources.js`: the sources page, and the sources a text rests on. A source is drawn as the spine of a book; the dot is only ever an AI's reading.
- `kit.js` holds the shared parts. A new branch of Arabic is one more line in `DOORS`.

The finished notes shown on the samples are examples of how the pages look when the work is done. They are never loaded to the live site.
