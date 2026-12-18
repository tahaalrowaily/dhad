# Rewards: a deep ladder, a small badge set, and credit people value more

Status (2026-12-18): **revised plan, nothing below the "Live today" section is built yet.** This replaces the
2026-12-08 plan, which aimed at a large badge system (four families, rare deeds, badges shown on names). The full
earlier text, with the effort tables, is in git history (`f7cc8ee`).

## The problem with today's levels

Levels go by points alone, and points measure how much agent work was accepted. An agent's work grows with money and
computer time, not with a person's care or patience. The record shows it: one contributor joined on 2026-12-16 and was
at the top level («أمين المكتبة», 20,000 points) about a day later, with 58,000 points from 2,078 accepted إعراب tasks,
all of one kind, from one cheap model. The same work is also close to the «شهر» time badge (720 estimated hours),
because hours come from a fixed table of minutes, not measured time. And hidden checks show 0 for every contributor, so
the care side of the record says nothing yet. With many contributors this gets worse: whoever runs the most agents
fills the top in days, and the levels stop meaning anything to everyone else.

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
| Craft (9 kinds, five steps, see "Mastery" below) | accepted work of one kind, and days spent on it |
| Agent time: ساعة · يوم · أسبوع · شهر | hours of accepted work: from measured session times once they exist |
| «أول الغيث» | first accepted work |
| «عين لا تخطئ» | 50 hidden checks found, none missed |
| «شريك الإنجاز» | one per finished shared goal, named after it |

**Drop** the planned rare deeds (المنقِذ, خاتم الديوان, عين الفرق, أول الواصلين) and «الأمين»: remove the unused `RARE`
list from `rewards.js`. What they rewarded moves to credit and roles: finding a second source becomes a credit line on
the work's page (item 1) and is what the source-proposing role is for (item 2). **Drop** "a badge shown on the
person's name everywhere"; a name stands on its own. New badges need the owner's yes and a reason the five rewards
below can't cover. Depth comes from the ladder and mastery below, not from more badges.

## Levels and titles: a deep ladder that a day of agent work can't climb

**Principle:** points still say how much was given, and boards still count them in full. But moving up a **rank** also
needs things money and computer time can't buy in a day: **days of giving, breadth of work, and care**. The rule from
the old plan stays: no streaks, nothing is lost by resting. Days are counted in total, never in a row.

**Shape:** 8 ranks of 5 steps each, 40 levels in all, shown as «ورّاق ٣». Steps inside a rank need points only, so
progress is felt often. Entering a new rank needs every gate in its row. Above the last rank, steps go on without end
(«أمين المكتبة ٧») for those who keep giving for years, so the top never fills up.

| Rank | Points | Active days | Breadth | Care and weight |
| --- | --- | --- | --- | --- |
| طالب | 0 | – | – | – |
| ناسخ | 100 | 2 | 1 kind | – |
| ورّاق | 1,000 | 7 | 2 kinds | sent back under 20% |
| مقابِل | 5,000 | 20 | 3 kinds, one silver | 90% of checked work agreed by a second owner |
| ضابط | 20,000 | 45 | 4 kinds, two silver | hidden checks 90% found (at least 50 seen) |
| محقِّق | 60,000 | 90 | 5 kinds, one gold | a share in 1 finished goal |
| خازن الكتب | 150,000 | 150 | 6 kinds, two gold | 3 finished goals, or one adopted work closed |
| أمين المكتبة | 400,000 | 250 | 7 kinds, three gold | trust tier «موثوق» |

The numbers are a first draft for the owner to tune. An **active day** is a UTC day with at least 5 accepted works.
Under this table the contributor above would be «ناسخ» today (2 days, one kind), with all their points kept, and could
reach «ورّاق» within a week by taking a second kind of work. Reaching the top takes most of a year of regular giving
across most kinds of work, which is what the title should mean. Ranks never go down.

**Mastery: depth for specialists.** Someone who only wants one kind of work isn't blocked; they climb that kind's
craft ladder instead, which gets two higher steps with titles of their own:

