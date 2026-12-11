import type { IconName } from "lucide-react/dynamic";
import type {
  AchievementRule,
  CoinKind,
  Period,
  DeedList,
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
  coin: CoinKind;
}

export const seedAchievements = [
  {
    key: "livingLegend",
    icon: "sparkles",
    rule: { type: "count", scope: "all", levels: [1, 10, 25, 50, 100] },
    bonusPerLevel: 4,
    coin: "silver",
  },
  {
    key: "firstSteps",
    icon: "footprints",
    rule: { type: "distinct", of: "deeds", levels: [1, 5, 13, 34] },
    bonusPerLevel: 2,
    coin: "bronze",
  },
  {
    key: "explorer",
    icon: "binoculars",
    rule: { type: "distinct", of: "categories", levels: [1, 3, 7] },
    bonusPerLevel: 4,
    coin: "bronze",
  },
  {
    key: "streakKeeper",
    icon: "link",
    rule: { type: "streak", levels: [3, 7, 14, 30, 90] },
    bonusPerLevel: 3,
    coin: "silver",
  },
  {
    key: "habitGuardian",
    icon: "shield",
    rule: { type: "parallelStreaks", days: 7, levels: [2, 3, 5] },
    bonusPerLevel: 3,
    coin: "silver",
  },
  {
    key: "anotherBrick",
    icon: "brick-wall",
    rule: { type: "count", scope: "eachDeed", levels: [5, 13, 34, 89] },
    bonusPerLevel: 5,
    coin: "bronze",
  },
  {
    key: "masterInTraining",
    icon: "medal",
    rule: { type: "count", scope: "eachCategory", levels: [20, 55, 144] },
    bonusPerLevel: 3,
    coin: "silver",
  },
  {
    key: "reliableHelper",
    icon: "handshake",
    rule: { type: "countIn", category: "chores", levels: [1, 3, 13, 34] },
    bonusPerLevel: 3,
    coin: "bronze",
  },
  {
    key: "missionAccomplished",
    icon: "flag",
    rule: { type: "countIn", category: "quests", levels: [1, 3, 8] },
    bonusPerLevel: 5,
    coin: "silver",
  },
  {
    key: "lifelongLearner",
    icon: "infinity",
    rule: { type: "countIn", category: "learning", levels: [1, 5, 13, 34] },
    bonusPerLevel: 5,
    coin: "bronze",
  },
  {
    key: "trialConqueror",
    icon: "trophy",
    rule: { type: "trials", category: "challenges", levels: [1, 3, 8] },
    bonusPerLevel: 2,
    coin: "silver",
  },
  {
    key: "victor",
    icon: "swords",
    rule: { type: "betsWon", levels: [1, 3, 8] },
    bonusPerLevel: 2,
    coin: "silver",
  },
  {
    key: "legend",
    icon: "crown",
    rule: { type: "achievements", levels: [5, 10, 25] },
    bonusPerLevel: 7,
    coin: "silver",
  },
  {
    key: "workWellDone",
    icon: "hammer",
    rule: { type: "manual", levels: [1, 3, 8] },
    bonusPerLevel: 3,
    coin: "bronze",
  },
  {
    key: "mountainClimber",
    icon: "mountain-snow",
    rule: { type: "manual", levels: [1, 3] },
    bonusPerLevel: 5,
    coin: "silver",
  },
  {
    key: "risingTalent",
    icon: "trending-up",
    rule: { type: "manual", levels: [1, 3] },
    bonusPerLevel: 3,
    coin: "silver",
  },
  {
    key: "fearless",
    icon: "zap",
    rule: { type: "manual", levels: [1, 3, 8] },
    bonusPerLevel: 3,
    coin: "silver",
  },
  {
    key: "neverBackDown",
    icon: "rotate-ccw",
    rule: { type: "manual", levels: [1, 3, 8] },
    bonusPerLevel: 5,
    coin: "bronze",
  },
  {
    key: "hero",
    icon: "award",
    rule: { type: "manual", levels: [1, 3, 8] },
    bonusPerLevel: 5,
    coin: "bronze",
  },
  {
    key: "pathfinder",
    icon: "map",
    rule: { type: "manual", levels: [1, 3, 8] },
    bonusPerLevel: 5,
    coin: "bronze",
  },
] as const satisfies readonly SeedAchievement[];

export type AchievementKey = (typeof seedAchievements)[number]["key"];

export interface SeedDeed {
  key: string;
  category: CategoryKey;
  coin: CoinKind;
  repeat?: Period;
  due?: Period;
  list?: DeedList;
}

