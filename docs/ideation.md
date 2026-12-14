# Plans

- [ ] Replace "Link" for tasks having examples with some other visualization or none - to remove size difference of cards
- [ ] think of the list view on tree subtab. Looks bad
- [ ] add a help/info button in the header with instructions on how to use the app. Keep all instructions in a separate file and load with `md` capability. Keep separate instructions per admin and other players
- [ ] add counters to show amount in each list (e.g., in Plans subtab)
- [ ] auto-open inbox when opening the app or switching users IF there is anything awaiting there

# When I have no other changes to make

- [ ] use command in the process

  ```
  npm run build --prefix c7one-dev; Remove-Item -Recurse -Force reward-system\node_modules\@levkobe\c7one-dev\dist; Copy-Item -Recurse c7one-dev\dist reward-system\node_modules\@levkobe\c7one-dev\dist; Remove-Item -Recurse -Force reward-system\node_modules\.vite -ErrorAction SilentlyContinue
  ```

- [ ] Publish the library
- [ ] Update the app

## Later

- [ ] Publish the app with google, check other things for completeness
  - [ ] Learn whether it costs anything, what limits apply (e.g., game poll for sheets or amount of log records, etc), what are some app's bottlenecks, potential lag points (check with 0 transition speed), and so on
- [ ] Consider sound fx, e.g., for gear rotation (mechanical click), for list completion (pencil strike-through), etc
