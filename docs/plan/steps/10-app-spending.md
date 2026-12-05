# Step 10 — Spending

**Repo:** `reward-system` · **Stage:** v1 · **Depends on:** 09

## Goal

The spending loop. A player fills a cart from the reward tree and places an order within their available balance; the admin approves or rejects it, then delivers it, and delivery writes the spend entry.

## Read first

- `reward-system/docs/plan/01-system.md` §5 (steps 4–5) and its Q3 answer.
- `reward-system/docs/plan/03-app.md` §4, §5 and §7 (Spend, Admin).
- The app's `derived/` and `commands/` from step 09.

## Decisions already made

- **Only the approved balance can be spent** (01 Q3): `available = balance − reserved`.
- **An order row is one unit of one reward.**
  - Its states: `cart` (not placed), `placed`, then `approved` or `rejected` (a review row), then `delivered` (a ledger `spend` entry with its `requestId`).
  - `reserved` = the cost of placed units that aren't rejected or delivered.
- **The cart has no negative units.** −1 removes the newest cart unit of that reward, and does nothing when there is none.
- **Withdrawing.** A player may withdraw a placed unit while it's still unreviewed, which removes the row.
- **Gated rewards** show locked, with their requirement, and can't be added. Achievements only arrive in step 16, so in v1 every gate stays locked.
- **Reward requests** (Ideas) are left for step 19, per the v3 stage in 01 §13.

## Work

1. **`derived/`:**
   - `orderState(order, ledger, reviews)`;
   - `reserved(member, …)` and `available(member, …)`;
   - `cartTotal(member, …)`;
   - `rewardMetrics(reward, member, …)`: `value` = delivered Belevons, `pending` = cart and placed Belevons;
   - `spendEntries(categories, rewards)`;
   - `isUnlocked(reward, member, …)`, which is always false for gated rewards until step 16.
2. **`commands/`:**
   - `addToCart(reward, delta)`;
   - `placeOrder()`, which places every cart unit when the total fits within `available` and otherwise reports the shortfall through a toast;
   - `withdraw(order)`;
   - `reviewOrder(order, verdict)`;
   - `deliver(order)`.
3. **Spend page:** the balance strip from step 09, now showing `available`, then `SlideTabs` with:
   - **Catalog:** `TreeView` tidy over spend categories, `leafAction="step"`, `onStep = addToCart`; locked rewards are shown dimmed and ignore steps;
   - **Cart:** units grouped by reward, with the total against `available` and *Place order*;
   - **Orders:** placed and approved units with their state, and withdraw;
   - **Recent:** delivered units, newest first.
4. **Admin page:** add an **Orders** tab, a `RecordTable` on `orders` filtered to placed units, with approve, reject and deliver. Deliver is only enabled once the unit is approved.

## Tests

- **Unit:**
  - placing an order larger than `available` places nothing;
  - placing reserves the cost, rejecting releases it, and delivering turns the reservation into a ledger entry;
  - a withdrawn unit releases its reservation;
  - a gated reward can't enter the cart;
  - two players' carts don't affect each other.
- **By hand:**
  - fill a cart past the balance and see the refusal;
  - place an order within the balance and withdraw one unit;
  - as the admin, approve and deliver the rest;
  - check the balance, the Recent tab and the Log.

## Out of scope

Ideas and pricing (step 19), and unlocking gates (step 16).
