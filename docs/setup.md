# Setup and release checklist

Everything the owner configures by hand. The code for v1–v4 is written; this file covers the parts that live outside the code: accounts, keys, hosting and releases.

## Where things stand

| Item | State |
| --- | --- |
| v1–v4 features | Implemented, tests pass |
| Local groups (one device) | Work with no setup |
| Shared groups (Google Sheets) | Configured (§3, §4); published unverified |
| Deploy to GitHub Pages | Runs on every push to `main` (§5) |
| Library | Published to GitHub Packages; the app installs it (§7) |
| Tags v1–v4 | Not cut (§6) |
| Two-device checks for v2 and v4 | Not done (§8) |

## 1. Folder layout

The app and the library are sibling repos in one folder. The app installs the library from GitHub Packages (§7).

```
c7one-lib-and-consumer/
├── c7one-dev/       library      github.com/LevkoBe/c7one-dev
├── c7one-lab/       test pages for the library
└── reward-system/   the app      github.com/LevkoBe/reward-system
```

## 2. Run it locally

```bash
cd reward-system && npm install && npm run dev
```

- The app opens at `http://localhost:5173/reward-system/` (Vite's default port).
- `npm install` reads GitHub Packages, so `~/.npmrc` needs a token with `read:packages` (§7).
- To try an unpublished library change, build `c7one-dev` and copy its `dist/` and `styles/` into `node_modules/@levkobe/c7one-dev/` (the command is in `docs/ideation.md`).
- Without a Google client id the app offers only local groups. That's enough to try everything on one device.

## 3. Google Cloud (only for shared groups)

A shared group keeps its data in one Google spreadsheet in the admin's Drive. Each member signs in with Google on their own device. There's no server.

1. Open the [Google Cloud console](https://console.cloud.google.com/) and create a project, for example "Reward System".
2. **APIs & Services → Library.** Enable the **Google Sheets API** and the **Google Drive API**.
3. **Google Auth Platform → Branding:**
   - App name, user support email and developer contact email.
   - Application home page: `https://levkobe.github.io/reward-system/`
   - Privacy policy: `https://levkobe.github.io/reward-system/privacy.html`
   - Terms of service: `https://levkobe.github.io/reward-system/terms.html`
   - Authorized domain: `levkobe.github.io`
   - No logo: adding one sends the app to Google's review.
4. **Data access:** scopes `openid`, `email`, `.../auth/spreadsheets`, `.../auth/drive.file`.
5. **Audience:** user type **External**, then **Publish app**. Don't submit for verification.
6. **Clients → Create client:**
   - Application type **Web application**.
   - **Authorized JavaScript origins** (origins only, with no path):
     - `https://levkobe.github.io`
     - `http://localhost:5173`
   - No redirect URIs are needed.
7. Copy the **client ID** (`…apps.googleusercontent.com`). It's not a secret, but keep it out of git anyway.

The app is published but unverified, because `spreadsheets` is a sensitive scope. Each person sees "Google hasn't verified this app" on their first sign-in and continues through **Advanced → Go to Reward System**. At most 100 accounts can ever sign in.

A reload keeps the sign-in while its access token lives (about an hour). After that, signing in again takes one click and skips the account picker.

## 4. Give the app the client id

**Locally:** put it in `reward-system/.env` (git ignores it) and restart `npm run dev`:

```
VITE_GOOGLE_CLIENT_ID=1234-abc.apps.googleusercontent.com
```

"Shared through Google Sheets" now appears on the "Create a group" form.

**On GitHub Pages:** in the `reward-system` repo, go to **Settings → Secrets and variables → Actions → Variables** and add `VITE_GOOGLE_CLIENT_ID`. The deploy workflow passes it to the build.

## 5. Deploy to GitHub Pages

1. In the `reward-system` repo, **Settings → Pages → Source** is **GitHub Actions**.
2. Before a release players should hear about, add an entry to `src/updates/updates.json`: a new `id`, the release day in `at`, and the text in every language. The app shows it once to everyone who opens it within 14 days of that day.
3. Every push to `main` runs `.github/workflows/deploy.yml`. It installs the library from GitHub Packages with the repo's own token, then tests, builds and deploys the app.
4. The site is served at `https://levkobe.github.io/reward-system/`. The `base` in `vite.config.ts` matches that path. Files in `public/` (the privacy policy and terms) are served next to it as is.

## 6. Cut the stage tags

Each stage ends with a tag in the app repo, once you've committed the work:

```bash
cd reward-system
git tag v1 <commit-of-v1>   # or tag the current commit with v4 only
git push --tags
```

All four stages are in the working tree now, so tagging just `v4` on the current commit is enough.

## 7. Release a library change to the app

The library is published to **GitHub Packages** (not npmjs.com) by `c7one-dev/.github/workflows/publish.yml` whenever a version tag is pushed.

1. **Publish:**

   ```bash
   cd c7one-dev
   npm version minor          # commits and tags, e.g. v4.2.0
   git push && git push --tags
   ```

   The workflow type-checks, checks boundaries, tests, builds and publishes. Watch it in the repo's **Actions** tab, then check `npm view @levkobe/c7one-dev version`.

2. **Install it in the app:**

   ```bash
   cd reward-system
   npm install @levkobe/c7one-dev@<version>
   ```

   `reward-system/.npmrc` points the `@levkobe` scope at GitHub Packages. Locally, `~/.npmrc` holds a personal access token (classic) with `read:packages`; GitHub Packages asks for one even for public packages. In CI the deploy workflow uses the repo's own token.

3. Commit `package.json` and `package-lock.json` and push. The deploy follows.

## 8. Check by hand before tagging

Use two Google accounts: the admin's own, plus a second one in a private window or on a second device.

**v2: sharing**
1. Create a shared group as the admin.
2. Admin → Members → Invite: enter the second account's email, then send the join link.
3. Open the join link signed in as that account. The app picks the member by email.
4. Claim a Deed as the player, then approve it as the admin. Both devices show it within about 30 seconds.
5. Open the spreadsheet in Google Sheets as the player. The `ledger` tab can't be edited.

**v4: gifts**
1. As the player, send the admin a gift. Accept it on the admin's device.
2. Draw an avatar on Profile and check it on Group.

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
- **Automatic writes happen in the admin's app:** streak and achievement bonuses, and transfers from accepted gifts. In a shared group they appear once the admin opens the app.
- **Unverified on purpose.** Verification for the Sheets scope needs a demo video and Google's review; for a family, the one-time warning and the 100-account cap are fine.
