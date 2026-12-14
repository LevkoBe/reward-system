# 03 — App description (draft 1)

The reward-system app as declarations: schema, derived values, rules, pages, texts, seed data, setup. Everything visual or reusable comes from c7one (the numbers `#N` point to [02-library.md](02-library.md)); system behaviour is in [01-system.md](01-system.md). Items marked **Proposed** are mine where 01 and 02 leave a gap.

## 1. Setup

- **Stack:** Vite, React 19, TypeScript, Tailwind v4 and motion, the same as `c7one-sandbox`.
- **The library:** `"@levkobe/c7one-dev": "file:../c7one-dev"`. Run `npm run dev` (tsup watch) in the lib during work.
- **CSS:** `index.css` is `@import "@levkobe/c7one-dev/styles"; @import "tailwindcss";`.
- **GitHub Pages:**
  - `vite.config.ts` sets `base: "/reward-system/"` and `server.fs.allow` for `../c7one-dev`.
  - `.github/workflows/deploy.yml` copies the sandbox's workflow: it checks out the lib, builds it, then builds the app. Two fixes when copying:
    - `actions/checkout` only writes inside the workspace, so both repos go into sub-folders, with the app's `file:` path adjusted in CI.
    - The sandbox's lib path (`../c7one`) doesn't match its own `file:../c7one-dev`.
  - Once the lib is published, the workflow drops the lib checkout.
- **Repo:** `reward-system/` becomes its own git repo, a sibling of the lib like the lab and sandbox.

## 2. Files

```
reward-system/src/
  main.tsx              providers: C7OneProvider, DataProvider, ToastProvider
  App.tsx               AppShell with the pages, sign-in and group switcher
  i18n/                 i18n.ts (createI18n), en.ts, uk.ts
  schema.ts             the tables (§3)
  derived/              pure reads over rows: balances, request states, node metrics (§4)
  commands/             the writes: claim, review, order, deliver, settle (§5)
  rules/                achievements, streak bonus, level scale, gates (§6)
  pages/                one file per page, each a short composition (§7)
  seed/                 categories, deeds, rewards, achievements, in en and uk (§9)
```

Each folder gets a door named after it, the same rule as the lib. `pages/` only composes lib views over `derived/` values and `commands/` callbacks: no styling, no layout code beyond `Box`.

## 3. Schema

