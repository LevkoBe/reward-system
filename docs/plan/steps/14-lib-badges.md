# Step 14 — ProgressRing, BadgeTile, HoverCard

**Repo:** `c7one-dev` · **Stage:** v2 · **Depends on:** nothing · **Lab id:** `badges`

## Goal

Parts for showing progress toward goals and achievements: a ring, an engraved badge tile with levels, and a card that shows details on hover. The tree's goal badges, the profile showcase and gated rewards use them.

## Read first

- `reward-system/docs/plan/02-library.md` §8.
- `reward-system/docs/plan/01-system.md` §6, §7 and §11.
- `reward-system/materials/badges-example.png`.
- `src/components/1-elements/feedback/Progress.tsx`, `src/components/2-shapes/Surface/` and `src/components/3-controls/overlays/Modal/`, the case-2 references.

## Decisions already made

- **`ProgressRing`** sits in `1-elements/feedback/` (case 2).
  - Props: `value`, `max`, `children` (the centre), and an optional `tone`.
  - It's an SVG ring whose stroke width and colors come from tokens.
  - When `value` exceeds `max`, it shows a second lap in a brighter tone.
- **`BadgeTile`** sits in `2-shapes/` (case 2).
  - Props: `icon`, `label`, `level`, `levels`, `progress` (0..1, toward the next level), `locked` and `size`.
  - It's a square tile with the icon over the label and level notches along the bottom. A `ProgressRing` around the icon shows `progress`.
  - `locked` dims and desaturates the tile.
  - Its look follows the active shape and preset. With `engraved` (step 06) it reads as stone.
  - A showcase is `Collection` with `renderItem` returning a `BadgeTile`; no grid component is added.
- **`HoverCard`** sits in `3-controls/overlays/` (case 2).
  - Props: `trigger` and `content`, with `content` as a region prop.
  - It opens on hover with a short delay, on keyboard focus, and on a long press on touch devices.
  - **Engine:** `@radix-ui/react-hover-card`, a new regular dependency.

## Tests (browser)

- **Ring:** its stroke length is proportional to `value / max`, and the overflow lap appears above `max`.
- **Tile:** the number of filled notches equals `level`, and `locked` changes the computed filter or opacity.
- **HoverCard:** it opens after the delay on hover, opens on focus, and opens on a touch long press. It closes on leave and on Escape.

## Lab page `badges`

Every one of rs2's achievements as tiles at random levels, a ring with a slider, and a tile wrapped in a `HoverCard` that shows "level 3 of 5, 4 more to go".
