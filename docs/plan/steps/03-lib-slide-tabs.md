# Step 03 — SlideTabs

**Repo:** `c7one-dev` · **Stage:** v1 · **Depends on:** nothing · **Lab id:** `slide-tabs`

## Goal

A tabs component where every section lives on one horizontal plane. The active section is centred and fills most of the width while its neighbours peek at the edges. Moving between sections takes no precise clicking: scroll, swipe, or rest the pointer on an edge.

## Read first

- `reward-system/docs/plan/02-library.md` §4.
- `src/components/4-lists/navigation/Tabs/`: `SlideTabs` reuses its tab-list header, the entry parts and `SelectedPill`.
- `src/components/0-primitives/Box.tsx` and the Box and Unit rules in `AGENTS.md`.
- `src/context/tokens/registry.ts`, for adding tokens.

## Decisions already made

- Its name is `SlideTabs`, and it lives in `components/4-lists/navigation/SlideTabs/`.
- It takes the same `items` as `Tabs` (`{ label, icon, content }`), plus `value`, `defaultValue` and `onValueChange`.
- **New tokens:**
  - `slide-tabs-section-width`, default `88%`;
  - `slide-tabs-edge-delay`, default `400ms`.
- **Engine:** none. CSS scroll snap plus `scrollTo`, with an `IntersectionObserver` for the active section.

## Contract (seam: show the owner first)

```tsx
<SlideTabs
  items={[
    { label: "Habits", icon: "network", content: <A /> },
    { label: "One-time", icon: "list", content: <B /> },
  ]}
  defaultValue="habits"
/>
```

Export the parts, such as `SlideTabsTrack` and `SlideTabsSection`, so composing by hand stays possible.

## Behaviour

1. **Layout.** Sections sit side by side in a horizontal scroller (a Box with `overflow-x-auto`). Each one is `--slide-tabs-section-width` wide, with snap alignment centred.
2. **Height.** Each section is a bounded-height Box that scrolls vertically on its own. Inactive sections stay mounted, so they keep their state.
3. **Scrolling.** Sideways scrolling (wheel, trackpad, swipe) snaps the nearest section to the centre. When it settles, that section becomes active and `onValueChange` fires once.
4. **Edges.** The visible strip of each neighbour is its edge zone.
   - Resting the pointer there for `--slide-tabs-edge-delay` glides to that neighbour; leaving earlier cancels.
   - A click in the zone goes there at once.
   - Pointer events inside an inactive section never reach its content; they only activate it.
   - Inactive sections are dimmed.
5. **While dragging.** The edge rest also works while a pointer drag is in progress, so step 17's Board can move cards across sections. Test it with a plain pointer-down-and-move.
6. **Header.**
   - A `TabsList`-style header follows the scroll position continuously, so the selected pill moves as you scroll, not only when a section settles.
   - Clicking a label glides to its section.
   - Left and right arrow keys move between sections.
7. **Phone.** On coarse pointers there is no edge resting; the peeks are narrower (a media rule on the token) and swiping does the job.
8. **Motion.** Glides use `--transition-speed`, and `0s` jumps instantly.
9. **Controlled use.** Setting `value` from outside glides to that section.

## Tests (browser, Playwright)

- Scrolling the track to the second section makes it active and calls `onValueChange` once.
- Resting on the right edge for the delay moves to the next section, while leaving before the delay does not. Set `--slide-tabs-edge-delay` through `withRootTokens`.
- A button inside an inactive section is not clicked by a click on it; the section becomes active instead.
- Clicking a header label activates its section. Test A→B and B→A.
- Arrow keys move one section at a time and stop at the ends.
- With `--transition-speed: 0s`, the move is immediate.
- An edge rest during a pointer drag moves to the neighbour.

## Lab page `slide-tabs`

Four sections with different content heights (a long list, a form, a short card, a wide table), plus a controlled-value switcher outside the component.

## Out of scope

The zoomed-out overview (02 §4, "Later option").