export const seedDeeds = [
  {
    key: "assignedChore",
    category: "chores",
    repeat: "day",
    coin: "bronze",
  },
  { key: "selfStartedChore", category: "chores", repeat: "day", coin: "bronze" },
  {
    key: "assignedQuest",
    category: "quests",
    coin: "gold",
  },
  {
    key: "winChallenge",
    category: "challenges",
    repeat: "day",
    coin: "silver",
  },
  { key: "scaryThing", category: "challenges", coin: "gold" },
  { key: "avoidedThing", category: "challenges", coin: "gold" },
  { key: "teachSkill", category: "learning", repeat: "day", coin: "silver" },
  { key: "learnSkill", category: "learning", repeat: "day", coin: "silver" },
  { key: "exercise", category: "habits", repeat: "day", coin: "bronze" },
  { key: "earlyRising", category: "habits", repeat: "day", coin: "copper" },
  { key: "teeth", category: "habits", repeat: "day", coin: "copper" },
  { key: "retry", category: "habits", repeat: "day", coin: "silver" },
  { key: "homework", category: "milestones", repeat: "day", coin: "bronze" },
  { key: "gradeUp", category: "milestones", coin: "gold" },
  { key: "bigProject", category: "milestones", coin: "unique" },
  { key: "frustration", category: "selfDev", repeat: "day", coin: "silver" },
  { key: "conflict", category: "selfDev", repeat: "day", coin: "gold" },
  { key: "ownedMistake", category: "selfDev", repeat: "day", coin: "silver" },
  {
    key: "takeOutTrash",
    category: "chores",
    coin: "bronze",
    due: "week",
  },
  {
    key: "tidyRoom",
    category: "chores",
    coin: "gold",
    due: "week",
  },
  {
    key: "practiceInstrument",
    category: "learning",
    coin: "bronze",
    due: "day",
  },
  {
    key: "buildBirdhouse",
    category: "quests",
    list: "important-not-urgent",
    coin: "unique",
  },
  {
    key: "learnToCook",
    category: "learning",
    list: "important-not-urgent",
    coin: "gold",
  },
] as const satisfies readonly SeedDeed[];

export type DeedKey = (typeof seedDeeds)[number]["key"];

interface SeedReward {
  key: string;
  category: CategoryKey;
  cost: number;
  coin: CoinKind;
  gate?: { achievement: AchievementKey; level: number };
}

export const seedRewards = [
  { key: "extraTreat", category: "treats", cost: middleOf(1, 3), coin: "silver" },
  { key: "chooseDinner", category: "treats", cost: 5, coin: "silver" },
  { key: "movieOuting", category: "treats", cost: 2, coin: "gold" },
  { key: "frisbee", category: "sportsOutdoor", cost: 3, coin: "silver" },
  { key: "ball", category: "sportsOutdoor", cost: 2, coin: "gold" },
  { key: "badminton", category: "sportsOutdoor", cost: 3, coin: "gold" },
  { key: "swimGoggles", category: "sportsOutdoor", cost: 4, coin: "silver" },
  { key: "swimSet", category: "sportsOutdoor", cost: 1, coin: "unique" },
  { key: "tennisRacket", category: "sportsOutdoor", cost: 4, coin: "gold" },
  { key: "bikeUpgrade", category: "sportsOutdoor", cost: 4, coin: "gold" },
  { key: "skateUpgrade", category: "sportsOutdoor", cost: 4, coin: "gold" },
  { key: "foamSword", category: "playFighting", cost: 5, coin: "silver" },
  { key: "safetyGlasses", category: "playFighting", cost: 3, coin: "silver" },
  { key: "blaster", category: "playFighting", cost: 1, coin: "unique" },
  { key: "blasterAmmo", category: "playFighting", cost: 3, coin: "silver" },
  { key: "blasterLoadout", category: "playFighting", cost: 3, coin: "unique" },
  { key: "phoneAccessory", category: "devicesTech", cost: 2, coin: "gold" },
  { key: "headphones", category: "devicesTech", cost: 4, coin: "unique" },
  { key: "videoGame", category: "devicesTech", cost: 3, coin: "unique" },
  {
    key: "smartphone",
    category: "devicesTech",
    cost: 30,
    coin: "unique",
    gate: { achievement: "streakKeeper", level: 4 },
  },
  {
    key: "laptop",
    category: "devicesTech",
    cost: 67,
    coin: "unique",
    gate: { achievement: "streakKeeper", level: 5 },
  },
  { key: "gameTitle", category: "promotions", cost: middleOf(1, 3), coin: "gold" },
  { key: "pickActivity", category: "control", cost: 5, coin: "silver" },
  {
    key: "pickOuting",
    category: "control",
    cost: 4,
    coin: "gold",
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
