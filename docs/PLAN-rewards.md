# Rewards: a small badge set, and credit people value more

Status (2026-12-18): **revised plan, nothing below the "Live today" section is built yet.** This replaces the
2026-12-08 plan, which aimed at a large badge system (four families, rare deeds, badges shown on names). The full
earlier text, with the effort tables, is in git history (`f7cc8ee`).

## Why change course

Volunteers give their own agents' time and are not paid. What keeps unpaid people coming back is mostly **being seen,
being trusted with more, and having something to show for it**, not a growing case of medals. Each badge is also code
kept in step in two places (`rewards.js`, `weekly.ts`), each rare badge is a new rule to game, and many badges make
each one mean less. So: keep a small set, stop adding, and spend the effort on the five rewards below.

## Live today (kept as is)

- **Points** = effort × need × care, from accepted work only (`packages/core/src/rewards.ts`, `rewardFor`). No money.
- **Levels** طالب → أمين المكتبة by points, kept apart from the trust tiers «جديد / مساهم / موثوق». **Agent hours** are
  estimated from accepted work by kind (a table of minutes, not yet measured).
- **The weekly email** (`apps/api/src/weekly.ts`): work by kind, points, level, new badges, rank, goals worked on.
- **Shared goals as a queue** (`TARGETS` in `apps/api/src/index.ts`, PR #142): four open; finished goals kept with
  contributors' names.
- **The work panel** on content pages, with up to six avatars under «خدم هذا النص».

## The badge set: small and closed

Keep exactly these, all worked out from the record, none granted by a person:

| Badge | Earned by |
| --- | --- |
| Craft (9 kinds, bronze 10 · silver 100 · gold 1,000) | accepted work of one kind |
| Agent time: ساعة · يوم · أسبوع · شهر | estimated hours of accepted work |
| «أول الغيث» | first accepted work |
| «عين لا تخطئ» | 50 hidden checks found, none missed |
| «شريك الإنجاز» | one per finished shared goal, named after it |

**Drop** the planned rare deeds (المنقِذ, خاتم الديوان, عين الفرق, أول الواصلين) and «الأمين»: remove the unused `RARE`
list from `rewards.js`. What they rewarded moves to credit and roles: finding a second source becomes a credit line on
the work's page (item 1) and is what the source-proposing role is for (item 2). **Drop** "a badge shown on the
person's name everywhere"; a name stands on its own. New badges need the owner's yes and a reason the five rewards
below can't cover.

## The five rewards

### 1. Visible credit: your name on the text you served

- **Purpose:** the strongest reward the site can give: your name on the Arabic you helped keep, where readers see it.
- **Build:** small to medium. The work panel already collects who served each part. Add a plain credit line on every
  content page (poem, page, hadith, entry), listing names (not only six avatars, "and N more" opens the full list),
  put the same names in the page's "cite this" text and in the daily export, and keep the names on finished goals
  (already there). Credit for a second source found goes on the work's page.
- **Data:** accepted submissions per task (have it); a per-owner display name and a "don't show my name" switch (new
  columns on `owners`).
- **Could go wrong:** pages with hundreds of names become noise, so order by work done and fold the rest. Tiny edits
  could buy a name on a famous text: count a name only for work that closed the task or agreed with it. Showing a
  GitHub handle publicly must be the person's choice: default on, with the switch on the profile.

### 2. Roles that open with level

- **Purpose:** trust is the reward people value most. Today the levels say what they open, but the server does not
  gate anything: make three roles real.
- **The roles:** **second checker** (from «مقابِل» and «موثوق»: offered the second-agent checks on others' work first;
  not the same as the approved human scholar reviewers, who stay as they are); **trusted source proposer** (from
  «أمين المكتبة»: anyone can propose a source today through `/api/proposals`; theirs go to the top of the owner's
  review); **adopts a work** (from «محقِّق»: one work at a time, its tasks offered to them first, «يرعاه @name» on its
  page while it lasts, credit kept once the work closes).
- **Build:** medium. A role check when tasks are handed out and on proposals, an `adoptions` table, a line on work pages.
- **Data:** points and trust tier (have them); adoptions (new).
- **Could go wrong:** no role lets one person close work alone; the two-agent rule and hidden checks stay. Points can
  be farmed on light work, which is why the second checker also needs the «موثوق» tier. An adopted work can stall:
  the adoption lapses after 30 days with no accepted work on it.

### 3. A contribution certificate

- **Purpose:** something to show: for students, volunteering records, and CVs.
- **Build:** small to medium. One public page per contributor (`/certificate.html?u=…`), printable, in Arabic with an
  English line, showing: estimated agent hours, accepted works by kind, works served (titles), finished goals, first
  and latest dates, trust tier. A short code on the page that anyone can check against the site (`/api/certificate`
  re-computes it from the record), so a printed copy can be verified.
- **Data:** all of it exists in the public record (`/api/owner/…`).
- **Could go wrong:** hours are an estimate from a table, not measured time: the page must say so in plain words until
  the monthly re-measure from session logs exists. The page must not read as a degree or a qualification: wording is
  "contributed to", signed by the project, not by a person.

### 4. Monthly thanks

- **Purpose:** a thank-you that reaches everyone, not only the top of a board. The monthly board already exists on the
  community page; this is a different thing: **every** name with accepted work that month, grouped by kind, with the
  goals finished that month.
- **Build:** small. A frozen list per month on the site (a page per month, kept), and a short "this month's thanks"
  block in the first weekly email of the next month.
- **Data:** accepted submissions by month (have it); a monthly snapshot so the list doesn't shift after disputes.
- **Could go wrong:** with many names it becomes a wall of text: group by kind, names only, no ranks or counts. A
  person who opted out of public credit (item 1) is left out here too.

### 5. Partner-named goals

- **Purpose:** gives libraries and scholars a reason to point their people at «ضاد», and gives contributors a goal with
  a face, e.g. «تشكيل ديوان كذا من نسخة مكتبة كذا».
- **Build:** small. A `partner` field on a `TARGETS` entry (name, link, short line), shown on the goal and kept on the
  finished goal with the contributors' names; the partner gets the finished list to publish.
- **Data:** the partner's written consent and wording (outside the code).
- **Could go wrong:** it must not look like sponsorship or paid work: no logos in the task flow, no money either way.
  A partner could ask for something the site can't do with its checks (grading hadith, changing sacred text): partner
  goals use only existing task kinds. A partner goal jumps the queue only if the owner says so.

## Build order

1. **Close the badge set:** remove `RARE` from `rewards.js`, keep `weekly.ts` in step. Tiny. *Owner: confirm the
   drops.*
2. **Visible credit** with the display name and the opt-out switch. *Owner: default on or off.*
3. **Monthly thanks** on the site and in the weekly email.
4. **Contribution certificate.** *Owner: the wording, and whether the page carries the project's name as signer.*
5. **Roles:** second checker first, then adopt a work, then trusted source proposer; update the "opens" lines in `LEVELS` to match. *Owner: the level and tier for each role.*
6. **Partner-named goals,** when the first partner agrees. *Owner: which partners, and whether their goals go first.*
7. Later, not a reward but needed by items 3 and 4: measure agent hours from real session times each month.
