import { describe, expect, it } from "vitest";
import { periodWindow } from "@levkobe/c7one-dev/progression";
import type { ReportPeriod } from "../../rules/rules";
import type { Category, LedgerEntry, Member } from "../../data/data";
import { claim } from "../../commands/commands";
import { deedRow, memoryGroup, nextTime, rewardRow, storeDeedRow } from "../../commands/__tests__/memoryGroup";
import {
  balance,
  catalogEntries,
  categoryTreeDeletionBy,
  isOneEmptyCategory,
  leaderboard,
  lifetimeEarned,
  reportWindow,
  type CatalogBranch,
  type CatalogLeaf,
} from "../derived";

function memberRow(id: string, role: Member["role"] = "player"): Member {
  return { id, name: id, role } as Member;
}

function entry(memberId: string, type: LedgerEntry["type"], amount: number, at = nextTime()): LedgerEntry {
  return { id: `${memberId}-${at}-${type}`, memberId, type, amount, coin: "copper", at } as LedgerEntry;
}

function categoryRow(id: string, parentId?: string): Category {
  return { id, name: id, parentId, side: "earn", icon: "star" } as Category;
}

const mentor = memberRow("mentor", "admin");
const ann = memberRow("ann");
const bob = memberRow("bob");

describe("leaderboard", () => {
  it("ranks players by lifetime earned, so spending never costs a place", () => {
    const ledger = [entry("ann", "earn", 30), entry("ann", "spend", -25), entry("bob", "earn", 20)];
    expect(balance("ann", ledger).copperValue()).toBeLessThan(balance("bob", ledger).copperValue());
    expect(leaderboard([bob, ann], ledger).map((standing) => [standing.member.id, standing.rank])).toEqual([
      ["ann", 1],
      ["bob", 2],
    ]);
  });

  it("counts bonuses but never transfers toward lifetime earned", () => {
    const ledger = [entry("ann", "earn", 5), entry("ann", "bonus", 3), entry("ann", "transfer", 100)];
    expect(lifetimeEarned("ann", ledger).count("copper")).toBe(8);
    expect(leaderboard([ann], ledger)[0].earned).toBe(8);
  });

  it("leaves admins and NPCs unranked, and gives tied players the same rank", () => {
    const ledger = [entry("ann", "earn", 4), entry("bob", "earn", 4), entry("mom", "earn", 99)];
    const standings = leaderboard([ann, bob, memberRow("mom", "admin"), memberRow("npc", "npc")], ledger);
    expect(standings.map((standing) => standing.member.id)).toEqual(["ann", "bob"]);
    expect(standings.map((standing) => standing.rank)).toEqual([1, 1]);
  });

  it("counts only entries from the period start on", () => {
    const start = new Date(2026, 2, 1);
    const before = new Date(start.getTime() - 1).toISOString();
    const ledger = [entry("ann", "earn", 50, before), entry("bob", "earn", 5, start.toISOString())];
    expect(leaderboard([ann, bob], ledger, periodWindow("month", start)).map((standing) => [standing.member.id, standing.earned])).toEqual([
      ["bob", 5],
      ["ann", 0],
    ]);
  });
});

describe("leaderboard periods", () => {
  it.each<[ReportPeriod, number]>([
    ["last7Days", 7],
    ["last30Days", 30],
  ])("%s covers today and the days before it, across a month's start", (period, dayCount) => {
    const firstDay = new Date(2026, 5, 3 - dayCount + 1);
    const ledger = [
      entry("ann", "earn", 50, new Date(firstDay.getTime() - 1).toISOString()),
      entry("bob", "earn", 5, firstDay.toISOString()),
      entry("bob", "earn", 2, new Date(2026, 5, 3, 23, 59).toISOString()),
    ];
    const standings = leaderboard([ann, bob], ledger, reportWindow(period, new Date(2026, 5, 3, 12)));
    expect(standings.map((standing) => [standing.member.id, standing.earned])).toEqual([
      ["bob", 7],
      ["ann", 0],
    ]);
  });
});

