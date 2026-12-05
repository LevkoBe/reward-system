import type { TableWriter } from "@levkobe/c7one-dev/data";
import type { NewRowIn, RowIn, TableName } from "../data/data";
import type { AchievementRule } from "../rules/rules";
import type { SeedLocale } from "../i18n/i18n";
import {
  seedAchievements,
  seedCategories,
  seedDeeds,
  seedEconomy,
  seedRewards,
  type AchievementKey,
  type CategoryKey,
  type SeedNames,
} from "./catalog";
import { en } from "./en";
import { uk } from "./uk";

type WriterOf<Name extends TableName> = TableWriter<RowIn<Name>, NewRowIn<Name>>;

export interface SeedTables {
  categories: WriterOf<"categories">;
  achievements: WriterOf<"achievements">;
  deeds: WriterOf<"deeds">;
  rewards: WriterOf<"rewards">;
}

const seedNamesByLocale: Record<SeedLocale, SeedNames> = { en, uk };

type IdByKey<Key extends string> = Record<Key, string>;

function insertCategories(names: SeedNames, categories: SeedTables["categories"]): IdByKey<CategoryKey> {
  const entries = seedCategories.map(({ key, side, icon }) => [
    key,
    categories.insert({ name: names.categories[key], side, icon }).id,
  ]);
  return Object.fromEntries(entries);
}

function ruleWithIds(rule: (typeof seedAchievements)[number]["rule"], categoryIdByKey: IdByKey<CategoryKey>): AchievementRule {
  if (rule.type !== "countIn") return { ...rule, levels: [...rule.levels] } as AchievementRule;
  return { type: "countIn", categoryId: categoryIdByKey[rule.category], levels: [...rule.levels] };
}

function insertAchievements(
  names: SeedNames,
  achievements: SeedTables["achievements"],
  categoryIdByKey: IdByKey<CategoryKey>,
): IdByKey<AchievementKey> {
  const entries = seedAchievements.map(({ key, icon, rule, bonusPerLevel }) => [
    key,
    achievements.insert({
      name: names.achievements[key],
      icon,
      rule: ruleWithIds(rule, categoryIdByKey),
      bonusPerLevel,
    }).id,
  ]);
  return Object.fromEntries(entries);
}

function insertDeeds(names: SeedNames, deeds: SeedTables["deeds"], categoryIdByKey: IdByKey<CategoryKey>): void {
  for (const { key, category, kind, bills } of seedDeeds) {
    deeds.insert({ name: names.deeds[key], categoryId: categoryIdByKey[category], kind, bills, archived: false });
  }
}

function insertRewards(
  names: SeedNames,
  rewards: SeedTables["rewards"],
  categoryIdByKey: IdByKey<CategoryKey>,
  achievementIdByKey: IdByKey<AchievementKey>,
): void {
  for (const reward of seedRewards) {
    const gate = "gate" in reward ? reward.gate : undefined;
    rewards.insert({
      name: names.rewards[reward.key],
      categoryId: categoryIdByKey[reward.category],
      cost: reward.cost,
      gateAchievementId: gate && achievementIdByKey[gate.achievement],
      gateLevel: gate?.level,
      oneOff: false,
      archived: false,
    });
  }
}

export function loadSeed(locale: SeedLocale, tables: SeedTables): void {
  const names = seedNamesByLocale[locale];
  const categoryIdByKey = insertCategories(names, tables.categories);
  const achievementIdByKey = insertAchievements(names, tables.achievements, categoryIdByKey);
  insertDeeds(names, tables.deeds, categoryIdByKey);
  insertRewards(names, tables.rewards, categoryIdByKey, achievementIdByKey);
}

export function seedSettingsOf(locale: SeedLocale) {
  const { currencyName, moneyName } = seedNamesByLocale[locale];
  return { ...seedEconomy, currencyName, moneyName };
}
