# Plans

- [ ] trees
  - [ ] make nodes visibly actionable or not (depending on whether it can be considered doable). Either make all nodes actionable, or clearly show with opacity or another vfx that click on it does nothing
  - [ ] allow to change tree layout, e.g., horizontal/vertical/radial
- [ ] header
  - [ ] add button for changing theme (light/dark)
  - [ ] add button for changing locale
  - [ ] add button for random theme
  - [ ] nicknames and group names _almost_ fit. Either widen to show full or only show avatar with hover/click leading to full
- [ ] "Earn" and "Spend" pages
  - selectors look stacked, no paddings/gaps
  - no visual clarity/distinction on what is filter, what is subtabs, etc
  - add default coloring by category that creates a barely-visible tint, not a complete color. Show it in selectors, in trees, in lists, etc
  - add default lightness by completion (e.g., +999 = white; -999 = black), also apply per
  - hence create a separate token collection (app-local) with reward-app-specific settings
