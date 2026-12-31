import { describe, expect, it } from "vitest";
import { defaultPriorities, defaultStrategy, type ContactKind, type DutyKind, type Priorities, type ProtectedPlaceKind } from "../../../rules/rules";
import type { BoardPoint } from "../Board";
import type { KingdomMap } from "../KingdomMap";
import { kingdomScenarios, scenarioMapOf, type ArmySetup } from "../scenarios";
import { at, kingdomBoard, lineOf, mapWith, marchScenarioHours, pointsOf } from "./kingdomFixtures";

const ann = "ann";
const home = { x: 8, y: 8 };

function heldTargetCount(army: ArmySetup, hours: number): number {
  const map = mapWith([army]);
  marchScenarioHours(map, hours);
  return map.heldTargetsOf(army.memberId).length;
}

const ownersListScenarios = kingdomScenarios.filter(({ armies }) => armies.length === 1);

describe("kingdom scenarios", () => {
  it.each(ownersListScenarios)("$name: ends with as many marks held as there are soldiers to hold them", (scenario) => {
    const [army] = scenario.armies;
    const map = scenarioMapOf(scenario);
    marchScenarioHours(map, 30);
    const targetCount = army.targets?.length ?? 0;
    expect(map.heldTargetsOf(army.memberId)).toHaveLength(Math.min(targetCount, army.soldiers?.length ?? 0));
  });

  it("1 soldier, 1 mark: the soldier walks one square an hour and stands still on the mark", () => {
    const map = mapWith([{ memberId: ann, home, soldiers: [{ at: { x: 2, y: 2 } }], targets: [{ x: 5, y: 2 }] }]);
    marchScenarioHours(map, 2);
    expect(pointsOf(map, ann)).toEqual([{ x: 4, y: 2 }]);
    marchScenarioHours(map, 3, 2);
    expect(pointsOf(map, ann)).toEqual([{ x: 5, y: 2 }]);
    expect(map.isStandingStill(at({ x: 5, y: 2 }))).toBe(true);
  });

  it("3 dispersed soldiers, 1 mark: once the mark is held, the others wait beside it, and one steps in when the holder is gone", () => {
    const map = scenarioMapOf(kingdomScenarios.find(({ name }) => name === "dispersedOneMark")!);
    marchScenarioHours(map, 30);
    const waitingSquares = map.squaresOf("first");
    const [mark] = map.heldTargetsOf("first");
    expect(waitingSquares.map((square) => kingdomBoard.manhattanDistance(square, mark)).sort()).toEqual([0, 1, 1]);
    marchScenarioHours(map, 5, 40);
    expect(map.squaresOf("first")).toEqual(waitingSquares);
    expect(map.isDefending("first")).toBe(true);
    map.removeSoldier(mark);
    marchScenarioHours(map, 1, 50);
    expect(map.isHeldBy("first", mark)).toBe(true);
  });
});

