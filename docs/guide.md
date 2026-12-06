# Reward System: how to use it

For everyone in the group: the admin who runs it, and the players who earn and spend.

## The idea in one minute

- Players do **Deeds** (habits, chores, quests) and **claim** them in the app.
- The admin **approves** each claim, and the player earns **Bills** in the group's currency (the default name is *Belevons*).
- Players spend Bills on **Rewards** from the catalog. The admin approves the order and **delivers** it.
- Keeping a habit going builds a **streak**. Streaks and milestones unlock **Achievements**, which pay bonuses and can unlock special rewards.
- Members can also **gift, trade, lend and bet** Bills between themselves.

Every movement of Bills is a line in the **Log** (the ledger). Your balance is the sum of your lines.

## Who's who

| Role | Can do |
| --- | --- |
| **Admin** | Edits the catalog, reviews claims and orders, grants achievements, manages members and settings, judges bets |
| **Player** | Claims Deeds, orders Rewards, proposes reward ideas, trades with others |
| **NPC** | A member who doesn't earn from Deeds but can trade: for example a parent who lends, bets or pays for a job |

---

## Part 1: Starting a group (admin)

### Choose where the group lives

On first launch the app shows **Create a group**. Pick **Where the group lives**:

- **On this device:** everything stays in this browser. The whole family uses one phone or computer and switches profiles in the header. Nothing to set up.
- **Shared through Google Sheets:** the data lives in a spreadsheet in your Google Drive, and everyone uses their own device. Sign in with the Google account that will own the spreadsheet. This option appears only if the owner did the setup (see `setup.md`).

### Fill in the form

| Field | Meaning |
| --- | --- |
| Group name | Shown in the header, for example "Family" |
| Catalog language | The language of the starting Deeds, Rewards and Achievements (English or Ukrainian). You can edit them all later. |
| Admin name | Your name in the group |
| Admin PIN | Asked when someone switches to the admin profile on a shared device. Leave it empty for no PIN. |
| Players | One name per line |

**Create group** fills the catalog with a ready-made set of categories, Deeds, Rewards and about 20 Achievements.

### Invite members (shared groups)

1. **Admin → Members.** Add a member if they aren't listed yet.
2. Choose **Invite** on their row and enter their Google email.
3. Send them the **join link** that appears.
4. They open the link and sign in with that same Google account. The app finds their member by email.

Their email must also be on the owner's list of Google test users (see `setup.md` §3).

### Several groups

The header's group menu switches between groups on this device, creates a new one, and renames or deletes the current one. Deleting a local group erases its data. Deleting a shared group only removes it from this device; the spreadsheet stays in the admin's Drive.

---

## Part 2: Players

The pages are in the top bar: **Earn, Spend, Profile, Group, Leaderboard, Stats, Log**.

### Earn

The balance strip at the top shows your **Balance**, what's **Available** to spend, and what's **Pending** approval. The **Period** menu (all time, today, this week, this month) decides what the numbers on the Deeds count.

| Tab | What it's for |
| --- | --- |
| **Tree** | Your Deeds as a tree by category. Press **+** on a Deed to claim it, and **−** to take back a claim that's still pending. Each node shows its level and its goal for the period. Filter by kind or category. |
| **One-time** | Tasks you do once. Done ones move to the bottom. |
| **Scheduled** | Deeds that repeat on set days, from a week back to two weeks ahead. Claim the days you did them; missed days stay marked. |
| **Backlog** | Ideas for later, in *Someday* and *Next* columns. Cards in *Next* can be claimed. |
| **Inbox** | Questions from the admin about a claim. Answer and send. |

Some Deeds only appear after their **prerequisite** is done, and some are assigned to one person only.

### Spend

| Tab | What it's for |
| --- | --- |
| **Catalog** | Rewards by category. **+** puts one in the cart. A locked reward shows which achievement level it needs. |
| **Cart** | The total against what's available. **Place order** sends it to the admin. |
| **Orders** | Placed orders waiting for approval, then approved ones waiting for delivery. You can **Withdraw** an order until it's approved. |
| **Recent** | Delivered rewards. |
| **Ideas** | Propose a reward that isn't in the catalog yet, with a price you think is fair. |

Placed orders are **reserved**: Available = Balance − reserved orders. You can't order more than is available.

### Profile

- **Avatar:** draw one on the pad (brush, eraser, colors, size, undo, redo, clear), or upload a picture. Either one becomes your avatar.
- **Display name:** shown instead of your member name.
- **Your numbers:** balance, lifetime earned, best streak, and how many achievements you've reached.
- **Achievements:** every badge with its level and the progress to the next one.
- **Overdue loans:** shown in red at the top if you owe someone past the due date.

### Group

