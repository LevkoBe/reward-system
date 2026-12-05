# 02 — Library additions (draft 1)

What c7one gains so the reward-system app stays a description. Each addition is generic: it names no Deed, Bill or Reward. Each one lists:

- **Need:** what in [01-system.md](01-system.md) asks for it.
- **Where:** the tier and room.
- **API:** the component API case and a contract sketch.
- **Engine:** the dependency doing the heavy lifting, never hand-written.
- **Stage:** the release (from 01 §13) that first needs it.

Every addition also gets a lab page `?test=<id>`, behaviour tests, `en`/`uk`/`de` keys for its text, a README entry, and updates to `architecture.md` and `codiagram.md`.

## Overview

| #   | Addition                                          | Where                                                    | Engine                                                     | Stage |
| --- | ------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------- | ----- |
| 1   | Data: schema, tables, sources, hooks              | `capabilities/data`                                      | none (localStorage)                                        | v1    |
| 2   | Google Sheets source and sign-in                  | `capabilities/data`, subpath `/data-sheets`              | Google Identity Services (loaded at runtime) + Sheets REST | v2    |
| 3   | Record views: form and table from a schema        | `capabilities/data`                                      | existing `Form`, `Table`                                   | v1    |
| 4   | Slide tabs                                        | `components/4-lists/navigation/SlideTabs`                | none (CSS scroll snap)                                     | v1    |
| 5   | Step clicks: +1 / −1 input                        | `components/3-controls/actions`                          | none                                                       | v1    |
| 6   | Tree view                                         | `capabilities/graph`                                     | `d3-hierarchy`                                             | v1    |
| 7   | Entry filtering that reconnects descendants       | `components/4-lists/entryList` (`EntryTree`)             | none                                                       | v2    |
| 8   | Progress ring, badge tile, hover card             | `1-elements/feedback`, `2-shapes`, `3-controls/overlays` | `@radix-ui/react-hover-card`                               | v2    |
| 9   | Progression: periods, streaks, levels, milestones | `capabilities/progression`                               | none (pure functions)                                      | v2    |
| 10  | Stone theme and engraved preset                   | `context/collections`                                    | `@fontsource-variable/cinzel`                              | v1    |
| 11  | Pages in the URL                                  | `panels/AppShell`                                        | none (`location.hash`)                                     | v1    |
| 12  | Drag and drop, board                              | `capabilities/dnd`                                       | `@dnd-kit/core`                                            | v3    |
| 13  | Agenda                                            | `components/4-lists`                                     | none                                                       | v3    |
| 14  | Charts and heatmap                                | `capabilities/charts`                                    | `d3-scale`, `d3-shape`                                     | v4    |
| 15  | Drawing pad                                       | `capabilities/drawing`                                   | `perfect-freehand`                                         | v4    |

Already enough as is: `AppShell` with windows as pages (mobile bottom sheet included), `Table` (leaderboard, log), `Avatar`, `Modal`, `Toast`, `Select` (group switcher), `Form`.

---

## 1. Data capability

- **Need:** one source of truth for every record; views are only views (01 §6). Local groups and shared groups (01 §12).
- **Where:** `capabilities/data/`. This reverses the "persistence out of scope" rule, so `AGENTS.md` and `roadmap.md` §3 change in the same step.
- **API:** case 4 (app wiring) for the provider; hooks for reading and writing.

```ts
const schema = defineSchema({
  deeds:  table({ name: field.text(), parentId: field.ref("categories"), kind: field.choice(kinds), bills: field.number() }),
  ledger: table({ memberId: field.ref("members"), amount: field.number(), type: field.choice(entryTypes) }, { appendOnly: true }),
  claims: table({ memberId: field.ref("members"), deedId: field.ref("deeds"), delta: field.number() }, { ownedBy: "memberId" }),
});

<DataProvider schema={schema} source={localSource("reward-system")}>…</DataProvider>

const habits = useRows("deeds", (deed) => deed.kind === "habit");
const claims = useTable("claims");
claims.insert({ memberId, deedId, delta: 1 });
```

