import { describe, expect, it } from "vitest";
import { defaultPriorities, defaultStrategy, type Priorities } from "../../../rules/rules";
import type { KingdomMap } from "../KingdomMap";
import { hasKingdomPast, pastKingdomMapsOf, playKingdom, playKingdomAsOf, type KingdomInputs } from "../playKingdom";
import {
  at,
  atHour,
  kingdomBoard,
  buildOrder,
  checkpointsOf,
  earned,
  inputsWith,
  mapWith,
  marchScenarioHours,
  planOrder,
  settleOrder,
} from "./kingdomFixtures";

const ann = "ann";
const bob = "bob";
const annHome = { x: 3, y: 3 };
const bobHome = { x: 12, y: 12 };
const firstDawn = 24;

function playAt(hours: number, inputs: KingdomInputs): KingdomMap {
  return playKingdom(inputs, new Date(atHour(hours)));
}

function stateOf(map: KingdomMap) {
  const { appliedOrderIds: _appliedOrderIds, ...state } = map.toSnapshot();
  return state;
}

describe("kingdom reinforcements", () => {
  it("turn yesterday's coins into soldiers at dawn, and leave today's for tomorrow", () => {
    const inputs = inputsWith({
      orders: [settleOrder(ann, annHome)],
      ledger: [earned(ann, "silver", 2, 1), earned(ann, "copper", 1, firstDawn + 1)],
    });
    expect(playAt(firstDawn - 1, inputs).soldierCoinsOf(ann)).toEqual([]);
    expect(playAt(firstDawn, inputs).soldierCoinsOf(ann)).toEqual(["silver", "silver"]);
    expect(playAt(2 * firstDawn, inputs).soldierCoinsOf(ann).sort()).toEqual(["copper", "silver", "silver"]);
  });

  it("show the coins waiting for the next dawn", () => {
    const inputs = inputsWith({ orders: [settleOrder(ann, annHome)], ledger: [earned(ann, "gold", 1, 2)] });
    expect(playAt(3, inputs).upcomingChangeOf(ann).gained).toEqual(["gold"]);
  });
});

describe("kingdom orders", () => {
  it("take effect at the next hour after they are written", () => {
    const inputs = inputsWith({
      orders: [settleOrder(ann, annHome), planOrder(ann, [{ x: 3, y: 10 }], firstDawn + 0.5)],
      ledger: [earned(ann, "copper", 1, 1)],
    });
    expect(playAt(firstDawn + 0.9, inputs).squaresOf(ann)).toEqual([at(annHome)]);
    expect(playAt(firstDawn + 1, inputs).squaresOf(ann)).toEqual([at({ x: 3, y: 4 })]);
  });

  it("ignore orders for another game, squares off the board and buildings on someone else's soldier", () => {
    const inputs = inputsWith({
      orders: [
        settleOrder(ann, annHome),
        settleOrder(bob, bobHome),
        planOrder(ann, [{ x: 3, y: 10 }], 25, { game: 2 }),
        planOrder(ann, [], 25.5, { squares: [-1, kingdomBoard.squareCount + 5] }),
        buildOrder(ann, [bobHome], "road", 26),
      ],
      ledger: [earned(ann, "copper", 1, 1), earned(bob, "copper", 1, 1)],
    });
    const map = playAt(30, inputs);
    expect(map.targetsOf(ann)).toEqual([]);
    expect(map.roadSquares()).toEqual([]);
    expect(map.squaresOf(bob)).toEqual([at(bobHome)]);
  });

  it("turn the writer's own soldiers into buildings, one building per square", () => {
    const inputs = inputsWith({
      orders: [
        settleOrder(ann, annHome),
        buildOrder(ann, [annHome], "road", 25),
        planOrder(ann, [], 26),
        buildOrder(ann, [annHome], "structure", 49),
      ],
      ledger: [earned(ann, "bronze", 1, 1), earned(ann, "copper", 1, 25)],
    });
    const afterRoad = playAt(30, inputs);
    expect(afterRoad.roadCoinOn(at(annHome))).toBe("bronze");
    expect(afterRoad.squaresOf(ann)).toEqual([]);
    const afterDawn = playAt(50, inputs);
    expect(afterDawn.structureOn(at(annHome))).toBeUndefined();
    expect(afterDawn.squaresOf(ann)).toEqual([at(annHome)]);
  });
});

