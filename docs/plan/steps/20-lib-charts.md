# Step 20 — Charts

**Repo:** `c7one-dev` · **Stage:** v4 · **Depends on:** nothing · **Lab id:** `charts`

## Goal

Small, themed charts for stats pages: a line or area chart over time, a bar chart by category, and a calendar heatmap.

## Read first

- `reward-system/docs/plan/02-library.md` §14.
- `src/capabilities/markdown/`, the pattern of an engine plus the library's own mapping and styling.

## Decisions already made

- **Where:** `capabilities/charts/`, subpath `/charts`.
- **Engine:** `d3-scale`, `d3-shape` and `d3-time`, as regular dependencies kept `external`. The library maps their output to SVG; it never draws by hand-made math.
- **Components** (case 3):
  - `LineChart` and `BarChart` take `items`, `x` and `y` (key names), and an optional `series` key;
  - `Heatmap` takes `items` of `{ date, value }` and draws weeks as columns, starting on the locale's week start.
- **Looks:** colors come from theme tokens: the accent for one series, tones for several, and a ramp from base to accent for the heatmap. Axis text uses the muted color. Sizes follow Box rules (`width`, `height`).
- **Hover:** a `HoverCard` (step 14) shows each point's values. Every library text goes through `t()`.

## Tests (browser)

- The number of bars equals the number of categories.
- A line path spans the x domain.
- Heatmap cells equal the days in the range, and the highest value has the strongest ramp color.
- Switching theme changes the computed stroke color.

## Lab page `charts`

Random earnings over 90 days, shown in all three charts, with a theme switch.
