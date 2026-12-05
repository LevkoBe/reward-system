# Step 07 — Pages in the URL

**Repo:** `c7one-dev` · **Stage:** v1 · **Depends on:** nothing · **Lab id:** `pages`

## Goal

An app lists its pages once and gets navigation, the current page in the URL, back and forward, and a hook for special links. No routing code lives in the app.

## Read first

- `reward-system/docs/plan/02-library.md` §11 and `03-app.md` §7.
- `src/panels/AppShell/` (including `MobileWindowTabs.tsx`) and `src/components/4-lists/navigation/` (`Navbar`, `Tabs`).

## Decisions already made

02 §11 proposed a `route` flag on `AppShell`'s windows. But `AppShell`'s windows are floating panels around a fixed primary canvas (`children`), not pages. So this step uses this design instead:

- A **`Pages`** component (case 3), placed as `AppShell`'s `children`, in `components/4-lists/navigation/Pages/`.
- Its `items` are `{ label, icon, content }` entries, the same shape as `Tabs`. It renders a page bar and the current page's content filling the rest.
  - **Desktop:** the page bar is a `Navbar` strip at the top of the work area.
  - **Phone (below the AppShell breakpoint):** it's a bottom tab bar, reusing the look of `MobileWindowTabs`.
- **Routing:** the current page is `#/<value>`.
  - Changing the page pushes a history entry, so back and forward move between pages.
  - Loading with a hash opens that page.
  - A hash that matches no page goes to `onUnknownRoute(path)`, which receives the full path, such as `join/abc123`. The first page stays shown.
- The hash logic sits in `utils/useHashRoute.ts`, so other components can reuse it.

## Contract (seam: show the owner first)

```tsx
<AppShell logo={…} headerActions={…}>
  <Pages
    items={[
      { label: t("page.earn"), icon: "coins", content: <EarnPage /> },
      { label: t("page.spend"), icon: "gift", content: <SpendPage /> },
    ]}
    onUnknownRoute={(path) => …}
  />
</AppShell>
```

`value`, `defaultValue` and `onValueChange` are also accepted, as in `Tabs`. When the app filters pages by role, it passes the filtered `items`. A hash for a page that is no longer listed counts as unknown.

## Tests (browser)

- Clicking a page shows its content and sets the hash.
- `history.back()` returns to the previous page. Test A→B→back and B→A→back.
- Mounting with `#/spend` opens Spend.
- Mounting with `#/join/abc` calls `onUnknownRoute("join/abc")` and shows the first page.
- Below the breakpoint, the bar is at the bottom.

## Lab page `pages`

`AppShell` with three pages, one of them long enough to scroll, and a link to `#/join/demo` that shows what `onUnknownRoute` received.

## Out of scope

Nested routes. A page's inner sections are `SlideTabs` (step 03), not routes.
