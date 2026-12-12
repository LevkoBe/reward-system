# Plans

- [ ] bigger feats:
  - [ ] I don't know how it works currently, but if somebody wants to create a challenge they're willing to sponsor (as opposed to the bank funding), they now have to approve the completion instead of an admin, since it's their deed-reward. Hence I suggest adding/moving the "Inbox" tab for all players as the last (including admin)

- [ ] buttons "Save" and "Save & Load" get blurry when scaling up during hover
- [ ] "Pick a random deed" dialog has header and footer and no content -- looks weird
- [ ] allow to export/import deeds/rewards
  - [ ] allow choosing during import/export whether either all or own
  - [ ] alt.: export all group's progress
- [ ] exchange dialog should show amount to be received
- [ ] replace icon with "C:\Users\1levk\Downloads\motivation-favicon-v2.zip"
- [ ] remove circles from the warriors
- [ ] fix issue of tree nodes showing numbers instead of coins (`+9` instead of `+1[silver]`)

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
- [ ] Update logo to tick-on-gear-on-bg (resemble a checkbox from afar, closer look like a clock with handles, closer visible it is simple gear and lines). Maybe even no bg: one nice big gear for background, and a nice tick on top.
