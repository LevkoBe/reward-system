# Step 08 — App scaffold

**Repo:** `reward-system` (new) · **Stage:** v1 · **Depends on:** 01, 06, 07

## Goal

A running, deployable app shell: providers, i18n, the full schema, the seed, local groups, profile switching and empty pages. Later app steps only fill in pages.

## Read first

- `reward-system/docs/plan/03-app.md` (all of it), including its answers.
- `reward-system/docs/plan/01-system.md` §2, §3, §12.
- `c7one-sandbox/` (`package.json`, `vite.config.ts`, `src/main.tsx`, `src/i18n.ts`, `.github/workflows/deploy.yml`).
- `reward-system/materials/rs2-notes.md` (the seed source).

## Decisions already made

- **Language:** English is the default locale (03 Q6). Ukrainian is the second locale.
- **Names:** the currency's default name is "Belevons" (01 Q1); the earning unit stays "Deed".
- **Admins:** an admin is its own member row (01 Q6). The same person can also hold a player row.
- **Local admin PIN:** switching to an admin profile asks for `settings.adminPin` (03 Q5). It's friction, not security.
- **Member names:** members get a `name` field, set by the admin. It's the table's `labelField`, so references to members have a label. A player's `profiles.displayName` overrides it in the UI, through one `memberName(member, profiles)` helper in `derived/`.
- **Units:** every tree metric is in Belevons (step 09 explains why).
- **Repo:** `reward-system/` becomes its own git repo; `materials/` and `docs/` stay in it. Ask the owner before creating the GitHub remote.

## Work

1. **Project files.** `package.json` (copy the sandbox and add `vitest` and `motion`), `vite.config.ts` (`base: "/reward-system/"`, `server.fs.allow` for `../c7one-dev`), `tsconfig.json`, `index.html`, and `src/index.css`.
2. **`src/` layout,** per 03 §2: `data/`, `i18n/`, `derived/`, `commands/`, `rules/`, `pages/`, `seed/`, plus `session/` for the current group and member. Each folder has a door named after it.
3. **`data/`.** `schema.ts` holds the full schema from 03 §3 with `labelField` on every referenced table. `data.ts` is `createData(schema)` and exports the typed hooks and views. It also passes `labelOf` to `DataProvider`, built from the app's dictionaries.
4. **`i18n/`.** `en.ts` and `uk.ts` cover the pages, buttons and field labels. App code imports `useI18n` from `i18n/i18n.ts`.
5. **`seed/`.** `en.ts` and `uk.ts` hold the full port of rs2, per 03 §9:
   - categories for both sides;
   - Deeds with a kind each, with ranges taking their middle;
   - Rewards with gates where rs2 has requirements;
   - about 20 tiered achievements that cover all 40 of rs2's;
   - settings.

   A `loadSeed(locale, tables)` writes them into a fresh group.
6. **`session/`.**
   - **Known groups.** `useGroups()` keeps the groups on this device in localStorage, as `{ id, name, kind: "local" }`.
   - **Creating a group** opens a first-run form: the group's name, the seed language, the admin's name, the admin PIN, and player names. It creates the settings row, the members and their profiles, then loads the seed.
   - **Current member.** `useCurrentMember()` returns the current member. A profile switch in the header (a `Select` over members) asks for the PIN when the target is an admin. The current member is remembered per group.
   - **Sources.** Each group's source is `new LocalSource("reward-system:" + groupId)`. Switching group remounts `DataProvider` (by `key`).
7. **`App.tsx`.** `AppShell` with the logo, the group `Select`, the profile switch, and `Pages` (step 07).
   - Pages are filtered by role: players get Earn, Spend, Profile, Group, Leaderboard and Log; admins get Admin, Group, Leaderboard, Log and Profile.
   - Each page shows a placeholder.
   - `onUnknownRoute` is a no-op until step 16.
8. **Providers,** per 03 §10. `stone` and `engraved` (step 06) are the initial theme and preset, set through the provider's existing way of choosing initial collection picks.
9. **Deploy.** `.github/workflows/deploy.yml`, copied from the sandbox, with these fixes:
   - Both repos are checked out inside the workspace (`app/` and `c7one-dev/`), because `actions/checkout` can't write outside it.
   - The workflow builds the lib first, then installs the app, whose `file:` dependency points at the sibling folder.
   - Its lib path matches the real folder name.
10. **Tests.** A vitest setup (jsdom) and a first test: `loadSeed` produces Deeds whose `categoryId` all exist.

## Done when

- `npm run dev` shows the first-run form.
- Creating a group leads to placeholder pages.
- Switching to the admin asks for the PIN.
- A reload keeps the group and the member.
- Two groups can coexist.
- `npx tsc --noEmit`, `npm run test` and `npm run build` pass.
- The workflow file is in place. It's pushed only once the owner has created the remote.
