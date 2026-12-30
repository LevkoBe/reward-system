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
  return { id, memberId: "ann", deedId: dishes.id, sign: 1, cause: "step", at: at.toISOString() } as Claim;
}

function entry(type: LedgerEntry["type"], amount: number, at: Date, requestId?: string): LedgerEntry {
  return { id: `${type}-${amount}`, memberId: "ann", type, amount, coin: "copper", at: at.toISOString(), requestId } as LedgerEntry;
}

const claims = [claimOn("first", firstDay), claimOn("third", thirdDay)];
const ledger = [entry("earn", 3, firstDay, "first"), entry("earn", 5, thirdDay, "third"), entry("transfer", 40, thirdDay)];
const window = { start: new Date(2026, 2, 1), end: new Date(2026, 3, 1) };
const completedAtOf = (completed: readonly Claim[]) => new Map(completed.map((claim) => [claim.id, claim.at]));
const stats = new MemberStats("ann", ledger, claims, { categories: [chores, kitchen], deeds: [dishes] }, thirdDay, completedAtOf(claims));

describe("member stats", () => {
  it("count every day from the first earning to today, with zero on quiet days and no transfers", () => {
    expect(stats.dailyEarnings(window).map((day) => day.earned)).toEqual([3, 0, 5]);
  });

  it("add the price of each approved completion up under the top-level category", () => {
    expect(stats.earnedByTopCategory(window)).toEqual([{ categoryId: chores.id, category: "Chores", earned: 18 }]);
  });
});

describe("member stats dated by completion", () => {
  const sunday = new Date(2026, 2, 8, 12);
  const completedClaims = [claimOn("monday", firstDay), claimOn("wednesday", thirdDay)];
  const approvedOnSunday = [entry("earn", 3, sunday, "monday"), entry("earn", 5, sunday, "wednesday")];
  const approvedLater = new MemberStats(
    "ann",
    approvedOnSunday,
    completedClaims,
    { categories: [chores, kitchen], deeds: [dishes] },
    sunday,
    completedAtOf(completedClaims),
  );
  const completionWeek = { start: new Date(2026, 2, 2), end: new Date(2026, 2, 5) };

  it("count earnings on the day the Deed was completed, not the day it was approved", () => {
    expect(approvedLater.dailyEarnings(completionWeek).map((day) => day.earned)).toEqual([3, 0, 5]);
  });

  it("add completions under their category in the window of their completion", () => {
    expect(approvedLater.earnedByTopCategory(completionWeek)).toEqual([{ categoryId: chores.id, category: "Chores", earned: 18 }]);
  });

  it("show each completion on its own day in the completed-per-day heatmap", () => {
    expect(approvedLater.completedPerDay().map((day) => day.date.getDate())).toEqual([2, 4]);
  });
});
