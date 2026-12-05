# Step 04 — Step input

**Repo:** `c7one-dev` · **Stage:** v1 · **Depends on:** nothing · **Lab id:** `step-input`

## Goal

One interaction for "+1 / −1 on the same target", used by tree nodes, list rows and buttons. The library only reports the step; the app decides what a step means.

## Read first

- `reward-system/docs/plan/02-library.md` §5.
- `reward-system/docs/plan/01-system.md` §5 and its Q5 answer.
- `src/components/3-controls/actions/` and `src/utils/heldKeys.ts`.

## Decisions already made

| Input | Step |
| --- | --- |
| Left click, tap | +1 |
| Right click, double tap | −1 |
| Shift + click | −1 (Shift inverts, as in the ideation hotkeys) |
| Enter or Space | +1 |
| Shift + Enter or Shift + Space | −1 |

- The browser context menu is suppressed on the target.
- **Mouse and keyboard** report at once.
- **Touch** waits for the double-tap window before reporting a single tap, so a double tap is one −1 with no +1 flicker.
- **Batching** of writes is the data source's job (step 12), not this hook's.
- **Where:** `components/3-controls/actions/useStepInput.ts`.

## Contract (seam: show the owner first)

```ts
const stepProps = useStepInput({ onStep: (delta: 1 | -1) => void, disabled?: boolean });
<Actionable {...stepProps}>…</Actionable>
```

`stepProps` holds the pointer, click, contextmenu and keydown handlers plus `aria-keyshortcuts`. The double-tap window is a token, `double-tap-window`, default `300ms`.

## Tests (browser)

- A left click reports +1.
- A right click reports −1, and the `contextmenu` event is `defaultPrevented`.
- A Shift click reports −1.
- Enter reports +1, and Shift+Enter reports −1.
- A touch tap reports +1 only after the window.
- Two touch taps within the window report −1 once and never +1.
- Two touch taps further apart report +1 twice.
- `disabled` reports nothing.

## Lab page `step-input`

A counter that shows the running total and a log of reported steps, on a button, an `Item` row and a large touch target.

## Out of scope

Long-press. It's reserved for `HoverCard` on touch (step 14).
