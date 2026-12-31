import { describe, expect, it } from "vitest";
import { defaultPriorities, defaultStrategy, previewHourCount } from "../../../rules/rules";
import type { KingdomMap } from "../KingdomMap";
import { marchPreviewOf } from "../marchPreview";
import type { ArmySetup } from "../scenarios";
import { at, atHour, kingdomBoard, mapWith, marchScenarioHours, pointsOf } from "./kingdomFixtures";

const ann = "ann";
const bob = "bob";
const start = new Date(atHour(0));
const annsArmy: ArmySetup = { memberId: ann, home: { x: 2, y: 8 }, soldiers: [{ at: { x: 2, y: 2 } }], targets: [{ x: 12, y: 2 }] };

function lastOf(previewMaps: readonly KingdomMap[]): KingdomMap {
  return previewMaps[previewMaps.length - 1];
}

describe("march preview", () => {
  it("shows the same squares hour by hour as the real march when no enemy is near", () => {
    const previewMaps = marchPreviewOf(mapWith([annsArmy]), ann, start);
    const marchedSquares = Array.from({ length: previewHourCount }, (_, hoursLater) => {
      const map = mapWith([annsArmy]);
      marchScenarioHours(map, hoursLater + 1);
      return pointsOf(map, ann);
    });
    expect(previewMaps.map((map) => pointsOf(map, ann))).toEqual(marchedSquares);
    expect(marchedSquares[0]).toEqual([{ x: 3, y: 2 }]);
  });

  it("leaves the real map as it was", () => {
    const map = mapWith([annsArmy]);
    const before = map.toSnapshot();
    marchPreviewOf(map, ann, start, { troop: "copper", targets: [at({ x: 2, y: 12 })], strategy: defaultStrategy, priorities: defaultPriorities });
    expect(map.toSnapshot()).toEqual(before);
  });

  it("keeps an enemy with orders in place and stops an attacker beside it, with nobody dead", () => {
    const bobsArmy: ArmySetup = { memberId: bob, home: { x: 20, y: 20 }, soldiers: [{ at: { x: 5, y: 2 } }], targets: [{ x: 5, y: 12 }] };
    const lastMap = lastOf(marchPreviewOf(mapWith([{ ...annsArmy, targets: [{ x: 5, y: 2 }] }, bobsArmy]), ann, start));
    expect(pointsOf(lastMap, bob)).toEqual([{ x: 5, y: 2 }]);
    expect(pointsOf(lastMap, ann)).toEqual([{ x: 4, y: 2 }]);
  });

  it("follows an unsent order, which the preview adds to the marks already sent", () => {
    const army: ArmySetup = { ...annsArmy, targets: undefined, planByTroop: { copper: { targets: [{ x: 12, y: 2 }] } } };
    const map = mapWith([army]);
    const order = { troop: "copper" as const, targets: [at({ x: 2, y: 12 })], strategy: defaultStrategy, priorities: defaultPriorities };
    expect(pointsOf(lastOf(marchPreviewOf(map, ann, start)), ann)).toEqual([{ x: 7, y: 2 }]);
    expect(lastOf(marchPreviewOf(map, ann, start, order)).targetsOf(ann)).toEqual([at({ x: 12, y: 2 }), at({ x: 2, y: 12 })]);
  });
});

describe("share of the map", () => {
  function shareWithSoldiersOn(squareCount: number): number {
    const soldiers = kingdomBoard.squares.slice(0, squareCount).map((square) => ({ at: kingdomBoard.pointOf(square) }));
    const map = mapWith([{ memberId: ann, home: { x: 0, y: 0 }, soldiers }]);
    expect(map.territories()[0].size).toBeGreaterThanOrEqual(squareCount);
    return map.sharePercentOf(ann);
  }

  it("rounds down, so it reads 75 only once the game is won", () => {
    expect(shareWithSoldiersOn(kingdomBoard.squareCount * 0.75 - kingdomBoard.side - 1)).toBe(74);
    expect(shareWithSoldiersOn(kingdomBoard.squareCount * 0.75 - kingdomBoard.side)).toBe(75);
  });
});
