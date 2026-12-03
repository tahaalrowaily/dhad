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

## Changing these rules

Proposed in a pull request to this file, discussed openly, and decided by the maintainers.
