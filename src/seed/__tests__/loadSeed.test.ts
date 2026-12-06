import { describe, expect, it } from "vitest";
import { seedLocales } from "../../i18n/i18n";
import { categoryScopedRuleTypes } from "../catalog";
import { loadSeed, type SeedTables } from "../seed";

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

function seededRows(locale: (typeof seedLocales)[number]) {
  const rowsByTable = { categories: [], achievements: [], deeds: [], rewards: [] } as Record<keyof SeedTables, StoredRow[]>;
  const tables = {
    categories: memoryTable(rowsByTable.categories),
    achievements: memoryTable(rowsByTable.achievements),
    deeds: memoryTable(rowsByTable.deeds),
    rewards: memoryTable(rowsByTable.rewards),
  } as unknown as SeedTables;
  loadSeed(locale, tables);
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
