# Plans

- [x] admin
  - [x] needs more control
    - [x] when players submit, admin should not only be able to approve/decline all, but each deed specifically, maybe leaving notes as well
    - [x] admin should be able to review edit players' individual catalogues (deeds, and rewards too)
- [ ] Add easier controls to select/copy/paste
  - [ ] (multiple) items
  - [ ] subitems/steps
  - [ ] (chip) fields
- [x] make more detailed log, because currently nobody can check what did you do and what did you get those points for
- [x] redesign the "Publish" flow:
  - [x] remove price and owner fields from the ordinary edit form until the deed is being published
  - [x] add "Publish" button, clicking on which opens the dialog with the two fields ("coin" and "who pays")
  - [x] this is only for the unpublished deeds. Later button "publish" disappears and the fields appear in the edit form, and the task is auto-published whenever changed
  - [x] this is to give players more control and clarity over what others see
- [ ] add checkbox to hide completed. If unchecked (default), dim them
- [ ] add functionality of custom periods in the form of cron job definitions
  - [ ] wrap it in a user-friendly manner, or simply allow string, who needs they know how to use it
  - [ ] add "Custom" section in the "Repeatable" column on "Earn" tab
  - [ ] aside of giving bonuses for random deeds, allow mentor to reward some specific actions per day (one list of actions, not just one).
  - [ ] Add a setting for it as well.
  - [ ] Mark the corresponding actions with an icon (e.g., a star or a gift)
  - [ ] Show a notification from admin
- [ ] expand the list of icons if not expensive

# Ideation

- [ ] steps count partial completion and reward

# When I have no other changes to make

- [x] use command in the process

  ```
  npm run build --prefix c7one-dev; Remove-Item -Recurse -Force reward-system\node_modules\@levkobe\c7one-dev\dist; Copy-Item -Recurse c7one-dev\dist reward-system\node_modules\@levkobe\c7one-dev\dist; Remove-Item -Recurse -Force reward-system\node_modules\@levkobe\c7one-dev\styles; Copy-Item -Recurse c7one-dev\styles reward-system\node_modules\@levkobe\c7one-dev\styles; Remove-Item -Recurse -Force reward-system\node_modules\.vite -ErrorAction SilentlyContinue
  ```

- [ ] Publish the library (GitHub Packages; the `publish.yml` workflow runs on a `v*.*.*` tag)
  - [x] check it, in `c7one-dev`:

    ```
    npx tsc --noEmit; npm run check:boundaries; npm run test:unit; npm run test:browser; npm run build
    ```

  - [x] commit the work: `git add -A; git commit -m "<what changed>"`
  - [ ] bump the version, which also commits and tags it: `npm version minor` (`patch` for fixes only, `major` for breaking changes)
  - [ ] push the commit and the tag: `git push; git push --tags`
  - [ ] watch the run go green: `gh run watch` (or the repo's Actions tab), then check the new version is listed: `npm view @levkobe/c7one-dev version`

- [ ] Update the app (needs a token with `read:packages` in `~/.npmrc`, since the package is on GitHub Packages)
  - [ ] install the published version instead of the copied `dist`, in `reward-system`:

    ```
    npm install @levkobe/c7one-dev@latest; Remove-Item -Recurse -Force node_modules\.vite -ErrorAction SilentlyContinue
    ```

  - [ ] check it: `npx tsc --noEmit; npx vitest run` (from a `C:\` path, not `c:\`), then `npm run dev` and look at Earn, Spend and the Hierarchy
  - [ ] commit `package.json` and `package-lock.json` with the app changes, then `git push`. The `deploy.yml` workflow tests, builds and deploys to GitHub Pages
  - [ ] after the deploy, open the Pages site and check that it loads

## Later

- [ ] Publish the app with google, check other things for completeness
  - [ ] Learn whether it costs anything, what limits apply (e.g., game poll for sheets or amount of log records, etc), what are some app's bottlenecks, potential lag points (check with 0 transition speed), and so on
- [ ] Consider sound fx, e.g., for gear rotation (mechanical click), for list completion (pencil strike-through), etc
