# Step 18 — Agenda

**Repo:** `c7one-dev` · **Stage:** v3 · **Depends on:** 15 · **Lab id:** `agenda`

## Goal

A date-grouped list for things that are due: today, the coming days, and missed ones. Also a `recurrence` field kind, so scheduled records can be stored and edited.

## Read first

- `reward-system/docs/plan/02-library.md` §13.
- `src/components/4-lists/entryList/` (headings in `Entries`).
- `src/capabilities/progression/` (`occurrences`) and `src/capabilities/data/` (field kinds, record views).

## Decisions already made

- **`Agenda`** lives in `components/4-lists/Agenda/` (case 3).
  - Its `items` are `{ label, date, icon?, state?: "due" | "done" | "missed" }`. It renders `Entries` with one heading per day: today, tomorrow, then dates in the locale's format. Missed items come first under their own heading.
  - `onStep` on rows (step 04) works as on the tree.
  - It never computes recurrence; the app expands it with `occurrences` and passes dated items.
- **The `recurrence` field kind** is added to `capabilities/data`:
  - stored as JSON;
  - edited by a small form part with every, on and from;
  - shown in a table as "Every Mon, Wed".
  
  The capability rule allows `data` to describe the recurrence shape but not to import `progression`, so both declare the same structural type, and the app passes values between them.

## Tests

- **Unit:** grouping by day in a non-English locale; missed items sort first.
- **Browser:** the row step works; the recurrence form part writes the expected JSON, and the table shows it as text.

## Lab page `agenda`

A week of generated items with some missed, and a `NewRecordForm` with a recurrence field.
