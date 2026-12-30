import { describe, expect, it } from "vitest";
import { addDays } from "@levkobe/c7one-dev";
import type { Claim, Deed, Review } from "../../data/data";
import { deedRow } from "../../commands/__tests__/memoryGroup";
import { EarnRecords, MemberStats } from "../derived";

const today = new Date(2026, 2, 31, 12);
const reading = deedRow({ id: "reading" });

function claimBefore(dayCount: number, cause: Claim["cause"], deed: Deed = reading): Claim {
  const sign = cause === "step" ? 1 : -1;
  return { id: `${deed.id}-${cause}-${dayCount}`, memberId: "ann", deedId: deed.id, sign, cause, at: addDays(today, -dayCount).toISOString() } as Claim;
}

function rowsWith(claims: readonly Claim[], deeds: readonly Deed[] = [reading]) {
  const isStep = (claim: Claim) => claim.cause === "step";
  const stats = new MemberStats("ann", [], claims.filter(isStep), { categories: [], deeds }, today, new Map());
  return stats.streakmap(claims.filter((claim) => !isStep(claim)));
}

function lastCellsOf(claims: readonly Claim[], cellCount: number) {
  return rowsWith(claims)[0].cells.slice(-cellCount).map(({ mark, streak }) => (mark === "done" ? streak : mark));
}

describe("streakmap", () => {
  it("shows the streak on done days, and missed, skipped and empty days apart", () => {
    const claims = [claimBefore(5, "step"), claimBefore(4, "step"), claimBefore(3, "miss"), claimBefore(2, "step"), claimBefore(1, "skip")];
    expect(lastCellsOf(claims, 6)).toEqual([1, 2, "missed", 3, "skipped", undefined]);
    expect(rowsWith(claims)[0].currentStreak).toBe(3);
  });

  it("starts again at 1 after a gap past the allowance", () => {
    expect(lastCellsOf([claimBefore(4, "step"), claimBefore(3, "miss"), claimBefore(2, "miss"), claimBefore(0, "step")], 5)).toEqual([1, "missed", "missed", undefined, 1]);
  });

  it("shows a day as done when it was also marked missed or skipped", () => {
    expect(lastCellsOf([claimBefore(0, "step"), claimBefore(0, "skip")], 1)).toEqual([1]);
  });

  it("covers 30 days ending today and counts the streak from before them", () => {
    const [row] = rowsWith(Array.from({ length: 40 }, (_, dayCount) => claimBefore(dayCount, "step")));
    expect(row.cells).toHaveLength(30);
    expect([row.cells[0].streak, row.cells[29].streak]).toEqual([11, 40]);
    expect(row.cells[29].date.getDate()).toBe(31);
  });

  it("counts a weekly deed's streak in weeks and marks only the days it was done", () => {
    const weekly = deedRow({ id: "weekly", repeat: "week" });
    const claims = [14, 7, 1].map((dayCount) => claimBefore(dayCount, "step", weekly));
    const [row] = rowsWith(claims, [weekly]);
    expect(row.currentStreak).toBe(3);
    expect(row.cells.filter(({ mark }) => mark === "done").map(({ streak }) => streak)).toEqual([1, 2, 3]);
  });

  it("leaves out one-time deeds and deeds without a mark in those days, longest current streak first", () => {
    const [walk, once, old] = [deedRow({ id: "walk" }), deedRow({ id: "once", repeat: "never" }), deedRow({ id: "old" })];
    const claims = [claimBefore(0, "step"), claimBefore(1, "step", walk), claimBefore(0, "step", walk), claimBefore(0, "step", once), claimBefore(35, "step", old)];
    expect(rowsWith(claims, [reading, walk, once, old]).map((row) => row.deed.id)).toEqual(["walk", "reading"]);
  });
});

describe("skips and misses of a member", () => {
  it("leave out steps, other members and rejected claims", () => {
    const [missed, skipped, declined] = [claimBefore(3, "miss"), claimBefore(2, "skip"), claimBefore(1, "miss")];
    const claims = [missed, skipped, declined, claimBefore(0, "step"), { ...claimBefore(4, "miss"), id: "bobs", memberId: "bob" }];
    const submission = { id: "day", memberId: "ann", at: today.toISOString() };
    const review = { id: "review", requestId: declined.id, verdict: "rejected" as const, at: today.toISOString() } as Review;
    const records = new EarnRecords(claims, [], [review], [], new Map(), [], [submission]);
    expect(records.skipsAndMisses("ann")).toEqual([missed, skipped]);
  });
});
