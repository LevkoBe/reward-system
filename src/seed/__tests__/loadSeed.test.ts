import { describe, expect, it } from "vitest";
import { seedLocales } from "../../i18n/i18n";
import { deedPacks, loadSeed, rewardPacks, type SeedTables } from "../seed";
import { categoryScopedRuleTypes, seedAchievements, seedCategories, seedEconomy, type LocalizedText } from "../seedData";

type StoredRow = { id: string } & Record<string, unknown>;

function memoryTable(rows: StoredRow[]) {
  return {
    insert: (newRow: object) => {
      const row = { ...newRow, id: `row-${rows.length}` };
      rows.push(row);
      return row;
    },
    update: () => undefined,
    remove: () => undefined,
  };
}

const allPackIds = [...deedPacks, ...rewardPacks].map(({ id }) => id);

function seededRows(locale: (typeof seedLocales)[number], packIds: readonly string[] = allPackIds) {
  const rowsByTable = { categories: [], achievements: [], deeds: [], rewards: [] } as Record<keyof SeedTables, StoredRow[]>;
  const tables = {
    categories: memoryTable(rowsByTable.categories),
    achievements: memoryTable(rowsByTable.achievements),
    deeds: memoryTable(rowsByTable.deeds),
    rewards: memoryTable(rowsByTable.rewards),
  } as unknown as SeedTables;
  loadSeed(locale, tables, packIds);
  return rowsByTable;
}

describe.each(seedLocales)("loadSeed in %s", (locale) => {
  const rows = seededRows(locale);
  const categoryIds = new Set(rows.categories.map((category) => category.id));
  const achievementIds = new Set(rows.achievements.map((achievement) => achievement.id));

  it("gives every Deed a category that exists", () => {
    expect(rows.deeds.length).toBeGreaterThan(0);
    for (const deed of rows.deeds) expect(categoryIds, String(deed.name)).toContain(deed.categoryId);
  });

  it("gives every Reward a category that exists, and every gate an achievement that exists", () => {
    for (const reward of rows.rewards) {
      expect(categoryIds, String(reward.name)).toContain(reward.categoryId);
      if (reward.gateAchievementId !== undefined) expect(achievementIds).toContain(reward.gateAchievementId);
    }
  });

  it("points every category-scoped achievement rule at a category that exists", () => {
    const categoryRules = rows.achievements
      .map((achievement) => achievement.rule as { type: string; categoryId?: string })
      .filter((rule) => (categoryScopedRuleTypes as readonly string[]).includes(rule.type));
    expect(categoryRules.length).toBeGreaterThan(0);
    for (const rule of categoryRules) expect(categoryIds).toContain(rule.categoryId);
  });

  it("names every row", () => {
    for (const row of [...rows.categories, ...rows.achievements, ...rows.deeds, ...rows.rewards]) {
      expect(typeof row.name === "string" && row.name.length > 0).toBe(true);
    }
  });
});

describe("seed packs", () => {
  const categoryKeys = new Set(seedCategories.map(({ key }) => key));
  const achievementKeys = new Set(seedAchievements.map(({ key }) => key));
  const localizedTexts: LocalizedText[] = [
    ...seedCategories.map(({ name }) => name),
    ...seedAchievements.map(({ name }) => name),
    seedEconomy.currencyName,
    seedEconomy.moneyName,
    ...[...deedPacks, ...rewardPacks].flatMap((pack) => [pack.title, ...pack.items.map(({ name }) => name)]),
  ];

  it("finds the deed and reward pack files by their folders", () => {
    expect(deedPacks.map(({ id }) => id)).toContain("deeds/common/self-dev");
    expect(rewardPacks.map(({ id }) => id)).toContain("rewards/treats");
  });

  it("writes every text in every language", () => {
    for (const text of localizedTexts)
      for (const locale of seedLocales) expect(text[locale], JSON.stringify(text)).toBeTruthy();
  });

  it("names only categories and achievements that the shared files define", () => {
    for (const item of [...deedPacks, ...rewardPacks].flatMap(({ items }) => items)) expect(categoryKeys).toContain(item.category);
    for (const { gate } of rewardPacks.flatMap(({ items }) => items)) if (gate) expect(achievementKeys).toContain(gate.achievement);
  });

  it("loads a reward's price cap and its category's color", () => {
    const rows = seededRows("en", ["rewards/general"]);
    expect(rows.rewards.map(({ name, priceCap }) => [name, priceCap])).toEqual([["Toy", 1000], ["Toy", 250]]);
    expect(rows.categories.find(({ name }) => name === "General")).toMatchObject({ color: "#9f5ac4" });
  });

  it("loads only the picked packs, and only the categories they or the achievements use", () => {
    const [pickedDeedPack] = deedPacks;
    const rows = seededRows("en", [pickedDeedPack.id]);
    expect(rows.deeds.map(({ name }) => name)).toEqual(pickedDeedPack.items.map(({ name }) => name.en));
    expect(rows.rewards).toEqual([]);
    expect(rows.achievements).toHaveLength(seedAchievements.length);
    const achievementCategoryKeys = seedAchievements
      .map(({ rule }) => rule)
      .flatMap((rule) => ("category" in rule ? [rule.category] : []));
    const expectedKeys = new Set([...pickedDeedPack.items.map(({ category }) => category), ...achievementCategoryKeys]);
    const expectedNames = seedCategories.filter(({ key }) => expectedKeys.has(key)).map(({ name }) => name.en);
    expect(rows.categories.map(({ name }) => name)).toEqual(expectedNames);
  });

  it("loads nothing but the achievements and their categories when no pack is picked", () => {
    const rows = seededRows("en", []);
    expect([rows.deeds, rows.rewards]).toEqual([[], []]);
    expect(rows.categories.length).toBeLessThan(seedCategories.length);
  });
});
