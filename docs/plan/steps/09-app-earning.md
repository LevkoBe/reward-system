# Step 09 — Earning

**Repo:** `reward-system` · **Stage:** v1 · **Depends on:** 02, 03, 04, 05, 08

## Goal

The core earning loop. A player claims Deeds on the tree, the admin approves or questions each unit on the Review tab, approvals enter the ledger, and the tree's numbers follow.

## Read first

- `reward-system/docs/plan/01-system.md` §5, §6 and its answers.
- `reward-system/docs/plan/03-app.md` §3–§5 and §7, with its answers.
- The doors of `src/data`, `src/session` and `src/pages` in the app.

## Decisions already made

- **The admin never approves on the tree.** Approving, questioning and rejecting happen only in the Admin page's **Review** tab (03 Q1). The Earn page is for players.
- **What −1 means.** A step first cancels the member's newest pending claim of the opposite sign on that Deed (it's removed). If there is none, it adds a row with that sign. So with nothing pending, −1 records **negative progress**, for bad habits (03 Q2). Approving a −1 unit writes an `earn` entry of `−bills`.
- **Questioned units.** A questioned unit stays pending until it's approved or rejected (01 Q7). The player answers it with a note.
- **Units: everything on the tree is in Belevons,** so the root shows the total ever earned (01 Q4).
  - `value` is the Σ of approved ledger amounts for the Deed.
  - `pending` is the Σ of pending and questioned signs × `bills`.
  - `goal` is `deed.goal × bills`.
  
  The completion count shows in the node's tooltip (`title`) for now.
- **Mode:** v1 is all-time only. Modes come in step 16.

## Work

1. **`derived/`** (pure, with unit tests):
   - `requestState(requestId, ledger, reviews)`;
   - `pendingClaims(member, claims, ledger, reviews)`;
   - `balance(member, ledger)` and `lifetimeEarned(member, ledger)`;
   - `deedMetrics(deed, member, …)`;
   - `earnEntries(categories, deeds, filter)`, which builds `Entries` from the earn categories (nested by `parentId`) with Deeds as leaves;
   - `visibleDeeds(member, …)`, which hides archived Deeds, Deeds assigned to someone else, Deeds behind an unapproved prerequisite, and one-time Deeds this member already has approved (those go to a "Done" group at the end of the One-time tab).
2. **`commands/`:**
   - `claim(deed, delta)` with the cancel-opposite rule;
   - `justify(claim, note)`;
   - `review(claim, verdict)`. `approved` writes a ledger `earn` entry with `requestId`; `questioned` and `rejected` write a review row.
3. **Earn page:**
   - a balance strip: balance and pending, in the group's currency name;
   - then `SlideTabs` with:
     - **Habits:** `TreeView` tidy, `kind = habit`, `leafAction="step"`, `onStep = claim`;
     - **One-time:** `TreeView` outline, `kind = one-time`, with the Done group;
     - **Inbox:** the member's questioned claims, each with the admin's note and a `RecordEditForm` on the claim's `note`.
4. **Admin page:** `SlideTabs` with a single **Review** tab for now. It holds a `RecordTable` on `claims`:
   - filtered to pending and questioned units of every member;
   - columns: member, Deed, sign, time, note, state;
   - actions: approve, question (with a note), reject.

## Tests

- **Unit, over `derived/` and `commands/`:**
  - +1 then −1 leaves nothing pending, and −1 then +1 also leaves nothing;
  - −1 with nothing pending creates a negative unit, and approving it lowers the balance;
  - a questioned unit still counts as pending, and approving it moves it to the ledger;
  - branch metrics sum in Belevons;
  - a prerequisite hides a Deed until it's approved;
  - an approved one-time Deed moves to Done for that member only.
- **By hand:**
  - as a player, claim three, take one back, and record a negative unit;
  - as the admin, approve one, question one and reject one;
  - as the player, answer the question; as the admin, approve it;
  - check the balance and the tree numbers at every step.

## Out of scope

Spending (step 10), modes and goal coloring (step 16), and the Scheduled and Backlog tabs (step 19).
