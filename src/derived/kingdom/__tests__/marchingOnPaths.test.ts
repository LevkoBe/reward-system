import { describe, expect, it } from "vitest";
import { defaultPriorities, defaultStrategy, previewHourCount, type GoalKind, type HeadcountKind } from "../../../rules/rules";
import type { BoardPoint } from "../Board";
import { mapFromCheckpointRows, checkpointRowsOf } from "../checkpointCodec";
import type { KingdomMap } from "../KingdomMap";
import { marchPreviewOf } from "../marchPreview";
import type { WorldSetup } from "../scenarios";
import { valueOrInserted } from "../valueOrInserted";
import { at, atHour, kingdomBoard, lineOf, mapWith, marchScenarioHours, pointsOf } from "./kingdomFixtures";

const ann = "ann";
const home = { x: 2, y: 2 };

interface AnnsMarch {
  soldiers: readonly BoardPoint[];
  targets: readonly BoardPoint[];
  goal?: GoalKind;
  headcount?: HeadcountKind;
  world?: WorldSetup;
}

function annsMap({ soldiers, targets, goal = "path", headcount = "all", world }: AnnsMarch): KingdomMap {
  return mapWith([{ memberId: ann, home, soldiers: soldiers.map((point) => ({ at: point })), targets, strategy: { goal, headcount } }], world);
}

function squaresBySoldierIdHourly(map: KingdomMap, hours: number): Map<string, BoardPoint[]> {
  const visited = new Map<string, BoardPoint[]>();
  for (let hour = 0; hour < hours; hour++) {
    for (const square of map.squaresOf(ann)) {
      const { id } = map.soldierOn(square)!;
      valueOrInserted(visited, id, () => []).push(kingdomBoard.pointOf(square));
    }
    marchScenarioHours(map, 1, 100 + hour);
  }
  return visited;
}

function soldierCountOn(map: KingdomMap, path: readonly BoardPoint[]): number {
  return path.filter((point) => map.isHeldBy(ann, at(point))).length;
}

