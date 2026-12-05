# Step 16 — App v2

**Repo:** `reward-system` · **Stage:** v2 · **Depends on:** 11, 12, 13, 14, 15

## Goal

v2 from 01 §13:
- shared groups with Google sign-in and invites;
- relative modes;
- goals and coloring;
- levels and streaks;
- automatic and granted achievements with badges;
- filters.

## Read first

- `reward-system/docs/plan/01-system.md` §6–§8 and §12, with their answers.
- `reward-system/docs/plan/03-app.md` §4–§6, with their answers.
- `c7one-dev` steps 12–15 (the README files of `data-sheets`, `progression`, and the badge parts).

## Decisions already made

- **Shared groups:**
  - **Creating one.** The admin signs in, picks "New shared group", and `createGroupSpreadsheet` makes the file. The seed loads as in step 08.
  - **Inviting.** The Members tab gets an email field, which runs `inviteMember` and shows the join link.
  - **Joining.** `onUnknownRoute("join/<sheetId>")` adds the group to this device's list and asks for sign-in. The signed-in email picks the member.
  - **The header** shows `SignInButton` and the sync status for shared groups.
- **`settle()`** runs in the admin's app on load and after each sync (03 Q4). It writes, once each:
  - achievement bonuses: one per member, achievement and level, at `bonusPerLevel`;
  - streak bonuses: `deed.bills × level` when a streak crosses a Fibonacci level (03 Q3).
  
  It looks for an existing entry with the same `achievementId`/`level` or streak key, so it is idempotent.
- **Modes.** All time, today, this week and this month. The Earn page's mode switch feeds `deedMetrics`, which uses `sumInPeriod`, and the goal is the Deed's goal for that period. The Leaderboard's period filter switches to `periodWindow`.
- **Coloring.** `progress = value / goal` in Belevons. Each player picks a style per branch through the tree's branch menu, persisted per member and device.
- **Nodes.** The Earn tree's `slots.node` starts from `TreeNode` and adds:
  - the Fibonacci level;
  - one small `BadgeTile` per achievement linked to the Deed, with a `ProgressRing` toward its next level;
  - a `HoverCard` showing the achievement, its level, and how many more to go.
- **Filters.** On Earn and Spend, by kind and by category, through `filter` (step 13).
- **Achievements.**
  - **Showcase.** Profile gets a `Collection` of `BadgeTile`s, with locked tiles dimmed.
  - **Granting.** The Admin page gets an **Achievements** tab, a `RecordTable` of achievements with a grant action for `manual` ones. Granting writes a ledger `bonus` entry carrying `achievementId` and `level`.
- **Gates.** `isUnlocked` now checks `milestones(…)` against `gateAchievementId` / `gateLevel`.

## Tests

- **Unit:**
  - running `settle()` twice writes nothing the second time;
  - a streak that crosses 3 and 5 days pays two bonuses;
  - a frozen gap within the allowance keeps the streak;
  - a gated reward unlocks exactly at the required level;
  - in week mode, only this week's approvals count.
- **By hand, with two Google accounts:**
  - create a shared group, invite the second account, and join from a private window;
  - claim as the player and approve as the admin; see the update arrive within the poll interval;
  - confirm that the player cannot edit the ledger tab in Google Sheets.

## Done when

All of v2 in 01 §13 works across two devices, and a v2 tag is cut.
