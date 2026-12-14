# Reward System: how to use it

For everyone in the group: the admin who runs it, and the players who earn and spend.

## The idea in one minute

- Players do **Deeds** (habits, chores, quests) and **claim** them in the app.
- Someone pays for each claim. For the group's deeds it's the **bank**, through the admin. For a deed a player made and pays for, it's that player.
- Players spend **coins** on **Rewards**. A group reward is delivered by the admin, and a player's reward by its author.
- Keeping a habit going builds a **streak**. Streaks and milestones unlock **Achievements**, which pay bonuses and can unlock special rewards.
- Members can also **gift, trade, lend and bet** coins, and every coin earned becomes a soldier in the **Kingdom** game.

Every movement of coins is a line in the **Log** (the ledger). Your balance is the sum of your lines.

## Coins

There are five coins: **copper, bronze, silver, gold** and **unique**. Each one is worth 3 of the one below it, so 1 silver = 3 bronze = 9 copper. Prices and balances are shown as coins, not as one number.

**Exchange** (on the balance strip) turns coins of one kind into another. The dialog shows what you'll get. Every exchange costs one coin of what you get. The new coins arrive once the admin's app settles the exchange. Until then the coins you give are reserved, and the dialog lists the exchange so you can cancel it.

## Who's who

| Role | Can do |
| --- | --- |
| **Admin** | Approves claims and orders for the group's deeds and rewards, approves what players publish, edits the catalog, grants achievements, manages members and settings, judges bets |
| **Player** | Claims deeds, orders rewards, makes their own deeds, rewards and achievements, pays for their own deeds, trades with others, plays the Kingdom |
| **NPC** | A member who doesn't earn from deeds but can trade: for example a parent who lends, bets or pays for a job |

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
| Catalog language | The language of the starting deeds, rewards and achievements (English or Ukrainian). You can edit them all later. |
| Admin name | Your name in the group |
| Admin PIN | Asked when someone switches to the admin profile on a shared device. Leave it empty for no PIN. |
| Players | One name per line |

**Create group** fills the catalog with a ready-made set of categories, deeds, rewards and achievements.

### Invite members (shared groups)

1. **Inbox → ⋮ → Members.** Add a member if they aren't listed yet.
2. Choose **Invite** on their row and enter their Google email.
3. Send them the **join link** that appears.
4. They open the link and sign in with that same Google account. The app finds their member by email.

Their email must also be on the owner's list of Google test users (see `setup.md` §3).

### The group menu

The header's group menu switches between groups on this device, creates a new one, and renames or deletes the current one. Deleting a local group erases its data. Deleting a shared group only removes it from this device; the spreadsheet stays in the admin's Drive.

It also has **Export…** and **Import…** for deeds and rewards:

- **Export** saves a file with **everything I can see** (your deeds, the store and the rewards), **only mine**, or **the whole group, as a backup** (every table). A file never says who pays for a deed.
- **Import** reads an export and adds **everything in the file** or **only what its author made**. A player's imports arrive as their own unpaid deeds and draft rewards. The admin's imports go straight into the store and the catalog. Deeds that don't fit the current format are skipped.
- Categories are matched by name. The admin's import creates missing ones; a player's import puts items in the nearest existing category.

---

## Part 2: Players

The pages are in the top bar: **Earn, Spend, Kingdom, Profile, Group, Leaderboard, Stats, Log, Inbox**.

### Earn

The balance strip at the top shows your **Balance**, what's **Available** to spend, and what's **Pending** approval, with the **Exchange** button. The filter bar picks categories, kinds and, on the Tree, the period.

| Tab | What it's for |
| --- | --- |
| **Backlog** | Ideas for later, sorted by *Important* and *Urgent*. Type a name into a column to add one. |
| **Plan** | What you mean to do: one-time deeds, deeds due today, this week, this month or this year, and repeating deeds by how often they repeat. **Done** claims a deed; you can also hide it or skip it once. |
| **Done** | Finished and hidden deeds. **Show again** brings one back. |
| **Tree** | Your deeds as a tree by category. Click a deed to claim it, right-click to take a claim back. Each node shows its level and what it has earned in the period. |
| **Store** | Deeds the bank pays for and deeds other players pay for themselves. **Common** holds the admin's deeds, and each player has a section with their approved deeds and the deeds they pay for. Click one, then **Add to my deeds** to copy it into your lists. |
| **Sponsored** | Your deeds that are in the store or waiting for the admin. **Remove from store** takes one back. |

