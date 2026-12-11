# Plans

- [ ] datetime field to be dd/mm/yyyy (if not objected)
- [ ] choose-file field has non-centered, weirdly placed text
- [ ] edit-deed and similar dialogs:
  - [ ] rename "Publish" to "Save & Publish" and/OR change bg to be same as "Save" for clarity
  - [ ] put "Goal" and "Limit" on the same line (since they're like "min" and "max")
- [ ] replace all loaders (including with app loader) with tick drawing animation if not hard (two lines essentially)
- [ ] add "Clear" to multiselect
- [ ] simplify icon of "radial" for trees
- [ ] tree branch nodes (non-leafs)
  - [ ] remove settings, keep only for root
  - [ ] when clicked, fold/unfold the branch (hiding children), mark respectively as folder (maybe 3rd kind of edge, maybe just thicker)
- [ ] add "select random deed" button (admin could select a bonus for doing it, e.g., +1b)
- [ ] bigger feats:
  - [ ] extend the pricing from simple belevons to belevon coins (short: "belevons"). They can also be awarded in any amount. But this time, you also choose the kind with the exchange rate being: 25 bronse = 5 silver = 1 gold. Consider limiting payment to exactly one coin of either type.
    - [ ] bronse: as a rule of thumb, some little things, like 1 coin for washing your plate after breakfast, making bed, etc
    - [ ] silver: something more challenging, like 1 coin for tidying one table/closet, cleaning a floor, etc
    - [ ] golden: a real challenge, like breaking your character to do something really benefitial, or tidying up the whole room without incentives, etc
  - [ ] add a "jar of completion" that fills up with all the deeds you've ever done. It's similar to the heatmap in the way that it is composed of little squares. But this time the squares are of three colors: bronse, silver, and golden, with each one representing exactly one coin earned. The grid in the jar becomes smaller as the amount of filled up squares grows.
  - [ ] I don't know how it works currently, but if somebody wants to create a challenge they're willing to sponsor (as opposed to the bank funding), they now have to approve the completion instead of an admin, since it's their deed-reward. Hence I suggest adding/moving the "Inbox" tab for all players as the last (including admin)
  - [ ] add a minigame. On a separate tab.
    - [ ] Objective: build a kingdom, inhabitet by people where each one represents a deed/coin
    - [ ] Design: similar to a heatmap: a grid of squares. Can resemble some landscape, e.g., green lands, yellowish, etc, idk. Then players place blocks (fill up the full squares) or warriors (can be symbol "X" or another chosen by player)
    - [ ] Mechanics: every hour each piece can move by one square. It can fight or defend.
      - [ ] Players can use their earned coins to buy warriors (bronse, silver, and golden) (attack x1, x3, and x10); structures: wall (one-way defense x5, x20, x100), road/knights (speedup x2, x4, x10). Players can place their piece at any time within their territory. They can also "paint" territory where to move (=attack=conquer)
      - [ ] Every hour or so (doesn't need to run in bg, can run proportionally to awaiting time and wake up when people return to the app), each pice makes one move (e.g., warriors move by one cell)
      - [ ] Fighting rules are simple: 3 bronze warriors when attacking 1 silver are faced with equal opponent, all are eliminated
      - [ ] When losing, just select new territory.
      - [ ] If you don't want to strategize, choose default strategy: inhabit random place, and grow proportionally with spiral or other structures

# When I have no other changes to make

- [ ] use command in the process

  ```
  npm run build --prefix c7one-dev; Remove-Item -Recurse -Force reward-system\node_modules\@levkobe\c7one-dev\dist; Copy-Item -Recurse c7one-dev\dist reward-system\node_modules\@levkobe\c7one-dev\dist; Remove-Item -Recurse -Force reward-system\node_modules\.vite -ErrorAction SilentlyContinue
  ```

- [ ] Publish the library
- [ ] Update the app

## Later

- [ ] Publish the app with google, check other things for completeness
- [ ] Consider sound fx, e.g., for gear rotation (mechanical click), for list completion (pencil strike-through), etc
- [ ] Update logo to tick-on-gear-on-bg (resemble a checkbox from afar, closer look like a clock with handles, closer visible it is simple gear and lines)
