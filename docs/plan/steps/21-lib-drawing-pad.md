# Step 21 — Drawing pad

**Repo:** `c7one-dev` · **Stage:** v4 · **Depends on:** nothing · **Lab id:** `drawing`

## Goal

A small canvas for drawing an avatar or any icon-sized picture: brush, colors, eraser, undo, and a PNG out.

## Read first

- `reward-system/docs/plan/02-library.md` §15.

## Decisions already made

- **Where:** `capabilities/drawing/`, subpath `/drawing`.
- **Engine:** `perfect-freehand`, a few kB, which turns pointer points into stroke outlines. The library fills those outlines on a 2D canvas. No Konva (`AGENTS.md`, the heavy-dependency rule).
- **`DrawingPad`** is case 2:
  - `value` is a PNG data URL and `onChange` is called when a stroke ends;
  - `size` is the output size in pixels, default 128;
  - `palette` defaults to the theme's colors.
- **Tools:** brush and eraser, a size slider (the existing `Slider`), undo, redo and clear. Every label is a library text key.
- **Strokes:** kept in memory as point lists, so undo and redo are exact. The output is re-rendered at `size`. Pressure is used when the pointer reports it.
- **Size limit:** at 128 px, the output must fit in one Google Sheets cell (50 000 characters). Test it.

## Tests (browser)

- A pointer stroke changes the canvas pixels and calls `onChange`.
- Undo restores the previous image, and redo re-applies it.
- The eraser clears pixels.
- A busy drawing at 128 px stays under 50 000 characters.

## Lab page `drawing`

A pad with an `Avatar` preview of its output, and a size switch.
