import { describe, expect, it } from "vitest";
import { standingPeriodStartOf } from "../../derived/derived";
import { claim, review, setStepTicked, type StepSign } from "../commands";
import { deedRow, memoryGroup, nextTime } from "./memoryGroup";

const ann = "ann";

function dayAfter(at: string): string {
  return new Date(Date.parse(at) + 24 * 60 * 60 * 1000).toISOString();
}

function groupWithDeed(repeat: "never" | "day" = "never") {
  const group = memoryGroup();
  const deed = deedRow({ repeat, steps: ["Soak", "Rinse"] });
  return {
    group,
    tick: (step: string, at = nextTime()) => setStepTicked(group.tables, group.records(), ann, deed, step, true, at),
    untick: (step: string, at = nextTime()) => setStepTicked(group.tables, group.records(), ann, deed, step, false, at),
    claim: (sign: StepSign, at = nextTime()) => claim(group.tables, group.records(), ann, deed, sign, at),
    tickedSteps: (at = nextTime()) =>
      [...group.records().tickedStepsSince(ann, deed, standingPeriodStartOf(deed, new Date(at)))].sort(),
    netClaimed: (at = nextTime()) => group.records().netClaimed(ann, deed.id, standingPeriodStartOf(deed, new Date(at))),
  };
}

describe("step ticks", () => {
  it("ticks a step on its own without claiming the deed", () => {
    const { tick, tickedSteps, netClaimed } = groupWithDeed();
    tick("Soak");
    expect(tickedSteps()).toEqual(["Soak"]);
    expect(netClaimed()).toBe(0);
  });

  it("unticks an open deed's step without claiming anything", () => {
    const { tick, untick, tickedSteps, netClaimed } = groupWithDeed();
    tick("Soak");
    untick("Soak");
    expect(tickedSteps()).toEqual([]);
    expect(netClaimed()).toBe(0);
  });

  it("claims the deed once its last open step is ticked", () => {
    const { tick, netClaimed } = groupWithDeed();
    tick("Soak");
    tick("Rinse");
    expect(netClaimed()).toBe(1);
  });

  it("shows every step ticked when the deed is claimed, and none once the claim is taken back", () => {
    const { tick, claim, tickedSteps, netClaimed } = groupWithDeed();
    tick("Soak");
    claim(1);
    expect(tickedSteps()).toEqual(["Rinse", "Soak"]);
    claim(-1);
    expect(tickedSteps()).toEqual([]);
    expect(netClaimed()).toBe(0);
  });

  it("takes the claim back when a step of a claimed deed is unticked, keeping the other steps", () => {
    const { tick, untick, claim, tickedSteps, netClaimed } = groupWithDeed();
    claim(1);
    untick("Rinse");
    expect(tickedSteps()).toEqual(["Soak"]);
    expect(netClaimed()).toBe(0);
    tick("Rinse");
    expect(netClaimed()).toBe(1);
  });

  it("keeps the steps ticked while a repeated claim still leaves the deed finished", () => {
    const { claim, tickedSteps } = groupWithDeed();
    claim(1);
    claim(1);
    claim(-1);
    expect(tickedSteps()).toEqual(["Rinse", "Soak"]);
  });

  it("shows the stored ticks again once the deed's claim is rejected", () => {
    const { group, tick, tickedSteps } = groupWithDeed();
    tick("Soak");
    tick("Rinse");
    review(group.tables, group.claims[0], deedRow(), "rejected", { at: nextTime() });
    expect(tickedSteps()).toEqual(["Rinse", "Soak"]);
  });

  it("resets a daily deed's ticks the next day", () => {
    const { tick, tickedSteps } = groupWithDeed("day");
    const tickedAt = nextTime();
    tick("Soak", tickedAt);
    expect(tickedSteps(tickedAt)).toEqual(["Soak"]);
    expect(tickedSteps(dayAfter(tickedAt))).toEqual([]);
  });

  it("claims a daily deed again the next day once its steps are ticked again", () => {
    const { group, tick, claim } = groupWithDeed("day");
    const firstDay = nextTime();
    claim(1, firstDay);
    tick("Soak", dayAfter(firstDay));
    tick("Rinse", dayAfter(firstDay));
    expect(group.claims.filter((each) => each.sign === 1)).toHaveLength(2);
  });
});
