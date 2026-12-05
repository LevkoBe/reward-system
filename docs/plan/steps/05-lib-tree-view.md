# Step 05 — Tree view

**Repo:** `c7one-dev` · **Stage:** v1 · **Depends on:** 04 · **Lab id:** `tree-view`

## Goal

A skill-tree view of categorised items. Every node shows its numbers, branches sum their children, nodes are coloured by progress to a goal, and leaves take step input. The same view also lays out as an indented outline, which serves as a list.

## Read first

- `reward-system/docs/plan/02-library.md` §6.
- `reward-system/docs/plan/01-system.md` §6, which the owner edited, and its Q4 answer.
- `src/components/4-lists/entryList/`: `Entries`, `GroupEntry` and the `EntryTree` class.
- `src/capabilities/markdown/`, the reference capability.
- `src/components/3-controls/overlays/Fold/`, for the outline's expand and collapse.

## Decisions already made

- **Where:** `capabilities/graph/`, with its own subpath entry `/graph`. Its engine is `d3-hierarchy`, a regular dependency kept `external` in tsup.
- **Data:** `items` are `Entries<Item>`. A `GroupEntry` is a branch, so this step adds no new walker; it walks through `EntryTree`.
- **Metrics:** `{ value, pending, goal? }`. Branches sum `value`, `pending` and `goal` over their children. In absolute mode, the root therefore shows the total ever earned (01 Q4).
- **Progress stage:** `progress(metrics)` returns a number. `0` is `none`, below `1` is `partial`, exactly `1` is `met`, and above `1` is `exceeded`. Without `progress`, every node is `none`.
- **Style per branch:** how a branch shows its stage is the player's choice: `tint`, `opacity`, `saturation` or `ring`.
  - Right-clicking a **branch** opens a small menu to pick it; leaves use right click for −1.
  - The choice is inherited by sub-branches and persisted under `storageKey` through `useLocalStorageState`.
- **Layout:** `"tidy" | "radial" | "outline"`, a declared kind.
  - `tidy` and `radial` come from `d3-hierarchy`'s `tree()`; radial is a polar transform of it.
  - `outline` is an indented list of `Item` rows with folding groups.
- **Panning and zooming:** `tidy` and `radial` sit on a pan and zoom surface. Dragging pans; Ctrl+wheel and pinch zoom; a "fit" button frames the whole tree. The surface lives in this room until a second room needs it.
- **Mounting:** only `components/0-primitives` creates motion elements, so nodes are Boxes and edges are SVG paths in one SVG layer.

## Contract (seam: show the owner first)

```tsx
interface TreeMetrics { value: number; pending: number; goal?: number }
type ProgressStage = "none" | "partial" | "met" | "exceeded";
type BranchStyle = "tint" | "opacity" | "saturation" | "ring";

<TreeView
  items={entries}
  metrics={(leaf) => ({ value, pending, goal })}
  progress={(metrics) => metrics.goal ? metrics.value / metrics.goal : 0}
  leafAction="step"
  onStep={(leaf, delta) => …}
  onSelect={(node) => …}
  layout="tidy"
  storageKey="earn-tree"
  slots={{ node: MyNode }}
/>
```

- **Slots:** `node`, `edge` and `branchMenu`.
- **The node slot** receives `{ item, metrics, stage, isBranch, stepProps }`. `TreeNode`, the default node, is exported, so a custom node can start from it.
- **The default node** shows the icon and label, the value, and the pending count:
  - pending is signed and hidden at zero (01 §5);
  - the stage shows through the branch's style.

## Behaviour

1. **Leaf clicks.** `leafAction` is a declared kind, `"step" | "select"`, default `"select"`. With `"step"`, leaves spread `useStepInput` (step 04) and report to `onStep`. With `"select"`, a click calls `onSelect`. Branches never step: a click on a branch calls `onSelect`, and its fold chevron (in the outline) toggles it. The Earn tree steps, and the admin's catalog editor selects.
2. **Re-renders.** A metrics change re-renders only the affected nodes and their ancestors' numbers; positions don't change.
3. **Switching layout** animates nodes from their old to their new positions when `--transition-speed` isn't zero.
4. **Outline layout** uses keyboard navigation per the WAI-ARIA tree pattern.
5. **Library texts** (`fit`, the style names, the menu title) are keys in every locale.

## Tests

- **Unit:**
  - branch metrics sum their children;
  - an empty branch has zeros;
  - in the `tidy` and `radial` layouts no two nodes overlap;
  - each stage is computed from `progress` at its boundaries.
- **Browser:**
  - with `leafAction="step"`, a left click on a leaf calls `onStep(leaf, 1)`, and a right click calls `onStep(leaf, -1)` with no context menu;
  - with `leafAction="select"`, a click on a leaf calls `onSelect(leaf)` and never `onStep`, and a click on a branch calls `onSelect(branch)`;
  - right-clicking a branch opens the style menu, and the chosen style shows in the computed style of its nodes and its sub-branches' nodes;
  - the style survives a remount with the same `storageKey`;
  - a pending of zero is not rendered;
  - switching `tidy`→`outline` and `outline`→`tidy` keeps every item visible;
  - in the outline, folding a group hides its children.

## Lab page `tree-view`

The rs2 categories with a few Deeds each, live counters driven by step input, a layout switcher, a progress formula switch (off, or by goal), and a "randomise metrics" button.

## Out of scope

- Real graphs with several parents (later, with `@dagrejs/dagre`).
- Filtering (step 13).
- Badges on nodes (step 14 parts, through `slots.node`).
- Drag to reorder (step 17).