Every deed in your lists is your own copy: nobody else sees it, and you can move, edit, hide or delete it. A new player starts with empty lists and fills them from the store. Drag a card to move it between lists. **Random deed** picks one of your bank-paid deeds. Doing it pays the group's random-deed bonus on top. **New deed** makes your own deed (see *Making your own*).

### Spend

| Tab | What it's for |
| --- | --- |
| **Catalog** | Rewards by category. **+** puts one in the cart. A locked reward shows which achievement level it needs. |
| **Cart** | The total against what's available. **Place order** sends it. |
| **Orders** | Placed orders waiting for approval, then approved ones waiting for delivery. You can **Withdraw** an order until it's approved. |
| **Recent** | Delivered rewards. |

Placed orders and waiting exchanges are **reserved**: Available = Balance − reserved coins. You can't order more than is available. If you have the value but in the wrong coins, the cart tells you to exchange some.

### Making your own

Anyone can make deeds, rewards and achievements: **New deed** on Earn, **New reward** on Spend, **New achievement** on Profile. A new item is a private **draft** until you press **Save & publish**.

| You publish | What happens |
| --- | --- |
| **A deed you wrote, with a price and "I pay for it myself" ticked** | It enters your section of the store at once, marked **Paid by a player**. You pay its price to whoever takes it from the store and does it. The admin may also make the bank pay instead. |
| **Any other deed you wrote** | It waits for the admin. Once approved with a price, the bank pays you for it and it enters your section of the store. |
| **A deed you took from the store and changed** | It waits for the admin. Once approved, the bank pays you for your version. The store keeps the original. |
| **A reward** | It goes live for everyone at once. Orders come to your Inbox, and the coins come to you when you **Deliver**. |
| **An achievement** | It waits for the admin's approval. |
| **A change to a group reward** | Your edited copy waits for the admin's approval. Until then you see your version. |

Changing a deed's name, examples, coin or "I pay for it myself" stops its payment until it is approved again; moving it between lists doesn't. A deed you took from the store keeps the payer it had then, even if the store entry changes later. You can't claim pay for your own deed or buy your own reward. **Withdraw** takes a published item back to a draft.

### Inbox

Everything that waits for you:

- **Done, you pay:** someone did a deed they took from your store offer. **Pay** sends them its price, or **Reject**. Pay is greyed out if you don't have the coins.
- **Order for your reward:** **Deliver** once you've given it, which takes the buyer's coins and gives them to you, or **Reject**.

The coins move once the admin's app settles the payment, usually within seconds when the admin is online.

### Kingdom

A 32 × 32 map that you share with the other players. Pick a free square for your **home**, or let chance decide.

- At each **dawn**, every coin you earned the day before becomes a **soldier** of that coin, and every coin taken back is lost.
- Mark targets on the map and **March**, or **Hold** to defend at double strength. Armies move once an hour.
- A fight is a chance roll weighted by the two sides' strength.
- Three soldiers of one coin fuse into one of the next coin.
- If an enemy holds your home, you get no new soldiers until you win it back. If you also lose your whole army, pick a new home and start again.
- **Kingdoms** beside the map ranks everyone by territory.

### Profile

- **Avatar:** draw one on the pad, or upload a picture.
- **Display name, warrior symbol and kingdom color.**
- **Your numbers:** balance, lifetime earned, best streak, and how many achievements you've reached.
- **Jar of completion:** every deed you get paid for drops a coin in it.
- **Achievements:** every badge with its level and the progress to the next one.
- **Overdue loans:** shown at the top if you owe someone past the due date.

### Group

Everyone's cards with their balances. **Click a member** to make them an offer:

| Offer | What happens |
| --- | --- |
| **Gift** | Coins go to them once they accept |
| **Trade** | The same as a gift, for a favor or an item; say what for in the note |
| **Loan** | Coins go to them now with a **due date**. They repay from **Loans to repay**; you accept the repayment. |
| **Bet** | You stake an amount. When they accept, they stake the same amount back to you, and you accept that. The admin then names the winner, and the loser's stake goes to the winner. |

Below the cards:
- **Offers to you:** Accept or Decline.
- **Loans to repay:** Repay.
- **Your open offers:** waiting for an answer.

The coins move once the admin's app settles the offer.

### Leaderboard, Stats, Log

