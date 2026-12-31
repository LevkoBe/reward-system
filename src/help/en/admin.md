## Starting a group

### Choose where the group lives

On first launch the app shows **Create a group**. Pick **Where the group lives**:

- **On this device:** everything stays in this browser. The whole family uses one phone or computer and switches profiles in the header. Nothing to set up.
- **Shared through Google Sheets:** the data lives in a spreadsheet in your Google Drive, and everyone uses their own device. Sign in with the Google account that will own the spreadsheet. This option appears only if the owner did the setup (see `docs/setup.md`).

### Fill in the form

| Field | Meaning |
| --- | --- |
| Group name | Shown in the header, for example "Family" |
| Catalog language | The language of the starting deeds, rewards and achievements (English or Ukrainian). You can edit them all later. |
| Admin name | Your name in the group |
| Admin PIN | Asked when someone switches to the admin profile on a shared device. Leave it empty for no PIN. |
| Players | Press Enter or comma after each name |
| Starter deeds, Starter rewards | The ready-made packs to start with. Untick the ones you don't want. |

**Create group** fills the catalog with the picked packs, the categories they use, and the achievements.

### Invite members (shared groups)

1. **Inbox → ⋮ → Members.** Add a member if they aren't listed yet.
2. Choose **Invite** on their row and enter their Google email.
3. Send them the **join link** that appears.
4. They open the link and sign in with that same Google account. The app finds their member by email.

Their email must also be on the owner's list of Google test users (see `docs/setup.md` §3).

### The group menu

The header's group menu switches between groups on this device, creates a new one, and renames or deletes the current one. Deleting a local group erases its data. On the admin's device, deleting a shared group deletes its spreadsheet from Google Drive for good, for everyone; on other devices it only removes the group from that device. When a group's spreadsheet is gone, every device removes the group by itself and says so. If the spreadsheet comes back, its join link adds the group again.

### Export and import

The group menu's **Export** and **Import** open a list of checkboxes: deeds and rewards by category, achievements, and progress. Uncheck what you don't want. Unchecking a part hides everything under it, and a dash means that only some of it is checked. **Settings** has the same two buttons for the look. **Ctrl+S** exports and **Ctrl+O** imports both together.

- **Deeds, rewards and achievements:** one with the same name and category as in the file is updated, and the rest are added. Nothing is ever deleted. The admin's import goes straight into the store and the catalog and creates missing categories. A player's import arrives as their own drafts in the nearest existing category, and changes only their own items, never the group's. A deed that doesn't fit the current format is skipped. A file never says who pays for a deed.
- **Progress** is the whole group's: deeds done with their pay, achievements earned, coins and orders, and the kingdom. Anyone can export it, but only the admin can bring it back, and only into the group it came from. Each checked part **replaces** the group's current one, so export first if you may want today's progress again.
- **Look** is this device's theme, shape and other look settings, with the themes and presets you saved.

## Your pages

The admin's pages are **Inbox, Earn, Spend, Group, Stats, Log, Profile**.

### Earn and Spend

The store and the reward catalog as the players see them, for editing only. The store shows every deed there is: **Common** holds yours, and each player's section is that player's own list, unpaid drafts included. Click any deed or reward to edit it, or use **New deed** and **New reward**. Editing a deed in a player's section changes it in their Plan. If you change its coin, the bank pays the new coin from then on, unless the player offers to pay for it themselves; other changes leave the payer and the price as they were. Each such edit shows in the Log. Every deed stands on its own: changing or deleting one never affects a copy that someone took.

Every card has a **⋮** menu. On a category: **Edit category**, **New deed** or **New reward** in it, **Add subcategory**, and **Delete category**. Deleting a category that isn't empty asks first, then deletes its subcategories and your own deeds and rewards in them (**Common** and the group's rewards). What belongs to players stays, together with the categories that hold it. On a deed or reward: **Edit**, **Add step** (deeds), **Assign to player** (that player gets their own copy, with the same payer; a copy of an unpaid deed is unpaid), **Star for a bonus** (on a deed in a player's section: every paid step of that player's deed also pays the star bonus, until you choose **Remove the star**; a gift marks it for you and for the player), and **Delete**. Deleting a player's deed asks first, because it also leaves their list; one they already claimed is only archived. Deleting a reward someone ordered only archives it: it leaves the catalog, and its order stays in the Inbox. Rewards locked by an achievement show and open for you as usual. An empty category shows only under **Common**, until a deed in another section uses it.

The menu opens where you right-click. On **Total** (the top of the tree): **New category** and **New deed**. On **Common** and on a player's section: the same two (a new deed in a player's section goes into that player's list, paid by the bank). **Common** also has **Delete section**, which asks first and then deletes every deed in it; a deed someone already claimed is only archived. Categories stay, since every section shares them.

**Duplicates** appears next to **New deed** when **Common** holds several deeds with the same name, or an old copy of a deed that a player has in their own list. Untick the ones you don't need and delete them together. It only ever removes deeds from **Common**.

**Deleted** appears there too when a deed that a player had claimed was deleted, by them or by you. It lists those deeds by player, with how many times each was done. The completed ones start ticked: untick what should stay deleted, then **Restore**. A restored deed returns to its player's list with all its progress. A deed nobody claimed is deleted for good.

