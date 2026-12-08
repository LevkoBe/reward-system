import type { IconName } from "lucide-react/dynamic";
import type {
  AchievementRule,
  PlannedBacklogColumn,
  DeedKind,
  LevelScale,
  Side,
} from "../rules/rules";

interface SeedCategory {
  key: string;
  side: Side;
  icon: IconName;
}

function middleOf(low: number, high: number): number {
  return Math.round((low + high) / 2);
}

export const seedCategories = [
  { key: "chores", side: "earn", icon: "spray-can" },
  { key: "quests", side: "earn", icon: "scroll" },
  { key: "challenges", side: "earn", icon: "swords" },
  { key: "learning", side: "earn", icon: "book-open" },
  { key: "habits", side: "earn", icon: "repeat" },
  { key: "milestones", side: "earn", icon: "milestone" },
  { key: "selfDev", side: "earn", icon: "sprout" },
  { key: "treats", side: "spend", icon: "cookie" },
  { key: "sportsOutdoor", side: "spend", icon: "bike" },
  { key: "playFighting", side: "spend", icon: "sword" },
  { key: "devicesTech", side: "spend", icon: "smartphone" },
  { key: "promotions", side: "spend", icon: "tag" },
  { key: "control", side: "spend", icon: "sliders-horizontal" },
] as const satisfies readonly SeedCategory[];

export type CategoryKey = (typeof seedCategories)[number]["key"];

type CategoryScopedRule = Extract<AchievementRule, { categoryId: string }>;
export const categoryScopedRuleTypes = [
  "countIn",
  "trials",
] as const satisfies readonly CategoryScopedRule["type"][];

export type SeedCategoryScopedRule = {
  type: CategoryScopedRule["type"];
  category: CategoryKey;
  levels: number[];
};
type SeedRule =
  | Exclude<AchievementRule, CategoryScopedRule>
  | SeedCategoryScopedRule;

interface SeedAchievement {
  key: string;
  icon: IconName;
  rule: SeedRule;
  bonusPerLevel: number;
}

export const seedAchievements = [
  {
    key: "livingLegend",
    icon: "sparkles",
    rule: { type: "count", scope: "all", levels: [1, 10, 25, 50, 100] },
    bonusPerLevel: 12,
  },
  {
    key: "firstSteps",
    icon: "footprints",
    rule: { type: "distinct", of: "deeds", levels: [1, 5, 13, 34] },
    bonusPerLevel: 2,
  },
  {
    key: "explorer",
    icon: "binoculars",
    rule: { type: "distinct", of: "categories", levels: [1, 3, 7] },
    bonusPerLevel: 4,
  },
  {
    key: "streakKeeper",
    icon: "link",
    rule: { type: "streak", levels: [3, 7, 14, 30, 90] },
    bonusPerLevel: 8,
  },
  {
    key: "habitGuardian",
    icon: "shield",
    rule: { type: "parallelStreaks", days: 7, levels: [2, 3, 5] },
    bonusPerLevel: 10,
  },
  {
    key: "anotherBrick",
    icon: "brick-wall",
    rule: { type: "count", scope: "eachDeed", levels: [5, 13, 34, 89] },
    bonusPerLevel: 5,
  },
  {
    key: "masterInTraining",
    icon: "medal",
    rule: { type: "count", scope: "eachCategory", levels: [20, 55, 144] },
    bonusPerLevel: 10,
  },
  {
    key: "reliableHelper",
    icon: "handshake",
    rule: { type: "countIn", category: "chores", levels: [1, 3, 13, 34] },
    bonusPerLevel: 3,
  },
  {
    key: "missionAccomplished",
    icon: "flag",
    rule: { type: "countIn", category: "quests", levels: [1, 3, 8] },
    bonusPerLevel: 15,
  },
  {
    key: "lifelongLearner",
    icon: "infinity",
    rule: { type: "countIn", category: "learning", levels: [1, 5, 13, 34] },
    bonusPerLevel: 5,
  },
  {
    key: "trialConqueror",
    icon: "trophy",
    rule: { type: "trials", category: "challenges", levels: [1, 3, 8] },
    bonusPerLevel: 6,
  },
  {
    key: "victor",
    icon: "swords",
    rule: { type: "betsWon", levels: [1, 3, 8] },
    bonusPerLevel: 6,
  },
  {
    key: "legend",
    icon: "crown",
    rule: { type: "achievements", levels: [5, 10, 25] },
    bonusPerLevel: 20,
  },
  {
    key: "workWellDone",
    icon: "hammer",
    rule: { type: "manual", levels: [1, 3, 8] },
    bonusPerLevel: 3,
  },
  {
    key: "mountainClimber",
    icon: "mountain-snow",
    rule: { type: "manual", levels: [1, 3] },
    bonusPerLevel: 15,
  },
  {
    key: "risingTalent",
    icon: "trending-up",
    rule: { type: "manual", levels: [1, 3] },
    bonusPerLevel: 8,
  },
  {
    key: "fearless",
    icon: "zap",
    rule: { type: "manual", levels: [1, 3, 8] },
    bonusPerLevel: 10,
  },
  {
    key: "neverBackDown",
    icon: "rotate-ccw",
    rule: { type: "manual", levels: [1, 3, 8] },
    bonusPerLevel: 5,
  },
  {
    key: "hero",
    icon: "award",
    rule: { type: "manual", levels: [1, 3, 8] },
    bonusPerLevel: 5,
  },
  {
    key: "pathfinder",
    icon: "map",
    rule: { type: "manual", levels: [1, 3, 8] },
    bonusPerLevel: 5,
  },
] as const satisfies readonly SeedAchievement[];