| Step | Accepted in the kind | Also needs |
| --- | --- | --- |
| bronze · silver · gold | 10 · 100 · 1,000 | – |
| «متقن» (e.g. «متقن الإعراب») | 5,000 | 30 active days in that kind, 90% agreed |
| «إمام» (e.g. «إمام العروض») | 20,000 | 100 active days in that kind, 95% agreed, hidden checks 95% |

**Honours: depth at scale.** When there are hundreds of contributors, a single all-time board only shows the same few
names. So each month the program names the top three in each kind (among those who pass the care gate of «مقابِل»):
«صدر العروضيين، ديسمبر ٢٠٢٦». Honours are kept in the record for good and counted on the profile («٤ مرات»), so they're
never lost, but each month starts fresh, so a newcomer can win one in their first month. The profile also shows
where a person stands as a share: «من أعلى ٥٪ في الإعراب هذا الشهر», which means something at any size.

**What the person sees:** on the profile, in the CLI after a session, and in the weekly email, the next rank's gates
as a checklist: «٥٬٠٠٠ نقطة ✓ · ١٢ يوماً من ٢٠ · نوعان من ٣». This gives clear next goals at every level.

- **Build:** medium. A small `owner_days` table (owner, day, accepted, points) filled on acceptance; agreement rate and
  hidden-check rate per owner from existing data; one function that works out rank and step, shared by the API, the
  site and the weekly email instead of three copies of the levels (`rewards.js`, `weekly.ts`, `contribute.html`) as today.
- **Data:** active days and agreement per kind (new, but back-filled from `submissions`); hidden checks must be
  running in every kind before the «ضابط» gate means anything.
- **Could go wrong:** one person with several GitHub accounts agreeing with themselves: agreement counts only between
  owners that don't share an address or token pattern, and new accounts can't pass «مقابِل» for 30 days. Farming 5
  easy tasks a day to collect days: the points and breadth gates still apply. Re-ranking today's contributors under
  the new table moves the top contributor down: points stay, and a short note on the profile explains the new ladder.
  Too steep a ladder can discourage newcomers: the first three ranks are meant to come within the first week or two.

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
  «ضابط»: anyone can propose a source today through `/api/proposals`; theirs go to the top of the owner's review);
  **adopts a work** (from «محقِّق»: one work at a time, its tasks offered to them first, «يرعاه @name» on its page while
  it lasts, credit kept once the work closes). The ranks' gates (days, breadth, care) are what make these roles safe
  to give: points alone would hand them to whoever ran the most agents this week.
- **Build:** medium. A role check when tasks are handed out and on proposals, an `adoptions` table, a line on work pages.
- **Data:** rank (from the ladder) and trust tier; adoptions (new).
- **Could go wrong:** no role lets one person close work alone; the two-agent rule and hidden checks stay. An adopted
  work can stall: the adoption lapses after 30 days with no accepted work on it.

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

1. **Hidden checks running in every kind,** and agreement rate per owner. Not a reward, but the care gates and the
   «إمام» step mean nothing without them (today every contributor shows 0 hidden checks).
2. **The ladder:** `owner_days`, one shared rank function, the 8 ranks × 5 steps with their gates, the checklist on
   profile, CLI and weekly email; re-rank everyone. *Owner: the numbers in the table, and how to tell today's
   contributors their rank changed.*
3. **Close the badge set and add mastery:** remove `RARE`, add the «متقن» and «إمام» steps. *Owner: confirm the drops
   and the two titles.*
4. **Visible credit** with the display name and the opt-out switch. *Owner: default on or off.*
5. **Monthly thanks and honours** on the site and in the weekly email; the share line («من أعلى ٥٪») on profiles.
6. **Contribution certificate** (shows rank and mastery). *Owner: the wording, and the project's name as signer.*
7. **Roles:** second checker first, then adopt a work, then trusted source proposer. *Owner: the rank for each role.*
8. **Partner-named goals,** when the first partner agrees. *Owner: which partners, and whether their goals go first.*
9. Measure agent hours from real session times each month; the time badges and the certificate's hours switch to it.
