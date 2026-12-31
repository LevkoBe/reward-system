# Step 23 — Kingdom v2

**Repo:** `reward-system` (+ one fix in `c7one-dev`) · **Stage:** v4 · **Depends on:** 22

## Goal

Make the Kingdom cheap to replay, fair, and hard to corrupt, and add strategies, buildings, games with seasons, and trophies.

## Decisions already made

- **Model:**
  - **Rules** are a pure function (`derived/kingdom/`).
  - **Orders** are per-player rows (`kingdomOrders`, `ownedBy: memberId`).
  - **Checkpoints** are the map at a dawn (`kingdomCheckpoints`), written only by the admin's app.
  - A browser plays from the latest checkpoint with the orders since then.
  - The checkpoint before the latest one is kept too, with the orders since it, so the last 24 hours can be replayed across a dawn.
- **The library takes a row's owner from its tab's name**, never from the cell, so a player can't write orders for another army.
- **Time:**
  - An order takes effect at the next hour.
  - An order dated before the latest checkpoint counts as written at the checkpoint. The checkpoint lists the orders it already holds, so none is applied twice.
  - The army's priorities (`Priorities`) travel with each plan or hold order and belong to the whole army. `ArmyOrders` in `goals.ts` goes through them one duty at a time.
  - Orders need a connection.
- **Movement:**
  - Every soldier moves at the same time, in rounds.
  - A road of coin *c* gives `2^(rank+1)` steps an hour while the soldier stays on it.
  - Paths are Dijkstra from each mark (step cost = 1 / speed of the square left).
  - A soldier walks around its own soldiers holding marks.
  - Terrain is decoration only.
- **Fights:**
  - Both sides roll.
  - `P(X dies) = min(1, strength(Y) / strength(X))`, where strength = copper value × 2 if the soldier stood still the previous hour.
  - Equal sides both die.
  - Two own soldiers wanting one square: a hashed pick.
- **Buildings** are made from your own soldiers, for good, one per square:
  - A **road** serves every army.
  - A **fort** (structure) belongs to its builder, counts as territory, and takes attacks instead of the soldier on it, at its copper value × 4.
- **Strategies** live in a `plan` order:
  - **Who:** all soldiers, or one coin. A plan for all replaces every plan.
  - **Goal:** nearest marks (default, each soldier its own nearest) / one per mark / marks as path / marks nearest home / marks farthest from home (one soldier per mark, marks taken in order of distance from home). Marks as path finds paths where every unmarked square costs as much as the whole board, so soldiers keep to the marks.
  - **On contact:** attack / hold the line / go around.
  - **Garrison:** 0 / 1 / 3.
- **Games:**
  - The board is always 32 × 32 (`kingdomBoardSide`) with the same landscape as the first Kingdom.
  - **Migration:** when the admin's app starts game 1 and old `campaigns` rows exist, it replays them with the old rules (`LegacyKingdomMap`, `legacyMigration.ts`) to the last dawn and writes that as game 1's first checkpoint. Homes, soldiers, standing-still boxes and marks carry over; marks become a plan for all soldiers with the default strategy. Once game 1 exists, `campaigns` is never read again, so the migration files and the `campaigns` table can be deleted.
  - Seasons cycle spring → summer → autumn → winter, each with its own terrain tokens.
  - 75% territory wins: the game freezes, and the admin's app writes a trophy (final owners) and the next game, which starts at the next dawn.
- **The dev-only scenario stepper** on the Kingdom page replaces the Move / Dawn buttons. Its scenarios are the same list the tests use (`derived/kingdom/scenarios.ts`).

## Tests

- The owner's scenario list ends with as many marks held as there are soldiers.
- Strategies, roads, forts, two-sided fights and swaps, a checkpoint round trip equal to a full replay, late orders, order validation, the winner freeze, upkeep (first game, first game from old campaigns, one checkpoint per dawn, trophy + next season).
