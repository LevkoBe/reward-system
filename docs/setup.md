# Setup and release checklist

Everything the owner configures by hand. The code for v1–v4 is written; this file covers the parts that live outside the code: accounts, keys, hosting and releases.

## Where things stand

| Item | State |
| --- | --- |
| v1–v4 features | Implemented, tests pass |
| Local groups (one device) | Work with no setup |
| Shared groups (Google Sheets) | Need §3 and §4 |
| Deploy to GitHub Pages | Workflow exists; needs §5 |
| Tags v1–v4 | Not cut (§6) |
| Library published, app on the package | Not done (§7) |
| Two-device checks for v2 and v4 | Not done (§8) |

## 1. Folder layout

The app and the library are sibling repos in one folder. The app uses the library through `"@levkobe/c7one-dev": "file:../c7one-dev"` until §7.

```
c7one-lib-and-consumer/
├── c7one-dev/       library      github.com/LevkoBe/c7one-dev
├── c7one-lab/       test pages for the library
└── reward-system/   the app      github.com/LevkoBe/reward-system
```

## 2. Run it locally

```bash
cd c7one-dev && npm install && npm run build
cd ../reward-system && npm install && npm run dev
```

- The app opens at `http://localhost:5173/reward-system/` (Vite's default port).
- While you change the library, run `npm run dev` in `c7one-dev` too. It rebuilds `dist/` on every save.
- Without a Google client id the app offers only local groups. That's enough to try everything on one device.

## 3. Google Cloud (only for shared groups)

A shared group keeps its data in one Google spreadsheet in the admin's Drive. Each member signs in with Google on their own device. There's no server.

1. Open the [Google Cloud console](https://console.cloud.google.com/) and create a project, for example "Reward System".
2. **APIs & Services → Library.** Enable the **Google Sheets API** and the **Google Drive API**.
3. **OAuth consent screen:**
   - User type **External**, publishing status **Testing**.
   - Scopes: `openid`, `email`, `.../auth/spreadsheets`, `.../auth/drive.file`.
   - **Test users:** add the Google email of every family member, the admin included. Only these accounts can sign in while the app is in Testing.
4. **Credentials → Create credentials → OAuth client ID:**
   - Application type **Web application**.
   - **Authorized JavaScript origins** (origins only, with no path):
     - `https://levkobe.github.io`
     - `http://localhost:5173`
   - No redirect URIs are needed.
5. Copy the **client ID** (`…apps.googleusercontent.com`). It's not a secret, but keep it out of git anyway.

Members are told to sign in again from time to time. That's normal: an access token lasts about an hour.

## 4. Give the app the client id

**Locally:** create `reward-system/.env`:

```
VITE_GOOGLE_CLIENT_ID=1234-abc.apps.googleusercontent.com
```

Add `.env` to `reward-system/.gitignore` first, because it isn't there yet. Restart `npm run dev`. "Shared through Google Sheets" now appears on the "Create a group" form.

**On GitHub Pages:**

1. In the `reward-system` repo, go to **Settings → Secrets and variables → Actions → Variables** and add `VITE_GOOGLE_CLIENT_ID`.
2. Pass it to the build. **The deploy workflow doesn't do this yet.** In `.github/workflows/deploy.yml`, change the "Build app" step to:

   ```yaml
   - name: Build app
     working-directory: app
     run: npm run build
     env:
       VITE_GOOGLE_CLIENT_ID: ${{ vars.VITE_GOOGLE_CLIENT_ID }}
   ```

## 5. Deploy to GitHub Pages

1. In the `reward-system` repo, go to **Settings → Pages → Source** and choose **GitHub Actions**.
2. Every push to `main` runs `.github/workflows/deploy.yml`. It checks out `c7one-dev`, builds it, then tests and builds the app.
3. The workflow reads `c7one-dev` with the app repo's own token, so **`c7one-dev` must be public**. If it's private, add a personal access token as a secret and use it in the "Checkout c7one library" step.
4. The site is served at `https://levkobe.github.io/reward-system/`. The `base` in `vite.config.ts` matches that path.

## 6. Cut the stage tags

Each stage ends with a tag in the app repo, once you've committed the work:

```bash
cd reward-system
git tag v1 <commit-of-v1>   # or tag the current commit with v4 only
git push --tags
```

All four stages are in the working tree now, so tagging just `v4` on the current commit is enough.

## 7. Publish the library and switch the app to it

The library is published to **GitHub Packages** (not npmjs.com) by `c7one-dev/.github/workflows/publish.yml` whenever a version tag is pushed.

1. **Publish:**

   ```bash
   cd c7one-dev
   npm version minor          # 3.0.0 → 3.1.0, commits and tags v3.1.0
   git push && git push --tags
   ```

   The workflow type-checks, checks boundaries, tests, builds and publishes. Watch it in the repo's **Actions** tab.

2. **Let the app read GitHub Packages.** Create `reward-system/.npmrc`:

   ```
   @levkobe:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
   ```

   Locally, `GITHUB_TOKEN` is a personal access token (classic) with `read:packages`, set as an environment variable. GitHub Packages asks for a token even for public packages.

3. **Point the dependency at the package:**

   ```bash
   cd reward-system
   npm install @levkobe/c7one-dev@3.1.0
   ```

   `package.json` now holds `"@levkobe/c7one-dev": "^3.1.0"` instead of `file:../c7one-dev`.

4. **Simplify the deploy workflow.** Remove the "Checkout c7one library", "Install library deps" and "Build library" steps. Add `packages: read` to `permissions`. Give the install step the token:

   ```yaml
   - name: Install app deps
     working-directory: app
     run: npm ci
     env:
       GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
   ```

   If the package was published from another repo, also connect it under the package's **Package settings → Manage Actions access**, and give `reward-system` read access.

5. Remove `"../c7one-dev"` from `server.fs.allow` in `vite.config.ts`. It's no longer needed.

From then on, a library change reaches the app only after a new library version is published and the app updates its dependency.

## 8. Check by hand before tagging

Use two Google accounts: the admin's own, plus a second one in a private window or on a second device.

**v2: sharing**
1. Create a shared group as the admin.
2. Admin → Members → Invite: enter the second account's email, then send the join link.
3. Open the join link signed in as that account. The app picks the member by email.
4. Claim a Deed as the player, then approve it as the admin. Both devices show it within about 30 seconds.
5. Open the spreadsheet in Google Sheets as the player. The `ledger` tab can't be edited.

**v4: offers**
1. As the player, send the admin a gift. Accept it on the admin's device.
2. Lend and repay, from both sides.
3. Make a bet between two players, then name the winner as the admin.
4. Draw an avatar on Profile and check it on Group.

## 9. Checks before every release

In `c7one-dev`:

```bash
npx tsc --noEmit
npm run check:boundaries
npm run test:unit
npm run test:browser   # always through npm: the "+" in the folder path breaks a direct vitest run
npm run build
```

Then `npm run build` in `c7one-lab`.

In `reward-system`:

```bash
npx tsc --noEmit
npm run test
npm run build
```

## 10. Things that are by design

- **The admin PIN** only adds friction on a shared device. It's not security. In a shared group the real protection is Google's: players can't edit the admin's tabs.
- **Automatic writes happen in the admin's app:** streak and achievement bonuses, and transfers from accepted offers. In a shared group they appear once the admin opens the app.
- **Consent screen in Testing** allows up to 100 test users, which is enough for a family. Publishing the app for anyone would need Google's verification, because of the Drive and Sheets scopes.
