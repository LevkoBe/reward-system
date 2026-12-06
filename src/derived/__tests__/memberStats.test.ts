import { describe, expect, it } from "vitest";
import type { Category, Claim, LedgerEntry } from "../../data/data";
import { deedRow } from "../../commands/__tests__/memoryGroup";
import { MemberStats } from "../derived";

const chores = { id: "chores", name: "Chores" } as Category;
const kitchen = { id: "kitchen", name: "Kitchen", parentId: "chores" } as Category;
const dishes = deedRow({ id: "dishes", categoryId: kitchen.id });
const firstDay = new Date(2026, 2, 2, 12);
const thirdDay = new Date(2026, 2, 4, 12);

function claimOn(id: string, at: Date): Claim {
  return { id, memberId: "ann", deedId: dishes.id, sign: 1, at: at.toISOString() } as Claim;
}

function entry(type: LedgerEntry["type"], amount: number, at: Date, requestId?: string): LedgerEntry {
  return { id: `${type}-${amount}`, memberId: "ann", type, amount, at: at.toISOString(), requestId } as LedgerEntry;
}

const claims = [claimOn("first", firstDay), claimOn("third", thirdDay)];
const ledger = [entry("earn", 3, firstDay, "first"), entry("earn", 5, thirdDay, "third"), entry("transfer", 40, thirdDay)];
const window = { start: new Date(2026, 2, 1), end: new Date(2026, 3, 1) };
const stats = new MemberStats("ann", ledger, claims, { categories: [chores, kitchen], deeds: [dishes] }, thirdDay);

describe("member stats", () => {
  it("count every day from the first earning to today, with zero on quiet days and no transfers", () => {
    expect(stats.dailyEarnings(window).map((day) => day.earned)).toEqual([3, 0, 5]);
  });

  it("add earnings up under the top-level category", () => {
    expect(stats.earnedByTopCategory(window)).toEqual([{ category: "Chores", earned: 8 }]);
  });
});
