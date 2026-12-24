import { describe, expect, it } from "vitest";
import type { Member } from "../../data/data";
import { currentGameOf, playKingdom, startOfDayMs, trophyOwnerIdAt } from "../../derived/derived";
import { scenarioBoard, checkpointsOf, mapWith, marchScenarioHours } from "../../derived/kingdom/__tests__/kingdomFixtures";
import { dayMs, defaultStrategy } from "../../rules/rules";
import { build, hold, keepKingdom, march, settleHome } from "../commands";
import { memoryGroup, nextTime } from "./memoryGroup";

const ann = "ann";
const someSquare = 40;
const members = [
  { id: ann, name: "Ann", role: "player" },
  { id: "mentor", name: "Mentor", role: "admin" },
] as Member[];

type Group = ReturnType<typeof memoryGroup>;

function upkeepRowsOf(group: Group) {
  const { kingdomGames: games, kingdomCheckpoints: checkpoints, kingdomOrders: orders, ledger, trophies } = group;
  return { games, checkpoints, orders, ledger, trophies, members };
}

function startedGroup(): Group {
  const group = memoryGroup();
  keepKingdom(group.tables, upkeepRowsOf(group), new Date(nextTime()));
  return group;
}

function mapOf(group: Group, at = nextTime()) {
  const game = currentGameOf(group.kingdomGames)!;
  return playKingdom({ game, checkpoints: group.kingdomCheckpoints, orders: group.kingdomOrders, ledger: group.ledger }, new Date(at));
}

function groupWithSoldier(): Group {
  const group = startedGroup();
  settleHome(group.tables, mapOf(group), ann, someSquare, nextTime());
  group.tables.ledger.insert({ memberId: ann, type: "earn", coin: "silver", amount: 1, at: nextTime() });
  return group;
}

function nextDayTime(): string {
  return new Date(Date.parse(nextTime()) + dayMs).toISOString();
}

describe("kingdom commands", () => {
  it("settle a home with one order, only while the member needs one", () => {
    const group = startedGroup();
    expect(settleHome(group.tables, mapOf(group), ann, someSquare, nextTime())).toBe(true);
    expect(settleHome(group.tables, mapOf(group), ann, 99, nextTime())).toBe(false);
    expect(group.kingdomOrders).toEqual([expect.objectContaining({ memberId: ann, game: 1, kind: "settle", squares: [someSquare] })]);
    expect(mapOf(group).homeOf(ann)).toBe(someSquare);
  });

  it("refuse a march before the member has a home", () => {
    const group = startedGroup();
    expect(march(group.tables, mapOf(group), ann, { audience: "all", targets: [1], strategy: defaultStrategy })).toBe(false);
    expect(group.kingdomOrders).toEqual([]);
  });

  it("keep the targets already planned for the same soldiers when a march adds new ones, and clear them with Hold", () => {
    const group = startedGroup();
    settleHome(group.tables, mapOf(group), ann, someSquare, nextTime());
    march(group.tables, mapOf(group), ann, { audience: "all", targets: [1, 2], strategy: defaultStrategy }, nextTime());
    march(group.tables, mapOf(group), ann, { audience: "all", targets: [2, 3], strategy: defaultStrategy }, nextTime());
    expect(mapOf(group).targetsOf(ann)).toEqual([1, 2, 3]);
    hold(group.tables, mapOf(group), ann, { audience: "all", strategy: defaultStrategy }, nextTime());
    expect(mapOf(group).targetsOf(ann)).toEqual([]);
  });

  it("write the strategy and the coin a plan is for", () => {
    const group = startedGroup();
    settleHome(group.tables, mapOf(group), ann, someSquare, nextTime());
    const strategy = { goal: "spread", contact: "holdLine", garrison: 1 } as const;
    march(group.tables, mapOf(group), ann, { audience: "gold", targets: [5], strategy }, nextTime());
    expect(group.kingdomOrders[group.kingdomOrders.length - 1]).toEqual(expect.objectContaining({ coin: "gold", strategy }));
    expect(mapOf(group).planByAudienceOf(ann).get("gold")).toEqual({ targets: [5], strategy });
  });

  it("build only on the member's own soldiers", () => {
    const group = groupWithSoldier();
    const map = mapOf(group, nextDayTime());
    expect(build(group.tables, map, ann, [someSquare + 1], "road")).toBe(false);
    expect(build(group.tables, map, ann, [someSquare], "structure", nextDayTime())).toBe(true);
    expect(mapOf(group, nextDayTime()).structureOn(someSquare)).toEqual({ memberId: ann, coin: "silver" });
  });

  it("never write the ledger", () => {
    const group = startedGroup();
    settleHome(group.tables, mapOf(group), ann, someSquare, nextTime());
    march(group.tables, mapOf(group), ann, { audience: "all", targets: [1], strategy: defaultStrategy }, nextTime());
    expect(group.ledger).toEqual([]);
  });
});

describe("kingdom upkeep", () => {
  it("start the first game at once, sized for the players", () => {
    const group = startedGroup();
    expect(group.kingdomGames).toEqual([expect.objectContaining({ game: 1, season: "spring", side: 16 })]);
  });

  it("write one checkpoint per dawn, and delete the orders it holds", () => {
    const group = groupWithSoldier();
    const dayLater = nextDayTime();
    keepKingdom(group.tables, upkeepRowsOf(group), new Date(dayLater));
    expect(group.kingdomCheckpoints.map((row) => row.memberId)).toEqual([undefined, ann]);
    expect(group.kingdomOrders).toEqual([]);
    expect(mapOf(group, dayLater).soldierCoinsOf(ann)).toEqual(["silver"]);
    keepKingdom(group.tables, upkeepRowsOf(group), new Date(dayLater));
    expect(group.kingdomCheckpoints).toHaveLength(2);
  });

  it("crown a winner with a trophy of the final board and start the next season's game at the next dawn", () => {
    const group = startedGroup();
    const checkerboard = scenarioBoard.squares.filter((square) => (scenarioBoard.pointOf(square).x + scenarioBoard.pointOf(square).y) % 2 === 0);
    const winningMap = mapWith([{ memberId: ann, home: { x: 0, y: 0 }, soldiers: checkerboard.map((square) => ({ at: scenarioBoard.pointOf(square) })) }]);
    marchScenarioHours(winningMap, 1);
    group.kingdomCheckpoints.push(...checkpointsOf(winningMap, 0));
    const now = new Date(nextTime());
    keepKingdom(group.tables, upkeepRowsOf(group), now);
    expect(group.trophies).toEqual([expect.objectContaining({ game: 1, season: "spring", winnerId: ann, ownerIds: [ann] })]);
    expect(trophyOwnerIdAt(group.trophies[0], 0)).toBe(ann);
    expect(currentGameOf(group.kingdomGames)).toEqual(
      expect.objectContaining({ game: 2, season: "summer", startsAt: new Date(startOfDayMs(now.getTime()) + dayMs).toISOString() }),
    );
    keepKingdom(group.tables, upkeepRowsOf(group), now);
    expect(group.trophies).toHaveLength(1);
  });
});
