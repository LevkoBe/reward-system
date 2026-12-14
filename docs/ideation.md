# Plans

- [x] don't combine [coin] and [draft] icons into one badge. These are 2 different things
- [x] auto-open inbox when opening the app or switching users IF there is anything awaiting there

- [x] add a "tags" field for deeds and spends, and allow to filter, sort, and color by it (sort by tag is on the deed lists only: Spend has no sort)
- [x] add a view/subtab/category/tag/else called "Today" where you gather all the deeds you plan to do today. So that you wouldn't have to search through "backlog", "plans", and "tree" every time. Instead in the evening you select what you need to do tomorrow and during day you only look into one tab/list, and tick/cross items from there. Optionally, redesign the Earn tab to have less tabs for better convenience/performance. Suggestions:
  - [x] remove backlog -> migrate all items into "one-time", optionally renaming it to "backlog". This eliminates some overhead, both for the app, its developers, and users.
  - [x] add [+] buttons to all lists/sublists
  - [x] rename "tree" to "hierarchy" or the like
  - [x] remove "skipped" subtab.
    - [x] Finished/skipped would either remain in the original list but dimmed or could be seen in the stats tab as statistics such as "completed tasks" (each unqiue task and amount of its completion in the decreasing order) (dimmed in the original list, at the bottom)
    - [x] Hidden no longer seems useful since now you either delete (for yourself) or use (when completed/skipped show ups in the bottom of the list dimmed)
  - [x] fold/unfold sub-lists inside sections, like "Repeatable"
  - [x] sections may have duplications between each other, i.e., repeatable may include planned and vice versa. Hence we already have "Today" sublist where we put anything we want for today.
- [x] show streaks: number & fire icon (not fire emoji by any chance)
- [x] currently the hierarchy list shows numbers that don't say what they are: in spend looks like price 0, although probably means amount of items selected, in deeds looks unknown, likely means streaks or level
- [ ] expand "steps" (now a plain advanced multi-field shown like examples) into real subtasks:
  - [ ] each step renders as a sub-card under its deed, folded and unfolded per card like a category branch
  - [ ] one "Show steps" toggle above the lists shows or hides every deed's steps at once
  - [ ] each step is ticked on its own, like a separate todo, and resets with its deed's period
  - [ ] ticking the last open step claims the deed; claiming the deed ticks all its steps, and taking the claim back unticks them
- [x] possibly update AI instructions to:
  - [x] make sure we keep not only code simple, but the functionality as well. Meaning that if something becomes complicated, it will most likely only degrade development and UX as well. Make sure we keep the code and the app's design as simple, convenient, and conventional (per my style: same motto: "empowerment through simplicity") as possible
  - [x] include mention as to what needs to be updated whenever working on some project, e.g., docs here and there, instructions, etc
  - [x] keep a marker somewhere for AI to know whether the library is currently in active development or not. Encourage good code style, following my guidelines, ignoring the fact that they're breaking changes. Only when I am done with active development of the library and consider it "fully finished v1", and then only, do I want AI to start thinking about backward compatibility and whatnot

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