- Rows are plain data with an `id`, typed from the schema. No methods on rows.
- `field.*` declares each field's kind. That kind alone decides how it's stored, parsed, edited (#3) and shown.
- `appendOnly` tables only allow insert, which suits the ledger. `ownedBy` marks a table whose rows each belong to one member; the source decides what that means (#2).
- A `Source` is a class: data comes through its constructor, behaviour from its methods (`read`, `write`, `subscribe`, `status`). `localSource` keeps one versioned key per table, building on `utils/persist.ts`. Migrations are per table and replace the reject-and-reset behaviour for app data.
- Writes are optimistic: the view updates at once and the source syncs after.
- **Engine:** none.

## 2. Google Sheets source and sign-in

- **Need:** shared groups, accounts, invites (00 decisions, 01 §12).
- **Where:** `capabilities/data/sheets/`, exported only from a subpath entry `/data-sheets`, so the root never loads it.
- **API:** `sheetsSource({ clientId, groupSheetId })` plus a `SignInButton` (case 2) and `useConnection()` (signed-in user, status, errors).
- **Mapping:**
  - Each table is a tab, with a header row of field names and one row per record.
  - Tables without `ownedBy` live in the group spreadsheet, which only the admin can write.
  - `ownedBy` tables live in each member's personal spreadsheet. The member's app creates it and shares it with the admin, who reads all of them.
- **Invite:** the admin types an email. The app shares the group spreadsheet with that address and produces a link `#/join/<sheetId>`. The member opens it and signs in.
- **Sync:**
  - Reads poll every N seconds and when the window regains focus.
  - Writes go through a queue with retry.
  - Rapid writes are batched into one request; this keeps within the Sheets rate limits.
- **Scopes:** `spreadsheets` + `drive.file`. Testing mode allows up to 100 test users; switching to `drive.file` alone with the Google Picker is the path if the app ever needs verification.
- **Engine:** Google Identity Services, loaded from Google at runtime, and the Sheets REST API through `fetch`. No npm dependency. Tests use a fake transport, the same way the Monaco recipe uses fakes.

## 3. Record views

- **Need:** the admin's catalog editor, member list and exchange rate (01 §9), without one form or table per record kind.
- **Where:** `capabilities/data/views/`.
- **API:** case 3. A schema field maps to a `Form` item and a `Table` column through one table keyed by the field's kind, with a `slots` override.

```tsx
<RecordForm table="deeds" />                // add or edit one row
<RecordTable table="ledger" columns={["memberId", "amount", "type"]} />
```

- `field.ref` renders as a `Select` over the referenced table, labelled by its `name` field.
- **Engine:** the existing `Form` and `Table`.

## 4. Slide tabs

- **Need:** several views on one page (Earn: tree, one-time, scheduled, backlog; Spend: tree, cart, orders, ideas). Each needs the whole page, with easy jumps to the others and the feel of one plane.
- **Where:** `components/4-lists/navigation/SlideTabs/`, next to `Tabs`. It reuses the tab-list header and the entry parts.
- **API:** case 3, the same `items` as `Tabs` (`{ label, icon, content }`), with `value` / `defaultValue` / `onValueChange`.

```tsx
<SlideTabs
  items={[
    { label: t("earn.habits"), icon: "tree", content: <HabitTree /> },
    { label: t("earn.oneTime"), icon: "list", content: <OneTimeList /> },
    { label: t("earn.backlog"), icon: "kanban", content: <BacklogBoard /> },
  ]}
/>
```

- **Behaviour:**
  1. All sections sit side by side on one horizontal plane. The active one is centred and takes most of the width. Neighbours peek at the edges, dimmed; the peek width is a token.
  2. Scrolling sideways (wheel, trackpad, swipe) snaps the nearest section to the centre, and that section becomes active.
  3. Resting the pointer in a peek zone for a short delay (a token) glides to that neighbour. Leaving the zone earlier cancels. A click in the peek zone goes there at once.
  4. The same edge behaviour works while dragging (#12), so a card can travel across sections.
  5. In the header, the selected pill follows the scroll position continuously. Clicking a label glides to its section. Arrow keys move between sections.
  6. Each section scrolls vertically on its own, as a bounded-height Box, and keeps its state while it isn't active. Clicks in a dimmed neighbour only activate it; they never reach its content.
  7. On a phone the peeks are narrower and there is no edge resting; swiping does the job.
  8. Glides respect `--transition-speed`, including 0 for reduced motion.
- **Later option:** a zoomed-out overview (pinch or Ctrl+wheel) that shows every section side by side; clicking one zooms back in.
- **Engine:** none. CSS scroll snap plus `scrollTo`, with an `IntersectionObserver` for the active section.

## 5. Step clicks

- **Need:** left click +1, right click −1, tap +1, double tap −1, with the pending count shown live (01 §5, Q5). The same gesture means approve or question for the admin, so the library only reports the step.
- **Where:** `components/3-controls/actions/`.
- **API:** `onStep(delta)` on whatever is clickable: tree nodes, list rows, `Actionable`. A `useStepInput({ onStep })` hook spreads the handlers.
- **Behaviour:**
  - The context menu is suppressed.
  - Clicks are accumulated for a short window, then reported as one delta. This means one write per burst, and a double tap resolves cleanly to −1.
  - The pending amount is shown at once, before the write.
- **Engine:** none.

## 6. Tree view

- **Need:** the skill-tree view of categories and Deeds with counters, rollups, levels, goal badges, modes, coloring and filters (01 §6).
- **Where:** `capabilities/graph/`, since it carries an engine. The pan and zoom surface lives in the same room until a second room needs it.
- **API:** case 3. Branches are `GroupEntry`s, so it reuses `Entries` and `EntryTree` rather than adding a walker.
  - `items`: the tree as entries.
  - `metrics(leaf)`: returns the leaf's numbers, such as `{ approved, pending, goal }`. Branches sum their children's metrics.
  - `progress(metrics)`: turns metrics into a 0..n progress value, which picks the node's color stage (none, partial, met, exceeded).
  - `onStep(node, delta)`: from #5.
  - `layout`: `"tidy" | "radial" | "outline"`, a declared kind. An outline is an indented list, so the one-time list is the same view.
  - `slots`: `node`, `edge`, `badge`.
  - `styleByBranch`: how each branch shows progress (opacity, saturation, fill, ring). The player picks it, and it's persisted.

```tsx
<TreeView
  items={categoryTree}
  metrics={deedMetrics}
  progress={goalProgress}
  onStep={claim}
  layout="tidy"
/>
```

- **Engine:** `d3-hierarchy` (tidy and radial layout). Nodes render as Boxes on the surface and edges as SVG paths. A real graph (one node under two parents) is a later addition with `@dagrejs/dagre`.

## 7. Entry filtering that reconnects

- **Need:** filtering keeps the tree connected: a kept descendant re-attaches to its nearest kept ancestor (01 §6).
- **Where:** a new `EntryTree.filtered(keep)` method that returns a new `EntryTree`. Every entry-based component gets it.
- **Behaviour:** an empty group is dropped, and a group that only wraps kept items collapses into its parent.

## 8. Progress ring, badge tile, hover card

- **Need:** goal badges on nodes with a progress circle and details on hover; the achievement showcase; dim locked tiles and level notches (01 §6, §7, §11).
- **Where and API:**
  - `ProgressRing` in `1-elements/feedback` (case 2: `value`, `max`, `children` in the middle).
  - `BadgeTile` in `2-shapes` (case 2: `icon`, `label`, `level`, `levels`, `progress`, `locked`). A row of tiles is `Collection` with `renderItem={BadgeTile}`.
  - `HoverCard` in `3-controls/overlays` (case 2: `trigger`, `content`). On touch devices, a long press opens it.
- **Engine:** `@radix-ui/react-hover-card`, from the same family as the existing Radix dependencies.

## 9. Progression capability

- **Need:** relative modes, goals per period, streaks with the freeze rule, Fibonacci levels, threshold bonuses, automatic achievements (01 §6–§8). This is behaviour that every tracker app repeats.
- **Where:** `capabilities/progression/`. Pure functions over plain events `{ at, amount, key, tags }`, so it never imports `data`; the app passes rows in.
- **API:**
  - `periodWindow("week", now)` and `sumInPeriod(events, window)` back the absolute and relative modes.
  - `streak(events, { maxMissedDays: (length) => number })` returns the current and best streak and whether it's frozen. The 01 rule is `(length) => String(length).length`.
  - `levelOf(count, scale)`, where scale is a declared kind (`"fibonacci" | "linear" | "doubling"`), returns the level, the next threshold and the progress to it.
  - `milestones(events, rules)` returns newly reached milestones.
    - A rule is data with a `type` that maps through one table: `count`, `streak`, `distinct`, `coversAll`, `total`, `manual`.
    - Achievements and threshold bonuses are both rule lists.
- **Engine:** none. Date arithmetic is small and uses the platform `Intl` and `Date`.

## 10. Stone theme and engraved preset

- **Need:** stone and gold, the Cinzel-style display font, a mono font for numbers, badge tiles that look engraved (01 §11).
- **Where:** the theme `stone` in `context/collections/themes/` covers colors only. Earning green and spending rust map to the existing `success` and `error` tones. The preset `engraved` in `context/collections/presets/` covers the font, double borders and inset shadows, because mixed looks go into presets.
- **Engine:** `@fontsource-variable/cinzel`, like the six fonts already shipped.

## 11. Pages in the URL

- **Need:** pages (01 §9) that survive a reload and can be linked (invites use `#/join/…`). The app should only list its pages.
- **Where:** `panels/AppShell`. The pages are its existing `windows`.
- **API:** a `route` flag on `AppShell` keeps the primary window and `#/<windowId>` in sync, and passes unknown paths to an `onRoute(path)` callback. The app filters its pages by role before passing them.
- **Engine:** none (`hashchange`).

## 12. Drag and drop, board

- **Need:** backlog and ideas boards, moving cards across columns and across strip sections; later, reordering the catalog tree (01 §4, §9).
- **Where:** `capabilities/dnd/`, the roadmap's next capability, with `Board` as its first composition. The tree view (#6) can't import it, so in the catalog editor the app wraps tree nodes in a draggable through `slots.node`. That's one slot, written once.
- **API:** `Board` is case 3: `items` with a `column` field, `columns`, `onMove(item, toColumn, index)`.
- **Engine:** `@dnd-kit/core`, which is pointer-based. That settles the roadmap's open question about pointer events versus native drag.

## 13. Agenda

- **Need:** scheduled Deeds by date, with missed ones marked (01 §4).
- **Where:** `components/4-lists/Agenda/`.
- **API:** case 3, items with a `date`, grouped under day headings. It's built on `Entries` headings, so there's no new walker. Recurrence (`every: "day" | "week" | "month"`, `on`) expands in progression (#9).
- **Engine:** none. A month calendar grid can come later if the agenda isn't enough.

## 14. Charts and heatmap

- **Need:** earnings over time, totals by category, a streak heatmap (01 §9 Stats).
- **Where:** `capabilities/charts/`.
- **API:** case 3. `LineChart`, `BarChart` and `Heatmap` take `items` plus `x` and `y` keys. Colors come from theme tokens.
- **Engine:** `d3-scale` and `d3-shape` compute the scales and paths; the library only maps them to SVG, like markdown does with `marked`.

## 15. Drawing pad

- **Need:** draw your own avatar (01 §9 Profile).
- **Where:** `capabilities/drawing/`.
- **API:** `DrawingPad` (case 2: `value` as a PNG data URL, `onChange`, `size`). Brush colors come from the theme. It has an eraser and undo.
- **Engine:** `perfect-freehand` (a few kB) on a 2D canvas. Konva is far more than an avatar needs. Output stays small (128 px) to fit one Sheets cell, which holds at most 50 000 characters.

---

## Order of steps

Each line becomes one or more step briefs in Phase 4.

1. v1: data + record views (#1, #3) → strip tabs (#4) → step clicks (#5) → tree view (#6) → theme (#10) → pages in URL (#11).
2. v2: Sheets source (#2) → reconnecting filter (#7) → ring, tile, hover card (#8) → progression (#9).
3. v3: dnd and board (#12) → agenda (#13).
4. v4: charts (#14) → drawing pad (#15).

## Open questions

Each has my recommendation; answer only where you disagree.

1. **Name of #4.** Is `SlideTabs` right, or do you prefer another name such as `PlaneTabs` or `SlideTabs`?
   - [ ] I prefer `SlideTabs`
2. **Peek width and edge delay.** What should the defaults be?
   - [ ] The section takes 88% of the width, and the edge delay is 400 ms; both are tokens.
3. **Should the tree view be a capability or a component?**
   - [ ] A capability, because it carries `d3-hierarchy` and a pan and zoom surface the root entry shouldn't force on every app.
4. **Should record views (#3) live inside the data capability?**
   - [ ] Yes. They are the reason the app stays descriptive, and they need the schema.
5. **Should progression be a capability or part of the app?**
   - [ ] A capability. Any habit or tracker app reuses streaks, periods, levels and milestones, and keeping them pure keeps them easy to test.
6. **What about Deeds of admins who also play (01 Q6)?**
   - [ ] Keep separate member rows for now: one person can hold an admin row and a player row in the same group. The library doesn't need anything for this.
