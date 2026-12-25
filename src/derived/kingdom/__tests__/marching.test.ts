import { describe, expect, it } from "vitest";
import { kingdomScenarios, scenarioMapOf, type ArmySetup } from "../scenarios";
import { at, mapWith, marchScenarioHours, pointsOf } from "./kingdomFixtures";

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

  it("3 dispersed soldiers, 1 mark: once the mark is held, the others stop where they are", () => {
    const map = scenarioMapOf(kingdomScenarios.find(({ name }) => name === "3 dispersed soldiers, 1 mark")!);
    marchScenarioHours(map, 30);
    const stoppedSquares = map.squaresOf("first");
    marchScenarioHours(map, 5, 40);
    expect(map.squaresOf("first")).toEqual(stoppedSquares);
    expect(map.isDefending("first")).toBe(true);
  });
});

describe("kingdom strategies", () => {
  const marks = [{ x: 2, y: 8 }, { x: 14, y: 8 }];

  it("nearest sends each soldier to its own nearest mark", () => {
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

  const pathMarks = [
    ...Array.from({ length: 7 }, (_, index) => ({ x: 4, y: 4 + index })),
    ...Array.from({ length: 6 }, (_, index) => ({ x: 5 + index, y: 10 })),
  ];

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

  it("a plan for one coin overrides the plan for all, and a plan for all replaces it again", () => {
    const map = mapWith([
      {
        memberId: ann,
        home,
        soldiers: [{ at: { x: 8, y: 2 }, coin: "gold" }, { at: { x: 8, y: 14 } }],
        targets: [{ x: 15, y: 15 }],
        planByCoin: { gold: { targets: [] } },
      },
    ]);
    marchScenarioHours(map, 2);
    expect(map.soldierOn(at({ x: 8, y: 2 }))?.coin).toBe("gold");
    map.setPlan(ann, "all", { targets: [at({ x: 15, y: 15 })], strategy: map.planByAudienceOf(ann).get("all")!.strategy });
    marchScenarioHours(map, 1, 10);
    expect(map.soldierOn(at({ x: 8, y: 2 }))).toBeUndefined();
  });

  it("a garrison keeps the strongest soldiers at home while the rest march", () => {
    const map = mapWith([
      {
        memberId: ann,
        home,
        soldiers: [{ at: home, coin: "silver" }, { at: { x: 8, y: 9 } }],
        targets: [{ x: 8, y: 14 }],
        strategy: { garrison: 1 },
      },
    ]);
    marchScenarioHours(map, 8);
    expect(map.soldierOn(at(home))?.coin).toBe("silver");
    expect(map.heldTargetsOf(ann)).toEqual([at({ x: 8, y: 14 })]);
  });

  it("a garrison of 5 keeps five soldiers from the mark, and one larger than the army keeps everyone", () => {
    const soldiers = [6, 7, 8, 9, 10, 11].map((x) => ({ at: { x, y: 8 } }));
    const targets = [6, 7, 8, 9, 10, 11].map((x) => ({ x, y: 14 }));
    const heldWith = (garrison: number) => heldTargetCount({ memberId: ann, home, soldiers, targets, strategy: { garrison } }, 20);
    expect([0, 5, 50].map(heldWith)).toEqual([6, 1, 0]);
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
    holding.setPlan(ann, "all", { targets: [at({ x: 3, y: 0 })], strategy: { goal: "nearest", contact: "attack", garrison: 0 } });
    marchScenarioHours(holding, 1, 20);
    expect(holding.soldierOn(at({ x: 3, y: 0 }))?.memberId).not.toBe("bob");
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