Everyone's cards with their balances. **Click a member** to make them an offer:

| Offer | What happens |
| --- | --- |
| **Gift** | Bills go to them once they accept |
| **Trade** | The same as a gift, for a favor or an item; say what for in the note |
| **Loan** | Bills go to them now with a **due date**. They repay from **Loans to repay**; you accept the repayment. |
| **Bet** | You stake an amount. When they accept, they stake the same amount back to you, and you accept that. The admin then names the winner, and the loser's stake goes to the winner. |

Below the cards:
- **Offers to you:** Accept or Decline.
- **Loans to repay:** Repay.
- **Your open offers:** waiting for an answer.

The Bills move once the admin's app settles the offer, usually within seconds when the admin is online.

### Leaderboard, Stats, Log

- **Leaderboard:** players ranked by **lifetime earned**, for all time, this month or this week. Spending and transfers don't lower it.
- **Stats:** your earnings per day, earnings by category, a calendar of approved claims, and your current and best streaks.
- **Log:** every ledger line, filterable by member and type (earn, spend, bonus, transfer, adjustment).

---

## Part 3: The admin

The admin's pages are **Admin, Group, Leaderboard, Stats, Log, Profile**. Admin has these tabs:

| Tab | What you do there |
| --- | --- |
| **Review** | Pending claims: **Approve** (Bills are paid), **Question** (ask the player something; it shows in their Inbox) or **Reject**. Questioned claims wait in their own list. |
| **Orders** | Approve or reject placed orders, then **Deliver** the approved ones once the reward is given. Delivering takes the Bills. |
| **Catalog** | Earn and Spend trees. Add and edit categories, Deeds and Rewards, and drag rows to reorder or move them. Archive what you no longer want offered. |
| **Backlog** | Drag Deeds between *Someday* and *Next*. Drop one on *Promote* to turn it into a one-time task or a habit. |
| **Ideas** | Players' reward ideas. Drag one to *Priced* to add it to the catalog with a price, or to *Declined*. |
| **Achievements** | Automatic ones are earned by rules. Grant the manual ones (Hero, Work Well Done, …) to a player, one level at a time. |
| **Members** | Add members, set roles, invite by email (shared groups). |
| **Settings** | Group name, currency name, exchange rate and money name (the Spend page shows an approximate real-money value), level scale, admin PIN. |

### Writing a good Deed

| Field | Meaning |
| --- | --- |
| Kind | **Habit** (repeats, builds streaks), **One-time**, **Scheduled** (repeats on set days, needs a recurrence), **Backlog** (for later) |
| Value | Bills per completion |
| Goal and goal period | For example 3 times a week; shown as a target on the node |
| Prerequisite | Hidden until that other Deed is done once |
| Assignee | Only this member sees it |
| Recurrence | For scheduled Deeds: every day, week or month, on which days, from when |

### A Reward

| Field | Meaning |
| --- | --- |
| Cost | Price in Bills |
| Required achievement and level | Locked until the player reaches that achievement level |
| One-off | A label for one-time rewards (not enforced yet) |

### Judging bets

When both players have staked, the bet appears on the **Group** page under **Bets to judge**. Press "*name* won".

### Automatic payouts

The admin's app writes these by itself, so open the app now and then in a shared group:

- **Streak bonuses:** when a habit's best streak reaches 3, 5, 8, 13, 21… days, the player gets the Deed's value × the bonus level.
- **Achievement bonuses:** each new level of an automatic achievement pays its bonus.
- **Transfers:** accepted gifts, trades, loans, repayments and judged bets.

---

## How the rules work

- **Streaks forgive short gaps.** The number of days you may miss in a row equals the number of digits in your streak: 1 day while it's under 10 days long, 2 days from 10, 3 days from 100. Missed days don't add to the length.
- **Levels** on Deeds follow the group's level scale: Fibonacci (1, 2, 3, 5, 8, 13… approvals), doubling, or linear.
- **Lifetime earned** counts only approved Deeds and bonuses. Spending, gifts and bets never change it.
- **Victor** counts bets won. **Trial Conqueror** counts Challenges plus bets won.
- **Taking back a claim:** **−** removes your newest pending claim. If none is pending, it asks the admin to take back an approved one.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| "isn't a member of this group" | Sign in with the exact account the admin invited. |
| Header shows **Signed out** or **Sync error** | Sign in again from the header button. Google sessions last about an hour. |
| **Offline** | Changes wait while the app stays open and are sent once you're back online. Don't close the app until the header shows **Synced**. |
| A bonus or transfer hasn't appeared | The admin's app writes them. Ask the admin to open the app. |
| No "Shared through Google Sheets" option | The app was built without a Google client id; see `setup.md` §4. |