describe("kingdom strategies", () => {
  const marks = [{ x: 2, y: 8 }, { x: 14, y: 8 }];

  it("nearest warrior sends each mark its closest soldier", () => {
    const army = { memberId: ann, home, soldiers: [{ at: { x: 6, y: 8 } }, { at: { x: 10, y: 8 } }], targets: marks };
    expect(heldTargetCount(army, 10)).toBe(2);
  });

  it("near home takes the mark closest to home first", () => {
    const map = mapWith([{ memberId: ann, home: { x: 12, y: 8 }, soldiers: [{ at: { x: 6, y: 8 } }], targets: marks, strategy: { goal: "nearHome" } }]);
    marchScenarioHours(map, 2);
    expect(pointsOf(map, ann)).toEqual([{ x: 8, y: 8 }]);
  });

  it("far from home takes the mark farthest from home first", () => {
    const map = mapWith([{ memberId: ann, home: { x: 12, y: 8 }, soldiers: [{ at: { x: 6, y: 8 } }], targets: marks, strategy: { goal: "farFromHome" } }]);
    marchScenarioHours(map, 2);
    expect(pointsOf(map, ann)).toEqual([{ x: 4, y: 8 }]);
  });

  it.each([
    { goal: "nearHome", heldMarks: [{ x: 2, y: 8 }, { x: 8, y: 14 }] },
    { goal: "farFromHome", heldMarks: [{ x: 2, y: 8 }, { x: 14, y: 8 }] },
  ] as const)("$goal gives each soldier its own mark, taking marks in order of distance from home", ({ goal, heldMarks }) => {
    const threeMarks = [{ x: 2, y: 8 }, { x: 14, y: 8 }, { x: 8, y: 14 }];
    const soldiers = [{ at: { x: 6, y: 8 } }, { at: { x: 10, y: 8 } }];
    const map = mapWith([{ memberId: ann, home: { x: 8, y: 12 }, soldiers, targets: threeMarks, strategy: { goal } }]);
    marchScenarioHours(map, 30);
    expect(map.heldTargetsOf(ann).sort((a, b) => a - b)).toEqual(heldMarks.map(at).sort((a, b) => a - b));
  });

  const pathMarks = [...lineOf({ x: 4, y: 4 }, { x: 4, y: 10 }), ...lineOf({ x: 5, y: 10 }, { x: 10, y: 10 })];

  it("marks as path walks along the marks to the farthest one instead of cutting the corner", () => {
    const map = mapWith([{ memberId: ann, home: { x: 4, y: 2 }, soldiers: [{ at: { x: 4, y: 3 } }], targets: pathMarks, strategy: { goal: "path" } }]);
    marchScenarioHours(map, 7);
    expect(pointsOf(map, ann)).toEqual([{ x: 4, y: 10 }]);
    marchScenarioHours(map, 6);
    expect(pointsOf(map, ann)).toEqual([{ x: 10, y: 10 }]);
  });

  it("marks as path fills the path from its far end", () => {
    const soldiers = [{ at: { x: 4, y: 3 } }, { at: { x: 3, y: 3 } }];
    const map = mapWith([{ memberId: ann, home: { x: 4, y: 2 }, soldiers, targets: pathMarks, strategy: { goal: "path" } }]);
    marchScenarioHours(map, 30);
    expect(pointsOf(map, ann).sort((a, b) => a.x - b.x)).toEqual([{ x: 9, y: 10 }, { x: 10, y: 10 }]);
  });

  const everyGoal = ["nearestWarrior", "nearHome", "farFromHome", "path"] as const;
  const threeSoldiers = [3, 5, 7].map((x) => ({ at: { x, y: 2 } }));

  it.each(everyGoal)("%s sends every soldier when the headcount is all, and one per mark when it is the mark count", (goal) => {
    const movedCount = (headcount: "all" | "markCount") => {
      const map = mapWith([{ memberId: ann, home, soldiers: threeSoldiers, targets: [{ x: 5, y: 12 }], strategy: { goal, headcount } }]);
      const squaresBefore = map.squaresOf(ann);
      marchScenarioHours(map, 1);
      return map.squaresOf(ann).filter((square) => !squaresBefore.includes(square)).length;
    };
    expect([movedCount("all"), movedCount("markCount")]).toEqual([3, 1]);
  });

  const reachedMarks = [9, 10, 11].map((x) => ({ x, y: 8 }));
  const fartherMarks = [14, 15, 16].map((x) => ({ x, y: 8 }));
  const armyOnReachedMarks = (onReached: "stop" | "findBetter") =>
    mapWith([
      {
        memberId: ann,
        home,
        soldiers: reachedMarks.map((point) => ({ at: point })),
        targets: [...reachedMarks, ...fartherMarks],
        strategy: { goal: "farFromHome", onReached },
      },
    ]);
  const setOnReached = (map: ReturnType<typeof mapWith>, onReached: "stop" | "findBetter") => {
    const { targets, strategy } = map.planByTroopOf(ann).get("all")!;
    map.setPlan(ann, "all", { targets, strategy: { ...strategy, onReached } });
  };

  it("stop keeps soldiers on reached marks until the order changes to find better", () => {
    const map = armyOnReachedMarks("stop");
    marchScenarioHours(map, 5);
    expect(pointsOf(map, ann)).toEqual(reachedMarks);
    setOnReached(map, "findBetter");
    marchScenarioHours(map, 30, 40);
    expect(pointsOf(map, ann)).toEqual(fartherMarks);
  });

  it("find better leaves for marks of higher priority until the order changes to stop", () => {
    const map = armyOnReachedMarks("findBetter");
    marchScenarioHours(map, 1);
    expect(pointsOf(map, ann)).not.toEqual(reachedMarks);
    const atReachedMarks = armyOnReachedMarks("findBetter");
    setOnReached(atReachedMarks, "stop");
    marchScenarioHours(atReachedMarks, 5);
    expect(pointsOf(atReachedMarks, ann)).toEqual(reachedMarks);
  });

  it("find better lets out a soldier boxed in by its own soldiers on marks", () => {
    const ring = [7, 8, 9].flatMap((x) => [7, 8, 9].map((y) => ({ x, y }))).filter(({ x, y }) => x !== 8 || y !== 8);
    const soldiers = [home, ...ring].map((point) => ({ at: point }));
    const map = mapWith([{ memberId: ann, home, soldiers, targets: [...ring, { x: 8, y: 14 }], strategy: { goal: "farFromHome", onReached: "findBetter" } }]);
    marchScenarioHours(map, 30);
    expect(map.openTargetsOf(ann)).toEqual([]);
    expect(map.soldierOn(at(home))).toBeUndefined();
  });

  const fieldOfThreeCoins = (planByTroop: ArmySetup["planByTroop"]) =>
    mapWith([
      {
        memberId: ann,
        home,
        soldiers: [
          { at: { x: 8, y: 2 }, coin: "gold" },
          { at: { x: 8, y: 14 }, coin: "silver" },
          { at: { x: 2, y: 8 }, coin: "copper" },
        ],
        planByTroop,
      },
    ]);
  const west = { x: 0, y: 8 };
  const east = { x: 20, y: 8 };
  const copperAfterAnHour = (map: ReturnType<typeof mapWith>, startHour?: number) => {
    marchScenarioHours(map, 1, startHour);
    return pointsOf(map, ann).find((point) => map.soldierOn(at(point))!.coin === "copper");
  };

  it("a coin follows its own orders, else the orders for all, switching both ways", () => {
    const map = fieldOfThreeCoins({ all: { targets: [west] } });
    expect(copperAfterAnHour(map)).toEqual({ x: 1, y: 8 });
    map.setPlan(ann, "copper", { targets: [at(east)], strategy: defaultStrategy });
    expect(copperAfterAnHour(map, 10)).toEqual({ x: 2, y: 8 });
    map.removePlan(ann, "copper");
    expect(copperAfterAnHour(map, 20)).toEqual({ x: 1, y: 8 });
  });

  it("orders for a higher coin move only that coin", () => {
    const map = fieldOfThreeCoins({ silver: { targets: [west] } });
    const pointsBefore = pointsOf(map, ann);
    expect(copperAfterAnHour(map)).toEqual({ x: 2, y: 8 });
    expect(pointsOf(map, ann)).toContainEqual({ x: 8, y: 2 });
    expect(pointsOf(map, ann)).not.toEqual(pointsBefore);
  });

  it("spare soldiers walk to open marks, not to a closer mark that is already held", () => {
    const heldMark = { x: 4, y: 8 };
    const openMark = { x: 20, y: 8 };
    const soldiers = [heldMark, { x: 7, y: 8 }, { x: 8, y: 8 }, { x: 9, y: 8 }].map((point) => ({ at: point }));
    const map = mapWith([{ memberId: ann, home, soldiers, targets: [heldMark, openMark] }]);
    marchScenarioHours(map, 1);
    expect(pointsOf(map, ann)).toEqual([heldMark, { x: 8, y: 8 }, { x: 9, y: 8 }, { x: 10, y: 8 }]);
  });

  it.each(everyGoal)("%s never loses a soldier or strands the army when it is far larger than its marks", (goal) => {
    const soldiers = Array.from({ length: 60 }, (_, index) => ({ at: { x: 4 + (index % 10), y: 4 + Math.floor(index / 10) }, coin: index % 7 === 0 ? ("silver" as const) : undefined }));
    const targets = [6, 7, 8].map((x) => ({ x, y: 20 }));
    const map = mapWith([{ memberId: ann, home, soldiers, targets, strategy: { goal } }]);
    marchScenarioHours(map, 80);
    expect(map.squaresOf(ann)).toHaveLength(60);
    expect(map.allSoldierSquares()).toEqual(map.squaresOf(ann));
    expect(map.openTargetsOf(ann)).toEqual([]);
    const settledSquares = map.squaresOf(ann);
    marchScenarioHours(map, 3, 200);
    expect(map.squaresOf(ann)).toEqual(settledSquares);
  });

  it("find better stays on a reached mark when the only further mark is across home", () => {
    const reached = { x: 5, y: 8 };
    const map = mapWith([{ memberId: ann, home, soldiers: [{ at: reached }], targets: [reached, { x: 20, y: 8 }], strategy: { goal: "farFromHome", onReached: "findBetter" } }]);
    marchScenarioHours(map, 5);
    expect(pointsOf(map, ann)).toEqual([reached]);
  });

  it("find better goes on outward without turning back midway for a further mark across home", () => {
    const targets = [{ x: 5, y: 8 }, { x: 1, y: 8 }, { x: 20, y: 8 }];
    const map = mapWith([{ memberId: ann, home, soldiers: [{ at: targets[0] }], targets, strategy: { goal: "farFromHome", onReached: "findBetter" } }]);
    marchScenarioHours(map, 2);
    expect(pointsOf(map, ann)).toEqual([{ x: 3, y: 8 }]);
    marchScenarioHours(map, 10, 40);
    expect(pointsOf(map, ann)).toEqual([{ x: 1, y: 8 }]);
  });

  const guardingFirst = (...protect: ProtectedPlaceKind[]): Priorities => ({ ...defaultPriorities, duties: ["home", "forts", "ownMarks", "sharedMarks"], protect });

  it("protecting home keeps one warrior there while the rest march", () => {
    const soldiers = [home, { x: 8, y: 9 }, { x: 8, y: 10 }].map((point) => ({ at: point }));
    const map = mapWith([{ memberId: ann, home, soldiers, targets: [{ x: 8, y: 14 }, { x: 9, y: 14 }, { x: 10, y: 14 }], priorities: guardingFirst("home") }]);
    marchScenarioHours(map, 12);
    expect(map.isHeldBy(ann, at(home))).toBe(true);
    expect(map.heldTargetsOf(ann)).toHaveLength(2);
  });

  const westFort = { x: 2, y: 8 };
  const eastFort = { x: 14, y: 8 };
  const enemyFort = { x: 8, y: 2 };
  const fortWorld = {
    structures: [
      { at: westFort, memberId: ann, coin: "copper" as const },
      { at: eastFort, memberId: ann, coin: "copper" as const },
      { at: enemyFort, memberId: "bob", coin: "copper" as const },
    ],
  };
  const bobsArmy = { memberId: "bob", home: { x: 25, y: 25 } };
  const soldiersAroundHome = [{ x: 7, y: 8 }, { x: 9, y: 8 }, { x: 8, y: 7 }].map((point) => ({ at: point }));

  it("protecting forts without marks sends the closest warrior to each own fort and leaves the rest and enemy forts alone", () => {
    const map = mapWith([{ memberId: ann, home, soldiers: soldiersAroundHome }, bobsArmy], fortWorld);
    map.hold(ann, "all", defaultStrategy);
    map.setPriorities(ann, guardingFirst("forts"));
    marchScenarioHours(map, 10);
    expect(pointsOf(map, ann)).toEqual(expect.arrayContaining([westFort, eastFort, { x: 8, y: 7 }]));
  });

  it("protecting forts turns on and off with the orders", () => {
    const mark = { x: 8, y: 14 };
    const targets = [at(mark), at({ x: 9, y: 14 }), at({ x: 7, y: 14 })];
    const map = mapWith([{ memberId: ann, home, soldiers: soldiersAroundHome }, bobsArmy], fortWorld);
    const heldFortCount = () => [westFort, eastFort].filter((fort) => map.isHeldBy(ann, at(fort))).length;
    map.setPlan(ann, "all", { targets, strategy: defaultStrategy });
    map.setPriorities(ann, guardingFirst("forts"));
    marchScenarioHours(map, 20);
    expect([heldFortCount(), map.heldTargetsOf(ann).length]).toEqual([2, 1]);
    map.setPriorities(ann, defaultPriorities);
    marchScenarioHours(map, 30, 40);
    expect([heldFortCount(), map.heldTargetsOf(ann).length]).toEqual([0, 3]);
    map.hold(ann, "all", defaultStrategy);
    map.setPriorities(ann, guardingFirst("forts"));
    marchScenarioHours(map, 30, 80);
    expect(heldFortCount()).toBe(2);
  });

  it("an army of two kinds sends one warrior to each fort", () => {
    const soldiers = [
      { at: { x: 7, y: 8 }, coin: "silver" as const },
      { at: { x: 9, y: 8 }, coin: "silver" as const },
      { at: { x: 7, y: 9 } },
      { at: { x: 9, y: 9 } },
    ];
    const map = mapWith([{ memberId: ann, home, soldiers, priorities: guardingFirst("forts"), planByTroop: { all: { targets: [] }, silver: { targets: [] } } }, bobsArmy], fortWorld);
    const squaresBefore = map.squaresOf(ann);
    marchScenarioHours(map, 12);
    expect([westFort, eastFort].every((fort) => map.isHeldBy(ann, at(fort)))).toBe(true);
    expect(map.squaresOf(ann).filter((square) => squaresBefore.includes(square))).toHaveLength(2);
  });

  it.each(["nearestWarrior", "path"] as const)("a kind marches to the fort it marked with %s, though the army protects its forts", (goal) => {
    const soldiers = [
      { at: { x: 6, y: 8 }, coin: "gold" as const },
      { at: { x: 3, y: 9 } },
    ];
    const planByTroop = {
      all: { targets: [] },
      gold: { targets: [westFort], strategy: { goal, headcount: "markCount" as const } },
    };
    const map = mapWith([{ memberId: ann, home, soldiers, planByTroop, priorities: { protect: ["forts"] } }, bobsArmy], fortWorld);
    marchScenarioHours(map, 6);
    expect(map.soldierOn(at(westFort))?.coin).toBe("gold");
    marchScenarioHours(map, 20, 10);
    expect(map.soldierOn(at(eastFort))?.coin).toBe("copper");
  });

  it("guards still man a marked fort when the kind that marked it has no warriors", () => {
    const planByTroop = { all: { targets: [] }, gold: { targets: [westFort] } };
    const map = mapWith([{ memberId: ann, home, soldiers: soldiersAroundHome, planByTroop, priorities: { protect: ["forts"] } }, bobsArmy], fortWorld);
    marchScenarioHours(map, 10);
    expect(map.isHeldBy(ann, at(westFort))).toBe(true);
  });

  const rankingsOfOneWarrior: { duties: DutyKind[]; expected: BoardPoint }[] = [
    { duties: ["ownMarks", "sharedMarks", "home", "forts"], expected: { x: 2, y: 4 } },
    { duties: ["sharedMarks", "ownMarks", "home", "forts"], expected: { x: 14, y: 12 } },
    { duties: ["home", "ownMarks", "sharedMarks", "forts"], expected: home },
    { duties: ["forts", "home", "ownMarks", "sharedMarks"], expected: { x: 8, y: 14 } },
  ];

  it.each(rankingsOfOneWarrior)("a lone warrior serves the first of $duties", ({ duties, expected }) => {
    const planByTroop = { gold: { targets: [{ x: 2, y: 4 }] }, all: { targets: [{ x: 14, y: 12 }] } };
    const army: ArmySetup = { memberId: ann, home, soldiers: [{ at: { x: 8, y: 11 }, coin: "gold" }], planByTroop, priorities: { duties, protect: ["home", "forts"] } };
    const map = mapWith([army], { structures: [{ at: { x: 8, y: 14 }, memberId: ann, coin: "copper" }] });
    marchScenarioHours(map, 20);
    expect(pointsOf(map, ann)).toEqual([expected]);
  });

  it("a spare warrior of a kind helps with everyone's marks, but one on hold or beyond the mark count stays", () => {
    const sharedMark = { x: 14, y: 8 };
    const isSharedMarkHeld = (gold: NonNullable<ArmySetup["planByTroop"]>["gold"]) => {
      const soldiers = [{ x: 6, y: 8 }, { x: 7, y: 8 }].map((point) => ({ at: point, coin: "gold" as const }));
      const map = mapWith([{ memberId: ann, home, soldiers, planByTroop: { gold, all: { targets: [sharedMark] } } }]);
      marchScenarioHours(map, 12);
      return map.isHeldBy(ann, at(sharedMark));
    };
    const targets = [{ x: 4, y: 8 }];
    expect(isSharedMarkHeld({ targets })).toBe(true);
    expect(isSharedMarkHeld({ targets, strategy: { headcount: "markCount" } })).toBe(false);
    expect(isSharedMarkHeld({ targets: [] })).toBe(false);
  });

  describe("higher coin first", () => {
    const contestedMark = { x: 5, y: 0 };
    const armyWith = (higherCoinFirst: boolean, soldiers: ArmySetup["soldiers"], planByTroop: ArmySetup["planByTroop"]) =>
      mapWith([{ memberId: ann, home, soldiers, planByTroop, priorities: { higherCoinFirst } }]);

    it.each([
      { higherCoinFirst: true, holder: "gold" },
      { higherCoinFirst: false, holder: "copper" },
    ])("a mark that two kinds want goes to the $holder when it is $higherCoinFirst, also when the copper already holds it", ({ higherCoinFirst, holder }) => {
      const planByTroop = { gold: { targets: [contestedMark] }, copper: { targets: [contestedMark] } };
      const soldiers = [
        { at: { x: 0, y: 0 }, coin: "gold" as const },
        { at: contestedMark, coin: "copper" as const },
      ];
      const map = armyWith(higherCoinFirst, soldiers, planByTroop);
      marchScenarioHours(map, 10);
      expect(map.soldierOn(at(contestedMark))?.coin).toBe(holder);
      const squares = map.squaresOf(ann);
      marchScenarioHours(map, 5, 40);
      expect(map.squaresOf(ann)).toEqual(squares);
    });

    it("the higher coin takes a free square that both want, whatever the draw", () => {
      const planByTroop = { gold: { targets: [{ x: 0, y: 0 }] }, copper: { targets: [{ x: 9, y: 0 }] } };
      const soldiers = [
        { at: { x: 6, y: 0 }, coin: "gold" as const },
        { at: { x: 4, y: 0 }, coin: "copper" as const },
      ];
      for (let hour = 0; hour < 20; hour++) {
        const map = armyWith(true, soldiers, planByTroop);
        marchScenarioHours(map, 1, hour);
        expect(map.soldierOn(at(contestedMark))?.coin).toBe("gold");
      }
    });
  });

  it("a marcher walks around a guard that stands in its way", () => {
    const mark = { x: 14, y: 8 };
    const map = mapWith([{ memberId: ann, home, soldiers: [{ at: home }, { at: { x: 5, y: 8 } }], targets: [mark], priorities: guardingFirst("home") }]);
    marchScenarioHours(map, 15);
    expect(pointsOf(map, ann)).toEqual([home, mark]);
  });

  const cornerPoint = { x: 0, y: 0 };
  const edgeMark = { x: 6, y: 0 };
  const silverOnEdge = { at: cornerPoint, coin: "silver" as const };
  const copperInTheWay = { at: { x: 1, y: 0 } };

  it("a marcher swaps places with a warrior without a goal that stands in its way", () => {
    const map = mapWith([{ memberId: ann, home, soldiers: [silverOnEdge, copperInTheWay], planByTroop: { silver: { targets: [edgeMark] } } }]);
    marchScenarioHours(map, 1);
    expect(map.soldierOn(at(copperInTheWay.at))?.coin).toBe("silver");
    expect(map.soldierOn(at(cornerPoint))?.coin).toBe("copper");
    marchScenarioHours(map, 10, 1);
    expect(pointsOf(map, ann)).toEqual([cornerPoint, edgeMark]);
    expect(map.soldierOn(at(edgeMark))?.coin).toBe("silver");
  });

  it("two warriors of one army that meet head-on trade places and both reach their marks", () => {
    const west = { x: 0, y: 0 };
    const planByTroop = { silver: { targets: [edgeMark] }, copper: { targets: [west] } };
    const soldiers = [
      { at: west, coin: "silver" as const },
      { at: edgeMark, coin: "copper" as const },
    ];
    const map = mapWith([{ memberId: ann, home, soldiers, planByTroop }]);
    marchScenarioHours(map, 8);
    expect(map.soldierOn(at(edgeMark))?.coin).toBe("silver");
    expect(map.soldierOn(at(west))?.coin).toBe("copper");
  });

  it("a marcher crossing a mark of another kind goes on instead of stepping back and forth", () => {
    const goldMark = { x: 8, y: 11 };
    const crossedMark = { x: 8, y: 10 };
    const planByTroop = { gold: { targets: [goldMark] }, silver: { targets: [crossedMark] } };
    const soldiers = [
      { at: { x: 9, y: 10 }, coin: "gold" as const },
      { at: goldMark, coin: "copper" as const },
      { at: { x: 9, y: 11 }, coin: "copper" as const },
    ];
    const map = mapWith([{ memberId: ann, home, soldiers, planByTroop }]);
    marchScenarioHours(map, 6);
    expect(map.soldierOn(at(goldMark))?.coin).toBe("gold");
  });

  it("a marcher never pushes a warrior off the mark it holds", () => {
    const planByTroop = { silver: { targets: [edgeMark] }, copper: { targets: [copperInTheWay.at] } };
    const map = mapWith([{ memberId: ann, home, soldiers: [silverOnEdge, copperInTheWay], planByTroop }]);
    for (let hour = 0; hour < 12; hour++) {
      marchScenarioHours(map, 1, hour);
      expect(map.soldierOn(at(copperInTheWay.at))?.coin).toBe("copper");
    }
    expect(map.soldierOn(at(edgeMark))?.coin).toBe("silver");
  });

  it("hold the line never steps onto an enemy, attack does, and switching back attacks again", () => {
    const enemy = { memberId: "bob", home: { x: 15, y: 15 }, soldiers: [{ at: { x: 3, y: 0 }, coin: "copper" as const }] };
    const lineArmy = (contact: "attack" | "holdLine") => ({
      memberId: ann,
      home,
      soldiers: [{ at: { x: 2, y: 0 }, coin: "gold" as const }],
      targets: [{ x: 3, y: 0 }],
      strategy: { contact },
    });
    const holding = mapWith([lineArmy("holdLine"), enemy]);
    marchScenarioHours(holding, 3);
    expect(holding.soldierOn(at({ x: 3, y: 0 }))?.memberId).toBe("bob");
    const attacking = mapWith([lineArmy("attack"), enemy]);
    marchScenarioHours(attacking, 1);
    expect(attacking.soldierOn(at({ x: 3, y: 0 }))?.memberId).not.toBe("bob");
    holding.setPlan(ann, "all", { targets: [at({ x: 3, y: 0 })], strategy: defaultStrategy });
    marchScenarioHours(holding, 1, 20);
    expect(holding.soldierOn(at({ x: 3, y: 0 }))?.memberId).not.toBe("bob");
  });

  const marcherWith = (contact: ContactKind): ArmySetup => ({ memberId: ann, home, soldiers: [{ at: { x: 0, y: 0 } }], targets: [{ x: 20, y: 0 }], strategy: { contact } });
  const bobStandingAt = (point: BoardPoint): ArmySetup => ({ memberId: "bob", home: { x: 25, y: 25 }, soldiers: [{ at: point }] });
  const setContact = (map: KingdomMap, contact: ContactKind) => map.setPlan(ann, "all", { targets: [at({ x: 20, y: 0 })], strategy: { ...defaultStrategy, contact } });

  it("stand ready stops with two empty cells before an enemy, hold the line right beside it, switching both ways", () => {
    const map = mapWith([marcherWith("standReady"), bobStandingAt({ x: 8, y: 0 })]);
    marchScenarioHours(map, 10);
    expect(pointsOf(map, ann)).toEqual([{ x: 5, y: 0 }]);
    setContact(map, "holdLine");
    marchScenarioHours(map, 1, 20);
    expect(pointsOf(map, ann)).toEqual([{ x: 6, y: 0 }]);
    setContact(map, "standReady");
    marchScenarioHours(map, 3, 30);
    expect(pointsOf(map, ann)).toEqual([{ x: 6, y: 0 }]);
    setContact(map, "holdLine");
    marchScenarioHours(map, 5, 40);
    expect(pointsOf(map, ann)).toEqual([{ x: 7, y: 0 }]);
  });

  it("stand ready marches on once the enemy is gone", () => {
    const map = mapWith([marcherWith("standReady"), bobStandingAt({ x: 8, y: 0 })]);
    marchScenarioHours(map, 10);
    map.removeSoldier(at({ x: 8, y: 0 }));
    marchScenarioHours(map, 2, 20);
    expect(pointsOf(map, ann)).toEqual([{ x: 7, y: 0 }]);
  });

  it.each([8, 9])("stand ready has stood still for an hour when an enemy from %i cells away arrives beside it", (distance) => {
    const enemy = { memberId: "bob", home: { x: 25, y: 25 }, soldiers: [{ at: { x: distance, y: 0 } }], targets: [{ x: 0, y: 0 }] };
    const map = mapWith([marcherWith("standReady"), enemy]);
    const cellsApart = () => kingdomBoard.manhattanDistance(map.squaresOf(ann)[0], map.squaresOf("bob")[0]);
    for (let hour = 1; hour <= distance && cellsApart() > 1; hour++) marchScenarioHours(map, 1, hour);
    expect(cellsApart()).toBe(1);
    expect(map.isStandingStill(map.squaresOf(ann)[0])).toBe(true);
  });

  it("stand ready walks up to an empty enemy fort without attacking it", () => {
    const fort = { x: 6, y: 0 };
    const map = mapWith([{ ...marcherWith("standReady"), targets: [fort] }, bobStandingAt({ x: 20, y: 20 })], { structures: [{ at: fort, memberId: "bob", coin: "copper" }] });
    marchScenarioHours(map, 10);
    expect(pointsOf(map, ann)).toEqual([{ x: 5, y: 0 }]);
    expect(map.structureOn(at(fort))).toBeDefined();
  });

  it("stand ready stops midway through an hour on a road", () => {
    const roads = Array.from({ length: 10 }, (_, x) => ({ at: { x, y: 0 }, coin: "bronze" as const }));
    const map = mapWith([marcherWith("standReady"), bobStandingAt({ x: 5, y: 0 })], { roads });
    marchScenarioHours(map, 1);
    expect(pointsOf(map, ann)).toEqual([{ x: 2, y: 0 }]);
  });

  it("a comrade marching past swaps with a waiting warrior, but not with one that stands ready", () => {
    const silverSquareAfterAnHour = (contact: ContactKind) => {
      const heldMark = { x: 1, y: 1 };
      const army: ArmySetup = {
        memberId: ann,
        home,
        soldiers: [{ at: heldMark }, { at: { x: 1, y: 0 } }, { at: { x: 2, y: 0 }, coin: "silver" }],
        planByTroop: { all: { targets: [heldMark], strategy: { contact } }, silver: { targets: [{ x: 0, y: 0 }] } },
      };
      const map = mapWith([army, bobStandingAt({ x: 0, y: 2 })]);
      marchScenarioHours(map, 1);
      return pointsOf(map, ann).find((point) => map.soldierOn(at(point))!.coin === "silver");
    };
    expect(silverSquareAfterAnHour("holdLine")).toEqual({ x: 1, y: 0 });
    expect(silverSquareAfterAnHour("standReady")).toEqual({ x: 2, y: 0 });
  });

  it("go around walks past enemies instead of through them", () => {
    const wall = [0, 1, 2, 3].map((y) => ({ at: { x: 5, y }, coin: "gold" as const }));
    const map = mapWith([
      { memberId: ann, home, soldiers: [{ at: { x: 4, y: 0 } }], targets: [{ x: 6, y: 0 }], strategy: { contact: "goAround" } },
      { memberId: "bob", home: { x: 15, y: 15 }, soldiers: wall },
    ]);
    marchScenarioHours(map, 12);
    expect(map.heldTargetsOf(ann)).toEqual([at({ x: 6, y: 0 })]);
    expect(map.squaresOf("bob")).toHaveLength(4);
  });
});

