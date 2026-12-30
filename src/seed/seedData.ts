import type { IconName } from "lucide-react/dynamic";
import type { SeedLocale } from "../i18n/i18n";
import type { AchievementRuleType, CoinKind, CountScope, DeedCoin, LevelScale, Period, Side } from "../rules/rules";
import achievementsFile from "./achievements.json";
import categoriesFile from "./categories.json";
import economyFile from "./economy.json";

export type LocalizedText = Record<SeedLocale, string>;

interface SeedCategory {
  key: string;
  side: Side;
  icon: IconName;
  color?: string;
  name: LocalizedText;
}

export interface SeedAchievementRule {
  type: AchievementRuleType;
  levels: number[];
  scope?: CountScope;
  deedKeys?: string[];
  streakLength?: number;
}

interface SeedAchievement {
  key: string;
  icon: IconName;
  rule: SeedAchievementRule;
  bonusRate: number;
  name: LocalizedText;
}

interface SeedEconomy {
  levelScale: LevelScale;
  currencyName: LocalizedText;
  moneyName: LocalizedText;
}

export interface SeedDeed {
  key?: string;
  name: LocalizedText;
  category: string;
  coin: DeedCoin;
  steps?: LocalizedText[];
  repeat?: Period;
  due?: Period;
}

export interface SeedReward {
  name: LocalizedText;
  category: string;
  cost: number;
  coin: CoinKind;
  priceCap?: number;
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
