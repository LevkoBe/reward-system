# Reward System v2.0

- [ ] track habits, streaks
- [ ] automatic achieevements

Currency: **Bills** (physical printed notes + tracked digitally in Notion). Two core layers — **Deeds** (how Bills are earned) and **Rewards** (how Bills are spent) — with an **Achievements** layer on top granting bonuses and unlocking gated rewards, plus a **Player Transactions** layer for bills that move between players directly (gambling, favors, deals).

All Bill values below are placeholders matching physical denominations (1 / 5 / 10 / 20 / 50 / 100). Tune freely.

## Exchange rate

**1 Bill ≈ 15 UAH.** This isn't in a config table anymore — it's just a number you agree on and revisit. It was picked so that a kid earning ~5 Bills/day on average (chores + habits) accumulates roughly 1,800 Bills/year — which is why the laptop below costs almost exactly that. Big items are supposed to take real, sustained effort, not a lucky week.

## 1. Notion database structure

| Database                   | Purpose                                    | Key Fields                                                                                                                                               |
| -------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🧑 **Players**             | One row per kid (or NPC, see below)        | Name, Avatar, Balance (rollup), Lifetime Earned (rollup), Achievements Unlocked (relation)                                                               |
| 💰 **Deeds**               | How Bills are earned                       | Name, Category, Base Bills, Recurring?, Prerequisite Deed (self-relation), Linked Achievement (relation), Assigned To (relation, blank = anyone), Status |
| 🔄 **Player Transactions** | Bills moving directly between players/NPCs | Type, Players Involved, Amount, Notes                                                                                                                    |
| 🎁 **Rewards**             | Everything spendable                       | Name, Category, Cost (Bills), Real-World Price Cap, Requirement, Status                                                                                  |
| 🏆 **Achievements**        | Bonus/unlock layer                         | Name, Requirement, Bonus Bills                                                                                                                           |
| 📜 **Ledger**              | Transaction log — makes balances real      | Date, Player, Direction (Earn/Spend/Transfer), Linked Deed/Reward/Transaction, Amount, Running Balance, Notes                                            |

**Leaderboard:** sort Players by Lifetime Earned, not current Balance, so spending never tanks a kid's standing. Balance stays visible separately as spending power.

**NPC players:** parents (or anyone else) can be their own row in Players. Gives them a real stake in Player Transactions — betting on a game, paying a kid for a one-off job, whatever — without touching the Deeds/Rewards machinery meant for the kids.

Point Acquisition: Deeds

| Deed                                                      | Category   | Base Bills                  | Recurring       | Dependency                        | Linked Achievement   |
| --------------------------------------------------------- | ---------- | --------------------------- | --------------- | --------------------------------- | -------------------- |
| Complete assigned chore                                   | Chores     | 2–5 (scale by effort)       | Daily           | —                                 | Duty Fulfilled       |
| Do a chore nobody assigned (self-started)                 | Chores     | +2 bonus on top of base     | —               | —                                 | Reliable Helper      |
| Complete an assigned quest                                | Quests     | 10–30 (scale by difficulty) | —               | Optional: prior quest in chain    | Mission Accomplished |
| Win an active game/challenge                              | Challenges | 5–15                        | —               | Challenge marked Active           | Victor               |
| Teach a skill to someone else                             | Teaching   | 5                           | —               | —                                 | Student of Wisdom    |
| Learn a new skill                                         | Teaching   | 5                           | —               | —                                 | Learner              |
| Exercise session completed                                | Habit      | 2                           | Daily           | —                                 | —                    |
| Homework done before being asked twice                    | Milestone  | 2                           | Daily           | —                                 | Task Complete        |
| 3-day streak on any tracked habit                         | Milestone  | +3 bonus                    | Weekly check    | 3 consecutive entries             | Streak Keeper        |
| 7-day streak on any tracked habit                         | Milestone  | +8 bonus                    | Weekly check    | 7 consecutive                     | Unbroken             |
| 30-day streak on any tracked habit                        | Milestone  | +25 bonus                   | Monthly check   | 30 consecutive                    | Iron Will            |
| Grade or skill level brought back up after focused effort | Milestone  | 10                          | —               | Must log the "before" state first | Rising Talent        |
| Early rising, 5 days straight                             | Habit      | +5 bonus                    | Weekly check    | 5 consecutive                     | Streak Keeper        |
| Teeth AM+PM, 2 weeks no gaps                              | Habit      | +10 bonus                   | Bi-weekly check | 14 consecutive, both slots        | Steadfast            |
| Handled frustration without a meltdown                    | Self-Dev   | 3                           | —               | —                                 | Determined           |
| Finished something they were scared to try                | Challenge  | 15                          | —               | —                                 | Fearless             |
| Finished a big project start-to-finish                    | Milestone  | 15                          | —               | —                                 | Mountain Climber     |
| Did the thing they kept avoiding                          | Challenge  | 10                          | —               | —                                 | Adventurer           |
| Retried after failing                                     | Habit      | 5                           | —               | Failed attempt logged first       | Never Back Down      |
| Resolved a conflict without adult intervention            | Self-Dev   | 8                           | —               | —                                 | Pathfinder           |
| Owned a mistake, apologized unprompted                    | Self-Dev   | 5                           | —               | —                                 | Hero                 |
| Habit maintained a full month                             | Habit      | +20 bonus                   | Monthly check   | 30-day unbroken log               | Iron Will            |

