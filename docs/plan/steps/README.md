# Step briefs

Each brief is one focused implementation session. To start one in a fresh session:

> Implement `reward-system/docs/plan/steps/NN-<name>.md`.

## Order

| #  | Brief | Repo | Stage | Depends on |
| -- | --- | --- | --- | --- |
| 01 | [Data core](01-lib-data-core.md) | lib | v1 | — |
| 02 | [Record views](02-lib-record-views.md) | lib | v1 | 01 |
| 03 | [SlideTabs](03-lib-slide-tabs.md) | lib | v1 | — |
| 04 | [Step input](04-lib-step-input.md) | lib | v1 | — |
| 05 | [Tree view](05-lib-tree-view.md) | lib | v1 | 04 |
| 06 | [Stone theme, engraved preset](06-lib-stone-theme.md) | lib | v1 | — |
| 07 | [Pages in the URL](07-lib-pages-in-url.md) | lib | v1 | — |
| 08 | [App scaffold](08-app-scaffold.md) | app | v1 | 01, 06, 07 |
| 09 | [Earning](09-app-earning.md) | app | v1 | 02–05, 08 |
| 10 | [Spending](10-app-spending.md) | app | v1 | 09 |
| 11 | [Remaining v1 pages](11-app-v1-pages.md) | app | v1 | 10 |
| 12 | [Google Sheets source](12-lib-sheets-source.md) | lib | v2 | 01 |
| 13 | [Reconnecting entry filter](13-lib-entry-filter.md) | lib | v2 | — |
| 14 | [ProgressRing, BadgeTile, HoverCard](14-lib-badges.md) | lib | v2 | — |
| 15 | [Progression](15-lib-progression.md) | lib | v2 | — |
| 16 | [App v2](16-app-v2.md) | app | v2 | 11–15 |
| 17 | [Drag and drop, Board](17-lib-dnd-board.md) | lib | v3 | 03 |
| 18 | [Agenda](18-lib-agenda.md) | lib | v3 | 15 |
| 19 | [App v3](19-app-v3.md) | app | v3 | 16–18 |
| 20 | [Charts](20-lib-charts.md) | lib | v4 | — |
| 21 | [Drawing pad](21-lib-drawing-pad.md) | lib | v4 | — |
| 22 | [App v4](22-app-v4.md) | app | v4 | 19–21 |
| 23 | [Kingdom v2](23-app-kingdom-v2.md) | app | v4 | 22 |

Library steps with no dependency between them can run in any order or in parallel sessions.

## Rules for every step

- **Source of truth:** the plan docs `00-roadmap.md`, `01-system.md`, `02-library.md` and `03-app.md` are in the folder above. Each ends with open questions answered by the owner. **Where an answer differs from the doc's body, the answer wins.** The brief repeats the answers that matter to it.
- **Library steps** follow `c7one-dev/AGENTS.md` in full: no comments, rooms and doors, the four component API cases, i18n keys in every locale, no hand-written engines, no heavy dependencies.
- **Seams first.** The owner writes `types.ts`, state files and doors by hand. A library step therefore starts by showing its contract (`types.ts` and the door's export list) to the owner and waits for approval before building on it. The brief's contract section is the starting proposal.
- **Library "done" means**, in `c7one-dev`:
  - `npx tsc --noEmit`, `npm run check:boundaries`, `npm run test:unit`, `npm run test:browser` and `npm run build` all pass;
  - the step's lab page exists in `c7one-lab/src/tests/<id>/index.tsx`, is registered in `src/test-registry.ts`, and `npm run build` passes there;
  - for UI, the lab page has been looked at in a few themes;
  - the README, `docs/architecture.md` and `docs/course/codiagram.md` are updated. A course session is only written when the owner asks.
- **App "done" means**, in `reward-system`:
  - `npx tsc --noEmit`, `npm run test` (vitest over `derived/` and `commands/`) and `npm run build` pass;
  - the app runs with `npm run dev` and the step's flows have been clicked through.
- **Run `/simplify`** on the diff before calling a step done.
- **Library gaps found during an app step** are fixed in the library, never worked around in the app. A gap that's bigger than a small fix becomes a new brief.
