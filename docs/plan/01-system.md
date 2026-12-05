# 01 — System description (draft 1)

What the Reward System is and does, with no tech. Items marked **Proposed** are my fill-ins where the materials are silent; the open questions at the end decide the rest.

## 1. Purpose

A family economy. Players earn **Bills** by doing **Deeds**, an admin approves them, and players spend Bills on **Rewards**. Achievements, streaks and a leaderboard make progress visible and fun. Big rewards take sustained effort, not a lucky week.

## 2. Vocabulary

| Term         | Meaning                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Bill         | The currency. Matches the printed notes (1 / 5 / 10 / 20 / 50 / 100). One exchange rate per group (rs2: 1 Bill ≈ 15 UAH).       |
| Group        | A family or team: one catalog, one ledger, its members.                                                                         |
| Member       | A person in a group. Role: **admin** or **player**. An **NPC** is a member who never earns from Deeds but can trade (a parent). |
| Deed         | An earnable thing in the catalog, with a base value in Bills.                                                                   |
| Reward       | A spendable thing in the catalog, with a cost.                                                                                  |
| Category     | A branch that groups Deeds or Rewards. Categories nest.                                                                         |
| Kind         | How a Deed behaves: habit, one-time, scheduled, backlog (§4).                                                                   |
| Claim        | A player's pending count on a Deed, waiting for the admin.                                                                      |
| Order        | A player's pending count on a Reward: in cart, then placed, then delivered.                                                     |
| Ledger entry | The only thing that changes a balance. Types: earn, spend, bonus, transfer, adjustment.                                         |
| Achievement  | A badge with levels; unlocking a level can pay a bonus and open gated Rewards.                                                  |
| Transfer     | Bills moving directly between members: gift, trade, bet, loan.                                                                  |

## 3. Roles

| Can                                                         | Player | Admin        | NPC |
| ----------------------------------------------------------- | ------ | ------------ | --- |
| Claim Deeds, place Orders                                   | ✓      | ✓ (for self) | —   |
| Approve or question Claims, deliver Orders                  | —      | ✓            | —   |
| Edit the catalog (Deeds, Rewards, categories, Achievements) | —      | ✓            | —   |
| Grant achievements, make adjustments                        | —      | ✓            | —   |
| Transfer with another member                                | ✓      | ✓            | ✓   |
| Invite members, set roles                                   | —      | ✓            | —   |

## 4. Deeds: two axes

- **Category** says _what area_ (chores, quests, learn, habit, milestone, self-dev, challenge…) and places the Deed in the tree.
- **Kind** says _how it behaves_, and so which view shows it best:

| Kind      | Behaviour                                              | Main view          |
| --------- | ------------------------------------------------------ | ------------------ |
| habit     | Repeats; counts per day; builds streaks                | Tree               |
| one-time  | Done once, then archived                               | List (todo → done) |
| scheduled | Due on dates or a recurrence; missed if not done       | Agenda or calendar |
| backlog   | Ideas not committed yet; promoted to one-time or habit | Board              |

Optional per Deed: a **goal** per period (e.g. 5 per week), a **prerequisite** Deed (quest chain: hidden until the prerequisite has an approved entry), an **assignee** (blank = anyone), linked **Achievements**.

## 5. The core loop

1. **Claim.** On the Earn page the player clicks a Deed: left click +1 pending, right click −1. Pending may go negative (asking to take back an approved count); zero isn't shown. **Proposed:** no submit button; pending is live and visible to the admin.
2. **Review.** The admin sees the same tree with every player's pending. Left click approves one; right click **questions** it (the player adds a note; the admin then approves or rejects).
3. **Ledger.** Each approval writes an earn entry. Counters roll up the tree to the parent categories.
4. **Order.** On the Spend page the player left/right clicks Rewards into a cart, then places the order. **Proposed:** only the approved balance can be spent; pending earnings show but don't count.
5. **Deliver.** The admin provides the goods and marks the order delivered, which writes the spend entry.

## 6. The tree

- Branch nodes are categories, leaf nodes are Deeds (or Rewards on Spend). A tree first; a graph (a Deed under two categories) later if needed.
- Every node shows: **approved**, **pending**, fibonacci **level**, and badge-per-**goal** with unlocking progress circle over each goal and details on hover. Leaves count completions; branches sum Bills. Open questions live in a separate table.
- **Modes:** absolute (all time) or relative (today, this week, this month). Goals and colors follow the mode.
- **Coloring** by progress to goal: none, partial, met, exceeded. Opaqueness, saturation, etc. Player may choose category-per-style to their liking.
- **Filter** by kind, category, member. Grandparents and grandchildren connect if filtering removes nodes in-between.
- Each node can carry **badges**; hovering one shows the targeted Achievement, its level, and the unlock progress line.
- The tree, as well as any other representation, isn't the SSoT, only an interactive view

## 7. Achievements

- **Automatic** ones fire from rules over the ledger: N completions of a Deed, a streak of N days, first Deed in a category, every category tried, N total Deeds, N achievements.
- **Granted** ones are given by the admin (Work Well Done, Hero, Fearless).
- **Levels:** one badge with tiers instead of separate rows. For example, Streak Keeper tiers 3, 7, 14, 30 and 90 days replace rs2's Streak Keeper, Unbroken, Steadfast, Iron Will and Living Routine.
- Unlocking a level may pay **bonus Bills** (a bonus ledger entry) and **opens gated Rewards** (smartphone, laptop, extended Control).

