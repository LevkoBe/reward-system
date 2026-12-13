# Plans

- [ ] Add time estimate field
- [ ] Replace "Link" for tasks having examples with some other visualization or none - to remove size difference of cards
- [x] think of the list view on tree subtab. Looks bad
- [ ] add counters to show amount in each list (e.g., in Plans subtab)
- [x] there is a problem: an item that is sponsored needs to be approved. But it then shows up for everyone. And in general, it is't good that items that are approved by mentor appear in everyone's list of deeds. It should be as a store where you can take the approved items and add them to your collection. So that others' deeds wouldn't litter yours. So. We need to split a repository of all approved deeds from the one that you have as your worksheet. This may affect other features, like form for deed editing, import/export, etc. Assume no users exist yet, so breaking changes are okay, just skip over misconfigured data when such doesn't match current shape.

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
