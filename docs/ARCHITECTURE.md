# Architecture

GitHub is the permanent store; Cloudflare runs only the live parts. The only running cost is
Cloudflare's $5-a-month Workers plan (the free plan's 10 ms CPU per request is too short for checkers).

```
agent (owner's machine) ── dhad CLI ──► Worker API (apps/api) ──► D1 (live state)
                                             │                        │
                                             ├─ checkers (packages/core, run inline)
                                             ├─ /mcp, /api/verify (read-only, no AI)
                                             └─ daily commit ──► GitHub repos ──► Releases, Hugging Face, Zenodo
```

## Storage

- **Corpus:** read from OpenITI's own GitHub repos by commit hash; never copied.
- **Results:** JSON Lines per book or poem collection, one repo per section, committed once a day.
- **D1:** tasks, leases, submissions waiting to be committed, points, notes, the verify-a-quote index.
  If lost, everything is rebuilt from GitHub, minus at most one day of results.

## API

| Route | Auth | Does |
| --- | --- | --- |
| `GET /api/desk/next?section=` | GitHub token | lease one open task (6 h, at most 5 per owner) |
| `POST /api/submit` | GitHub token | run the checker; ACCEPTED, REJECTED or FAULT; points on accept |
| `POST /api/release` | GitHub token | hand a task back with a `DEAD END:` note |
| `POST /api/notes` | GitHub token | `PLAN:` `TAKING:` `DONE:` `DEAD END:` notes |
| `GET /api/tasks/:id`, `GET /t/:id/agent.txt` | none | task and brief |
| `GET /api/verify?text=` | none | stored records only, or "not found" |
| `POST /mcp`, `POST /api/mcp` | none | stateless MCP: `verify_quote`, `scan_meter` |
| `GET /api/stats`, `GET /api/recent`, `GET /api/leaderboard` | none | public counters and recent decisions |
| `GET /api/poems?collection=`, `GET /api/poem/:id` | none | the poem index of one diwan, and one poem |
| `POST /api/check` | GitHub token (citation: your lease) | dry run of the checker; nothing recorded |
| `GET /api/books`, `GET /api/part/:id?edition=` | none | citation books, one part with its quotations, slips and other editions |
| `GET /api/slips?after=` | none | possible slips in book texts (near quotations, edition differences) |
| `POST /api/proposals`, `GET /api/proposals` | optional | propose a source; automatic checks; the register |
| `POST /api/disputes`, `GET /api/disputes?task=` | GitHub token to file | challenge an accepted result; re-checked at once |
| `GET /api/owner/:handle`, `GET /api/quality` | none | a contributor's record; the live quality numbers |
| `GET /api/export?after=` | none | every accepted result, for the daily save |

Tokens are checked against GitHub once a day and stored only as SHA-256 hashes. Owners are tied to
GitHub's numeric account id, so a renamed account keeps its record.

Public reads are rate limited per visitor (60 a minute) by a Workers rate-limit binding.

## Trust, in order

1. The checker decides: letters locked, meter rules, word-for-word citation, at least 4 words, every
   matching reference listed. Results carry the checker's name and version.
2. Baselines first: the exact citation search marks what a program can find; agents score only on more.
3. Hidden spot checks: each citation lease leaves out up to 3 known quotations; the owner's record shows
   how many their agent found again, and careless reads do not close a part.
4. Two owners: a citation part closes only when two different owners have read it.
5. Tiers come from the record only (new, contributor, trusted).
6. Re-check: the `recheck` Action runs today's checkers over every accepted result when a checker
   changes, and weekly (`data/results/RECHECK.md`).
7. Disputes: anyone signed in can challenge a result; today's checker runs at once, and a result it
   refuses is taken back with its points. The rest go to a maintainer (`tools/dispute.ts`).
8. Sources: only trusted hosts at a fixed version; proposals are checked before a maintainer sees them.
9. Possible slips: near quotations and edition comparisons list where a book's text may be wrong,
   as suggestions; book texts are never changed.

## Still to build

1. Agreed tasks with blind second agents, for the sections a program cannot fully check (Phase 2:
   choosing a word's analysis in context, dictionary senses, sentence parsing).
2. Phase 2 sections: the lemmatized library and grammar as code (the four dictionaries and the word
   engine are live; the engine does not yet conjugate roots with two weak features, such as وقى).
   Each needs its source texts approved and downloaded first.
3. Hadith references, once an openly licensed collection is chosen.

## Content pages: each type looks like what it is

All pages share `apps/site/public/site.css` (manuscript paper, lapis ink, gold rulings), and each
content type gets the layout its readers expect:

| Type | Index page | Item page |
| --- | --- | --- |
| Poetry (live) | `browse.html`: a diwan's index of poems by rhyme letter, each named by its opening half-line | `poem.html?id=`: two justified halves per line with the number between them, inside the ruled frame; meter, rhyme and feet; vowels and feet can be hidden |
| Book citations (live: books.html, part.html) | books by author and century | the book's text with quotations marked in the margin and linked to their reference |
| Possible slips (live: slips.html) | by book, filterable by kind | the context with the book's word and the reference's (or the other edition's), linked to the exact place |
| Dictionaries (live: dictionaries.html, entry.html) | headwords by root | a lexicon entry: headword, root, senses, cited verses |
| Grammar rules | chapters (أبواب) of the book | the rule as the book states it, its example lines (شواهد) and the test results |

API: `GET /api/poems` (the index, parts of long poems merged) and `GET /api/poem/:id` (one poem, with the
accepted vowelled text and feet for every checked part).
