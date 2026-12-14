import { describe, expect, it } from "vitest";
import { deedRow, memoryTable, rewardRow, storeDeedRow } from "../../commands/__tests__/memoryGroup";
import type { Achievement, Category, Deed, Member, Reward } from "../../data/data";
import { catalogFileOf, importCatalog, parseCatalogFile, type CatalogRows } from "../catalogFile";

const mentor = { id: "mentor", name: "Mentor", role: "admin" } as Member;
const ann = { id: "ann", name: "Ann", role: "player" } as Member;
const bob = { id: "bob", name: "Bob", role: "player" } as Member;

function categoryRow(id: string, name: string, side: Category["side"], parentId?: string): Category {
  return { id, name, side, parentId, icon: "star", order: 0 } as Category;
}

const sourceCategories = [
  categoryRow("chores", "Chores", "earn"),
  categoryRow("kitchen", "Kitchen", "earn", "chores"),
  categoryRow("treats", "Treats", "spend"),
];

const hero = { id: "hero", name: "Hero", stage: "public" } as Achievement;

function sourceRows(): CatalogRows {
  return {
    categories: sourceCategories,
    achievements: [hero],
    deeds: [
      storeDeedRow({ id: "dishes", name: "Dishes", categoryId: "kitchen", examples: ["Plates", "Pans"], estimate: 20, authorId: "ann" }),
      deedRow({ id: "annsDeed", name: "Ann's run", categoryId: "chores", ownerId: "ann", stage: "sponsored", origin: "written", payer: "nobody" }),
    ],
    rewards: [rewardRow({ id: "cake", name: "Cake", categoryId: "treats", gateAchievementId: "hero", gateLevel: 2, examples: ["Cupcake"] })],
  };
}

function emptyGroup(categories: Category[] = [], achievements: Achievement[] = []) {
  const rows = { categories, achievements, deeds: [] as Deed[], rewards: [] as Reward[] };
  return {
    rows,
    tables: { categories: memoryTable(rows.categories), deeds: memoryTable(rows.deeds), rewards: memoryTable(rows.rewards) },
  };
}

function roundTrip(exporter: Member, isOnlyOwn: boolean) {
  const text = JSON.stringify(catalogFileOf(sourceRows(), exporter, isOnlyOwn));
  return parseCatalogFile(text)!;
}

describe("catalog file", () => {
  it("rejects text that isn't a catalog export", () => {
    expect(parseCatalogFile("{}")).toBeUndefined();
    expect(parseCatalogFile("not json")).toBeUndefined();
  });

  it("exports only the exporter's own items when asked", () => {
    expect(roundTrip(ann, true).deeds.map((item) => item.content.name)).toEqual(["Ann's run"]);
    expect(roundTrip(mentor, true).deeds.map((item) => item.content.name)).toEqual(["Dishes"]);
  });

  it("imports into a mentor's group as public items, recreating the category path and the achievement gate", () => {
    const group = emptyGroup([], [{ ...hero, id: "hero2" }]);
    const counts = importCatalog(group.tables, roundTrip(mentor, false), group.rows, mentor, "all");
    expect(counts).toEqual({ deeds: 2, rewards: 1 });
    const kitchen = group.rows.categories.find((category) => category.name === "Kitchen")!;
    const chores = group.rows.categories.find((category) => category.name === "Chores")!;
    expect(kitchen.parentId).toBe(chores.id);
    const dishes = group.rows.deeds.find((deed) => deed.name === "Dishes")!;
    expect(dishes.categoryId).toBe(kitchen.id);
    expect(dishes).toMatchObject({ stage: "public", payer: "bank" });
    expect(dishes.ownerId).toBeUndefined();
    expect(group.rows.rewards[0]).toMatchObject({ name: "Cake", gateAchievementId: "hero2", gateLevel: 2, stage: "public" });
  });

  it("imports into a player's group as their own deeds asking the bank to pay, never creating categories", () => {
    const group = emptyGroup([categoryRow("c", "Chores", "earn"), categoryRow("s", "Sweets", "spend")]);
    importCatalog(group.tables, roundTrip(mentor, false), group.rows, bob, "all");
    expect(group.rows.categories).toHaveLength(2);
    const dishes = group.rows.deeds.find((deed) => deed.name === "Dishes")!;
    expect(dishes).toMatchObject({ categoryId: "c", ownerId: "bob", stage: "published", origin: "written", payer: "nobody", requestedPayer: "bank" });
    expect(group.rows.rewards[0]).toMatchObject({ categoryId: "s", gateAchievementId: undefined, gateLevel: undefined, ownerId: "bob" });
  });

  it("imports only the author's own items when asked", () => {
    const group = emptyGroup();
    const counts = importCatalog(group.tables, roundTrip(ann, false), group.rows, mentor, "exportersOwn");
    expect(counts).toEqual({ deeds: 1, rewards: 0 });
    expect(group.rows.deeds.map((deed) => deed.name)).toEqual(["Ann's run"]);
  });

  it("carries each deed's and reward's examples into the importing group", () => {
    const group = emptyGroup();
    importCatalog(group.tables, roundTrip(mentor, false), group.rows, mentor, "all");
    expect(group.rows.deeds.find((deed) => deed.name === "Dishes")?.examples).toEqual(["Plates", "Pans"]);
    expect(group.rows.rewards[0].examples).toEqual(["Cupcake"]);
  });

  it("leaves out who pays and where a copy came from", () => {
    const file = roundTrip(ann, true);
    for (const fieldName of ["ownerId", "stage", "origin", "payer", "sponsorId", "requestedPayer", "authorId"])
      expect(file.deeds[0].content).not.toHaveProperty(fieldName);
  });

  it("carries a deed's time estimate into the importing group", () => {
    const group = emptyGroup();
    importCatalog(group.tables, roundTrip(mentor, false), group.rows, bob, "all");
    expect(group.rows.deeds.find((deed) => deed.name === "Dishes")).toMatchObject({ estimate: 20, requestedPayer: "bank" });
    expect(group.rows.deeds.find((deed) => deed.name === "Dishes")?.authorId).toBeUndefined();
  });

  it("drops only the estimate of a deed whose estimate isn't a number of minutes", () => {
    const file = roundTrip(mentor, false);
    Object.assign(file.deeds[0].content, { estimate: "half an hour" });
    const group = emptyGroup();
    importCatalog(group.tables, file, group.rows, mentor, "all");
    const dishes = group.rows.deeds.find((deed) => deed.name === "Dishes")!;
    expect(dishes.estimate).toBeUndefined();
    expect(dishes.name).toBe("Dishes");
  });

  it("skips a deed whose content no longer fits the deed's shape", () => {
    const file = roundTrip(mentor, false);
    Object.assign(file.deeds[0].content, { coin: "diamond" });
    const group = emptyGroup();
    const counts = importCatalog(group.tables, file, group.rows, mentor, "all");
    expect(counts.deeds).toBe(1);
    expect(group.rows.deeds.map((deed) => deed.name)).toEqual(["Ann's run"]);
  });

  it("drops the goal and limit an older file still carries", () => {
    const file = roundTrip(mentor, false);
    file.deeds.forEach((item) => Object.assign(item.content, { goal: 3, limit: 2 }));
    file.rewards.forEach((item) => Object.assign(item.content, { limit: 1 }));
    const group = emptyGroup();
    importCatalog(group.tables, file, group.rows, mentor, "all");
    for (const row of [...group.rows.deeds, ...group.rows.rewards]) {
      expect(row).not.toHaveProperty("goal");
      expect(row).not.toHaveProperty("limit");
    }
  });
});
