# Plans

- [ ] clicking "X" doesn't hide deeds from repeatable list, even though they should only reappear the next day, NOT immediately after "dissolving"
- [ ] add option "None" to payment. Especially good to mark that the person who created the item doesn't want to pay for it
- [ ] show the price if any present (currently "draft" doesn't show it)
- [ ] move items from "backlog" whenever their "fate" is decided (deadline or repetition is set)
- [ ] add sorting for lists (price, alphabet, recency, etc)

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