describe("a done Deed", () => {
  it("keeps its ledger entries and the balance they make", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "gold" });
    claim(group.tables, group.records(), "ann", deed, 1, nextTime());
    group.reviewBatch("ann", [deed], "approved");

    expect(group.ledger).toHaveLength(1);
    expect(group.ledger[0]).toMatchObject({ memberId: "ann", type: "earn", amount: 1, coin: "gold" });
    expect(balance("ann", group.ledger).count("gold")).toBe(1);
  });
});

describe("catalog editing", () => {
  const categories = [categoryRow("home"), categoryRow("kitchen", "home"), categoryRow("garden")];
  const leafOf = (row: { id: string; name: string }): CatalogLeaf => ({ value: row.id, label: row.name });

  it("shows empty categories when asked, each branch carrying its category id", () => {
    const entries = catalogEntries(categories, "earn", [], leafOf, "Uncategorized", () => true) as CatalogBranch[];
    expect(entries.map((branch) => branch.value)).toEqual(["home", "garden"]);
    expect((entries[0].items as readonly { value: string }[]).map((branch) => branch.value)).toEqual(["kitchen"]);
  });

  it("a category is empty only without child categories, Deeds or Rewards, archived ones included", () => {
    const catalog = { categories, deeds: [storeDeedRow({ categoryId: "kitchen", archived: true })], rewards: [rewardRow({ categoryId: "garden" })] };
    const isEmpty = (catalogNow: typeof catalog, index: number) => isOneEmptyCategory(categoryTreeDeletionBy(mentor, catalogNow, categories[index].id));
    expect(isEmpty(catalog, 0)).toBe(false);
    expect(isEmpty(catalog, 1)).toBe(false);
    expect(isEmpty(catalog, 2)).toBe(false);
    expect(isEmpty({ ...catalog, rewards: [] }, 2)).toBe(true);
  });

  it("holds a category's subcategories and every item under them, and nothing beside them", () => {
    const kitchenDeed = storeDeedRow({ categoryId: "kitchen" });
    const gardenReward = rewardRow({ categoryId: "garden" });
    const content = categoryTreeDeletionBy(mentor, { categories, deeds: [kitchenDeed], rewards: [gardenReward] }, "home").removed;
    expect(content.categoryIds).toEqual(["home", "kitchen"]);
    expect(content.deeds).toEqual([kitchenDeed]);
    expect(content.rewards).toEqual([]);
  });

  it("keeps players' deeds when the mentor deletes a category, with the categories that hold them", () => {
    const deeds = [storeDeedRow({ id: "common", categoryId: "kitchen" }), deedRow({ id: "anns", categoryId: "kitchen", ownerId: "ann" })];
    const deletion = categoryTreeDeletionBy(mentor, { categories: [...categories, categoryRow("attic", "home")], deeds, rewards: [] }, "home");
    expect(deletion.removed.deeds.map((deed) => deed.id)).toEqual(["common"]);
    expect(deletion.removed.categoryIds).toEqual(["attic"]);
    expect([deletion.keptItemCount, deletion.keptCategoryCount]).toEqual([1, 2]);
  });

  it("keeps a player's own empty category, and everyone else's deeds when a player deletes theirs", () => {
    const annsCategory = { ...categoryRow("den", "home"), ownerId: "ann" };
    const withDen = [...categories, annsCategory];
    expect(categoryTreeDeletionBy(mentor, { categories: withDen, deeds: [], rewards: [] }, "home").removed.categoryIds).toEqual(["kitchen"]);
    const deeds = [deedRow({ id: "anns", categoryId: "den", ownerId: "ann" }), deedRow({ id: "bobs", categoryId: "den", ownerId: "bob" })];
    const byAnn = categoryTreeDeletionBy(ann, { categories: withDen, deeds, rewards: [] }, "den");
    expect(byAnn.removed).toMatchObject({ categoryIds: [], deeds: [deeds[0]] });
  });
});