**Scaling rule stays:** a streak deed pays its base value every day it happens, _plus_ the bonus fires once when the streak threshold is crossed. Missing a day resets the streak counter, not previously banked Bills.

Player Transactions

| Type          | Description                                           | Mechanic                                                                                                 | Notes                                                                                               |
| ------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Gambling      | Board games, dice, coin-flip stakes between players   | Stake agreed before playing — no upper limit, it's a closed system, Bills just move from loser to winner | Log as one transfer entry, both balances update                                                     |
| Favor / Trade | One player pays another for a favor, item, or service | Price negotiated freely between the two                                                                  | e.g. "I'll do your dish duty for 3 Bills"                                                           |
| NPC Deal      | A non-kid player (parent, etc.) participates directly | Parent stakes Bills in a game, commissions a job, or runs a one-off special deal                         | Anything outside the normal earn/spend loop — give the NPC their own Ledger entries like any player |

Real-World Price Cap = Cost × 15 UAH. Treat it as the ceiling on what they can put toward, not a guarantee the exact item exists at that price.

Point Disposal: Rewards

| Reward                                          | Category         | Cost (Bills)                 | Price Cap (UAH)    | Requirement                                                                              |
| ----------------------------------------------- | ---------------- | ---------------------------- | ------------------ | ---------------------------------------------------------------------------------------- |
| Extra treat (snack, dessert, etc)               | Treats           | 3–8                          | 45–120             | —                                                                                        |
| Choose dinner / takeout order                   | Treats           | 15                           | 225                | —                                                                                        |
| Movie or arcade outing                          | Treats           | 20                           | 300                | —                                                                                        |
| Frisbee                                         | Sports & Outdoor | 8                            | 120                | —                                                                                        |
| Ball (soccer / basketball / volleyball)         | Sports & Outdoor | 20                           | 300                | —                                                                                        |
| Badminton set                                   | Sports & Outdoor | 25                           | 375                | —                                                                                        |
| Swim goggles                                    | Sports & Outdoor | 12                           | 180                | —                                                                                        |
| Swim fins / floaties / snorkel set              | Sports & Outdoor | 30                           | 450                | —                                                                                        |
| Tennis racket                                   | Sports & Outdoor | 40                           | 600                | —                                                                                        |
| Bike accessory or upgrade                       | Sports & Outdoor | 35                           | 525                | —                                                                                        |
| Skateboard / scooter accessory                  | Sports & Outdoor | 35                           | 525                | —                                                                                        |
| Soft/foam sword                                 | Play-Fighting    | 15                           | 225                | —                                                                                        |
| Safety glasses/goggles                          | Play-Fighting    | 10                           | 150                | —                                                                                        |
| Blaster (Nerf-style)                            | Play-Fighting    | 30                           | 450                | —                                                                                        |
| Blaster ammo/darts refill pack                  | Play-Fighting    | 8                            | 120                | —                                                                                        |
| Full blaster loadout (blaster + mags + vest)    | Play-Fighting    | 70                           | 1,050              | —                                                                                        |
| Phone/earbuds accessory (case, cable, etc)      | Devices & Tech   | 20                           | 300                | —                                                                                        |
| Headphones                                      | Devices & Tech   | 100                          | 1,500              | —                                                                                        |
| Video game (physical or digital)                | Devices & Tech   | 80                           | 1,200              | —                                                                                        |
| Device repair (screen, battery, etc)            | Devices & Tech   | Actual quote ÷ 15            | Variable           | Get real quote first, then price it                                                      |
| Device upgrade (RAM, storage, etc)              | Devices & Tech   | Actual quote ÷ 15            | Variable           | Get real quote first, then price it                                                      |
| Smartphone (entry-level)                        | Devices & Tech   | 800                          | 12,000             | Requires a sustained-effort achievement + parent sign-off                                |
| Laptop                                          | Devices & Tech   | 1,800                        | 27,000             | Requires a top-tier achievement + parent sign-off; realistically a multi-month/year save |
| In-game title / cosmetic perk                   | Promotions       | 10–30                        | — (not real money) | —                                                                                        |
| Rent Control — pick the group activity          | Control          | 15                           | —                  | —                                                                                        |
| Rent Control — extended (pick a weekend outing) | Control          | 40                           | —                  | Requires an achievement reflecting sustained good behavior                               |
| Request a new Reward                            | Custom           | Proposed price ÷ 15, rounded | Set per item       | Player proposes it, parent prices it and adds it to the table as permanent or one-off    |

