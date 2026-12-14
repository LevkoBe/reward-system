import type { IconName } from "lucide-react/dynamic";
import type { SeedLocale } from "../i18n/i18n";
import type { AchievementRule, CoinKind, DeedList, LevelScale, Period, Side } from "../rules/rules";
import achievementsFile from "./achievements.json";
import categoriesFile from "./categories.json";
import economyFile from "./economy.json";

export type LocalizedText = Record<SeedLocale, string>;

export interface SeedCategory {
  key: string;
  side: Side;
  icon: IconName;
  name: LocalizedText;
}

type CategoryScopedRule = Extract<AchievementRule, { categoryId: string }>;

export const categoryScopedRuleTypes = [
  "countIn",
  "trials",
] as const satisfies readonly CategoryScopedRule["type"][];

export interface SeedCategoryScopedRule {
  type: CategoryScopedRule["type"];
  category: string;
  levels: number[];
}

export type SeedRule = Exclude<AchievementRule, CategoryScopedRule> | SeedCategoryScopedRule;

export interface SeedAchievement {
  key: string;
  icon: IconName;
  rule: SeedRule;
  bonusPerLevel: number;
  coin: CoinKind;
  name: LocalizedText;
}

export interface SeedEconomy {
  exchangeRate: number;
  levelScale: LevelScale;
  currencyName: LocalizedText;
  moneyName: LocalizedText;
}

export interface SeedDeed {
  name: LocalizedText;
  category: string;
  coin: CoinKind;
  repeat?: Period;
  due?: Period;
  list?: DeedList;
}

export interface SeedReward {
  name: LocalizedText;
  category: string;
  cost: number;
  coin: CoinKind;
  gate?: { achievement: string; level: number };
}

interface SeedPackFile<Item> {
  title: LocalizedText;
  items: Item[];
}

export interface SeedPack<Item> extends SeedPackFile<Item> {
  id: string;
}

function packsOf<Item>(fileByPath: Record<string, SeedPackFile<Item>>): SeedPack<Item>[] {
  return Object.entries(fileByPath).map(([path, file]) => ({ id: path.replace(/^\.\//, "").replace(/\.json$/, ""), ...file }));
}

export const seedCategories = categoriesFile as SeedCategory[];
export const seedAchievements = achievementsFile as SeedAchievement[];
export const seedEconomy = economyFile as SeedEconomy;

export const deedPacks = packsOf(
  import.meta.glob<SeedPackFile<SeedDeed>>("./deeds/**/*.json", { eager: true, import: "default" }),
);
export const rewardPacks = packsOf(
  import.meta.glob<SeedPackFile<SeedReward>>("./rewards/**/*.json", { eager: true, import: "default" }),
);
