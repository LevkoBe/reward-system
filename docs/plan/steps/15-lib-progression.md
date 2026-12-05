# Step 15 — Progression

**Repo:** `c7one-dev` · **Stage:** v2 · **Depends on:** nothing · **Lab id:** `progression`

## Goal

Pure functions that every tracker app needs: time periods, sums per period, streaks with a freeze rule, levels on a scale, milestone rules as data, and recurrence. The reward system uses them for modes, goals, streak bonuses and automatic achievements.

## Read first

- `reward-system/docs/plan/02-library.md` §9 and §13 (recurrence).
- `reward-system/docs/plan/01-system.md` §6–§8, as the owner edited them: the Fibonacci levels and the freeze rule.

## Decisions already made

- **Where:** `capabilities/progression/`, with no dependency and no React. Its subpath is `/progression`, and the root may re-export it.
- **Input** is plain events: `{ at: string | Date; amount: number; key: string; tags?: readonly string[] }`. The app maps its rows to events; this capability never imports `data`.
- **Periods:** `"day" | "week" | "month" | "all"`. Weeks start on the locale's first day (`Intl.Locale` `weekInfo` where supported, Monday otherwise), and an option overrides it.
- **Streaks:** a day counts when its events sum above zero. `maxMissedDays(currentLength)` says how many consecutive empty days may pass without breaking the streak. The allowance refills after one counted day.
  - The owner's rule is `(length) => String(length).length`, so a 34-day streak may skip 2 days in a row.
  - Missed days don't add to the length.
- **Level scales:** `"fibonacci"` (1, 2, 3, 5, 8, 13…), `"linear"` (step n) and `"doubling"`, a declared kind with a table of generators.
- **Milestone rules:** data with a `type` mapped through one table:
  - `count` (events matching a key or tag reach the levels);
  - `streak` (the best streak reaches the levels);
  - `distinct` (the number of distinct keys or tags reaches the levels);
  - `coversAll` (every listed key or tag appears);
  - `total` (the sum of amounts reaches the levels);
  - `manual` (never reached by rules).
- **Recurrence:** `{ every: "day" | "week" | "month"; on?: readonly number[]; from: string }`. `occurrences(recurrence, window)` lists the due dates.

## Contract (seam: show the owner first)

```ts
periodWindow(period, now, options?): { start: Date; end: Date }
sumInPeriod(events, window): number
countInPeriod(events, window): number
streak(events, { maxMissedDays, now }): { current: number; best: number; frozenDays: number }
levelOf(count, scale): { level: number; nextAt: number | null; progress: number }
milestones(events, rules): MilestoneLevelByRule        // the level reached per rule
occurrences(recurrence, window): Date[]
```

## Tests (unit)

- Week windows start on the configured day, and month windows handle month ends.
- **Streaks:**
  - a gap within the allowance keeps the streak;
  - a gap one day past it breaks the streak;
  - the allowance grows at 10 days;
  - negative days don't count.
- **Levels:** `levelOf` hits each Fibonacci boundary exactly, and `progress` is 0 at a boundary and approaches 1 before the next.
- **Milestones:** each rule type reaches each level exactly at its threshold, and `manual` never does.
- **Recurrence:** daily and weekly occurrences across a DST change, and monthly occurrences on the 31st in short months (no date).

## Lab page `progression`

A calendar strip where clicking toggles a day's event, showing the current and best streak, the frozen days, the Fibonacci level, and a few milestone rules, live.
