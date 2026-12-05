# Reward System v3.0

- Brainwrite
  - I can deploy the site as usual, via GitHub Pages for free, then I can probably find a way to connect some db for free as well, maybe something like Google Sheets, maybe MongoDB — I don’t really need much storage for this one, do I? For privacy, I suggest having a model of “servers”/”rooms”/”teams” where players compete in groups and each have a password. Privacy isn’t really such a problem though since there isn’t supposed to be anything very private. Also, for the free version, I could limit all non-mine groups to local-storage only, since this is app for me and my brothers for now
  - some elements I’d like to see, on different stages of app’s development:
    - tree-like progression on different fronts
    - achievements and/or levels of dif. kinds
    - leaderboard and/or team challenges
    - categories like: [habits] [onetime] [scheduled] [backlog]
    - categories like: [chores] [quests] [learn] [habit] [milestone] [selfdev] [challenge]
    - drag-n-drop
    - logs/stats
    - mobile adaptation
    - visualisations: [tree] [leaderboard] [db]
    - interactions: [tree] [db]
- Design as I see it
  The Reward System interaction examples:
  - A user opens a browser, navigates to the Reward System page, enters his login/password, and is now presented with the following panels: [Earn] and [Spend]. Upon opening the “Earn” tab they see a tree with leafs representing actions and branching nodes with categories, possibly even a graph, not a tree. Upon LMC on any action its status changes to “pending” with a counter. Each node (branching and leaf) has a few counters: one is the current approved progression of the node, another is the pending counter, and one more could be goal counter, although I suggest better using badges that upon hover show what goal you’re targeting, what level, line of unlocking progress over each badge, etc. Upon RMC pending decreases (can be positive or negative, zero doesn’t show). After an action was approved, you can see the progress counters on the tree for easy estimate of each area, as well as coloring of the tree based on expected goals, and so on. Each tree can be in different modes: absolute, where the player sees the total amount of points per node; and relative, e.g., weekly, daily, etc. When children node complete, their parent updates the same way. The tree can also be filtered to habits (which it best represents, and other types; maybe even split into multiple trees per each kind (habit, one-time, scheduled, backlog, etc). Maybe each action kind would benefit from its own representation, e.g., canvas (board) for backlog, list for one-time todos, tree for habits, etc. After the user marks completed actions, they can go to the “Spend” tab where they can see a tree (or db) with different things they can get and their current amount of points (approved, and pending). Again, LMC, RMC for pending on the tree, again 2 tables (”pending” ~= todos, and “recent” ~= “recent”), and one board for ideas of other things. After they select things, approve the “purchase”, it’s up to admin to provide the goods and mark as “delivered”. When player want, they can also visit the profile page, edit their name, avatar, etc. They can also visit the group page to see avatars of other people, click on them, select action (e.g., loan, challenge). They can open the stats, the logs, etc.
  - An admin opens the users page, adds a few to the group. After task completion he clicks on the actions he approves points for with LMC and questionable (for justification) with RMC
