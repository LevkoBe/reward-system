# Step 22 — App v4

**Repo:** `reward-system` · **Stage:** v4 · **Depends on:** 19, 20, 21

## Goal

v4 from 01 §13: the Stats page, transfers, loans and challenges between members, avatar drawing, and a richer profile.

## Read first

- `reward-system/docs/plan/01-system.md` §9 and §10.
- `reward-system/docs/plan/03-app.md` §3 (`offers`), §5 (`offer`, `accept`, `settle`) and §7.
- The `c7one-dev` README entries for `charts` and `drawing`.

## Decisions already made

- **Offers** (01 §10):
  - **Rows.** An offer row is written by its sender (`ownedBy: fromId`). `kind` is one of `gift`, `trade`, `loan` and `bet`.
  - **Acceptance.** The receiver accepts by writing an `acceptances` row in their own tab: `{ offerId, at }`. Add that `ownedBy` table with a migration, since a player can't write another member's tab.
  - **Settling.** `settle()` (admin's app) writes two `transfer` entries for each accepted offer: −amount for the sender and +amount for the receiver, each with `counterpartId`. Transfers never count toward lifetime earned.
  - **Loans** carry `dueAt`. Repaying is a new offer in the other direction with `note: repays <offerId>`. An overdue loan shows on the borrower's profile.
  - **Bets** have both members stake. Each writes an offer to the other, and both are accepted. The winner is named by the admin through a `reviews` row on the pair, and `settle()` pays the stake to the winner. Winning feeds the `Victor` and `Trial Conqueror` rules.
  - **NPCs** take part like any member.
- **Group page.** Clicking a member opens a `Modal` with `NewRecordForm`s for gift or trade, loan, and bet. A pending-offers list sits on the Group page with accept and decline.
- **Stats page:**
  - `LineChart` of earnings per day over the chosen period;
  - `BarChart` of Belevons by top-level category;
  - `Heatmap` of approved claims per day;
  - a list of current streaks.
  
  These are for the current member; admins pick the member.
- **Profile:**
  - `DrawingPad` beside the upload; either one sets `profiles.avatar`;
  - the badge showcase from step 16;
  - a short stats strip: best streak, number of achievements, and lifetime earned.

## Tests

- **Unit:**
  - an accepted gift settles once into two transfer entries;
  - a declined offer settles nothing;
  - a bet pays only after the admin names a winner;
  - an overdue loan is detected at its `dueAt`;
  - transfers leave lifetime earned unchanged.
- **By hand:** across two devices, gift, lend and repay, and bet and settle; draw an avatar and see it on Group.

## Done when

All of v4 in 01 §13 works, and a v4 tag is cut. Then publish the lib and switch the app from `file:` to the published package (00, Decisions).
