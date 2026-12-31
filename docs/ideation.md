# Plans

- [x] steps count partial completion and reward. For example, if 2/3 steps completed for a bronze task, give 2 copper; if 2/5 steps, round up mathematically, i.e., to 1 copper, etc.
- [x] achievements
  - [x] change "levels" field to chips, as any other comma-separated-list field
  - [x] counts: extend to:
    - [x] "Each deed"
    - [x] "All together"
    - [x] "One deed"
      - [x] appears a field for deed selection
        - [x] Example 1: "Finish a project" [completions]. This is one of the most advanced deeds. Counts whenever you finish a big project. Give one unique coin. Hence it signifies a complete path from ideation to full implementation and counts as "a thing finished". Therefore, there is a reason to make such a task a pivot for the achievement about carrying things up till the end.
        - [x] Example 2: "Restart a failed project" [completions]. This would be a new "deed", but rather a tracker for this achievement. It represents a significant investment of your time and energy which consequently failed, especially if due to external reasons. After which you started anew, repeating all the efforts you've already given. This could be the currently inactive "Never back down" achievement
        - [x] Example 3-5: ["Yearly goals"|"Monthly goals"|"Weekly goals"] [complete-completion] [streaks] (could be called "Oracle" achievement). Counts a complete (in this case, 3-step: "define", "break", "complete") completion streaks
- [x] custom colors for avatar drawing
- [x] remove the bet, trade, and loan features along with any corresponding functionalities like achievements. Also, for the "gift" dialog, keep all fields on a new line
- [x] full-screen map
- [x] "announcements": publish a message visible on app open (similar to how achievements show up). Can be published by either party:
  - [x] admin: a featured task, a call to action, a recommendation, an update, etc
  - [x] player: a sponsored deed, message to all, etc
  - [x] app: last update changes
  - [x] then would be nice if those announcements persisted in some dashboard or just logs, even if limited amount
    - [x] how do logs store currently? Infinitely? Size capped? Time capped?

# Ideation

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
