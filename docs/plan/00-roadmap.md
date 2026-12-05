# Reward System v3: planning roadmap

## Context

The reward-system app (brothers earn currency by doing things and spend it on rewards, with an admin approving both) is being rebuilt on c7one. The materials are `rs3-notes.md` (vision), `rs2-notes.md` (economy: Deeds, Rewards, Achievements, Ledger, Player Transactions), `bills-system.html` (v2 prototype) and `badges-example.png` (stone and gold look). The owner wants:

- almost all frontend and reusable behaviour in the library (panels, data stores, connections, tree, canvas, looks);
- the app to be almost purely descriptive (pages, data kinds, rules, roles, seed data, texts, theme);
- planning first, in iterations; then one self-contained brief per implementation step, each run in its own session.

This session's job is **the planning roadmap**: what we describe, in what order, where it is written, and what is already decided. Writing the content of each phase is the next iterations.

## Decisions so far

| Topic           | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Library link    | `"@levkobe/c7one-dev": "file:../c7one-dev"`, the same as the sandbox. Run `npm run dev` (tsup watch) in the lib while working. Switch to the published package once the project is done.                                                                                                                                                                                                                                                                                                                                            |
| Data in the lib | New **data capability** `capabilities/data/`. It ships a typed record-store contract (tables of records, subscribe, CRUD, versioning), a localStorage adapter and React hooks. A remote adapter is a subpath entry whose light SDK is its engine dependency. This **reverses** the "persistence out of scope" rule in `AGENTS.md` and `docs/roadmap.md` §3; both docs get updated in that step. Name clash to avoid: "collection" already means token collections and the `Collection` component, so data uses "table" or "record". |
| Remote store    | **Google Sheets through Google sign-in**, behind the adapter contract. Each user signs in with Google, and the browser calls the Sheets API with their token. Sheet sharing is the permission system: a group sheet that only the admin can write and everyone reads (catalog, approved ledger), plus one personal sheet per player that the player writes (pending requests). Supabase stays a possible later adapter; the contract makes it a swap, not a rewrite.                                                                |
| Auth            | Accounts plus group invite. With Sheets, the account is a Google account, and inviting someone means sharing the group sheet with them. Roles per group: admin, player. Local-only groups need no sign-in.                                                                                                                                                                                                                                                                                                                          |
| Locales         | `en` and `uk` from day one, through `createI18n({ en, uk })`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

## Deliverables (all in `reward-system/docs/plan/`)

1. `01-system.md`: what the system is and does, with no tech.
2. `02-library.md`: what c7one gains, placed by tier and room.
3. `03-app.md`: the app as a description: schema, pages, rules, seed data.
4. `steps/NN-<name>.md`: one brief per implementation session.

Each is drafted by me, reviewed by the owner, and revised before the next phase starts.

## Phase 1: system description (`01-system.md`)

Sections to fill. The seeds below come from the materials; the open questions get settled in that iteration.

- **Vocabulary.** Currency name (Bills?), the earning unit (Deed or Action), the spending unit (Reward), Achievement, Ledger entry, Transaction, Group, Player, Admin, NPC.
- **Two axes for earnable things.** The kind (habit, one-time, scheduled, backlog) decides behaviour and view. The category (chores, quests, learn, self-dev, challenge, milestone…) groups them in the tree.
- **Roles and permissions.** Player, admin, NPC (a parent as a player). Who creates catalog items, who approves, who can propose a reward.
- **Core loop.** A left click on an action adds +1 pending, a right click adds −1, and a zero is hidden. The admin's left click approves and right click questions. Approved amounts go to the ledger and roll up to the parent nodes. Spending works the same way: pending purchase, then approved, then delivered.
- **Node counters.** Approved, pending, goal. Badges with a hover card: goal, level, unlock progress.
- **Tree modes.** Absolute (all-time) and relative (day, week). Coloring by how close a node is to its goal. Filter by kind.
- **One view per kind.** Habits as a tree, one-time items as a list, backlog as a board, scheduled items as a calendar or list.
- **Pages.** Earn, Spend (catalog tree, pending, recent, ideas board), Profile (name, avatar drawing), Group (members; actions on a member: loan, challenge), Stats, Logs, Leaderboard (by lifetime earned), and Admin (members, approvals queue, catalog editor).
- **Economy rules from rs2.** Streak base plus a threshold bonus, quest chains, achievement-gated rewards, the custom reward request, transfers that bypass deeds and rewards, and no cash-out.
- **Achievements.** Automatic (rule-based) or granted by the admin, with levels and tiers.
- **Look.** The stone and gold palette from the prototype and badges as a theme, a mobile layout, and badge tiles.
- **Release stages.** What v1 needs and what comes later (rs3 lists the elements by stage).

