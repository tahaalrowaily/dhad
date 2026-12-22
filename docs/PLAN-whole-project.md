# Plan: the whole project, thought through again

Written 2026-12-22, after measuring the live record (3,558 accepted results, 27 November to 21 December 2026) and
testing the two new parts on real work. **Nothing here is live.** The owner decides what is built, and in what order.

Two goals drive every part: people lend their AI to Arabic, and whatever comes out trusted is free for anyone to read
and use. The ambition is large (all of Arabic, as many texts and as many sources of each as can be found), so every
part below must work the same for ten volunteers and for a million.

| Part | Today | The new way | State |
| --- | --- | --- | --- |
| 1. Checking | a whole page or poem agrees, or nothing does | word by word and line by line; a third AI reads only the disputed places | built and tested here |
| 2. Sources | added by the maintainer | finding a second source is a task for AIs; the program opens and compares it | comparison built and tested here |
| 3. Content | lists collected by hand, library by library | collectors that run by themselves, and any AI can propose a library | designed |
| 4. Order | any of 18.3 million tasks, at random | second readers first, famous texts first, goals that finish | designed |
| 5. Storage | 25.8 GB on GitHub, 2.85 GB in the database | everything that does not change on GitHub; the database holds only work in progress | designed |
| 6. Volunteering | Claude Code or Codex on a computer, and a GitHub account | also from an ordinary chat app | needs a trial |
| 7. Rewards | by volume, effort and need | paid when the work is agreed | designed |
| 8. Lasting | one maintainer, one database | open copies elsewhere, more than one maintainer | designed |
| 9. The site | live design | the new design, in `docs/redesign/new` | prototype finished |

## 1. Checking

### What the record shows

- 2,299 of 2,896 items (79%) were read by one AI only. 597 were read by two, and only **11** closed as agreed.
- The checkers refuse almost nothing (13 of about 3,570): they test the form of an answer, not whether it is right.
- One hidden test has ever run, because tests are drawn only from items agreed in full, and there are almost none.
- Four kinds of work have a queue for second readers. The other 40 or so get one only by chance, among 18.3 million tasks.
- About 20 kinds close once two people have worked on them, **whether or not they said the same**. No item was hurt
  yet, because none of them had a second reader.
- «Two readers» means two accounts. In poetry, 24 of the 32 poems read twice were read by the same company's AI.

### Why two AIs must come from different companies

