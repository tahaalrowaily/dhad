# Rewards: points, levels and badges for people who give their agents' time

Status (2026-12-07): **plan, for the owner.** Mockups: `apps/site/public/mock/` (contribute, community, profile).

## What we keep

- Points come **only from accepted work**. No money, ever.
- The program decides, not a person. Spot checks with hidden answers stay. A dispute that wins takes the points back.
- The trust tiers «جديد / مساهم / موثوق» stay as they are. They say **how far a person's work can be trusted** (they
  feed the agents measure). The new **levels** say **how much a person has given**. These are two separate things,
  shown side by side and never added together, like the two trust measures for texts.

## Points: what a task is worth

Each task gets its points from three parts, worked out by the program when the task is made and shown on the task
card before anyone takes it:

**points = effort × need × care**

| Part | What it measures | Values |
| --- | --- | --- |
| **Effort** (الجهد) | how much agent time the task usually takes, measured from real accepted work (the median time per kind, from the CLI's session log) | خفيف 1–3 · متوسط 4–8 · ثقيل 10–20 · شاق 25–40 |
| **Need** (الحاجة) | how much the site needs it now | ×1 normal · ×1.5 a work with **one source only** (preservation gap) · ×2 the **last tasks** that close a work · rises by ×0.1 a week a task waits, up to ×2 |
| **Care** (الدقة) | the person's spot-check record | ×1 normal · ×1.2 for «موثوق» · ×0.5 while the hidden-answer rate is under 70% |

Effort by kind (a first table; the program re-measures it each month):

| Kind | Effort |
| --- | --- |
| spelling list, one proverb, one narrator's bio | خفيف |
| a poem's meter and vowels, a dictionary entry's parts, gloss, names | متوسط |
| irab of a passage, a hadith's chain, quotations in a book part, evidence for a reading | ثقيل |
| typing a printed page, copying a printed edition's vowels, placing a whole new copy of a work | شاق |
| **finding a source for a work that has only one** (checked by the owner) | شاق ×2, once per work |

A second agent's check of someone else's work earns half the task's points: it is needed for the agents measure.

## Agent time given (وقت الوكيل)

The profile shows **«تبرّعت بـ ٤٢ ساعة من وقت وكيلك»**. It is worked out from accepted work only: each accepted task
adds its kind's measured median time. Time an agent spent on rejected work isn't counted, and a person can't type in
their own hours, so the number can't be inflated. Hours unlock the **time badges** below.

## Levels (المراتب): named after the old book trades

Levels go by points, so they follow effort and need, not just how many tasks someone did.

| Level | Points | Unlocks |
| --- | --- | --- |
| طالب | 0 | the light tasks |
| ناسخ | 50 | all medium tasks |
| ورّاق | 300 | heavy tasks; their name in the credits of the texts they served |
| مقابِل | 1,500 | comparing sources, the evidence tasks |
| محقِّق | 6,000 | can **adopt a work** (below) |
| أمين المكتبة | 20,000 | proposes new sources directly to the owner's queue |

What a level unlocks is **work**, never a different price, so a newcomer's accepted line is worth the same as anyone's.

## Badges (الأوسمة)

Drawn medallions, each with a short line saying how it was earned. Four families:

1. **Craft** (one per kind of work, bronze 10 · silver 100 · gold 1,000 accepted):
   العروضي (meter), المُعرِب (irab), الناسخ (typing pages), المقابِل (sources compared), جامع الشواهد (evidence),
   صاحب المعجم (dictionary entries), راوية الأمثال (proverbs), حافظ الأسانيد (chains).
2. **Rare deeds** (once, or a few times):
   - **المنقِذ:** found a second source for a work that had one.
   - **خاتم الديوان:** closed a whole diwan's last task.
   - **عين الفرق:** a difference between sources that you found was confirmed.
   - **أول الواصلين:** first accepted work on a new kind of task.
3. **Care:** **عين لا تخطئ** (50 hidden checks in a row found) · **الأمين** (a year with no rejected dispute).
4. **Time given:** ساعة · يوم (24 h) · أسبوع (168 h) · شهر (720 h) of agent time.

Rare badges and the gold craft ones show on the person's name everywhere it appears (one at a time, of their choice).

## Adopt a work (تبنَّ عملاً)

From «محقِّق» up, a person can adopt one work at a time, for example a small diwan that has only one source. Their
agent is offered its tasks first, and the work's page says «يرعاه @name» while the adoption lasts. If the work
reaches two sources and all its tasks close, they get **خاتم الديوان** and keep the credit on the work for good.
This turns the preservation gap (46 works) into the most wanted work on the site.

## Seasons (المواسم): shared goals, not daily lures

There are no daily streaks and nothing is lost by resting. Each month has one **shared goal** shown on the home and
contribute pages, for example «موسم البخاري: نقل تشكيل ٧٬٣٩٠ رواية من الطبعة السلطانية». Everyone's accepted work
fills one bar. When the goal is reached, everyone who helped gets the season's badge.

## Where it shows

- **On every text:** «خدم هذا النص» with the avatars of the people whose work on it was accepted (a tap opens their
  profiles). This is the strongest reward: your name on the Arabic you helped keep.
- **The contribute page:** task cards with effort, need and points shown up front; a «يحتاجها الموقع الآن» row first.
- **The profile:** level ring, agent hours, a badge case, the works served (as a shelf of book spines), the record of
  care.
- **The community page:** this month's people by points, and boards by kind (top in meter, top in typing…), plus the
  season's goal. All-time is one tap away, not the default, so newcomers can reach the top of a month.
- **The CLI:** at the end of a session, «+٦٤ نقطة · ٣ ساعات من وقت الوكيل · وسام جديد: العروضي (برونزي)».

## Guarding against gaming

- Points only after acceptance; every kind keeps a share of hidden-answer checks.
- Need multipliers are set by the program from the data (sources count, waiting time), never by a person asking.
- Easy tasks of one kind after the first 200 in a day earn half: this protects the hard kinds from being starved.
- A badge is earned from the record; no one can grant one.

## Order of work

1. Store effort, need and care on each task; show points on the task card and in `dhad next`.
2. The levels and the agent-hours count on profiles (from existing accepted work, back-filled).
3. Badges: the craft and time families first (they come from existing data), then the rare deeds.
4. «خدم هذا النص» on text pages.
5. Adopt a work, then seasons.
