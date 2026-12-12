import { describe, expect, it } from "vitest";
import { replayKingdom } from "../../derived/derived";
import { addTargets, planCampaign, settleHome } from "../commands";
import { memoryGroup, nextTime } from "./memoryGroup";

const ann = "ann";
const someSquare = 165;

function mapOf(group: ReturnType<typeof memoryGroup>) {
  return replayKingdom(group, new Date(nextTime()));
}

function groupWithHome() {
  const group = memoryGroup();
  settleHome(group.tables, mapOf(group), ann, someSquare, nextTime());
  return group;
}

describe("kingdom commands", () => {
  it("settle a home with one row, only while the member needs one", () => {
    const group = groupWithHome();
    expect(settleHome(group.tables, mapOf(group), ann, 300, nextTime())).toBe(false);
    expect(group.campaigns).toEqual([expect.objectContaining({ memberId: ann, kind: "settle", squares: [someSquare] })]);
    expect(mapOf(group).homeOf(ann)).toBe(someSquare);
  });

  it("pick a vacant square at random when none is given", () => {
    const group = memoryGroup();
    expect(settleHome(group.tables, mapOf(group), ann, undefined, nextTime())).toBe(true);
    expect(mapOf(group).homeOf(ann)).toBe(group.campaigns[0].squares[0]);
  });

  it("refuse a march before the member has a home", () => {
    const group = memoryGroup();
    expect(planCampaign(group.tables, mapOf(group), ann, [1, 2], nextTime())).toBe(false);
    expect(group.campaigns).toEqual([]);
  });

  it("write one row per march whatever the number of targets, and an empty plan to hold", () => {
    const group = groupWithHome();
    planCampaign(group.tables, mapOf(group), ann, [1, 2, 3], nextTime());
    expect(mapOf(group).openTargetsOf(ann)).toEqual([1, 2, 3]);
    planCampaign(group.tables, mapOf(group), ann, [], nextTime());
    expect(group.campaigns.map((row) => row.kind)).toEqual(["settle", "plan", "plan"]);
    expect(group.campaigns.map((row) => row.squares)).toEqual([[someSquare], [1, 2, 3], []]);
    expect(mapOf(group).isDefending(ann)).toBe(true);
  });

  it("keep the targets already planned when a march adds new ones", () => {
    const group = groupWithHome();
    addTargets(group.tables, mapOf(group), ann, [1, 2], nextTime());
    addTargets(group.tables, mapOf(group), ann, [2, 3], nextTime());
    expect(mapOf(group).targetsOf(ann)).toEqual([1, 2, 3]);
    expect(group.campaigns.map((row) => row.squares)).toEqual([[someSquare], [1, 2], [1, 2, 3]]);
  });

  it("never write the ledger", () => {
    const group = groupWithHome();
    planCampaign(group.tables, mapOf(group), ann, [1], nextTime());
    expect(group.ledger).toEqual([]);
  });
});
