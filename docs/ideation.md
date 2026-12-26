# Plans

- [x] check if auto-submitted deeds from yesterday count as yesterday's
- [x] per-player (deeds) filters reset, although should be saved locally (not in Google Sheets or another persistent storage) and survive page refresh
- [x] consider changing how the kingdom strategies work
  - [x] it seems like all strategies are corrupted since all "goals" work as "one per mark": whatever goal I choose, all soldiers stand still except a few that move towards the goal. WHY?!
  - [x] idea: "choose and go"
    - [x] click on the kind of warriors you want to move towards marks (e.g., silver)
    - [x] all the warriors of this cost are highlighted
    - [x] you click on the map where you want to create marks
    - [x] those marks are shown with the color of mark but symbol of the chosen warriors
    - [x] strategy-selected [all|mark-count] warriors of this cost will be moving towards those marks, prioritized by strategy [home-closest|home-furthest]
    - [x] if lower-rank warriors have no strategy they follow superiors
    - [x] all ranked marks are shown on the map all the time
  - [x] Hence these strategy settings changes are expected:
    - [x] "Who" ("all soldiers" | ...) - replace with "all" | "mark count"
    - [x] "Goal" ("nearest marks" | ...) - kept options will be:
      - [x] "Nearest warrior"
      - [x] "Nearest home"
      - [x] "Furthest from home"
      - [x] "Marks as path"
    - [x] "On contact" - unchanged
    - [x] "Garrison" - unchanged
    - [x] "Target reached" - shows what soldiers would do when reaching a mark. Options:
      - [x] "Stop" - default
      - [x] "Find better" - if a path to a mark with higher priority is available, proceed to it (unblocking soldiers behind)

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
