import { describe, expect, it } from "vitest";
import { kingdomCommandsOf, type KingdomCommands } from "../../../commands/commands";
import type { NewRowIn } from "../../../data/data";
import { defaultPriorities, defaultStrategy } from "../../../rules/rules";
import type { BoardPoint } from "../Board";
import { KingdomSandbox } from "../KingdomSandbox";
import { playKingdom } from "../playKingdom";
import { kingdomScenarios, sandboxArmyIds, type SandboxArmyId } from "../scenarios";
import { at, atHour, earned, inputsWith, planOrder, pointsOf, settleOrder } from "./kingdomFixtures";

function commanded(sandbox: KingdomSandbox, armyId: SandboxArmyId, command: (commands: KingdomCommands) => void) {
  let result = sandbox;
  const insert = (order: NewRowIn<"kingdomOrders">) => (result = result.withOrder(order));
  command(kingdomCommandsOf({ kingdomOrders: { insert } }, sandbox.map, armyId));
  return result;
}

const settled = (sandbox: KingdomSandbox, armyId: SandboxArmyId, home: BoardPoint) =>
  commanded(sandbox, armyId, ({ settleHome }) => settleHome(at(home)));

const marched = (sandbox: KingdomSandbox, armyId: SandboxArmyId, target: BoardPoint) =>
  commanded(sandbox, armyId, ({ march }) => march({ troop: "silver", targets: [at(target)], strategy: defaultStrategy, priorities: defaultPriorities }));

function hoursLater(sandbox: KingdomSandbox, hours: number): KingdomSandbox {
  return hours === 0 ? sandbox : hoursLater(sandbox.afterHour(), hours - 1);
}

const home = { x: 8, y: 8 };
const withRecruits = settled(KingdomSandbox.startingFrom(), "first", home).withRecruitCount("first", "silver", 2);

describe("kingdom sandbox", () => {
  it("brings the chosen soldiers at each dawn and not an hour before", () => {
    expect(hoursLater(withRecruits, 23).map.soldierCoinsOf("first")).toEqual([]);
    const firstDawn = hoursLater(withRecruits, 24);
    expect(firstDawn.map.soldierCoinsOf("first")).toEqual(["silver", "silver"]);
    expect([firstDawn.day, firstDawn.hourOfDay]).toEqual([2, 0]);
    expect(firstDawn.afterDawn().map.soldierCoinsOf("first")).toHaveLength(4);
  });

  it("plays the same hours with Next dawn as hour by hour", () => {
    const marching = marched(withRecruits.afterDawn(), "first", { x: 20, y: 8 });
    expect(marching.afterDawn().map.toSnapshot()).toEqual(hoursLater(marching, 24).map.toSnapshot());
  });

  it("leaves the sandbox an order came from as it was", () => {
    const before = withRecruits.afterDawn();
    const after = marched(before, "first", { x: 12, y: 8 });
    expect(before.map.targetsOf("first")).toEqual([]);
    expect(after.map.targetsOf("first")).toEqual([at({ x: 12, y: 8 })]);
  });

  it("fights when one army marches onto another", () => {
    const rival = { x: 10, y: 8 };
    const both = settled(withRecruits, "second", rival).withRecruitCount("second", "copper", 1).afterDawn();
    const fought = hoursLater(marched(both, "first", rival), 4);
    expect(fought.map.soldierCoinsOf("second")).toEqual([]);
    expect(fought.map.isHeldBy("first", at(rival))).toBe(true);
  });

  it("caps the soldiers of one coin, so a mistyped count can't freeze the map", () => {
    const crowded = withRecruits.withRecruitCount("first", "silver", 4_000_000_000);
    expect(crowded.recruitCountByCoinOf("first").silver).toBe(99);
  });

  it("follows the same rules as the real game", () => {
    const target = { x: 12, y: 8 };
    const sandbox = hoursLater(marched(withRecruits.afterDawn(), "first", target), 3);
    const orders = [settleOrder("first", home), planOrder("first", [target], 24.5, { coin: "silver", strategy: defaultStrategy })];
    const real = playKingdom(inputsWith({ orders, ledger: [earned("first", "silver", 2, 1)] }), new Date(atHour(27)));
    expect(pointsOf(sandbox.map, "first")).toEqual(pointsOf(real, "first"));
    expect(pointsOf(real, "first")).not.toContainEqual(home);
  });
});

describe("sandbox replay", () => {
  it("keeps the last 24 hours, also when a whole day is skipped, and starts over with a new situation", () => {
    const scenario = kingdomScenarios.find(({ name }) => name === "dispersedOneMark")!;
    const start = KingdomSandbox.startingFrom(scenario);
    const hourly = [start, start.afterHour(), start.afterHour().afterHour()];
    const armyId = sandboxArmyIds[0];
    expect(hourly[2].pastMaps.map((map) => map.squaresOf(armyId))).toEqual(hourly.slice(0, 2).map(({ map }) => map.squaresOf(armyId)));
    expect(start.afterDawn().afterDawn().pastMaps).toHaveLength(24);
    expect(KingdomSandbox.startingFrom(scenario).pastMaps).toEqual([]);
  });
});
