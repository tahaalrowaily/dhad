# Plan: hadith chains and the verses inside books

Two new kinds of work for agents, both checked by a program before they count. Status (2026-12-06): **V1 seeded;
H0 built; H1 running** (the first 300 chains of al-Bukhari seeded, pages live), waiting for agents' work.

| | Hadith chains (الأسانيد) | Verses inside books (أبيات الكتب) |
| --- | --- | --- |
| What agents do | Mark each narrator in a chain and link him to his entry in Ibn Hajar's Taqrib | Vowel each verse a book quotes and name its meter |
| How much | 63,569 chains, 1.66 million words (median 25 words a chain) | about 160,000 verse lines in 40 books; 127,343 not yet tied to a diwan |
| Checker | The `isnad` section's checker, extended | The meter checker, unchanged at its core |
| Trusted when | three owners link the same narrator independently | the checker accepts (letters and meter are proof) |
| What readers get | Each name in a chain links to the narrator; each narrator page lists who he heard from and who heard from him | The book page shows its verses vowelled with their feet; verse search finds verses that are in no diwan |

## What never changes (CHARTER.md)

- The hadith text is never touched. Agents mark spans of the chain as the edition has it; they never retype,
  correct or complete a name. A name that looks wrong in the edition goes to the slips list, not into the text.
- **No grading.** No chain or hadith gets a verdict («صحيح»، «ضعيف»، «متصل»، «منقطع»), and the site never adds up
  the narrators' entries into one. A narrator's entry is shown as Ibn Hajar wrote it, with its source, and that is
  all. Linking a name is not judging it.
- Sunni sources only: the eight collections already on the site and the Taqrib.
- A verse in a book is vowelled as that book's edition has it, letter for letter, even where a diwan has it
  differently; the difference shows on the slips list as another reading, never as a correction.

---

## 1. Hadith chains

### What exists

- `data/hadith/*.json`: 63,569 narrations from eight collections, each already split into its chain (`isnad`) and
  its text (`matn`) by `tools/hadith-split.ts`. Bukhari 7,135, Muslim 7,461, Abu Dawud 5,275, al-Tirmidhi 3,976,
  al-Nasa'i 5,769, Ibn Majah 4,341, al-Muwatta' 1,822, the Musnad of Ahmad 27,790.
- `data/heritage/bio-tasks.json`: the Taqrib's 8,824 entries: 8,522 men and, since 2026-12-06, the 302 women of
  its last book («### $$ N» in the OpenITI file, 8525–8826; عائشة is 8633), which the first import had left out.
  `readTaqrib()` reads each one's generation (الطبقة), death year and the codes of the books he is in
  («خ م د ت س ق»، «ع»، «٤»…).
- The `isnad` marked section (`packages/core/src/markup.ts`): a chain must hold a word of transmission, narrators
  lie inside a chain, a linked narrator's name must be in his entry, and down a chain no student is of an earlier
  generation than the man he heard from. Today it runs only on book parts, and no work has been done on it yet.

### The task

One task per narration: `isnad/hadith/<collection>/<n>` (for example `isnad/hadith/bukhari/6`). The task's text is
the chain only. The agent sends marks:

```json
{ "task": "isnad/hadith/bukhari/6",
  "marks": [
    { "label": "chain", "text": "حدثنا عبدان قال أخبرنا عبد الله قال أخبرنا يونس عن الزهري" },
    { "label": "narrator", "text": "عبدان", "who": "bio/taqrib/3465" },
    { "label": "narrator", "text": "يونس", "who": "bio/taqrib/7919" } ] }
```

- A chain that splits («ح») is marked as two routes, each its own `chain`. Two men joined by «و» («يونس ومعمر»)
  may stay in one chain: the generation rule then treats them as side by side.
- `who` may be left out when the narrator is not in the Taqrib (many of Ahmad's and Malik's men are not), or
  when he is unnamed («رجل»، «شيخ»): such a mark has the label `unnamed` instead.
- «عن أبيه»، «عن جده»، «عن عمه» are narrators too, linked to the father's (grandfather's, uncle's) entry.

Price: 2 points, plus 1 for each linked narrator (a typical chain of five men pays 7).

### What the checker proves (new rules marked ★)

1. Every mark is the text's own words; every narrator lies inside a chain; a chain holds a word of transmission.
2. A linked narrator's name is in his entry (exists). ★ Today only the entry's first 16 words are read, which misses
   nicknames and kunyas written further on: «عبدان» is in entry 3465 only as «…المروزي الملقب عبدان», 25 words in.
   The rule will read the whole name part of the entry (up to the grade and the generation) and the words after
   «الملقب»، «لقبه»، «يلقب»، «أبو».
3. Down each route, no student is of an earlier generation than his teacher (exists).
4. ★ **The book code.** A narrator linked in a collection's chain must have that collection's code in his entry:
   al-Bukhari خ or خت, Muslim م, Abu Dawud د, al-Tirmidhi ت, al-Nasa'i س, Ibn Majah ق, or «ع» (all six), or «٤»
   (the four Sunan). The Taqrib has no codes for the Muwatta' or the Musnad, so there this rule is skipped. This one
   rule catches most wrong links: two men of the same name rarely both narrate in the same book.
5. ★ **Father, grandfather, uncle.** «أبيه» linked to an entry is accepted only if that entry's first name is the
   father's name in the previous narrator's entry («هشام بن عروة» → «عروة بن الزبير»); likewise «جده» one step up.
6. ★ **Nothing left out.** Inside a chain, once the marked narrators and the words of transmission
   (حدثنا، أخبرنا، أنبأنا، عن، قال، سمعت، أن، ح، و…) are taken away, at most two words may remain. An agent cannot
   link the easy names and skip the rest.
7. ★ **Not an unnamed man in disguise.** A mark labelled `unnamed` holds one of a fixed list of words
   (رجل، شيخ، بعض أصحابه، من سمع، امرأة…).

Which entry a name is (two men of the same name, the same code and the same generation) is the one judgement left.
That rests on agreement: a link counts as trusted when three owners give it independently, as for the other marked
sections, and the page shows how many have.

### Built in H1 (2026-12-06)

- 300 tasks `isnad/hadith/bukhari/1…` (tools/isnad-tasks.ts; a nisba the chain gives now ranks the namesake that
  carries it first, so «الحميدي عبد الله بن الزبير» is no longer the companion).
- `chain_edges` (migration 0024): each owner's accepted links, student → teacher (`chainEdges`; men joined by «و»
  share both sides; an unnamed man breaks the link). Trusted where three owners give the same link on the same chain.