## Phase 2: library additions (`02-library.md`)

For each item: its case from the component API rules, its tier and room, its contract sketch, its engine dependency (never a hand-written engine), and its lab page. Candidates as of today:

| Need                                             | Existing base                                                | Likely addition                                                                                                              |
| ------------------------------------------------ | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Records, sync, Google sign-in                    | `utils/persist.ts` (`loadVersioned`, `useLocalStorageState`) | `capabilities/data`: contract, local adapter, Sheets adapter with sign-in, hooks                                             |
| Tree or graph of nodes with counters and rollups | `EntryTree` in `4-lists` (list engine only)                  | A tree view: `items` plus `slots`, per-node counters, rollup, modes. Layout comes from a light engine such as `d3-hierarchy` |
| +1 on left click, −1 on right click              | `Actionable`                                                 | A counter interaction on items, plus a right-click menu (none exists)                                                        |
| Badge tile, progress, hover card                 | `Badge`, `Progress`, `Avatar`                                | Achievement tile, hover card or tooltip (the tooltip is in ideation), progress ring                                          |
| Board (backlog, ideas)                           | none                                                         | Drag and drop, the next roadmap capability, plus a board component                                                           |
| Calendar or schedule view                        | none                                                         | Decide in phase 2                                                                                                            |
| Stats and charts                                 | none                                                         | A charts capability with a light engine, chosen in phase 2                                                                   |
| Avatar drawing                                   | none                                                         | A drawing canvas capability. Konva is the ideation candidate; plain 2D canvas is the alternative                             |
| Several views on one page (tree, lists, board)   | `Tabs` (one panel at a time)                                 | Slide tabs: all sections on one horizontal plane. The active section is centred and fills the page while its neighbours peek at the edges; resting on an edge or scrolling moves to the neighbour, so there's no precise per-tab clicking |
| Pages                                            | `AppShell`, `DynamicPanelRoot`, `Navbar`, `Tabs`             | Page or route declarations (hash routing for GitHub Pages), so the app only lists its pages                                  |
| Descriptive app layer                            | `Form`, `Table`, `Collection`                                | Views bound to data tables (`source` plus `items` and `slots`) so the app wires no plumbing                                  |
| Look                                             | `ThemeCollection`                                            | A stone and gold theme or preset                                                                                             |

## Phase 3: app description (`03-app.md`)

The app is declarations only:

- the record schema (Player, Group, Action, Reward, Achievement, LedgerEntry, Transaction);
- page declarations, roles and permissions;
- the economy rules as data (streaks, gates, chains);
- seed data ported from the rs2 tables;
- the `en` and `uk` dictionaries, the theme choice and the Sheets setup.

It also covers scaffolding: Vite, React, TypeScript and Tailwind v4, the GitHub Pages `base`, and the `file:` link.

## Phase 4: step briefs (`steps/`)

Steps are ordered by dependency: lib foundations (data, pages) → lib views (tree, counters, badges) → app v1 (local-only, earn, spend, approve) → Sheets and sign-in → board and dnd → stats → canvas avatar → polish.

Each brief stands alone and holds:

- the goal and why;
- the contract (types written by the owner, per the "seams by hand" rule);
- the files and rooms involved;
- the lab page;
- the behaviour tests;
- the verification commands from `AGENTS.md`: tsc, check:boundaries, test:unit, test:browser, build, lab build.

## Verification of this planning work

- Each phase doc is reviewed by the owner before the next one starts.
- Every library addition in `02-library.md` is checked against the `AGENTS.md` rules: tiers, no capability cross-imports, the four component API cases, no hand-written engines, no heavy dependencies.
- Every step brief can be run in a fresh session without this conversation.

## Status

- Phases 1–3 drafted and reviewed by the owner. Their open-question answers win over the doc bodies.
- Phase 4: 22 step briefs drafted in `steps/` (index: `steps/README.md`), waiting for review.
- Changes made while writing the briefs, against phases 2 and 3:
  - **Pages:** a `Pages` component placed inside `AppShell` (step 07), not a route flag on AppShell's windows. AppShell's windows are floating panels, not pages.
  - **Sheets:** one spreadsheet per group, with a protected tab per member for `ownedBy` tables (step 12), instead of one personal spreadsheet per member.
  - **Tree clicks:** a declared `leafAction: "step" | "select"` on the tree view (step 05), so the admin's catalog editor can select nodes instead of stepping them.
  - **Member names:** `members.name` is the label for member references; `profiles.displayName` overrides it in the UI (step 08).
  - **Release order:** reward requests (Ideas) move to v3 to match 01 §13; the one-time list comes in v1, because the tree's outline layout makes it free.
