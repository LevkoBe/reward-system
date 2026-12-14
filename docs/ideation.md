# Plans

- [ ] expand "steps" (now a plain advanced multi-field shown like examples) into real subtasks:
  - [ ] each step renders as a sub-card under its deed, folded and unfolded per card like a category branch
  - [ ] one "Show steps" toggle above the lists shows or hides every deed's steps at once
  - [ ] each step is ticked on its own, like a separate todo, and resets with its deed's period
  - [ ] ticking the last open step claims the deed; claiming the deed ticks all its steps, and taking the claim back unticks them
- [ ] remove approved (tick) counter from deeds
- [ ] remove "Today" subtab (since it duplicates "Today" sublist from "Planned")
  - [ ] same for "Tomorrow" - should be within "Planned" sublist
- [ ] remove "Plan a day" button since it already can be done in at least 2 ways: dnd, and edit
- [ ] remove description "Bank pays" since it already is well-understood from the icon alone, plus shows the text on hover too
- [ ] move streak counter to the badges
- [ ] show only the achievement that is closest to unlocking in the task achiement list
  - [ ] clicking on it may show a list of all achievements associated, and their progression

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