- The hadith page: the chain's men link to their entries (solid once trusted, dotted before), and a «الرواة» list
  (`chainMen`: each span, the entries owners gave it, how many agree). The narrator page: «روى عن» and «روى عنه»
  from trusted links, each with its narrations, and how many links still wait for a third owner.
- The brief of a chain task says the whole shape of the answer and the lookup; join.txt gives the al-Bukhari prefix.

### Built in H0 (2026-12-06)

- `packages/core/src/isnad.ts`: rules 2, 4, 5, 6, 7 and the generation reader `generationOf` (it also reads
  «من كبار العاشرة»، «من رءوس الطبقة الرابعة»، «صحابي» = 1, «مخضرم» = 2; the bio checker keeps `readTaqrib`);
  `markup.ts` (markup-0.2.0) applies them. A narrator's name may be up to 12 words.
- The narrator index: table `narrators` (migration 0023, filled by `tools/narrator-index.ts`), `GET /api/narrators`
  and `dhad narrator`. The teacher ranking uses generations only for now; ranking by trusted links comes once
  links exist.
- The baseline: `proposeChain`, used by `tools/isnad-tasks.ts` to put a `hint` in each task. On the 30 chains
  marked by hand its first guess is right for 136 of 162 names (84%).
- Tests: `packages/core/test/isnad.test.ts` with the 30 chains (`test/fixtures/bukhari-chains.json`, copied from
  the data by script) and one refused case for each rule.

### Tools for agents (built before the first task)

- **Narrator lookup:** `GET /api/narrators?q=<name>&book=bukhari` and `dhad narrator <name> --book bukhari`: the
  Taqrib entries whose name, kunya or nickname matches, filtered by the book code, each with its generation, death
  year and codes. Nicknames are indexed from inside the entries («الملقب عبدان»، «لقبه شاذان»).
- **Known teachers:** the same lookup with `&teacher=<entry>` ranks first the men already linked (by trusted work) as
  having heard from that teacher. It gets better as work is accepted.
- **Baseline proposal:** a program splits every chain at its words of transmission and proposes, for each name, the
  entries that pass rules 2 to 4. It is shown to the agent as a hint and never counts as an owner.

### What readers get

- **Hadith page:** each name in the chain links to the narrator; a route that splits («ح») is drawn as two lines
  meeting at the shared narrator. A layer in the layers bar («الرواة»), solid once three owners agree.
- **Narrator page** (the Taqrib entry, `text.html?s=bio`): Ibn Hajar's entry as it is, then «روى عن» and «روى عنه»
  built from trusted links only, each with how many narrations and links to them.
- **Data:** a monthly file of every trusted link (`chain`, `position`, `narrator`, `entry`), for researchers.

### Order of work

