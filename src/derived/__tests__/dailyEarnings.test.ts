import { describe, expect, it } from "vitest";
import type { LedgerEntry } from "../../data/data";
import { dailyEarningsByMember, highestEarnerFirst } from "../derived";

const today = new Date(2026, 2, 4, 12);
const window = { start: new Date(2026, 2, 1), end: new Date(2026, 3, 1) };

function earnedOn(dayOfMonth: number, amount: number, month = 2): LedgerEntry {
  return { type: "earn", coin: "copper", amount, at: new Date(2026, month, dayOfMonth, 12).toISOString() } as LedgerEntry;
}

function earnedPerDayOf(earningsByMember: Record<string, LedgerEntry[]>) {
  const members = highestEarnerFirst(dailyEarningsByMember(new Map(Object.entries(earningsByMember)), window, today));
  return members.map(({ memberId, days }) => [memberId, days.map(({ earned }) => earned)]);
}

describe("daily earnings of several members", () => {
  it("share the same days, from the first earning of anyone to today", () => {
    expect(earnedPerDayOf({ ann: [earnedOn(2, 9)], bob: [earnedOn(4, 5)] })).toEqual([
      ["ann", [9, 0, 0]],
      ["bob", [0, 0, 5]],
    ]);
  });

  it("put the one who earned most in the window first, whatever the order of members or older earnings", () => {
    const ann = [earnedOn(20, 100, 1), earnedOn(3, 1)];
    const bob = [earnedOn(3, 4), earnedOn(4, 4)];
    expect(earnedPerDayOf({ ann, bob }).map(([memberId]) => memberId)).toEqual(["bob", "ann"]);
    expect(earnedPerDayOf({ bob, ann }).map(([memberId]) => memberId)).toEqual(["bob", "ann"]);
  });

  it("leave out members who earned nothing in the window", () => {
    expect(earnedPerDayOf({ ann: [earnedOn(20, 100, 1)], bob: [earnedOn(4, 5)] })).toEqual([["bob", [5]]]);
  });
});
