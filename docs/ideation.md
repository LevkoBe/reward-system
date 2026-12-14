# Plans

- [ ] Replace "Link" for tasks having examples with some other visualization or none - to remove size difference of cards
- [ ] think of the list view on tree subtab. Looks bad
- [ ] add a help/info button in the header with instructions on how to use the app. Keep all instructions in a separate file and load with `md` capability. Keep separate instructions per admin and other players
- [ ] similarly keep all default data of the app in corresponding files. idk how it's done at the time, but all default task groups should be stored in the corresponding files, e.g., `deeds/common.json`, `deeds/school.json`, `deeds/common/self-dev.json`. Maybe differently, but it should be easy to access, edit and extend before launching the app, and easy to select a subset during launch.
- [ ] add counters to show amount in each list (e.g., in Plans subtab)
- [ ] auto-open inbox when opening the app or switching users IF there is anything awaiting there

- [ ] add a "tags" field for deeds and spends, and allow to filter, sort, and color by it
- [ ] add a view/subtab/category/tag/else called "Today" where you gather all the deeds you plan to do today. So that you wouldn't have to search through "backlog", "plans", and "tree" every time. Instead in the evening you select what you need to do tomorrow and during day you only look into one tab/list, and tick/cross items from there. Optionally, redesign the Earn tab to have less tabs for better convenience/performance. Suggestions:
  - [ ] remove backlog -> migrate all items into "one-time". This eliminates some overhead, both for the app, its developers, and users.
  - [ ] add [+] buttons to all lists/sublists
  - [ ] rename "tree" to "hierarchy" or the like
  - [ ] remove "skipped" subtab.
    - [ ] Finished/skipped would either remain in the original list but dimmed or could be seen in the stats tab as statistics such as "completed tasks" (each unqiue task and amount of its completion in the decreasing order)
    - [ ] Hidden no longer seems useful since now you either delete (for yourself) or use (when completed/skipped show ups in the bottom of the list dimmed)
- [ ] show streaks: number & fire icon (not fire emoji by any chance)
- [ ] currently the hierarchy list shows numbers that don't say what they are: in spend looks like price 0, although probably means amount of items selected, in deeds looks unknown, likely means streaks or level

# When I have no other changes to make

- [ ] use command in the process

  ```
  npm run build --prefix c7one-dev; Remove-Item -Recurse -Force reward-system\node_modules\@levkobe\c7one-dev\dist; Copy-Item -Recurse c7one-dev\dist reward-system\node_modules\@levkobe\c7one-dev\dist; Remove-Item -Recurse -Force reward-system\node_modules\@levkobe\c7one-dev\styles; Copy-Item -Recurse c7one-dev\styles reward-system\node_modules\@levkobe\c7one-dev\styles; Remove-Item -Recurse -Force reward-system\node_modules\.vite -ErrorAction SilentlyContinue
  ```

- [ ] Publish the library
- [ ] Update the app

## Later

- [ ] Publish the app with google, check other things for completeness
  - [ ] Learn whether it costs anything, what limits apply (e.g., game poll for sheets or amount of log records, etc), what are some app's bottlenecks, potential lag points (check with 0 transition speed), and so on
- [ ] Consider sound fx, e.g., for gear rotation (mechanical click), for list completion (pencil strike-through), etc