export type AchievementKey = (typeof seedAchievements)[number]["key"];

export interface SeedDeed {
  key: string;
  category: CategoryKey;
  kind: DeedKind;
  bills: number;
  every?: "day" | "week" | "month";
  on?: readonly number[];
  boardColumn?: PlannedBacklogColumn;
}

export const seedDeeds = [
  {
    key: "assignedChore",
    category: "chores",
    kind: "habit",
    bills: middleOf(2, 5),
  },
  { key: "selfStartedChore", category: "chores", kind: "habit", bills: 2 },
  {
    key: "assignedQuest",
    category: "quests",
    kind: "one-time",
    bills: middleOf(10, 30),
  },
  {
    key: "winChallenge",
    category: "challenges",
    kind: "habit",
    bills: middleOf(5, 15),
  },
  { key: "scaryThing", category: "challenges", kind: "one-time", bills: 15 },
  { key: "avoidedThing", category: "challenges", kind: "one-time", bills: 10 },
  { key: "teachSkill", category: "learning", kind: "habit", bills: 5 },
  { key: "learnSkill", category: "learning", kind: "habit", bills: 5 },
  { key: "exercise", category: "habits", kind: "habit", bills: 2 },
  { key: "earlyRising", category: "habits", kind: "habit", bills: 1 },
  { key: "teeth", category: "habits", kind: "habit", bills: 1 },
  { key: "retry", category: "habits", kind: "habit", bills: 5 },
  { key: "homework", category: "milestones", kind: "habit", bills: 2 },
  { key: "gradeUp", category: "milestones", kind: "one-time", bills: 10 },
  { key: "bigProject", category: "milestones", kind: "one-time", bills: 15 },
  { key: "frustration", category: "selfDev", kind: "habit", bills: 3 },
  { key: "conflict", category: "selfDev", kind: "habit", bills: 8 },
  { key: "ownedMistake", category: "selfDev", kind: "habit", bills: 5 },
  {
    key: "takeOutTrash",
    category: "chores",
    kind: "scheduled",
    bills: 2,
    every: "week",
    on: [1, 4],
  },
  {
    key: "tidyRoom",
    category: "chores",
    kind: "scheduled",
    bills: 3,
    every: "week",
    on: [6],
  },
  {
    key: "practiceInstrument",
    category: "learning",
    kind: "scheduled",
    bills: 2,
    every: "day",
  },
  {
    key: "buildBirdhouse",
    category: "quests",
    kind: "backlog",
    bills: 20,
    boardColumn: "someday",
  },
  {
    key: "learnToCook",
    category: "learning",
    kind: "backlog",
    bills: 10,
    boardColumn: "next",
  },
] as const satisfies readonly SeedDeed[];

export type DeedKey = (typeof seedDeeds)[number]["key"];

interface SeedReward {
  key: string;
  category: CategoryKey;
  cost: number;
  gate?: { achievement: AchievementKey; level: number };
}

export const seedRewards = [
  { key: "extraTreat", category: "treats", cost: middleOf(3, 8) },
  { key: "chooseDinner", category: "treats", cost: 15 },
  { key: "movieOuting", category: "treats", cost: 20 },
  { key: "frisbee", category: "sportsOutdoor", cost: 8 },
  { key: "ball", category: "sportsOutdoor", cost: 20 },
  { key: "badminton", category: "sportsOutdoor", cost: 25 },
  { key: "swimGoggles", category: "sportsOutdoor", cost: 12 },
  { key: "swimSet", category: "sportsOutdoor", cost: 30 },
  { key: "tennisRacket", category: "sportsOutdoor", cost: 40 },
  { key: "bikeUpgrade", category: "sportsOutdoor", cost: 35 },
  { key: "skateUpgrade", category: "sportsOutdoor", cost: 35 },
  { key: "foamSword", category: "playFighting", cost: 15 },
  { key: "safetyGlasses", category: "playFighting", cost: 10 },
  { key: "blaster", category: "playFighting", cost: 30 },
  { key: "blasterAmmo", category: "playFighting", cost: 8 },
  { key: "blasterLoadout", category: "playFighting", cost: 70 },
  { key: "phoneAccessory", category: "devicesTech", cost: 20 },
  { key: "headphones", category: "devicesTech", cost: 100 },
  { key: "videoGame", category: "devicesTech", cost: 80 },
  {
    key: "smartphone",
    category: "devicesTech",
    cost: 800,
    gate: { achievement: "streakKeeper", level: 4 },
  },
  {
    key: "laptop",
    category: "devicesTech",
    cost: 1800,
    gate: { achievement: "streakKeeper", level: 5 },
  },
  { key: "gameTitle", category: "promotions", cost: middleOf(10, 30) },
  { key: "pickActivity", category: "control", cost: 15 },
  {
    key: "pickOuting",
    category: "control",
    cost: 40,
    gate: { achievement: "streakKeeper", level: 3 },
  },
] as const satisfies readonly SeedReward[];

export type RewardKey = (typeof seedRewards)[number]["key"];

export const seedEconomy = {
  exchangeRate: 15,
  levelScale: "fibonacci" as LevelScale,
};

export interface SeedNames {
  categories: Record<CategoryKey, string>;
  deeds: Record<DeedKey, string>;
  rewards: Record<RewardKey, string>;
  achievements: Record<AchievementKey, string>;
  currencyName: string;
  moneyName: string;
}