- **Leaderboard:** players ranked by **lifetime earned**, for all time, this month or this week. Spending and transfers don't lower it.
- **Stats:** earnings per day, earnings by category, deeds completed per day, and current and best streaks.
- **Log:** every ledger line, filterable by member and type (earn, spend, bonus, transfer, adjustment, exchange, game).

---

## Part 3: The admin

The admin's pages are **Inbox, Earn, Spend, Group, Leaderboard, Stats, Log, Profile**.

### Earn and Spend

The store and the reward catalog as the players see them, for editing only. Click a bank deed or a group reward to edit it, or use **New deed** and **New reward**. Deeds that players pay for themselves open read-only. A bank deed's **Author** (under **Advanced**) picks its store section: clear it to move the deed to **Common**.

### Inbox

| Entry | What you do |
| --- | --- |
| **Done** | A claim on a deed the bank pays for. **Pay** (the bank pays it) or **Reject**. A random-deed bonus shows as a badge. |
| **Order** | An order for a group reward. **Approve**, then **Deliver** once it's given, or **Reject**. |
| **New or edited deed, reward or achievement** | Something a player published. Set the price and **Approve**, or **Decline**. Approving a deed makes the bank pay that player for it, including claims already waiting. A deed the player wrote also enters the store; an edited copy from the store, marked as such, doesn't. |

Players' own rewards never reach you: their authors deliver them.

### Tools (⋮ on the Inbox)

| Tool | What you do there |
| --- | --- |
| **Achievements and grants** | Automatic achievements are earned by rules. Grant the manual ones to a player, one level at a time. |
| **Catalog** | Earn (the store) and Spend trees. Add and edit categories, deeds and rewards, and drag rows to reorder or move them. Archive what you no longer want offered. |
| **Members** | Add members, set roles, invite by email (shared groups). |
| **Settings** | Group name, currency name, exchange rate and money name (the Spend page shows an approximate real-money value), level scale, admin PIN, and the random-deed bonus. |

### Writing a good deed

| Field | Meaning |
| --- | --- |
| Repeat | **Never** for a one-time deed, or daily, weekly, monthly, yearly |
| Due by | Makes a one-time deed a planned one, shown under its due period |
| Coin | What one completion pays |

Under **Advanced**:

| Field | Meaning |
| --- | --- |
| Examples | What counts as doing it |
| Time estimate | How long it takes, in minutes, hours or days, shown on the card |
| I pay for it myself | Publishing puts the deed in the store at your own cost instead of asking the bank |

### A reward

| Field | Meaning |
| --- | --- |
| Cost and coin | The price |
| Required achievement and level | Locked until the player reaches that achievement level |

### Judging bets

When both players have staked, the bet appears on the **Group** page under **Bets to judge**. Press "*name* won".

### Automatic payouts

The admin's app writes these by itself, so open the app now and then in a shared group:

- **Streak bonuses:** when a habit's best streak reaches 3, 5, 8, 13, 21… days, the player gets coins of the deed's kind, as many as the bonus level.
- **Achievement bonuses:** each new level of an automatic achievement pays its bonus.
- **Transfers:** accepted gifts, trades, loans, repayments and judged bets.
- **Player payments:** what players pay for their own deeds and get for their own rewards.
- **Exchanges:** coins players swap in their wallets.

---

## How the rules work

- **Streaks forgive short gaps.** The number of days you may miss in a row equals the number of digits in your streak: 1 day while it's under 10 days long, 2 days from 10, 3 days from 100. Missed days don't add to the length.
- **Levels** on deeds follow the group's level scale: Fibonacci (1, 2, 3, 5, 8, 13… approvals), doubling, or linear.
- **Lifetime earned** counts only approved deeds and bonuses. Spending, gifts and bets never change it.
- **Victor** counts bets won. **Trial Conqueror** counts Challenges plus bets won.
- **Taking back a claim:** right-click removes your newest pending claim. If none is pending, it asks for an approved one to be taken back.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| "isn't a member of this group" | Sign in with the exact account the admin invited. |
| Header shows **Signed out** or **Sync error** | Sign in again from the header button. Google sessions last about an hour. |
| **Offline** | Changes wait while the app stays open and are sent once you're back online. Don't close the app until the header shows **Synced**. |
| A bonus, transfer, payment or exchange hasn't appeared | The admin's app writes them. Ask the admin to open the app. |
| No "Shared through Google Sheets" option | The app was built without a Google client id; see `setup.md` §4. |