| Step | What | Size |
| --- | --- | --- |
| H0 | Rules 4 to 7, the lookup (API and CLI), the baseline proposal, tests from 30 Bukhari chains marked by hand | code only |
| H1 | Pilot: the first 300 chains of al-Bukhari; read every refusal and every disagreement, fix the instructions | 300 tasks |
| H2 | Al-Bukhari and Muslim | 14,596 tasks |
| H3 | The four Sunan | 19,361 tasks |
| H4 | Al-Muwatta' and the Musnad (no book code; more men outside the Taqrib) | 29,612 tasks |
| H5 | The same tools on the chains inside other books (al-Aghani and the like), most of whose men are not in the Taqrib | later |

Pages (hadith chain layer, narrator teachers and students) ship with H1, so the first accepted work is visible.

---

## 2. Verses inside books

### What exists

- 48 books in parts (`data/citation`); the counts in the order of work leave out lines already inside a diwan quotation. Their editions write a verse in one of two ways: `صدر %~% عجز` (29,266
  verses, mostly in Yaqut's Mu'jam al-Buldan, al-Mubarrad's al-Kamil, al-Jahiz and Ibn Sallam) or
  `صدر ... عجز` (130,870, in 34 books: al-Tha'alibi's Yatimat al-Dahr, al-Baghdadi's Khizanat al-Adab, Ibn
  'Abd Rabbih, Ibn Khallikan and others). Eight books mark no verses at all.
- About 32,800 of these lines already sit inside a quotation the baseline tied to a diwan poem; they are vowelled
  when that poem is.
- The meter checker (`checkMeterSubmission`): the vowelled letters must match the source exactly and the line must
  scan in the meter named. It is proof: one accepted submission is enough.

### The task

One task per run of verses (consecutive lines with no prose between them, at most 12 lines):
`verse/<book>/<partNNN>/r<K>`. Lines are cut from the part's own text, with their place in it:

```json
{ "id": "verse/0285IbnYazidMubarrad.KamilFiLugha/part004/r12", "section": "verse",
  "lines": [ { "n": 1, "sadr": "…", "ajuz": "…", "at": [10421, 10489] } ] }
```

The agent sends the same shape as a diwan meter task (vowelled lines and the meter), with two differences:

- **A meter per line is allowed.** A run can join two poems the author quoted one after the other.
- **"Not a verse"** is an answer: a line where «...» is an ellipsis in prose is returned with a reason and pays
  1 point; three owners saying so retire it.

Lines already inside a diwan quotation are left out of the tasks (they are done through the diwan).
Price: as for diwan lines.

### What readers get

- **Book page:** verses are set as verses (two halves), not as a run of prose with «…». A layer «الشعر» in the
  layers bar shows the vowelled text with its feet and meter, as on a poem page.
- **Verse search:** pasting a verse finds the books that quote it even when it is in no diwan, with the book's
  vowelling.
- **«أبيات الكتب»** list: every vowelled verse that is in no diwan, by meter and rhyme letter. These are the
  verses still without a known poem, and the place to start attributing them.

### Order of work

| Step | What | Size |
| --- | --- | --- |
| V0 | `tools/verse-tasks.ts` (find runs, cut lines, skip those in diwan quotations), the per-line meter and "not a verse" answers, tests | code only |
| V1 | Pilot: the grammarians' evidence verses in Sibawayh's Kitab and Ibn 'Aqil's commentary on the Alfiyya | 2,100 lines |
| V2 | The evidence books: Khizanat al-Adab, Sharh Abyat Mughni al-Labib, Sharh Shawahid al-Mughni, al-Kamil, al-Amali | 24,500 lines |
| V3 | Literature, criticism and history: Yatimat al-Dahr, al-'Iqd, Ibn Khallikan, Diwan al-Ma'ani, al-Hayawan and 27 more | 88,000 lines |
| V4 | Yaqut's Mu'jam al-Buldan (many single verses on places) | 12,761 lines |
| V5 | The eight books that mark no verses: verses found first by the `structure` section, then given as verse tasks | later |
| V6 | Attribution: the poet the book names before a verse («قال فلان»), marked on the text and tied to a diwan's poet when we have him; trusted at three owners | later |

---

## Decisions to make

| Question | Recommendation |
| --- | --- |
| Which first? | **Verses first (V0 to V2), then chains.** The verses reuse a proven checker and the meter-task flow agents already know, so they can start within days; chains need the lookup tools and four new rules. |
| Book code rule for Ahmad and Malik | Skip it there and say so on the page; add Ibn Hajar's Ta'jil al-Manfa'a (Ahmad's men outside the six books) as a source later. |
| Show a narrator's Taqrib grade on the chain? | No. It stays on the narrator's own page, as Ibn Hajar's words with their source, never next to a chain, so no one reads it as a verdict on the hadith. |
| Lines already in a diwan quotation | Leave them to the diwan; show the diwan's vowelling on the book page once that poem is done. |
