# Step 11 — Remaining v1 pages

**Repo:** `reward-system` · **Stage:** v1 · **Depends on:** 10

## Goal

Complete v1: Profile, Group, Leaderboard, Log, and the admin's Catalog, Members and Settings tabs. After this step, a family can run the whole system on one shared device.

## Read first

- `reward-system/docs/plan/01-system.md` §3, §8 (rule 5) and §9.
- `reward-system/docs/plan/03-app.md` §7.
- The app's `derived/`, `commands/` and `session/` doors.

## Decisions already made

- **Leaderboard** ranks by lifetime earned, never balance (01 §8 rule 5). Its period filter (all time, this month, this week) uses a small date-window helper in `derived/`; step 16 replaces it with the progression capability.
- **Catalog editing** uses `TreeView` with `layout="outline"` and `leafAction="select"`. Selecting a node opens a `Modal` with a `RecordEditForm` for that category, Deed or Reward.
- **Archiving, not deleting.** Ledger rows refer to Deeds and Rewards, so the catalog archives them. Categories can only be deleted when they're empty.
- **Avatars** are uploaded images (`field.image`) in v1. Drawing comes in step 22.

## Work

1. **Profile:** `Avatar` and a `RecordEditForm` on the current member's profile (display name and avatar), plus their balance and lifetime earned.
2. **Group:** a `Collection` of members, each an avatar card with name, role, balance and lifetime earned. NPCs are included, and admins are marked.
3. **Leaderboard:** a `Table` with rank, member and lifetime earned, and a period `Select`. Admins and NPCs aren't ranked.
4. **Log:** a `RecordTable` on `ledger`, newest first, with columns time, member, type, amount and note, and filters for member and type.
5. **Admin page.** Add these tabs:
   - **Catalog.** An earn/spend switch, the outline tree with an *Archived* group at the end, and `NewRecordForm`s for categories, Deeds and Rewards. An archive or restore action sits in the edit modal.
   - **Members.** A `RecordTable` on `members` (name, role) and a `NewRecordForm` that creates a member together with their profile row.
   - **Settings.** A `RecordEditForm` on the single `settings` row: group name, currency name, exchange rate, money name and admin PIN.
6. **Group management.** Add rename and delete to the group switcher. Deleting asks for confirmation and removes that group's storage keys.

## Tests

- **Unit:**
  - the leaderboard order uses lifetime earned, so spending doesn't change rank;
  - transfers don't count toward lifetime earned (once they exist);
  - archiving a Deed hides it from Earn but keeps its ledger rows readable in Log;
  - the period filter's boundaries.
- **By hand:**
  - edit a Deed's value and see the tree change;
  - archive a Deed and restore it;
  - add a player;
  - change the currency name and see every balance strip change;
  - set an avatar and see it on Group and in the profile switch;
  - check every page in `en` and `uk`, and on a phone-sized window.

## Done when

All of v1 in 01 §13 works on one device, and a v1 tag is cut.