Selecting and copying deeds works as on a player's Plan (see the player help). In the Spend tree you can also cut public rewards and move them to another category; move store deeds by dragging them in the **Catalog**. **Ctrl+V** or **Paste here** on a store category pastes a to-do list as new bank deeds, without a coin yet, creating the categories its headings name.

### Inbox

The app opens on the Inbox, and its tab shows how many entries wait.

| Entry | What you do |
| --- | --- |
| **Day's work** | One player's submitted day: one line per deed the bank pays for, with the net it earned, a line per missed deed, a line with a percentage for a deed whose steps are partly done, such as "Read a book · 67%", and the payout. Every line starts paid. **×** on a line leaves it unpaid, with an optional note saying why, and the payout updates; **↶** pays it after all. **Pay** (the bank pays the payout) or **Reject** the whole day. An unpaid line doesn't count as done, and the player sees it and your note in the Log. A random-deed or star bonus shows as a badge. A day worth zero or less pays nothing. |
| **Order** | An order for a group reward. **Approve**, then **Deliver** once it's given, or **Reject**. |
| **A request to the bank or the group** | Its first line says what the player asks: that the bank pay for a deed they wrote, that it pay for their changed copy of a store deed, or that the group take a reward or achievement. Under the buttons, the row says what **Approve** and **Decline** each do. Set the price before approving (for an achievement, its bonus rate); the deed's time estimate and examples are shown to help. Approving a deed makes the bank pay that player for it, including claims already waiting. When a player changes the name, examples or coin of a deed the bank pays for, it comes back here by itself. |

Players' own rewards never reach you: their authors deliver them.

### Tools (⋮ on the Inbox)

| Tool | What you do there |
| --- | --- |
| **Achievements and grants** | Automatic achievements are earned by rules. Grant the manual ones to a player, one level at a time. **Edit** changes an achievement's name, icon, rule, levels and bonus rate; bonuses already paid stay as they were. *Completions* can count all deeds together, each deed, or **Chosen deeds**, whose completions add up; *Streak* takes each deed or the best of the chosen ones. Every player's deed is separate, so choose the copy of each player who should earn it: an achievement on a **Common** deed doesn't count the copies taken from it. **Delete** removes it for everyone and opens the rewards it locked. |
| **Catalog** | Earn (the store) and Spend trees. Add and edit categories, deeds and rewards, and drag rows to reorder or move them. A category's icon is picked by typing part of its name, such as *cart*, and choosing from the matching icons; achievements pick theirs the same way. Archive what you no longer want offered. |
| **Members** | Add members, set roles, invite by email (shared groups). **Restart** starts a player over as new: their deeds, orders, progress and coins go; their name, email, look and invite stay. |
| **Settings** | Group name, currency name, money name (used by price caps), level scale, admin PIN, the random-deed bonus, the starred deed bonus, and the exchange fee in copper (0 makes exchanges free; a waiting exchange keeps the fee it was asked with). |
| **Storage and limits** | Where the group's data lives, how it's kept safe, and how close it is to its limits, the closest first. A shared group shows the size of its spreadsheet, this device's requests to Google in the last minute (60 reads and 60 writes are allowed for one account) and how long one read takes. A group on this device shows how full the browser's storage is: about 5 MB in all. |

### Writing a good deed

| Field | Meaning |
| --- | --- |
| Repeat | **Never** for a one-time deed, or daily, weekly, monthly, yearly, or **Custom** |
| Schedule (cron) | For a **Custom** deed: the days it comes back, as a cron pattern, such as `* * 1,3,5` for Monday, Wednesday and Friday |
| Due by | Makes a one-time deed a planned one, shown under its due period |
| Coin | What one completion pays |

Under **Advanced**:

| Field | Meaning |
| --- | --- |
| Examples | What counts as doing it |
| Time estimate | How long it takes, in minutes, hours or days, shown on the card |

### A reward

| Field | Meaning |
| --- | --- |
| Cost and coin | The price |
| Price cap | The most real money the item may cost, such as 1000 for "a toy up to 1000 ₴". Players see it on the reward and may pick anything up to it. You set it, and you confirm it when you approve a player's reward. |
| Required achievement and level | Locked until the player reaches that achievement level |

### Announcements

**Group → Announcements → New announcement** shows a message to everyone when they next open the app: a featured task, a call to action, a recommendation. You can attach a deed from the store, and players can add it to their own from the message. Anyone may publish without your approval; you can delete any announcement.

### Automatic payouts

The admin's app writes these by itself, so open the app now and then in a shared group:

- **Streak bonuses:** when a habit's best streak reaches 3, 5, 8, 13, 21… of its own periods (days for a daily deed, weeks for a weekly one), the player gets 5% of the deed's price for each period of that streak, rounded to whole coins.
- **Achievement bonuses:** each new level of an automatic achievement pays its **bonus rate** of the level's target, in copper. At 10%, a level at 50 deeds pays 5 copper, and a level at 1000 pays 100 copper (4 gold). A granted level counts its number as the target. A share under half a copper pays nothing but still counts the level.
- **Transfers:** accepted gifts.
- **Player payments:** what players pay for their own deeds and get for their own rewards.
- **Exchanges:** coins players swap in their wallets.
- **Kingdom:** starts the first game, saves the map once a day at dawn so every app replays only one day, awards the trophy when someone wins, and starts the next game.
