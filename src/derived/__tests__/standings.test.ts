import { describe, expect, it } from "vitest";
import type { Category, LedgerEntry, Member } from "../../data/data";
import { claim, review } from "../../commands/commands";
import { deedRow, memoryGroup, nextTime, rewardRow } from "../../commands/__tests__/memoryGroup";
import {
  balance,
  catalogEntries,
  isEmptyCategory,
  leaderboard,
  lifetimeEarned,
  periodStart,
  visibleDeeds,
  type CatalogLeaf,
} from "../derived";

function memberRow(id: string, role: Member["role"] = "player"): Member {
  return { id, name: id, role } as Member;
}

function entry(memberId: string, type: LedgerEntry["type"], amount: number, at = nextTime()): LedgerEntry {
  return { id: `${memberId}-${at}-${type}`, memberId, type, amount, at } as LedgerEntry;
}

function categoryRow(id: string, parentId?: string): Category {
  return { id, name: id, parentId, side: "earn", icon: "star" } as Category;
}

const ann = memberRow("ann");
const bob = memberRow("bob");

describe("leaderboard", () => {
  it("ranks players by lifetime earned, so spending never costs a place", () => {
    const ledger = [entry("ann", "earn", 30), entry("ann", "spend", -25), entry("bob", "earn", 20)];
    expect(balance("ann", ledger)).toBeLessThan(balance("bob", ledger));
    expect(leaderboard([bob, ann], ledger).map((standing) => [standing.member.id, standing.rank])).toEqual([
      ["ann", 1],
      ["bob", 2],
    ]);
  });

  it("counts bonuses but never transfers toward lifetime earned", () => {
    const ledger = [entry("ann", "earn", 5), entry("ann", "bonus", 3), entry("ann", "transfer", 100)];
    expect(lifetimeEarned("ann", ledger)).toBe(8);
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
    expect(leaderboard([ann, bob], ledger, start).map((standing) => [standing.member.id, standing.earned])).toEqual([
      ["bob", 5],
      ["ann", 0],
    ]);
  });
});

describe("periodStart", () => {
  it("all time has no start", () => {
    expect(periodStart("all", new Date(2026, 4, 20))).toBeUndefined();
  });

  it("this month starts at local midnight on the 1st, also on the 1st itself", () => {
    expect(periodStart("month", new Date(2026, 4, 20, 15))).toEqual(new Date(2026, 4, 1));
    expect(periodStart("month", new Date(2026, 4, 1, 0, 0, 1))).toEqual(new Date(2026, 4, 1));
  });

  it("this week starts on Monday: Monday and Sunday belong to the week that starts that Monday", () => {
    const monday = new Date(2026, 4, 18);
    expect(periodStart("week", new Date(2026, 4, 18, 9))).toEqual(monday);
    expect(periodStart("week", new Date(2026, 4, 24, 23, 59))).toEqual(monday);
    expect(periodStart("week", new Date(2026, 4, 25, 0, 0))).toEqual(new Date(2026, 4, 25));
  });

  it("a week that starts in the previous month crosses the month boundary", () => {
    expect(periodStart("week", new Date(2026, 6, 2))).toEqual(new Date(2026, 5, 29));
  });
});

describe("archiving a Deed", () => {
  it("hides it from Earn but keeps its ledger entries and the balance they make", () => {
    const group = memoryGroup();
    const deed = deedRow({ bills: 4 });
    claim(group.tables, group.records(), "ann", deed, 1, nextTime());
    review(group.tables, group.claims[0], deed, "approved", undefined, nextTime());
    const archived = { ...deed, archived: true };

    expect(visibleDeeds([archived], "ann", group.records()).open).toEqual([]);
    expect(group.ledger).toHaveLength(1);
    expect(group.ledger[0]).toMatchObject({ memberId: "ann", type: "earn", amount: 4 });
    expect(balance("ann", group.ledger)).toBe(4);
  });
});

describe("catalog editing", () => {
  const categories = [categoryRow("home"), categoryRow("kitchen", "home"), categoryRow("garden")];
  const leafOf = (row: { id: string; name: string }): CatalogLeaf => ({ value: row.id, label: row.name });

  it("shows empty categories when asked, each branch carrying its category id", () => {
    const entries = catalogEntries(categories, "earn", [], leafOf, "show");
    expect(entries.map((branch) => branch.value)).toEqual(["home", "garden"]);
    expect((entries[0].items as readonly { value: string }[]).map((branch) => branch.value)).toEqual(["kitchen"]);
  });

  it("a category is empty only without child categories, Deeds or Rewards, archived ones included", () => {
    const catalog = { categories, deeds: [deedRow({ categoryId: "kitchen", archived: true })], rewards: [rewardRow({ categoryId: "garden" })] };
    expect(isEmptyCategory(categories[0], catalog)).toBe(false);
    expect(isEmptyCategory(categories[1], catalog)).toBe(false);
    expect(isEmptyCategory(categories[2], catalog)).toBe(false);
    expect(isEmptyCategory(categories[2], { ...catalog, rewards: [] })).toBe(true);
  });
});