## 8. Economy rules (from rs2)

1. A streak Deed pays its base value each day, plus a one-time bonus when it crosses a threshold (e.g., Fibonacci sequence leveling). A missed day resets the streak, never banked Bills. Each streak has corresponding freeze rules: you can miss up to N consecutive days (resets immediately after 1 completion) as how many digits are in a streak (e.g., 34 days allow to miss 2 days in a row)
2. Quest chains: a dependent Deed stays hidden until its prerequisite is approved.
3. Gated Rewards are orderable only with the required Achievement level.
4. No cash-out. Anything not in the catalog goes through a **reward request**: the player proposes it, the admin prices it at the exchange rate and adds it as permanent or one-off.
5. The leaderboard ranks by **lifetime earned**, never balance, so spending never costs standing.
6. Transfers bypass Deeds and Rewards but still write ledger entries, so balances stay true. Transfers don't count as lifetime earned.

## 9. Pages

| Page        | Who   | What's on it                                                                                                                |
| ----------- | ----- | --------------------------------------------------------------------------------------------------------------------------- |
| Earn        | all   | Deed tree (habits), one-time list, scheduled agenda, backlog board; mode and filters; balance strip (approved, pending)     |
| Spend       | all   | Reward tree, cart, my orders (pending ~ todo), recent (delivered), ideas board (reward requests)                            |
| Profile     | self  | Name, avatar (drawn or uploaded), badge showcase, personal stats                                                            |
| Group       | all   | Member avatars and balances; click a member → transfer, loan, challenge                                                     |
| Leaderboard | all   | By lifetime earned; per period                                                                                              |
| Stats       | all   | Earned over time, by category, streaks, achievements progress                                                               |
| Log         | all   | The ledger, filterable by member, type, period                                                                              |
| Admin       | admin | Review queue (list form of all pending), orders to deliver, catalog editor (tree editing), members and roles, exchange rate |

## 10. Member interactions (Group page)

- **Transfer / trade:** pay another member for a favor or item; both sides see it.
- **Loan:** **Proposed.** An amount plus a due date; repayment is a transfer back. Overdue loans show on the borrower's profile.
- **Challenge / bet:** both stake Bills; the admin (or both members agreeing) names the winner, who takes the stake. Winning can feed Achievements (Victor, Trial Conqueror).
- **NPC deal:** a parent stakes, commissions a job, or runs a one-off deal like any member.

## 11. Look

- Stone and gold: dark warm background, gold engraved accents, cream text; green for earning, rust for spending (from the prototype).
- Display font in the Cinzel style for headings and badges; mono for numbers.
- Badge tiles: square stone tiles with an engraved icon and label (from `badges-example.png`); locked tiles are dim, levels shown as notches.
- Works on a phone: tree, lists and cart are usable one-handed.

## 12. Groups and data

- A group lives either **locally** (one device, members switch profile, no sign-in) or **shared** (each member signs in on their own device).
- Shared groups keep their data in the admin's Google Sheets; every member brings nothing but a Google account. So rs3's "limit other groups to local storage" for cost reasons is unnecessary: nobody else's group costs the owner anything.

## 13. Release stages (proposed)

| Stage | Scope                                                                                                                                        |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| v1    | Local group. Earn tree with claims, admin review, Spend with orders and delivery, ledger, balance, leaderboard, en/uk, stone-and-gold theme. |
| v2    | Shared groups (Google sign-in, Sheets), relative modes, goals and coloring, streaks, automatic achievements and badges.                      |
| v3    | One-time list, scheduled agenda, backlog and ideas boards with drag and drop, reward requests.                                               |
| v4    | Stats, transfers, loans, challenges, avatar drawing, profile showcase.                                                                       |

## Open questions

All questions are answered below.

1. **Names.** Keep _Bills_ and _Deeds_, or use _Actions_?
   - [ ] Rename "Bills" to "Belevons"
   - [ ] Keep "Deeds"
2. **Submit step.** Is a claim visible to the admin the moment it's clicked, or after the player submits a batch?
   - [ ] Live, no submit.
3. **Spending pending Bills.** Can a player order with unapproved earnings?
   - [ ] No; approved balance only.
4. **What a node counts.** Leaves count completions and branches sum Bills, or both show Bills?
   - [ ] Essentially, both. Theoretically, it's completions, but since parents sum up children, the root in the absolute mode would show the total amount of bills until spent
5. **Mobile gestures.** What replaces right click on a phone?
   - [ ] Tap -- LMC
   - [ ] Double tab -- RMC (same as on laptop, essentially)
6. **Admin as player.** Can the admin claim Deeds, and who approves them?
   - [ ] For simplicity, admin could be a separate role, no need to mix. Although I think it would be nice to allow same account for both roles, admin and not, yet for now it is alright to require separate login as each role. Honestly, decide yourself.
7. **Questioned claims.** Does a question block other claims on that Deed?
   - [ ] Only that one claim is marked as unjustified, and remains pending until approved
8. **One-time and backlog Deeds.** Same pending/approve flow as habits?
   - [ ] Yes, approval is a uniform, universal mechanism for any earning
9. **Exchange rate.** Shown anywhere to players?
   - [ ] Only on reward requests and the Admin page.
   - [ ] They are approximate, meaning a reward has to be registered and a price set
   - [ ] The approximation is configurable, since the rate may change
10. **Several groups per person?**
    - [ ] Allowed; a group switcher in the header.