Requests are **one row per unit**, so a single unit can be questioned, approved or rejected on its own (01 Q7). A burst of three clicks writes three rows in one request (#5 batching).

```ts
const schema = defineSchema({
  settings: table({
    groupName: field.text(),
    currencyName: field.text(),
    exchangeRate: field.number(),
    moneyName: field.text(),
    levelScale: field.choice(levelScales),
    adminPin: field.text().optional(),
  }),
  members: table({
    email: field.text().optional(),
    role: field.choice(["admin", "player", "npc"]),
  }),
  profiles: table(
    {
      memberId: field.ref("members"),
      name: field.text(),
      avatar: field.image().optional(),
    },
    { ownedBy: "memberId" },
  ),
  categories: table({
    name: field.text(),
    parentId: field.ref("categories").optional(),
    side: field.choice(["earn", "spend"]),
    icon: field.icon(),
  }),
  deeds: table({
    name: field.text(),
    categoryId: field.ref("categories"),
    kind: field.choice(deedKinds),
    bills: field.number(),
    goal: field.number().optional(),
    goalPeriod: field.choice(periods).optional(),
    prerequisiteId: field.ref("deeds").optional(),
    assigneeId: field.ref("members").optional(),
    recurrence: field.recurrence().optional(),
    archived: field.boolean(),
  }),
  rewards: table({
    name: field.text(),
    categoryId: field.ref("categories"),
    cost: field.number(),
    gateAchievementId: field.ref("achievements").optional(),
    gateLevel: field.number().optional(),
    oneOff: field.boolean(),
    archived: field.boolean(),
  }),
  achievements: table({
    name: field.text(),
    icon: field.icon(),
    rule: field.json(),
    bonusPerLevel: field.number(),
  }),
  claims: table(
    {
      memberId: field.ref("members"),
      deedId: field.ref("deeds"),
      sign: field.choice([1, -1]),
      at: field.date(),
      note: field.text().optional(),
    },
    { ownedBy: "memberId" },
  ),
  orders: table(
    {
      memberId: field.ref("members"),
      rewardId: field.ref("rewards"),
      placed: field.boolean(),
      at: field.date(),
    },
    { ownedBy: "memberId" },
  ),
  ideas: table(
    {
      memberId: field.ref("members"),
      name: field.text(),
      proposedPrice: field.number().optional(),
      note: field.text().optional(),
    },
    { ownedBy: "memberId" },
  ),
  offers: table(
    {
      fromId: field.ref("members"),
      toId: field.ref("members"),
      amount: field.number(),
      kind: field.choice(offerKinds),
      dueAt: field.date().optional(),
      acceptedAt: field.date().optional(),
    },
    { ownedBy: "fromId" },
  ),
  reviews: table(
    {
      requestId: field.text(),
      verdict: field.choice(["questioned", "rejected", "approved"]),
      note: field.text().optional(),
      at: field.date(),
    },
    { appendOnly: true },
  ),
  ledger: table(
    {
      memberId: field.ref("members"),
      type: field.choice(entryTypes),
      amount: field.number(),
      requestId: field.text().optional(),
      achievementId: field.ref("achievements").optional(),
      level: field.number().optional(),
      counterpartId: field.ref("members").optional(),
      note: field.text().optional(),
      at: field.date(),
    },
    { appendOnly: true },
  ),
});
```

- **Who writes what.** The admin writes every table without `ownedBy`, which is the group sheet. Each member writes only their own rows: profile, claims, orders, ideas and offers. Players never write the ledger, so the Sheets permission model holds with no cross-writes (#2).
- **New field kinds for #1.** `image`, `icon`, `json`, `recurrence` and `date`, added to the field table so each one knows how to store, edit and show itself.
- **Profiles are separate from members.** A player edits their own name and avatar, but can't change their role.
- **Proposed:** `adminPin` guards the switch to the admin profile in a local group. It is friction, not security.

## 4. Derived values

Pure functions in `derived/`. They are the only place that interprets rows, and views only read their results.

| Value                             | Definition                                                                                                                                                      |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Request state                     | `approved` if a ledger entry has its `requestId`; else the latest review's verdict; else `pending`                                                              |
| Pending (member, deed)            | Σ `sign` of that member's claims on the deed that are pending or questioned                                                                                     |
| Balance                           | Σ ledger `amount` for the member                                                                                                                                |
| Reserved                          | Σ cost of the member's placed orders that are not yet delivered or rejected                                                                                     |
| Available                         | balance − reserved. An order can only be placed within it (01 Q3)                                                                                               |
| Lifetime earned                   | Σ ledger `amount` where `type` is `earn` or `bonus`. Transfers never count                                                                                      |
| Node metrics (deed, member, mode) | `{ approved, pending, goal }`: approved counts in the mode's period (#9 `sumInPeriod`), pending, and the goal for that period. Branches sum their children (#6) |
| Level (deed, member)              | `levelOf(lifetime approved count, settings.levelScale)` (#9), shown on the node                                                                                 |
| Streak (deed, member)             | `streak(approved events, { maxMissedDays: (length) => String(length).length })` (#9)                                                                            |
| Achievement levels (member)       | `milestones(ledger events, achievement rules)` (#9)                                                                                                             |
| Visible deeds                     | Hides archived Deeds, Deeds assigned to someone else, and Deeds whose prerequisite has no approved entry                                                        |
| Orderable rewards                 | Hides archived rewards; a gated reward needs its achievement at `gateLevel`                                                                                     |

## 5. Commands

Commands in `commands/` are the only writes, and each is a few lines over the `useTable` actions (#1).

| Command                                     | Who         | Writes                                                                                                                                                               |
| ------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `claim(deed, delta)`                        | player      | +1: one claim row with `sign: 1`. −1: deletes the newest own pending claim, or, if there is none, writes a `sign: -1` row asking to take back an approved count      |
| `justify(claim, note)`                      | player      | Updates its own questioned claim's `note`                                                                                                                            |
| `review(claim, verdict)`                    | admin       | `approved` writes a ledger `earn` entry (`amount` = `deed.bills × sign`, `requestId`). `questioned` and `rejected` write a review row                                |
| `addToCart(reward, delta)` / `placeOrder()` | player      | Order rows; placing sets `placed` on cart rows within the available balance                                                                                          |
| `reviewOrder(order, verdict)`               | admin       | A review row: `approved` or `rejected`                                                                                                                               |
| `deliver(order)`                            | admin       | A ledger `spend` entry (`amount` = −cost, `requestId`)                                                                                                               |
| `proposeReward(idea)`                       | player      | An idea row                                                                                                                                                          |
| `priceIdea(idea, cost)`                     | admin       | A new reward row, plus a review on the idea                                                                                                                          |
| `offer(to, amount, kind)` / `accept(offer)` | member      | Offer rows (v4)                                                                                                                                                      |
| `settle()`                                  | admin's app | Writes derived ledger entries idempotently: achievement bonuses (one per member, achievement and level), streak bonuses, and accepted offers as two transfer entries |

`settle()` runs in the admin's app on load and after each sync. This is how automatic behaviour reaches the ledger without players writing it. **Proposed.**

## 6. Rules as data

```ts
export const levelScale = "fibonacci";                    // 1, 2, 3, 5, 8, 13, 21, 34, 55, 89 approvals
export const streakBonus = (deed, level) => deed.bills * level;   // paid once per level crossed (01 §8)
export const achievements = [
  { name: "Streak Keeper", icon: "link",  rule: { type: "streak", levels: [3, 7, 14, 30, 90] }, bonusPerLevel: 3 },
  { name: "Another Brick", icon: "brick", rule: { type: "count", per: "deed", levels: [5, 13, 34] }, bonusPerLevel: 3 },
  { name: "Explorer",      icon: "binoculars", rule: { type: "coversAll", of: "categories" }, bonusPerLevel: 8 },
  { name: "Hero",          icon: "lion",  rule: { type: "manual" }, bonusPerLevel: 5 },
  …
];
```

- rs2's 40 achievements fold into about 20 tiered ones; the seed (§9) carries the full list. Bonus values come from rs2.
- `manual` achievements are granted by the admin with a ledger `bonus` entry carrying the `achievementId` and `level`.
- **Proposed:** `streakBonus` pays the Deed's base value times the level reached. 01 §8 asks for a threshold bonus but not its size.

## 7. Pages

These are the `windows` of `AppShell` with `route` on (#11). The app filters them by the current member's role.

| Page            | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Earn**        | A balance strip (available, pending; currency name from settings), a mode switch (all time, today, week, month), and for admins a member `Select`. Below that, `SlideTabs` with: **Habits** (`TreeView` tidy over earn categories with `kind = habit`), **One-time** (`TreeView` outline, `kind = one-time`), **Scheduled** (`Agenda`, v3), **Backlog** (`Board`, v3). For a player, `onStep` = `claim`; for an admin, +1 = approve and −1 = question, on the selected member's oldest pending unit |
| **Spend**       | `SlideTabs` with: **Catalog** (`TreeView` over spend categories; `onStep` = `addToCart`; gated rewards show their badge locked), **Cart** (outline list with a total against available, and _Place order_), **Orders** (placed and approved; admin: approve, reject, deliver), **Recent** (delivered), **Ideas** (`RecordForm` on `ideas` plus the list; `Board` in v3)                                                                                                                             |
| **Profile**     | `Avatar` with an upload in v1 and `DrawingPad` in v4, `RecordForm` on own profile, the badge showcase (`Collection` of `BadgeTile`, v2), personal stats (v4)                                                                                                                                                                                                                                                                                                                                        |
| **Group**       | Members as a `Collection` of avatar cards with balances. A click opens a `Modal` with transfer, loan and challenge (v4)                                                                                                                                                                                                                                                                                                                                                                             |
| **Leaderboard** | `Table` by lifetime earned, with a period `Select`                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Stats** (v4)  | `LineChart` of earnings over time, `BarChart` by category, a streak `Heatmap`                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **Log**         | `RecordTable` on `ledger`, newest first, filters by member, type and period                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **Admin**       | `SlideTabs` with: **Review** (`RecordTable` of pending claims with approve, question and reject), **Orders**, **Catalog** (`TreeView` outline plus `RecordForm` for categories, deeds and rewards), **Achievements**, **Members** (invite by email, roles), **Settings** (`RecordForm` on `settings`)                                                                                                                                                                                               |

The header holds the group switcher (`Select` over known groups on this device), the `SignInButton` (shared groups), and the profile switch (local groups).

## 8. Texts

- `i18n/en.ts` and `i18n/uk.ts`, through `createI18n({ en, uk })`. The app's `useI18n` checks every key at compile time.
- Catalog content (Deed names, Reward names) is data, never translated: the admin types it in the group's language.
- The seed comes in both languages (§9), and creating a group picks one.

## 9. Seed data

Ported from rs2, as JSON in `seed/`: `categories.json`, `achievements.json` and `economy.json`, plus one pack file per group of deeds (`seed/deeds/**`) and rewards (`seed/rewards/**`). Every text holds both languages.

| Table        | From rs2                   | Changes                                                                                                                                                                 |
| ------------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Categories   | Deed and Reward categories | Earn side: Chores, Quests, Challenges, Learning, Habits, Milestones, Self-Dev. Spend side: Treats, Sports & Outdoor, Play-Fighting, Devices & Tech, Promotions, Control |
| Deeds        | the Deeds table            | Values in rs2's 1 ≈ 15 UAH scale. The streak rows (3-, 7-, 30-day…) become the streak rule, not Deeds. A range like "2–5" takes its middle. Each Deed gets a kind       |
| Rewards      | the Rewards table          | Ranges take their middle. "Actual quote" rewards become the reward-request path. The smartphone, laptop and extended Control rows get gates                             |
| Achievements | the Achievements table     | Folded into tiered rules (§6); icons from `badges-example.png`, matched to lucide names                                                                                 |
| Settings     | Exchange rate section      | `currencyName: "Belevons"`, `exchangeRate: 15`, `moneyName: "UAH"`, `levelScale: "fibonacci"`                                                                           |

Creating a group loads the packs the admin ticks, with the categories they and the achievements use; the admin edits from there. A new pack file shows up in the form without code changes.

## 10. Providers

```tsx
<C7OneProvider defaultLocale="uk" translators={…} storageKey="reward-system-settings" config={{ theme: "stone", preset: "engraved" }}>
  <DataProvider schema={schema} source={currentGroupSource}>
    <ToastProvider>
      <App />
    </ToastProvider>
  </DataProvider>
</C7OneProvider>
```

`currentGroupSource` is `localSource(groupId)` for a local group, or `sheetsSource({ clientId, groupSheetId })` for a shared one. The group list for this device is kept in localStorage.

## Open questions

Each has my recommendation; answer only where you disagree.

1. **Admin on the Earn tree.** Does +1 approve the selected member's oldest pending unit, and −1 question it?
   - [ ] No, admin does not approve through trees. Only tables on his pages ("SlideTabs with: Review (RecordTable of pending claims with approve, question and reject), Orders, Catalog (TreeView outline plus RecordForm for categories, deeds and rewards), Achievements, Members (invite by email, roles), Settings (RecordForm on settings)")
2. **Taking back an approved count.** Should a player's −1 with nothing pending become a request to take back an approved count, as 01 §5 says?
   - [ ] In a way. But it doesn't really mean "take back". It means "record negative progress". This is very handy for bad habits tracking or other things that may represent backward progression.
3. **Streak bonus size.** Should it be the Deed's base value times the level reached?
   - [ ] Yes, tune later.
4. **Where `settle()` runs.** Only in the admin's app?
   - [ ] Yes. Players never write the ledger, so bonuses and transfers land the next time the admin's app syncs.
5. **Local admin PIN.** Should a local group guard the admin profile with a PIN?
   - [ ] Yes, as friction only.
6. **Default language.** Should it be Ukrainian?
   - [ ] No, let it be English
7. **The app's own repo and deploy.** Should the app get its own GitHub repo and Pages site, deployed the same way as the sandbox?
   - [ ] Yes
