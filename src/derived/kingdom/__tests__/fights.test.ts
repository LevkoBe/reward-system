import { describe, expect, it } from "vitest";
import { deathChance, foughtOut } from "../fight";
import { at, mapWith, marchScenarioHours } from "./kingdomFixtures";

const ann = "ann";
const bob = "bob";
const annHome = { x: 0, y: 15 };
const bobHome = { x: 15, y: 15 };

describe("kingdom fights", () => {
  it("give each side a death chance of the opponent's strength over its own, capped at certain death", () => {
    expect(deathChance(18, 1)).toBeCloseTo(1 / 18);
    expect(deathChance(1, 18)).toBe(1);
    expect(deathChance(5, 5)).toBe(1);
  });

  it("kill a standing silver soldier about 1 time in 18 against a copper attacker, and the copper every time", () => {
    const fights = Array.from({ length: 20000 }, (_, seed) => foughtOut({ id: "copper", strength: 1 }, { id: "silver", strength: 18 }, [seed]));
    expect(fights.every((fight) => fight.isFirstDead)).toBe(true);
    const silverDeathShare = fights.filter((fight) => fight.isSecondDead).length / fights.length;
    expect(silverDeathShare).toBeGreaterThan(0.045);
    expect(silverDeathShare).toBeLessThan(0.066);
  });

  it.each([
    { left: ann, right: bob },
    { left: bob, right: ann },
  ])("kill both equal soldiers that step into the same square at once, whoever $left is", ({ left, right }) => {
    const map = mapWith([
      { memberId: left, home: annHome, soldiers: [{ at: { x: 3, y: 5 } }], targets: [{ x: 4, y: 5 }] },
      { memberId: right, home: bobHome, soldiers: [{ at: { x: 5, y: 5 } }], targets: [{ x: 4, y: 5 }] },
    ]);
    marchScenarioHours(map, 1);
    expect(map.squaresOf(ann)).toEqual([]);
    expect(map.squaresOf(bob)).toEqual([]);
  });

  it("count two enemies swapping squares as one fight", () => {
    const map = mapWith([
      { memberId: ann, home: annHome, soldiers: [{ at: { x: 3, y: 5 } }], targets: [{ x: 4, y: 5 }] },
      { memberId: bob, home: bobHome, soldiers: [{ at: { x: 4, y: 5 } }], targets: [{ x: 3, y: 5 }] },
    ]);
    marchScenarioHours(map, 1);
    expect(map.squaresOf(ann)).toEqual([]);
    expect(map.squaresOf(bob)).toEqual([]);
  });

  it("let the survivor of an attack take the square", () => {
    const map = mapWith([
      { memberId: ann, home: annHome, soldiers: [{ at: { x: 3, y: 5 }, coin: "unique" }], targets: [{ x: 4, y: 5 }] },
      { memberId: bob, home: bobHome, soldiers: [{ at: { x: 4, y: 5 } }] },
    ]);
    marchScenarioHours(map, 1);
    expect(map.soldierOn(at({ x: 4, y: 5 }))?.memberId).toBe(ann);
  });

  it("double a soldier's strength after an hour standing still", () => {
    const map = mapWith([{ memberId: ann, home: annHome, soldiers: [{ at: { x: 3, y: 5 } }] }]);
    expect(map.isStandingStill(at({ x: 3, y: 5 }))).toBe(false);
    marchScenarioHours(map, 1);
    expect(map.isStandingStill(at({ x: 3, y: 5 }))).toBe(true);
  });
});

describe("kingdom structures", () => {
  const structureSquare = { x: 4, y: 5 };

  it("take the attack instead of the soldier standing on them", () => {
    const map = mapWith(
      [
        { memberId: ann, home: annHome, soldiers: [{ at: { x: 3, y: 5 } }], targets: [structureSquare] },
        { memberId: bob, home: bobHome, soldiers: [{ at: structureSquare }] },
      ],
      { structures: [{ at: structureSquare, memberId: bob, coin: "gold" }] },
    );
    marchScenarioHours(map, 1);
    expect(map.squaresOf(ann)).toEqual([]);
    expect(map.soldierOn(at(structureSquare))?.memberId).toBe(bob);
    expect(map.structureOn(at(structureSquare))?.memberId).toBe(bob);
  });

  it("fall to a much stronger attacker, which then faces the soldier on them the next hour", () => {
    const map = mapWith(
      [
        { memberId: ann, home: annHome, soldiers: [{ at: { x: 3, y: 5 }, coin: "unique" }], targets: [structureSquare] },
        { memberId: bob, home: bobHome, soldiers: [{ at: structureSquare }] },
      ],
      { structures: [{ at: structureSquare, memberId: bob, coin: "copper" }] },
    );
    marchScenarioHours(map, 1);
    expect(map.structureOn(at(structureSquare))).toBeUndefined();
    expect(map.soldierOn(at(structureSquare))?.memberId).toBe(bob);
  });

  it("let their builder's soldiers walk over them like land", () => {
    const map = mapWith(
      [{ memberId: ann, home: annHome, soldiers: [{ at: { x: 3, y: 5 } }], targets: [{ x: 5, y: 5 }] }],
      { structures: [{ at: structureSquare, memberId: ann, coin: "copper" }] },
    );
    marchScenarioHours(map, 2);
    expect(map.heldTargetsOf(ann)).toEqual([at({ x: 5, y: 5 })]);
  });

  it("count as their builder's territory", () => {
    const map = mapWith([{ memberId: ann, home: annHome }], { structures: [{ at: { x: 9, y: 2 }, memberId: ann, coin: "copper" }] });
    expect(map.territoryOwnerOf(at({ x: 9, y: 2 }))).toBe(ann);
  });
});
