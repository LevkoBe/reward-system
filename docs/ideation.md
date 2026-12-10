# Plans

- [ ] datetime field has black icon (incorrect color)
- [ ] Earn>Plan>buckets should have sticky titles
- [ ] choose-file field has non-centered text
- [ ] achievements have non-centered icons
- [ ] edit-deed and similar dialogs:
  - [ ] unintuitive button placement for save/publish/delete
    - [ ] unify, e.g., make sticky at bottom, or move to header near "x"
    - [ ] "Publish" has no feedback, instead make it same as other: save and close form on click
    - [ ] "Save" isn't visible and misclick outside closes the form with no confirmation nothing saved
- [ ] moving backlog item to a different place (within backlog board) hides it until page reload
- [ ] when opening the app
- [ ] dim non-habit actions when completed to mark them as "finished"
  - [ ] alt.: hide them, and/or place them in a "completed" list
  - [ ] alt.: dim until reload, then hide
  - [ ] allow to mark completion even when removed from tree, e.g., through "finished" list
- [ ] change kinds from selector to a segmented pill (or whatever it's called)
- [ ] change icon of "radial" for trees
- [ ] show "drag" cursor for trees
- [ ] when card dragged from backlog to other subtabs, its text disappears
- [ ] add "+" and "-" (vertically stacked) to all deed cards to allow marking actions in a list
- [ ] add tree|list segmented-pill for tree-visualizable subtabs

# Q&A

Before answering the questions, I need to raise one issue. In particular, I'm slightly dissatisfied with the existing "Plan" subtab. Currently it has 4 buckets: one-time, scheduled, habits, and completed. But what if a task has set due date and period (it should not set kind, this should be automatic)? Then where does it belong? You see, currently you force users to choose, but you still do not allow to have clear mindset regarding it. What we need is a clear categorisation, like maybe renaming kinds to "one-time" (no date, no period), "planned" (date, no period), and "repeatable (with period). For clarity, I suggest adding icons in the card footers, maybe badges or whatever it's called, one with belevon price, shortened, e.g., "5(B)" (or "Draft"/"Pending"); others are icons if applicable: "clock" for deadline; "repeat" for repeatable. Now, back to your questions.

- What should "x" on a deed do to the data, given that public deeds are shared by everyone?
  - For "one-time": "archive for me" (0b)
  - For "planned": "archive for me" (0b)
  - For "repeatable": "skip once" (-1b). Dim and move to the bottom of the list, NOT to "Completed"
  - Move "Completed" and "Archived" to a separate subtab, as two buckets (columns): "Finished", and "Hidden"
- After [tick], a card goes to Finished with +/-. When should a ticked habit or scheduled deed come back to its list?
  - Only "repeatable" resurfaces. Each new period (beginning of new day/week/month, with default deadline automatically the end of the unit)
- Backlog notes get [tick]/[cross] too. What should [tick] on a note do?
  - Becomes a one-time deed, claimed -- correct. Everything in Backlog, Finished, and Hidden is treated as a plain "One-time" deed.

Other issues:

- What is the "prerequisite" field and why need it? (In other words: remove for now, don't need it, makes app harder than necessary)
- Why need "assignee" field if anyone should be able to complete the task if it is available. (also unnecessary complications against my motto)
- the dialog with sticky bottom hides fields at bottom.
- feel free to simplify backlog for now if necessary

# When I have no other changes to make

- [ ] use command in the process

  ```
  npm run build --prefix c7one-dev; Remove-Item -Recurse -Force reward-system\node_modules\@levkobe\c7one-dev\dist; Copy-Item -Recurse c7one-dev\dist reward-system\node_modules\@levkobe\c7one-dev\dist; Remove-Item -Recurse -Force reward-system\node_modules\.vite -ErrorAction SilentlyContinue
  ```

- [ ] Publish the library
- [ ] Update the app
