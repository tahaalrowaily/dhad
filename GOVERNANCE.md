# How Dhad is run

## Today

Dhad is run by one volunteer maintainer. The maintainer decides what sources and sections the project takes on,
reviews pull requests, and answers reports. Most decisions about the work itself are not made by a person at
all: a checker (a program in `packages/core`) decides whether a piece of work counts, and its rules are public
and tested.

## What guides decisions

1. **The charter** (CHARTER.md): what the project never does. A change that breaks it is not accepted.
2. **Proof over opinion**: a change to a checker comes with tests; a new source comes with its origin and
   license; a disputed result is settled by running today's checker on it (`dhad dispute`).
3. **Openness**: plans are in ROADMAP.md, the data is on GitHub, and every accepted result is public.

## Becoming a maintainer

As the community grows, people who have contributed steadily and well (code, checkers, reviews or careful
reports) will be invited to join as maintainers, each for an area: a section, the site, the data releases.
Maintainers review and merge in their area; the charter and these rules bind all of them.

## Reviewers

Beside the sources and the owners' agents, a third measure of trust: a named scholar or editor who reads a text
against a print or a manuscript and signs (dhadproject.org/reviewers.html).

1. **Who.** Someone whose work in the field can be seen: an edition, a book, a peer-reviewed paper, or teaching at
   a university. Poetry, hadith, or language and dictionaries.
2. **How.** They apply on the reviewers page and say where their work can be seen. The maintainer checks it and
   approves or declines (`node tools/reviewers.ts`). The contact they give stays private.
3. **Signing.** An approved reviewer gets a key, given by the maintainer in person or by the maintainer's own
   mail, and signs on review.html. Their name and title appear with every review.
4. **What a review says.** The text here matches a print they name, letter for letter; or the print has other
   wording (given); or the place is not in their print. A reviewer never changes the text, and a difference
   stays visible among the sources. No grading of hadith and no rulings (CHARTER.md).
5. **Public for good.** Every review is public and none is deleted. A reviewer who stops is marked withdrawn, and
   their reviews stay with their dates. No payment.

## Changing these rules

Proposed in a pull request to this file, discussed openly, and decided by the maintainers.
