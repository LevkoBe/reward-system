# Plans

- [ ] icon picker has no scroller (add if it should)
- [ ] consider implementing simple-strategy engine, like a simpler version of "Scratch" for warrior movement
  - [x] What is the default strategy? Move to the closest available target (mark), then stop once reached (any) point.
  - [x] Am I right at thinking that there is no "collective" "conscious" or anything similar? Only strategy-per-character?
  - [ ] The strategy builder could probably account for the next rules:
    - [x] work with [individual soldier | grouped soldiers (connected clusters) | all]
    - [x] move towards [marks]
    - [x] prioritize marks with formula, e.g., {distance(home, mark) - 3\*distance(mover, mark)} (I tried recreating idea of the current logic)
    - [ ] move on [anything | only marks]
    - [ ] move with [straightforward path | dfs | dijkstra]
    - [ ] attack in mood [any | angry] (needs adding "mood"/"relationships"/"war" or similar mechanism)
  - [x] Test with scenarios:
    - [x] 1 soldier - 1 mark
    - [x] 3 dispersed soldiers - no mark
    - [x] 3 dispersed soldiers - 1 mark
    - [x] 3 dispersed soldiers - 2 dispersed marks
    - [x] 3 dispersed soldiers - 3 dispersed marks
    - [x] 3 soldiers near home on opposite sides
      - [x] 2 marks on opposite sides (one close, one far)
      - [x] 2 far marks in one direction, 1 close in another
      - [x] 1 far mark in one direction, 2 close in another
- [x] rewrite rules to be clearer and more intuitive:
  - [x] "A soldier that stands still defends at double value, and the map draws its square as a crossed box, like a crate. It stands still when it holds a reached target, when its own soldiers block every step closer, or when you Hold. A soldier that moved this hour has no box." -> "A soldier that stands still defends at double value, and the map draws its square as a crossed box. Appears 1 hour (1 move) after warrior made moved if it stopped"
  - [x] "A step onto an enemy is an attack. The attacker wins with a chance of its value against the defender's: a gold soldier is worth 27 copper, so it beats a copper one almost every time. A winner takes the square. A loser is gone." -> "When different warriors move into the same cell, they fight. For each one, the chance of death is `1/([2 if defense else 1]*[its value in copper])`, e.g., for silver warrior in defending position his chance of death is `1/(2\*9)` (around 5.5% chance of death). Hence stronger warriors may defend for longer periods of time."
- [ ]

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
