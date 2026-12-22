import { describe, expect, it } from "vitest";
import { deedRow, memoryTable, rewardRow, storeDeedRow } from "../../commands/__tests__/memoryGroup";
import type { Achievement, Category, Deed, Member, Order, Reward } from "../../data/data";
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

const hero = { id: "hero", name: "Hero", icon: "star", rule: { type: "manual", levels: [1, 2] }, bonusRate: 10, stage: "public", revision: 0 } as Achievement;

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
  const rows = { categories, achievements, deeds: [] as Deed[], rewards: [] as Reward[], orders: [] as Order[] };
  return {
    rows,
    tables: {
      categories: memoryTable(rows.categories),
      deeds: memoryTable(rows.deeds),
      rewards: memoryTable(rows.rewards),
      achievements: memoryTable(rows.achievements),
    },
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
    const counts = importCatalog(group.tables, roundTrip(mentor, false), group.rows, mentor, { scope: "all", mode: "add" });
    expect(counts).toEqual({ deeds: 2, rewards: 1, achievements: 1 });
    expect(group.rows.achievements.map((achievement) => achievement.id)).toEqual(["hero2"]);
    const kitchen = group.rows.categories.find((category) => category.name === "Kitchen")!;
    const chores = group.rows.categories.find((category) => category.name === "Chores")!;
    expect(kitchen.parentId).toBe(chores.id);
    const dishes = group.rows.deeds.find((deed) => deed.name === "Dishes")!;
    expect(dishes.categoryId).toBe(kitchen.id);
    expect(dishes).toMatchObject({ stage: "public", payer: "bank" });
    expect(dishes.ownerId).toBeUndefined();
    expect(group.rows.rewards[0]).toMatchObject({ name: "Cake", gateAchievementId: "hero2", gateLevel: 2, stage: "public" });
  });

  it("imports into a player's group as their own draft deeds, never creating categories", () => {
    const group = emptyGroup([categoryRow("c", "Chores", "earn"), categoryRow("s", "Sweets", "spend")]);
    importCatalog(group.tables, roundTrip(mentor, false), group.rows, bob, { scope: "all", mode: "add" });
    expect(group.rows.categories).toHaveLength(2);
    const dishes = group.rows.deeds.find((deed) => deed.name === "Dishes")!;
    expect(dishes).toMatchObject({ categoryId: "c", ownerId: "bob", stage: "private", origin: "written", payer: "nobody", requestedPayer: "nobody" });
    expect(group.rows.rewards[0]).toMatchObject({ categoryId: "s", gateAchievementId: undefined, gateLevel: undefined, ownerId: "bob" });
  });

  it("imports only the author's own items when asked", () => {
    const group = emptyGroup();
    const counts = importCatalog(group.tables, roundTrip(ann, false), group.rows, mentor, { scope: "exportersOwn", mode: "add" });
    expect(counts).toEqual({ deeds: 1, rewards: 0, achievements: 0 });
    expect(group.rows.deeds.map((deed) => deed.name)).toEqual(["Ann's run"]);
  });

  it("carries each deed's and reward's examples into the importing group", () => {
    const group = emptyGroup();
    importCatalog(group.tables, roundTrip(mentor, false), group.rows, mentor, { scope: "all", mode: "add" });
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
    importCatalog(group.tables, roundTrip(mentor, false), group.rows, bob, { scope: "all", mode: "add" });
    expect(group.rows.deeds.find((deed) => deed.name === "Dishes")).toMatchObject({ estimate: 20 });
    expect(group.rows.deeds.find((deed) => deed.name === "Dishes")?.authorId).toBeUndefined();
  });

  it("drops only the estimate of a deed whose estimate isn't a number of minutes", () => {
    const file = roundTrip(mentor, false);
    Object.assign(file.deeds[0].content, { estimate: "half an hour" });
    const group = emptyGroup();
    importCatalog(group.tables, file, group.rows, mentor, { scope: "all", mode: "add" });
    const dishes = group.rows.deeds.find((deed) => deed.name === "Dishes")!;
    expect(dishes.estimate).toBeUndefined();
    expect(dishes.name).toBe("Dishes");
  });

  it("skips a deed whose content no longer fits the deed's shape", () => {
    const file = roundTrip(mentor, false);
    Object.assign(file.deeds[0].content, { coin: "diamond" });
    const group = emptyGroup();
    const counts = importCatalog(group.tables, file, group.rows, mentor, { scope: "all", mode: "add" });
    expect(counts.deeds).toBe(1);
    expect(group.rows.deeds.map((deed) => deed.name)).toEqual(["Ann's run"]);
  });

  it("carries a custom deed's schedule, and skips a custom deed whose schedule isn't a cron pattern", () => {
    const file = roundTrip(mentor, false);
    Object.assign(file.deeds[0].content, { repeat: "custom", schedule: "0 0 * * 1,3,5" });
    Object.assign(file.deeds[1].content, { repeat: "custom", schedule: "every Monday" });
    const group = emptyGroup();
    const counts = importCatalog(group.tables, file, group.rows, mentor, { scope: "all", mode: "add" });
    expect(counts.deeds).toBe(1);
    expect(group.rows.deeds).toEqual([expect.objectContaining({ name: "Dishes", repeat: "custom", schedule: "0 0 * * 1,3,5" })]);
  });

  it("drops the goal and limit an older file still carries", () => {
    const file = roundTrip(mentor, false);
    file.deeds.forEach((item) => Object.assign(item.content, { goal: 3, limit: 2 }));
    file.rewards.forEach((item) => Object.assign(item.content, { limit: 1 }));
    const group = emptyGroup();
    importCatalog(group.tables, file, group.rows, mentor, { scope: "all", mode: "add" });
    for (const row of [...group.rows.deeds, ...group.rows.rewards]) {
      expect(row).not.toHaveProperty("goal");
      expect(row).not.toHaveProperty("limit");
    }
  });

  it("carries an achievement with its rule's category into a new group", () => {
    const counter = { ...hero, id: "counter", name: "Dish washer", rule: { type: "countIn", categoryId: "kitchen", levels: [5] } } as Achievement;
    const rows = { ...sourceRows(), achievements: [counter] };
    const file = parseCatalogFile(JSON.stringify(catalogFileOf(rows, mentor, false)))!;
    const group = emptyGroup();
    importCatalog(group.tables, file, group.rows, mentor, { scope: "all", mode: "add" });
    const kitchen = group.rows.categories.find((category) => category.name === "Kitchen")!;
    expect(group.rows.achievements).toEqual([
      expect.objectContaining({ name: "Dish washer", stage: "public", rule: { type: "countIn", categoryId: kitchen.id, levels: [5] } }),
    ]);
  });

  it("replaces the store: public items go, an ordered reward is archived, a same-named achievement keeps its id", () => {
    const group = emptyGroup(sourceCategories.map((category) => ({ ...category })), [
      { ...hero, id: "oldHero", bonusRate: 5 },
      { ...hero, id: "gone", name: "Gone" },
    ]);
    group.rows.deeds.push(storeDeedRow({ id: "oldDeed", name: "Old deed" }), deedRow({ id: "annsCopy", name: "Ann's copy", ownerId: "ann" }));
    group.rows.rewards.push(rewardRow({ id: "ordered", name: "Ordered" }), rewardRow({ id: "unordered", name: "Unordered" }));
    group.rows.orders.push({ id: "order", memberId: "ann", rewardId: "ordered", placed: true, at: "2026-01-01T00:00:00Z" } as Order);

    importCatalog(group.tables, roundTrip(mentor, false), group.rows, mentor, { scope: "all", mode: "replaceStore" });

    expect(group.rows.deeds.map((deed) => deed.name)).toEqual(["Ann's copy", "Dishes", "Ann's run"]);
    expect(group.rows.rewards.map((reward) => [reward.name, reward.archived])).toEqual([["Ordered", true], ["Cake", false]]);
    expect(group.rows.achievements).toEqual([expect.objectContaining({ id: "oldHero", bonusRate: 10 })]);
    expect(group.rows.rewards[1].gateAchievementId).toBe("oldHero");
  });

  it("lets only the admin replace the store", () => {
    const group = emptyGroup();
    group.rows.deeds.push(storeDeedRow({ id: "oldDeed", name: "Old deed" }));
    importCatalog(group.tables, roundTrip(mentor, false), group.rows, bob, { scope: "all", mode: "replaceStore" });
    expect(group.rows.deeds.map((deed) => deed.name)).toContain("Old deed");
  });
});
