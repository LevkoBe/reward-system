# Step 19 — App v3

**Repo:** `reward-system` · **Stage:** v3 · **Depends on:** 16, 17, 18

## Goal

v3 from 01 §13: scheduled Deeds on an agenda, the backlog board, and reward requests with an ideas board. The one-time list already shipped in step 09.

## Read first

- `reward-system/docs/plan/01-system.md` §4, §8 (rule 4) and §9.
- `reward-system/docs/plan/03-app.md` §5 (`proposeReward`, `priceIdea`) and §7.
- The `c7one-dev` README entries for `dnd` and `Agenda`.

## Decisions already made

- **Scheduled.** Deeds with `kind = scheduled` get a `recurrence` field (step 18).
  - The Earn page gets a **Scheduled** tab: an `Agenda` of the occurrences from 7 days back to 14 days ahead.
  - An occurrence is `done` when an approved claim exists for that Deed on that date, and `missed` when the date has passed without one.
  - Stepping a row claims the Deed as on the tree.
- **Backlog.** The Earn page gets a **Backlog** tab: a `Board` with the columns *Someday*, *Next* and *Promote*.
  - The column is stored on the Deed as a `boardColumn` field. Add it to the schema with a migration.
  - Dropping a card on *Promote* opens a small form to make the Deed `one-time` or `habit`.
  - Only the admin moves catalog Deeds. Players see the board read-only, with claim buttons on *Next* cards.
- **Ideas.** The Spend page gets an **Ideas** tab: a `NewRecordForm` on `ideas` and a `Board` with the columns *Proposed*, *Priced* and *Declined*.
  - The admin's `priceIdea(idea, cost)` creates the Reward (permanent or one-off) and a review row.
  - The approximate price in money shows from `settings.exchangeRate` and `moneyName`. This is the only place players see the rate (01 Q9).
- **Catalog reordering.** In the admin's Catalog tab, the outline's `slots.node` wraps nodes in `Draggable`, and drops change `categoryId` or the order. Add an `order` field with a migration.

## Tests

- **Unit:** occurrence states around today, promoting a backlog Deed, and pricing an idea creating a reward with the given cost.
- **By hand:** a weekly Deed shows missed after its day passes; drag an idea to *Priced*; drag a backlog card across to the next `SlideTabs` section's column.

## Done when

All of v3 in 01 §13 works, and a v3 tag is cut.
