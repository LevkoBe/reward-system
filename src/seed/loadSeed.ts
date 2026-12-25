import { bankStoreOwnership, dueOnFor, publicOwnership } from "../derived/derived";
import type { WriterOf } from "../commands/writers";
import { newDeedDefaults } from "../rules/rules";
import type { SeedLocale } from "../i18n/i18n";
import {
  deedPacks,
  rewardPacks,
  seedAchievements,
  seedCategories,
  seedEconomy,
  type SeedDeed,
  type SeedPack,
  type SeedReward,
} from "./seedData";

export interface SeedTables {
  categories: WriterOf<"categories">;
  achievements: WriterOf<"achievements">;
  deeds: WriterOf<"deeds">;
  rewards: WriterOf<"rewards">;
}

type IdByKey = Record<string, string>;

function insertCategories(locale: SeedLocale, categories: SeedTables["categories"], usedKeys: ReadonlySet<string>): IdByKey {
  const usedCategories = seedCategories.filter(({ key }) => usedKeys.has(key));
  const entries = usedCategories.map(({ key, side, icon, color, name }, order) => [
    key,
    categories.insert({ name: name[locale], side, icon, color, order }).id,
  ]);
  return Object.fromEntries(entries);
}

function insertAchievements(locale: SeedLocale, achievements: SeedTables["achievements"]): IdByKey {
  const entries = seedAchievements.map(({ key, icon, rule, bonusRate, name }) => [
    key,
    achievements.insert({
      name: name[locale],
      icon,
      rule,
      bonusRate,
      ...publicOwnership,
    }).id,
  ]);
  return Object.fromEntries(entries);
}

function dueOf(deed: SeedDeed, today: Date) {
  return deed.due ? { dueOn: dueOnFor(deed.due, today) } : {};
}

function insertDeeds(locale: SeedLocale, seedDeeds: readonly SeedDeed[], deeds: SeedTables["deeds"], categoryIdByKey: IdByKey): void {
  const today = new Date();
  const createdAt = today.toISOString();
  seedDeeds.forEach((deed, order) => {
    deeds.insert({
      name: deed.name[locale],
      categoryId: categoryIdByKey[deed.category],
      coin: deed.coin,
      repeat: deed.repeat ?? "never",
      ...dueOf(deed, today),
      ...newDeedDefaults,
      ...bankStoreOwnership,
      order,
      archived: false,
      createdAt,
    });
  });
}

function insertRewards(
  locale: SeedLocale,
  seedRewards: readonly SeedReward[],
  rewards: SeedTables["rewards"],
  categoryIdByKey: IdByKey,
  achievementIdByKey: IdByKey,
): void {
  seedRewards.forEach((reward, order) => {
    rewards.insert({
      name: reward.name[locale],
      categoryId: categoryIdByKey[reward.category],
      cost: reward.cost,
      coin: reward.coin,
      priceCap: reward.priceCap,
      gateAchievementId: reward.gate && achievementIdByKey[reward.gate.achievement],
      gateLevel: reward.gate?.level,
      ...publicOwnership,
      order,
      archived: false,
    });
  });
}

function itemsOfPickedPacks<Item>(packs: readonly SeedPack<Item>[], pickedPackIds: ReadonlySet<string>): Item[] {
  return packs.filter(({ id }) => pickedPackIds.has(id)).flatMap(({ items }) => items);
}

export function loadSeed(locale: SeedLocale, tables: SeedTables, packIds: readonly string[]): void {
  const pickedPackIds = new Set(packIds);
  const deeds = itemsOfPickedPacks(deedPacks, pickedPackIds);
  const rewards = itemsOfPickedPacks(rewardPacks, pickedPackIds);
  const usedCategoryKeys = new Set([...deeds, ...rewards].map(({ category }) => category));
  const categoryIdByKey = insertCategories(locale, tables.categories, usedCategoryKeys);
  const achievementIdByKey = insertAchievements(locale, tables.achievements);
  insertDeeds(locale, deeds, tables.deeds, categoryIdByKey);
  insertRewards(locale, rewards, tables.rewards, categoryIdByKey, achievementIdByKey);
}

export function seedSettingsOf(locale: SeedLocale) {
  const { levelScale, currencyName, moneyName } = seedEconomy;
  return { levelScale, currencyName: currencyName[locale], moneyName: moneyName[locale], starBonus: 1, starBonusCoin: "bronze" } as const;
}
