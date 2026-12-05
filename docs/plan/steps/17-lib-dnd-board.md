# Step 17 — Drag and drop, Board

**Repo:** `c7one-dev` · **Stage:** v3 · **Depends on:** 03 · **Lab id:** `board`

## Goal

The roadmap's next capability: drag and drop, with `Board` as its first composition. Cards move between columns and reorder within them, also across `SlideTabs` sections.

## Read first

- `c7one-dev/docs/roadmap.md` §3, "Drag & drop", and its open questions.
- `reward-system/docs/plan/02-library.md` §12.
- `src/components/4-lists/navigation/SlideTabs/` (step 03), for the edge rest during drags.

## Decisions already made

- **Where:** `capabilities/dnd/`, subpath `/dnd`.
- **Engine:** `@dnd-kit/core` and `@dnd-kit/sortable`, as regular dependencies kept `external` in tsup.
- **The roadmap's open questions:**
  - pointer events over native drag: settled, by dnd-kit's pointer sensor;
  - the drop-target registry: dnd-kit's context;
  - crossing a panel boundary: one `DndContext` per `Board`, with columns that may sit in different `SlideTabs` sections. Answer it in `roadmap.md`.
- **Usable parts.** Besides `Board`, the capability exports `Draggable` and `DropZone` (thin, token-styled wrappers). Another capability's view can then be made draggable by the app through a slot. For example, the tree view's `slots.node` reorders the catalog. The capability rule forbids `graph` from importing `dnd`.
- **`Board`** is case 3:
  - `items` carry a `column` field, `columns` is `Entries` of `{ value, label }`, and `onMove(item, toColumn, toIndex)` reports a drop;
  - `renderCard` is required, since cards have no default look;
  - the board doesn't move anything itself: the app's `onMove` writes, and the new rows flow back in.
- **Keyboard:** dnd-kit's keyboard sensor. Every library text, including its announcements, goes through `t()`.

## Tests (browser)

- Dragging a card to another column calls `onMove` with that column and index.
- Reordering within a column reports the new index.
- A keyboard drag (Space, then arrows, then Space) works.
- With columns in two `SlideTabs` sections, dragging to the edge moves to the next section, and the drop lands there.

## Lab page `board`

Three columns, one of them in a second `SlideTabs` section, with cards from a local array.