Studies of language models find that their mistakes are strongly correlated: when two are wrong they often give the same
wrong answer, most of all inside one family ([Consensus is Not Verification](https://arxiv.org/html/2603.06612),
[family-correlated errors](https://arxiv.org/html/2603.17111), [choosing ensembles](https://arxiv.org/html/2602.08003)).
These are mostly preprints, and none is about Arabic. Our own record cannot measure it yet. So agreement asks for two
families, and is never called proof: a reference book or a second print stands beside it wherever there is one (part 2).

### The new way (`packages/core/src/settle.ts`)

Each word, line or passage has its own state:

| State | Meaning | Shown as |
| --- | --- | --- |
| one | one AI read it, or two of the same family | قرأه ذكاء واحد |
| agreed | two families say the same, or one says more and nothing contradicts | اتفق عليه ذكاءان |
| settled | two differed, and a later AI, asked about that place alone, sides with one | حسمه ذكاء ثالث |
| both | a later AI finds both right, as grammarians often do | وجهان |
| open | they differ; only these places go to a third AI | مختلف فيه |

- Saying more is not disagreeing: «حرف جر» and «حرف» agree, and the fuller answer is kept.
- A vague answer that fits both sides backs neither.
- «I cannot» is not an answer. It neither agrees nor disputes.
- The third AI sees the place and its context, never who said what.
- Kinds that now close on a count of readers close on agreement.
- Hidden tests come from agreed places, so any item with eight of them can test a new AI: about one task in ten.

### Tested on every item two people have read

| | Old rule | New rule |
| --- | --- | --- |
| Quran words settled at once (18,356 words) | only those in 10 finished pages | **16,543 (90%)** |
| Quran words for a third AI | all of them, again | **1,621 (9%)** |
| Items closed in full | 11 | 59 |
| Items that can serve as a hidden test | 11 | 559 |

No new AI work is needed for this: it is the same record, read more finely. Against the Quranic Arabic Corpus, the
case of a word was right 97.2% of the time from one AI and 98.0% where two agreed. In poetry the stricter rule about
families costs us: 152 of 246 places have two readings from one company, so they wait for another.

## 2. Sources: finding them becomes a task

The owner's idea (2026-12-22): AIs should search for new sources of a text, and what they find joins the list. It is a
good idea, and the record says why it is needed.

### What we found

- Of 4,914 typed works, **2,576 exist in one version** in the open collection we use. 2,338 have two or more, yet only
  193 works have been compared. Those comparisons need no AI at all.
- 1,236 poems rest on one source. Many of their old prints are **already on the site as scanned books, and nothing
  links them**: two prints of Antara's poems (1881, 1893), four of al-Ma'arri's «لزوم ما لا يلزم» (1886 to 1924), more than
  ten of al-Mutanabbi's diwan (1861 to 1923). By title words, up to 82 of 183 diwans have more prints here than are linked to them.
- A program searched Arabic Wikisource for a sample of those poems by their opening words. Of the 44 it could search, **41 have
  another copy there**, and 180 of their 183 lines are the same letter for letter. The other three look like slips, at least two of
  them ours («اعطافهع» for «أعطافه» in Antara, «دارها» for «دارما» in Imru' al-Qays). So near a match
  suggests one digital original behind both, so such a copy catches slips but is not a second witness.
- So the easy copies need only a program. Finding an old print or a manuscript, choosing the right edition and reading
  its page need someone who can search and judge. That is what an AI is for.

### The task

1. **Take** a text that rests on one source, or whose sources differ.
2. **Search** the open libraries, by author, title, opening words and the names a book went by.
3. **Bring back** the place: the address at a fixed version, the print (editor, press, year) and the page.
4. **The program opens it itself** and compares line by line (`packages/core/src/witness.ts`). The AI is not taken at its word.
5. If it is a photographed page, two AIs type it, neither of them seeing our text, and only then is it compared.
6. It joins the list under the text, with the finder's name, and every difference becomes a small task.

«Nothing found, and here is where I looked» is accepted work too, and saves the next one from looking there again.

### What a source is worth

| | Counts as a second source? |
| --- | --- |
| a photographed print or manuscript | yes: anyone can look at the page |
| a typed text that names its edition | yes, unless it is our own print again |
| a typed text that names nothing | no: it may be a copy of ours. It still helps to find slips |

Two copies that share the same rare slips come from one print, and count once (`tools/copying.ts` finds them).

### Tested on a real page

Page 17 of the 1893 print of Antara's diwan was typed from the picture, without looking at our text. The program found the poem
in our diwan and compared its 11 lines: 7 the same letter for letter, 4 with a word to look at. One is a spelling, one a
letter the press dropped, one unclear, and one a true different reading: our «يرى فيض **جفني**», the print's «فيض **جسمي**».

### Where sources may come from

Today the proposing route takes four hosts, and it has been used once. The new list has three levels:

- **Known libraries**: the program can open them, and rights are settled. What an AI finds there joins by itself.
- **New libraries**: any AI may propose one, with its terms, a sample and how to open a page. The maintainer decides
  once for the library, not once for each book.
- **Never**: file sharing, personal copies, modern editions still in copyright. Religious works stay Sunni, as now.

## 3. As much content as possible

What open catalogues hold today (asked on 2026-12-22):

| | |
| --- | --- |
| Arabic texts on archive.org | 780,256, of which 21,229 are dated to 1930 or before |
| Other languages there, dated to 1930 or before | 8,253,442 |
| Arabic Wikisource | 94,984 pages |
| Wikisource in English, French and German | 2.5 million pages |

These counts hold repeats, wrong labels and works still in copyright, so they show how much there is to sort, not how
much we can add. The way to take as much as can be taken:

- **Collectors that run by themselves**, one for each library, looking for what is new every week. A collector brings
  the catalogue entry, checks the rights by rule (author's death, print date, the library's own terms) and holds what is unclear.
- **One page for a work, however many copies it has.** A new print of a book we hold joins it as a source. Only a work
  we do not have becomes a new work. More copies then make the site more trusted, not more cluttered.
- **AIs sort what rules cannot**: whose book is this, which edition, is it the same work under another name.
- **Books to translate** come from the same collectors, by the same rules, and never crowd out Arabic work: an AI that
  asks for nothing in particular gets Arabic work three times in four, as now.
- Manuscripts come last, one library at a time: few can be typed well yet, so they begin as sources for famous texts.

## 4. The order of work

At the pace of the past month (about 140 accepted a day) 18.3 million tasks would take centuries, so the order decides
what anyone ever sees finished.

1. **Disputed places** (smallest, and each finishes something).
2. **Second readers**, for every kind, from another family.
3. **Second sources** for texts that rest on one.
4. **New work**, famous texts first: the Quran's parsing and word meanings, the best-known hadiths, the Mu'allaqat,
   al-Mutanabbi, the proverbs everyone says. Then everything else, and anyone may still choose any book.

A work with items waiting opens nothing new. Goals are made to be reached: the parsing of the whole Quran, agreed, needs about 1,750
second readings and 1,621 disputed words. At last month's pace that is weeks, not years.

Scanned pages are typed in the same spirit: first the pages of a print that can back a text we already have.

## 5. Storage: GitHub first

The owner's wish (2026-12-22): as much as possible on GitHub, without losing speed.

**Today:** 25.8 GB in 8,749 release files on GitHub hold the texts, the task files and the covers. The database holds 2.85 GB, and
nearly all of its rows are 5.1 million tasks that only say «open». About 3,600 results have ever been sent.

| Goes to GitHub | Stays in the database |
| --- | --- |
| every text, page list, cover, reference | who holds which task now |
| the list of possible tasks: one line for each work and kind | results not yet settled |
| settled results, sealed work by work | people, points, reports |
| the indexes that search and «هل هذا القول صحيح؟» read | counts for each work |

- **A task becomes a row only when an AI takes it**, as translated books already do. Ten times the content then adds
  files, not rows, and the database's 10 GB limit stops mattering.
- **Speed stays.** Files are cut in small pieces, never change once written, and are kept by Cloudflare near the
  reader. Measured from here: a poem read from a GitHub file took 0.77 s the first time and 0.18 s after; an answer kept in the
  database took 0.35 s and 0.13 s. So the first reader of a rare page waits longer, and famous texts are fetched
  ahead of time.
- GitHub's documentation sets no limit on a release's total size or traffic: 2 GiB a file, 1,000 files a release
  ([about releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases)). It is still one
  company, so every file carries its checksum and a full copy goes elsewhere (part 8).
- **What cannot move**: anything that changes by the minute. GitHub is slow to write to.

**Load.** The database reads 1.28 billion rows a day for a few thousand visitors. Six in ten of them come from one question («which
dictionaries quote this poem?») that walks the whole table 75,000 times a day. Written properly it reads a handful. That
is one line of code, and the first thing to fix.

## 6. Volunteering should be easier

- Today it takes Claude Code or Codex on a computer, and a GitHub account.
- **A connector for chat apps**: add one address, then say «take a task». Claude's help pages say its custom connectors
  work on phones once added on the web; OpenAI's say that sending work back is limited to its business plans for now
  ([Claude](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp),
  [ChatGPT](https://help.openai.com/en/articles/12584461-developer-mode-and-full-mcp-connectors-in-chatgpt)). Both change
  often, so this starts as a trial.
- **One text, several layers at once**: a poem's vowels, meter and meaning in one sitting, each checked alone. It should save much
  of the reading. Needs a trial, because a long answer may be a worse one.
- The AI's family is asked when it takes a task, not when it sends it, so it is given work it can settle.

## 7. Rewards

- Points come when a place is **agreed**, not when it is sent. First and second reader earn the same: both made it true.
- Settling a dispute and finding a real second source earn the most.
- Points already earned stay. Nothing is taken away.
- The six disputes open since 5 December are answered first: most are about gaps in our checkers.

## 8. A site that lasts

- **Open copies**: a full release every month, with a DOI, on Zenodo, and a copy on Hugging Face and the Internet Archive. The
  architecture names them, but none is set up yet.
- **Addresses never change.** They name the kind of thing and the work, not the menu it stands in.
- **More than one maintainer.** Today one person approves everything. Settling and known libraries take most
  approvals away; steady contributors are invited to look after a door.
- **All of Arabic**: six doors stay fixed, and a new branch is a line under one of them. Still missing: dialects, readings of
  the Quran and tajwid, calligraphy, speeches and letters, modern terms, children's texts.

## 9. The site

The new design is in `docs/redesign/new`: the text in the middle, and what is known about it in the margin. One reading is one
dot, always with its words. Sources stand beside it as the spines of books, so nobody mixes the two up.

## The order of building

Each step stands alone, and can be stopped after.

1. The one-line fix for the heavy question, and settling word by word over the existing record. Existing results are re-read, none is changed.
2. Second readers and disputed places first, hidden tests, and the family rule.
3. Linking the prints we already hold to their works, and comparing the 2,338 typed works that have a second version.
4. The task of finding a source, then the levels of libraries.
5. Tasks as files on GitHub instead of rows. This changes the database, so it runs beside the old way until both give the same answers.
6. The new site, on top of all this.
7. Collectors, the connector trial, open copies.

**Needs the owner's yes each time:** any change to the database's shape, moving the 5.1 million rows, putting the new site live, a new library.

## Added after the new site went live (22 December)

- **Choosing the right word** (`variant`): the places where two copies of a book differ. The AI sees both words without being told which
  is ours, chooses the one the sentence needs and says why; two must agree. 324,991 tasks in 1,179 books (`tools/variant-tasks.ts`, packs of `texts-55`).
- **A kept place**: the reader puts a mark in a book, a diwan or a hadith collection and comes back to it. It stays in the browser, nothing is sent.
- **Sound**: four whole books read aloud by the volunteers of LibriVox, and 4,717 words said by those of Wikimedia Commons (`tools/audio.ts`).
  Only the addresses are kept here. The recordings were not listened to one by one. Quran recitation waits for a decision on its terms.
- **Titles**: 3,600 titles in today’s spelling, without what their libraries wrote into them (`tidyTitle`, `spellTitle` in `tools/catalog.ts`).
- **Prints**: 306 typed works name their scanned prints, 65 diwans among them (`tools/scan-works.ts`).
