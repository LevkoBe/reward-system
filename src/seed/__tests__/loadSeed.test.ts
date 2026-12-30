import { describe, expect, it } from "vitest";
import { seedLocales } from "../../i18n/i18n";
import { isAchievementRule } from "../../rules/rules";
import { deedPacks, loadSeed, rewardPacks, type SeedTables } from "../seed";
import { seedAchievements, seedCategories, seedEconomy, type LocalizedText } from "../seedData";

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
    ...[...deedPacks, ...rewardPacks].flatMap((pack) => [pack.title, ...pack.items.flatMap((item) => [item.name, ...("steps" in item ? (item.steps ?? []) : [])])]),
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

  it("loads only the picked packs, and only the categories they use", () => {
    const [pickedDeedPack] = deedPacks;
    const rows = seededRows("en", [pickedDeedPack.id]);
    expect(rows.deeds.map(({ name }) => name)).toEqual(pickedDeedPack.items.map(({ name }) => name.en));
    expect(rows.rewards).toEqual([]);
    const expectedKeys = new Set(pickedDeedPack.items.map(({ category }) => category));
    const expectedNames = seedCategories.filter(({ key }) => expectedKeys.has(key)).map(({ name }) => name.en);
    expect(rows.categories.map(({ name }) => name)).toEqual(expectedNames);
  });

  it("loads nothing but the achievements that need no chosen deed when no pack is picked", () => {
    const rows = seededRows("en", []);
    expect([rows.categories, rows.deeds, rows.rewards]).toEqual([[], [], []]);
    expect(rows.achievements.map(({ name }) => name)).toContain("Living Legend");
    expect(rows.achievements.map(({ name }) => name)).not.toContain("Never Back Down");
  });

  it("points an achievement on chosen deeds at the deeds it loaded", () => {
    const rows = seededRows("en", ["deeds/common/goals"]);
    const deedIdOf = (deedName: string) => rows.deeds.find(({ name }) => name === deedName)?.id;
    const ruleOf = (achievementName: string) => rows.achievements.find(({ name }) => name === achievementName)?.rule;
    expect(ruleOf("Never Back Down")).toMatchObject({ scope: "chosenDeeds", deedIds: [deedIdOf("Restart a failed project")] });
    expect(ruleOf("Weekly Oracle")).toMatchObject({ type: "streak", deedIds: [deedIdOf("Weekly goals")] });
  });

  it("gives every achievement a complete rule", () => {
    for (const { name, rule } of seededRows("en").achievements) expect(isAchievementRule(rule), String(name)).toBe(true);
  });
});