**Why the custom-request path matters:** there's no cash-out anymore. If a kid wants something not on the list — or wants an actual money transaction instead of a physical item — they bring it to you, you price it using the same rate, and either add it as a standing Reward or handle it as a one-off negotiated deal. Keeps everything running through one consistent rate instead of quietly reintroducing an ATM.

## 5. 🏆 Achievements table

Generic on purpose — each one should be able to fire off multiple different Deeds, not just one specific flavor of chore.

| Achievement          | Requirement                                                        | Bonus Bills |
| -------------------- | ------------------------------------------------------------------ | ----------- |
| First Steps          | Completed the very first deed of a brand-new habit or task type    | 2           |
| Task Complete        | Finished any single assigned deed                                  | 2           |
| Duty Fulfilled       | Completed a full day's worth of assigned chores                    | 3           |
| Another Brick        | Repeated the same deed 5 times total                               | 3           |
| Work Well Done       | Delivered noticeably high-quality effort on a deed                 | 3           |
| Mission Accomplished | Completed a multi-step quest end-to-end                            | 15          |
| Reliable Helper      | Helped without being asked, 3 times                                | 5           |
| Finisher             | Completed something started weeks/months ago and no longer avoided | 10          |
| Apprentice           | Logged first deed in a brand-new category                          | 2           |
| Learner              | Learned a new skill                                                | 5           |
| Student of Wisdom    | Taught a skill to someone else                                     | 5           |
| Growing Mind         | Voluntarily studied or read beyond what was required               | 5           |
| Sharpened Skill      | Practiced a skill deliberately, 5 sessions                         | 5           |
| Rising Talent        | Noticeable improvement in a skill or grade, confirmed by a parent  | 8           |
| Master in Training   | 20 total logged deeds in a single category                         | 10          |
| Lifelong Learner     | Learned or taught a skill every month for 3 months                 | 15          |
| Day One              | Started a new streak-based habit                                   | 1           |
| Streak Keeper        | 3-day streak, any habit                                            | 3           |
| Unbroken             | 7-day streak, any habit                                            | 8           |
| Steadfast            | 14-day streak, any habit                                           | 12          |
| Determined           | Restarted a streak after breaking it and kept going                | 5           |
| Iron Will            | 30-day streak, any habit                                           | 25          |
| Habit Guardian       | Maintained 2 habits at once for a full week                        | 10          |
| Living Routine       | Habit maintained a full 90 days                                    | 40          |
| Brave Attempt        | Tried something new that felt intimidating                         | 5           |
| Challenger           | Took on a challenge someone else set                               | 5           |
| Mountain Climber     | Finished a big project start-to-finish                             | 15          |
| Never Back Down      | Retried after failing at something                                 | 5           |
| Trial Conqueror      | Won an active challenge/competition                                | 8           |
| Fearless             | Faced a real fear head-on                                          | 15          |
| Victor               | Won a competitive event against another player                     | 5           |
| Legend               | Accumulated 25 total achievements                                  | 40          |
| Beginning            | Logged the very first deed ever                                    | 1           |
| Explorer             | Tried a deed from every category at least once                     | 8           |
| Pathfinder           | Resolved a conflict without adult help                             | 8           |
| Adventurer           | Did the thing they'd been avoiding                                 | 10          |
| Hero                 | Owned a mistake and apologized unprompted                          | 5           |
| Champion             | Handled a frustrating situation calmly                             | 3           |
| Master               | Reached the top tier of any single skill or habit track            | 25          |
| Living Legend        | 100 total logged deeds across all categories                       | 60          |

## 6. Progression & dependency rules

1. **Streak deeds pay twice:** daily base value + one-time bonus on threshold. A broken streak resets the counter, not previously banked Bills.
2. **Quest chains:** a Deed can name a Prerequisite Deed. The dependent quest stays hidden/inactive until the prerequisite has a Ledger entry.
3. **Achievement-gated Rewards:** some Rewards (extended Control, big devices) require a specific Achievement to already be unlocked before they're purchasable — filter the Rewards view by `Requirement is empty OR is in Player's Achievements`.
4. **No cash-out gate anymore.** New spending targets get added through the Custom Request path — this is the thing now doing the job the cash-out threshold used to do (forcing a deliberate choice instead of draining Bills reflexively).
5. **Leaderboard uses Lifetime Earned, not Balance** — spending Bills never costs a kid their standing.
6. **Per-kid vs. shared Deeds:** most Deeds have Assigned To blank (anyone can log it). Use it only for deliberately personal tracks.
7. **Player Transactions run parallel to Deeds/Rewards**, not through them — they still hit the Ledger (as Transfer entries) so balances stay accurate, but they don't need a Deed or Reward row to exist.

### Importing into Notion

Paste each table directly into a Notion page — it auto-converts into a native table you can then "Turn into database." Set up relation fields (Linked Achievement, Prerequisite Deed, Requirement, Player) manually after import, since markdown paste won't carry relations over.