describe("kingdom roads", () => {
  const roadRow = (coin: "copper" | "bronze") => Array.from({ length: 16 }, (_, x) => ({ at: { x, y: 0 }, coin }));

  it.each([
    { coin: "copper" as const, steps: 2 },
    { coin: "bronze" as const, steps: 4 },
  ])("a $coin road carries a soldier $steps squares an hour", ({ coin, steps }) => {
    const map = mapWith([{ memberId: ann, home, soldiers: [{ at: { x: 0, y: 0 } }], targets: [{ x: 15, y: 0 }] }], { roads: roadRow(coin) });
    marchScenarioHours(map, 1);
    expect(pointsOf(map, ann)).toEqual([{ x: steps, y: 0 }]);
  });

  it("gives its speed only while the soldier stays on it", () => {
    const shortRoad = [0, 1].map((x) => ({ at: { x, y: 0 }, coin: "bronze" as const }));
    const map = mapWith([{ memberId: ann, home, soldiers: [{ at: { x: 0, y: 0 } }], targets: [{ x: 15, y: 0 }] }], { roads: shortRoad });
    marchScenarioHours(map, 1);
    expect(pointsOf(map, ann)).toEqual([{ x: 2, y: 0 }]);
  });

  it("is used by any army, not only its builder's", () => {
    const map = mapWith(
      [
        { memberId: ann, home, soldiers: [] },
        { memberId: "bob", home: { x: 15, y: 15 }, soldiers: [{ at: { x: 0, y: 0 } }], targets: [{ x: 15, y: 0 }] },
      ],
      { roads: roadRow("copper") },
    );
    marchScenarioHours(map, 1);
    expect(pointsOf(map, "bob")).toEqual([{ x: 2, y: 0 }]);
  });
});