describe("kingdom checkpoints", () => {
  const orders = [
    settleOrder(ann, annHome),
    settleOrder(bob, bobHome),
    planOrder(ann, [bobHome], firstDawn + 2),
    planOrder(bob, [{ x: 12, y: 3 }], firstDawn + 30, {
      strategy: { headcount: "markCount", goal: "nearHome", contact: "goAround", onReached: "findBetter" },
      priorities: { duties: ["forts", "home", "sharedMarks", "ownMarks"], protect: ["home", "forts"], higherCoinFirst: false },
    }),
  ];
  const ledger = [earned(ann, "silver", 3, 1), earned(bob, "bronze", 4, 2), earned(ann, "copper", 2, firstDawn + 3)];

  it("resume to the same map as playing every order from the game's start", () => {
    const fullInputs = inputsWith({ orders, ledger });
    const dawnMap = playAt(2 * firstDawn, fullInputs);
    const checkpoints = checkpointsOf(dawnMap, 2 * firstDawn);
    const resumedInputs = inputsWith({ orders, ledger, checkpoints });
    expect(stateOf(playAt(3 * firstDawn + 5, resumedInputs))).toEqual(stateOf(playAt(3 * firstDawn + 5, fullInputs)));
  });

  it("apply an order that arrived after its checkpoint at the checkpoint, never before it", () => {
    const lateOrder = planOrder(ann, [{ x: 3, y: 12 }], 2 * firstDawn - 1);
    const dawnMap = playAt(2 * firstDawn, inputsWith({ orders, ledger }));
    const checkpoints = checkpointsOf(dawnMap, 2 * firstDawn);
    const inputs = inputsWith({ orders: [...orders, lateOrder], ledger, checkpoints });
    const atCheckpoint = playAt(2 * firstDawn, inputs);
    expect(atCheckpoint.squaresOf(ann)).toEqual(dawnMap.squaresOf(ann));
    expect(atCheckpoint.targetsOf(ann)).toEqual([at({ x: 3, y: 12 })]);
  });

  it("keep valid priorities, and fall back to the default for each part that is anything else", () => {
    const prioritiesAfterCheckpoint = (stored: object) => {
      const orders = [settleOrder(ann, annHome), planOrder(ann, [bobHome], 1, { priorities: stored as Priorities })];
      const checkpoints = checkpointsOf(playAt(firstDawn, inputsWith({ orders })), firstDawn);
      return playAt(firstDawn, inputsWith({ checkpoints })).prioritiesOf(ann);
    };
    const guardsFirst = { duties: ["forts", "home", "ownMarks", "sharedMarks"], protect: ["home", "forts"], higherCoinFirst: false };
    expect(prioritiesAfterCheckpoint(guardsFirst)).toEqual(guardsFirst);
    expect(prioritiesAfterCheckpoint({ duties: ["forts"], protect: ["forts", "moat"], higherCoinFirst: "no" })).toEqual({ ...defaultPriorities, protect: ["forts"] });
  });

  it("load when their plans were stored in an older form, and keep the orders for all beside a coin's own", () => {
    const checkpoints = checkpointsOf(playAt(2 * firstDawn, inputsWith({ orders, ledger })), 2 * firstDawn).map((checkpoint) => {
      if (checkpoint.memberId === undefined) return checkpoint;
      const realm = JSON.parse(checkpoint.state);
      return { ...checkpoint, state: JSON.stringify({ ...realm, plans: [["all", [5], 0, 0, 0], ["gold", [6], 1, 1, 2]] }) };
    });
    const map = playAt(2 * firstDawn + 3, inputsWith({ checkpoints }));
    expect(map.planByTroopOf(ann)).toEqual(new Map([["all", { targets: [5], strategy: defaultStrategy }], ["gold", { targets: [6], strategy: defaultStrategy }]]));
    expect(map.homeOf(ann)).toBe(at(annHome));
  });

  it("can't show a time before the latest checkpoint", () => {
    const dawnMap = playAt(2 * firstDawn, inputsWith({ orders, ledger }));
    const checkpoints = checkpointsOf(dawnMap, 2 * firstDawn);
    const inputs = inputsWith({ orders, ledger, checkpoints });
    expect(playKingdomAsOf(inputs, new Date(atHour(2 * firstDawn - 1)))).toBeUndefined();
    expect(playKingdomAsOf(inputs, new Date(atHour(2 * firstDawn + 1)))).toBeDefined();
  });
});

describe("kingdom replay", () => {
  it("goes back no further than the start of the game", () => {
    const inputs = inputsWith({ orders: [settleOrder(ann, annHome)] });
    expect(hasKingdomPast(inputs, new Date(atHour(0.5)))).toBe(false);
    expect(pastKingdomMapsOf(inputs, new Date(atHour(5.5))).map((map) => map.homeOf(ann))).toEqual(new Array(5).fill(at(annHome)));
  });
});

describe("kingdom winner", () => {
  const checkerboard = kingdomBoard.squares.filter((square) => {
    const { x, y } = kingdomBoard.pointOf(square);
    return (x + y) % 2 === 0;
  });

  it("is declared once a member holds 75% of the board, and the game freezes", () => {
    const map = mapWith([
      { memberId: ann, home: { x: 0, y: 0 }, soldiers: checkerboard.map((square) => ({ at: kingdomBoard.pointOf(square) })) },
      { memberId: bob, home: { x: 15, y: 0 } },
    ]);
    marchScenarioHours(map, 1);
    expect(map.winner?.memberId).toBe(ann);
    const checkpoints = checkpointsOf(map, 0);
    const frozen = playAt(5, inputsWith({ checkpoints, orders: [planOrder(ann, [{ x: 1, y: 0 }], 1)] }));
    expect(frozen.winner?.memberId).toBe(ann);
    expect(frozen.targetsOf(ann)).toEqual([]);
  });
});
