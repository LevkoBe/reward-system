import { bankStoreOwnership, dueOnFor, publicOwnership } from "../derived/derived";
import type { WriterOf } from "../commands/writers";
import { newDeedDefaults, type AchievementRule } from "../rules/rules";
import type { SeedLocale } from "../i18n/i18n";
import {
  categoryScopedRuleTypes,
  seedAchievements,
  seedCategories,
  seedDeeds,
  seedEconomy,
  seedRewards,
  type AchievementKey,
  type CategoryKey,
  type DeedKey,
  type SeedCategoryScopedRule,
  type SeedDeed,
  type SeedNames,
} from "./catalog";
import { en } from "./en";
import { uk } from "./uk";

export interface SeedTables {
  categories: WriterOf<"categories">;
  achievements: WriterOf<"achievements">;
  deeds: WriterOf<"deeds">;
  rewards: WriterOf<"rewards">;
}

const seedNamesByLocale: Record<SeedLocale, SeedNames> = { en, uk };

type IdByKey<Key extends string> = Record<Key, string>;

function insertCategories(
  names: SeedNames,
  categories: SeedTables["categories"],
): IdByKey<CategoryKey> {
  const entries = seedCategories.map(({ key, side, icon }, order) => [
    key,
    categories.insert({ name: names.categories[key], side, icon, order }).id,
  ]);
  return Object.fromEntries(entries);
}

type SeedRule = (typeof seedAchievements)[number]["rule"];

function isCategoryScoped(
  rule: SeedRule,
): rule is Extract<SeedRule, SeedCategoryScopedRule> {
  return (categoryScopedRuleTypes as readonly string[]).includes(rule.type);
}

function ruleWithIds(
  rule: SeedRule,
  categoryIdByKey: IdByKey<CategoryKey>,
): AchievementRule {
  if (!isCategoryScoped(rule))
    return { ...rule, levels: [...rule.levels] } as AchievementRule;
  return {
    type: rule.type,
    categoryId: categoryIdByKey[rule.category],
    levels: [...rule.levels],
  };
}


function insertAchievements(
  names: SeedNames,
  achievements: SeedTables["achievements"],
  categoryIdByKey: IdByKey<CategoryKey>,
): IdByKey<AchievementKey> {
  const entries = seedAchievements.map(({ key, icon, rule, bonusPerLevel, coin }) => [
    key,
    achievements.insert({
      name: names.achievements[key],
      icon,
      rule: ruleWithIds(rule, categoryIdByKey),
      bonusPerLevel,
      coin,
      ...publicOwnership,
    }).id,
  ]);
  return Object.fromEntries(entries);
}

function dueOf(deed: SeedDeed, today: Date) {
  return deed.due ? { dueOn: dueOnFor(deed.due, today) } : {};
}

function insertDeeds(
  names: SeedNames,
  deeds: SeedTables["deeds"],
  categoryIdByKey: IdByKey<CategoryKey>,
): void {
  const today = new Date();
  const createdAt = today.toISOString();
  seedDeeds.forEach((deed: SeedDeed, order) => {
    deeds.insert({
      name: names.deeds[deed.key as DeedKey],
      categoryId: categoryIdByKey[deed.category],
      coin: deed.coin,
      repeat: deed.repeat ?? "never",
      list: deed.list ?? "plan",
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
  names: SeedNames,
  rewards: SeedTables["rewards"],
  categoryIdByKey: IdByKey<CategoryKey>,
  achievementIdByKey: IdByKey<AchievementKey>,
): void {
  seedRewards.forEach((reward, order) => {
    const gate = "gate" in reward ? reward.gate : undefined;
    rewards.insert({
      name: names.rewards[reward.key],
      categoryId: categoryIdByKey[reward.category],
      cost: reward.cost,
      coin: reward.coin,
      gateAchievementId: gate && achievementIdByKey[gate.achievement],
      gateLevel: gate?.level,
      ...publicOwnership,
      order,
      archived: false,
    });
  });
}

export function loadSeed(locale: SeedLocale, tables: SeedTables): void {
  const names = seedNamesByLocale[locale];
  const categoryIdByKey = insertCategories(names, tables.categories);
  const achievementIdByKey = insertAchievements(
    names,
    tables.achievements,
    categoryIdByKey,
  );
  insertDeeds(names, tables.deeds, categoryIdByKey);
  insertRewards(names, tables.rewards, categoryIdByKey, achievementIdByKey);
}

export function seedSettingsOf(locale: SeedLocale) {
  const { currencyName, moneyName } = seedNamesByLocale[locale];
  return { ...seedEconomy, currencyName, moneyName };
}
