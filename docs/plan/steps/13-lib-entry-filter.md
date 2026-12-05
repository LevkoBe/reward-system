# Step 13 — Reconnecting entry filter

**Repo:** `c7one-dev` · **Stage:** v2 · **Depends on:** nothing · **Lab id:** `entries` (extended), `tree-view`

## Goal

Filtering a tree of entries keeps it connected. When a node in the middle is filtered out, its kept descendants re-attach to their nearest kept ancestor (01 §6). Every entry-based component, from menus to the tree view, gets this for free.

## Read first

- `reward-system/docs/plan/02-library.md` §7 and `01-system.md` §6.
- `src/components/4-lists/entryList/entries.ts` (the `EntryTree` class).

## Decisions already made

- A new method, `EntryTree.filtered(keep: (entry) => boolean): EntryTree`, returns a new tree; the original is untouched.
- **`keep` runs on items and on groups.**
  - When a group is dropped, its kept descendants move up into its parent, in place and in order.
  - A kept group with no kept descendants is dropped too.
  - Headings and dividers that end up with nothing under them before the next heading are dropped.
- `TreeView` (step 05) gains a `filter` prop that calls `filtered`. Its rollup then runs on the filtered tree, so totals match what's shown.

## Tests (unit)

- Dropping a middle group lifts its children into the grandparent, in order.
- Dropping every item of a group drops the group.
- Keeping a group but none of its items drops it.
- A heading followed only by dropped items is removed.
- Lazy groups are resolved only when they're reached.
- Filtering twice equals filtering once with both predicates.
- On `TreeView`, totals follow the filtered tree.

## Lab

Add a filter input to `entries` and a kind filter to `tree-view`.
