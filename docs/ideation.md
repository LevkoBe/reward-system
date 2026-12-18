# Plans

- [ ] add "Mine" and "Others'" sections in the "Sponsored" subtab for convenience (currently only shows "mine" if I understand correctly)
- [ ] "Next" icon (e.g., in "Achievements") resembles toggle, gets confused
- [ ] admin's approval letters get duplicated price counters
- [x] an add [+] button for creating sub-tasks ("steps")
- [x] right-click on task in the "Plan" subtab should open quick actions, including "skip"
  - [x] otherwise, actions "+" and "-" would be strictly positive or negative, but skip is neutral
  - [x] AND when the next day begins (essentially, ANY next day the player returns to the game), all non-completed actions are considered NEGATIVE
  - [x] BUT it only counts as long as the player has any coins. Reduction uses automatic FAIR exchange if any is needed
- [x] currently seems COMPLETELY unusable on phones due to all buttons and selectors
  - [x] header buttons are stacked on top of each other
    - [x] minimize (e.g., put them in icon-minimalistic dropdown with a menu icon)
    - [ ] and/or: move some buttons to settings
  - [x] similarly, minimize all tab headers
  - [x] in particular, for tabs:
    - [x] "Earn"
      - [x] filter, sort, and color options take the entire free space -> reduce to 3 minimal drop-downs
      - [x] header has much text -> reduce to icons only, with a click showing tooltip
    - [x] "Spend": same
    - [x] "Kingdom"
      - [x] because of the moving clock and tight spacing, the layout shifts every time the size of text changes on the clock
      - [x] minimize all headers/actions
      - [x] Kingdom map is very small, even though there is empty space around it
- [x] UI/UX issues
  - [x] "Achievements" section in "Profile"
    - [x] it's non-centered, left-aligned, looks bad
    - [x] clicking on an icon opens very badly layed out stack of text -> use a nice table or otherwise tidy up the room
  - [x] similarly, on the "Group" page, maybe in other places too, uncentered player cards, left-aligned
- [x] make the log more CLI-like, and add regex filtering checkbox, otherwise use free-type filtering
  - [ ] alt.: keep as-is for all except admin
  - [x] alt.: keep as-is but add an "Advanced" button that would allow to enter this pro CLI-like mode

# When I have no other changes to make

- [ ] use command in the process

  ```
  npm run build --prefix c7one-dev; Remove-Item -Recurse -Force reward-system\node_modules\@levkobe\c7one-dev\dist; Copy-Item -Recurse c7one-dev\dist reward-system\node_modules\@levkobe\c7one-dev\dist; Remove-Item -Recurse -Force reward-system\node_modules\@levkobe\c7one-dev\styles; Copy-Item -Recurse c7one-dev\styles reward-system\node_modules\@levkobe\c7one-dev\styles; Remove-Item -Recurse -Force reward-system\node_modules\.vite -ErrorAction SilentlyContinue
  ```

- [ ] Publish the library (GitHub Packages; the `publish.yml` workflow runs on a `v*.*.*` tag)
  - [ ] check it, in `c7one-dev`:

    ```
    npx tsc --noEmit; npm run check:boundaries; npm run test:unit; npm run test:browser; npm run build
    ```

  - [ ] commit the work: `git add -A; git commit -m "<what changed>"`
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
