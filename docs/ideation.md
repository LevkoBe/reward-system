# Plans

- [x] Kingdom
  - [x] Ensure warriors that are standing still are in a "defense" mode
    - [x] lower chance of death
    - [x] shown on UI. Either a rectangle, a bg, a pattern, or else. Something resembling a box or a structure
  - [x] explain warrior strategy (how it moves). Maybe in the help reference
  - [x] what does "Three soldiers of one coin fuse into one of the next coin." sentence mean? Do warriors fuse? I thought they're discrete and unchangeable
- [ ] icon picker has no scroller (add if it should)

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
