# Plans

- [ ] allow deeper nesting with infinitely many subcategories
- [ ] allow anyone to create anything (Deeds, Rewards, Achievements, etc) in an easy manner
  - [ ] for deeds and rewards
    - [ ] you can set a price that works as a suggestion or actual amount
    - [ ] you can set the benefactor
      - [ ] as yourself - you pay/paid whenever triggered
      - [ ] as no one - no payment until approved
    - [ ] whenever admin shifts sponsirship from you/none to bank, it becomes financed by game itself instead of players
- [ ] add `Ctrl+Z` / `Ctrl+Shift+Z` to the drawing canvas in addition to the arrows
- [ ] change "Approved per day" logic to "Completed per day". This implies that even if everything is approved on Sunday, completion for each day should show up in the respective days (if approved)

# When I have no other changes to make

- [ ] use command in the process

  ```
  npm run build --prefix c7one-dev; Remove-Item -Recurse -Force reward-system\node_modules\@levkobe\c7one-dev\dist; Copy-Item -Recurse c7one-dev\dist reward-system\node_modules\@levkobe\c7one-dev\dist; Remove-Item -Recurse -Force reward-system\node_modules\.vite -ErrorAction SilentlyContinue
  ```

- [ ] Publish the library
- [ ] Update the app