describe("marks as path", () => {
  const bendingBack = [...lineOf({ x: 3, y: 2 }, { x: 10, y: 2 }), ...lineOf({ x: 10, y: 3 }, { x: 10, y: 6 }), ...lineOf({ x: 9, y: 6 }, { x: 4, y: 6 })];

  it("follows a path that bends back toward home to its last square, visiting every mark", () => {
    const map = annsMap({ soldiers: [home], targets: bendingBack });
    const [visited] = squaresBySoldierIdHourly(map, bendingBack.length + 1).values();
    expect(visited).toEqual([home, ...bendingBack]);
  });

  it("ends at the other side when the same path is drawn in reverse", () => {
    const map = annsMap({ soldiers: [{ x: 4, y: 7 }], targets: [...bendingBack].reverse() });
    marchScenarioHours(map, 40);
    expect(pointsOf(map, ann)).toEqual([bendingBack[0]]);
  });

  it("walks a diagonal line and its bend, rounding only the tip", () => {
    const targets = [...lineOf({ x: 3, y: 3 }, { x: 9, y: 9 }), ...lineOf({ x: 10, y: 8 }, { x: 15, y: 3 })];
    const map = annsMap({ soldiers: [{ x: 3, y: 3 }], targets });
    marchScenarioHours(map, 12);
    expect(pointsOf(map, ann)).toEqual([{ x: 10, y: 8 }]);
    marchScenarioHours(map, 10, 50);
    expect(pointsOf(map, ann)).toEqual([{ x: 15, y: 3 }]);
  });

  it("isn't left for a fast road that cuts the bend", () => {
    const longBend = [...lineOf({ x: 3, y: 2 }, { x: 28, y: 2 }), ...lineOf({ x: 28, y: 3 }, { x: 28, y: 6 }), ...lineOf({ x: 27, y: 6 }, { x: 3, y: 6 })];
    const roads = lineOf({ x: 5, y: 3 }, { x: 5, y: 5 }).map((point) => ({ at: point, coin: "unique" as const }));
    const map = annsMap({ soldiers: [home], targets: longBend, world: { roads } });
    marchScenarioHours(map, 26);
    expect(pointsOf(map, ann)).toEqual([{ x: 28, y: 2 }]);
  });

  const northPath = lineOf({ x: 8, y: 6 }, { x: 20, y: 6 });
  const southPath = lineOf({ x: 8, y: 14 }, { x: 20, y: 14 });
  const twoPaths = [...northPath, ...southPath];

  it.each([
    { soldierCount: 2, expected: [2, 0] },
    { soldierCount: 4, expected: [3, 1] },
    { soldierCount: 6, expected: [4, 2] },
  ])("sends $soldierCount soldiers to the closest path until it is crowded: $expected", ({ soldierCount, expected }) => {
    const soldiers = lineOf({ x: 8, y: 9 }, { x: 7 + soldierCount, y: 9 });
    const map = annsMap({ soldiers, targets: twoPaths });
    marchScenarioHours(map, 40);
    expect([soldierCountOn(map, northPath), soldierCountOn(map, southPath)]).toEqual(expected);
  });

  it("sends a soldier to the other path once the closest one is full", () => {
    const shortPath = northPath.slice(0, 1);
    const farPath = lineOf({ x: 8, y: 20 }, { x: 14, y: 20 });
    const map = annsMap({ soldiers: lineOf({ x: 8, y: 7 }, { x: 10, y: 7 }), targets: [...shortPath, ...farPath] });
    marchScenarioHours(map, 40);
    expect([soldierCountOn(map, shortPath), soldierCountOn(map, farPath)]).toEqual([1, 2]);
  });

  it("walks both routes to a shared goal, which one soldier takes", () => {
    const goal = { x: 20, y: 10 };
    const northRoute = [...northPath, ...lineOf({ x: 20, y: 7 }, goal)];
    const southRoute = [...southPath, ...lineOf({ x: 20, y: 13 }, goal)];
    const map = annsMap({ soldiers: [{ x: 7, y: 6 }, { x: 7, y: 14 }], targets: [...northRoute, ...southRoute] });
    marchScenarioHours(map, 14);
    expect(pointsOf(map, ann)).toEqual([{ x: 20, y: 7 }, { x: 20, y: 13 }]);
    marchScenarioHours(map, 10, 50);
    expect(map.isHeldBy(ann, at(goal))).toBe(true);
    expect(map.heldTargetsOf(ann)).toHaveLength(2);
  });

  it("keeps soldiers on their path when the other path has none", () => {
    const map = annsMap({ soldiers: northPath.slice(0, 4), targets: twoPaths });
    marchScenarioHours(map, 30);
    expect([soldierCountOn(map, northPath), soldierCountOn(map, southPath)]).toEqual([4, 0]);
  });

  it("never makes a gathering army turn back", () => {
    const soldiers = lineOf({ x: 2, y: 9 }, { x: 5, y: 9 }).flatMap(({ x }) => [{ x, y: 9 }, { x, y: 10 }]);
    const map = annsMap({ soldiers, targets: twoPaths });
    for (const visited of squaresBySoldierIdHourly(map, 50).values()) {
      const steps = visited.filter((point, hour) => hour === 0 || at(point) !== at(visited[hour - 1]));
      expect(new Set(steps.map(at)).size).toBe(steps.length);
    }
    expect(map.heldTargetsOf(ann)).toHaveLength(soldiers.length);
  });

  it("reaches a branch along the shared start, and fills both ends past soldiers already there", () => {
    const trunk = lineOf({ x: 3, y: 2 }, { x: 14, y: 2 });
    const branch = lineOf({ x: 10, y: 3 }, { x: 10, y: 12 });
    const map = annsMap({ soldiers: [home, { x: 1, y: 2 }], targets: [...trunk, ...branch] });
    marchScenarioHours(map, 7);
    expect(pointsOf(map, ann).every(({ y }) => y === 2)).toBe(true);
    marchScenarioHours(map, 30, 50);
    expect(pointsOf(map, ann)).toEqual([{ x: 14, y: 2 }, { x: 10, y: 12 }]);
  });

  it.each([
    { headcount: "all", stayedCount: 0 },
    { headcount: "markCount", stayedCount: 2 },
  ] as const)("with two full paths and headcount $headcount, $stayedCount soldiers stay", ({ headcount, stayedCount }) => {
    const soldiers = lineOf({ x: 8, y: 9 }, { x: 11, y: 9 });
    const map = annsMap({ soldiers, targets: [{ x: 9, y: 3 }, { x: 10, y: 16 }], headcount });
    marchScenarioHours(map, 30);
    expect(map.heldTargetsOf(ann)).toHaveLength(2);
    expect(soldierCountOn(map, soldiers)).toBe(stayedCount);
  });

  it("is the same path after saving and loading, and in the preview", () => {
    const setup = { soldiers: [home], targets: bendingBack };
    const loaded = mapFromCheckpointRows(kingdomBoard, annsMap(setup).gameInfo, checkpointRowsOf(annsMap(setup)));
    marchScenarioHours(loaded, 40);
    expect(pointsOf(loaded, ann)).toEqual([{ x: 4, y: 6 }]);
    const unsent = { troop: "all" as const, targets: bendingBack.map(at), strategy: { ...defaultStrategy, goal: "path" as const }, priorities: defaultPriorities };
    const previewMaps = marchPreviewOf(annsMap({ ...setup, targets: [] }), ann, new Date(atHour(0)), unsent);
    expect(previewMaps.map((map) => pointsOf(map, ann)[0])).toEqual(bendingBack.slice(0, previewHourCount));
  });

  it.each(["nearestWarrior", "nearHome", "farFromHome"] as const)("squares drawn twice change nothing for %s", (goal) => {
    const squaresAfterMarch = (targets: readonly BoardPoint[]) => {
      const map = annsMap({ soldiers: lineOf({ x: 8, y: 9 }, { x: 11, y: 9 }), targets, goal });
      marchScenarioHours(map, 8);
      return map.squaresOf(ann);
    };
    expect(squaresAfterMarch([...northPath, ...northPath])).toEqual(squaresAfterMarch(northPath));
  });
});
