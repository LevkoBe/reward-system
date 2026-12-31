import { describe, expect, it } from "vitest";
import type { Campaign } from "../../data/data";
import { currentGameOf, pastKingdomMapsOf, playKingdom, startOfDayMs, trophyOwnerIdAt } from "../../derived/derived";
import { kingdomBoard, checkpointsOf, mapWith, marchScenarioHours } from "../../derived/kingdom/__tests__/kingdomFixtures";
import { dayMs, defaultPriorities, defaultStrategy } from "../../rules/rules";
import { build, rejoinTheRest, hold, keepKingdom, march, settleHome } from "../commands";
import { memoryGroup, nextTime } from "./memoryGroup";

const ann = "ann";
const someSquare = 40;

type Group = ReturnType<typeof memoryGroup>;

function upkeepRowsOf(group: Group, campaigns: readonly Campaign[] = []) {
  const { kingdomGames: games, kingdomCheckpoints: checkpoints, kingdomOrders: orders, ledger, trophies } = group;
  return { games, checkpoints, orders, ledger, trophies, campaigns };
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
    expect(march(group.tables, mapOf(group), ann, { troop: "silver", targets: [1], strategy: defaultStrategy, priorities: defaultPriorities })).toBe(false);
    expect(group.kingdomOrders).toEqual([]);
  });

  it("keep the targets already planned for the same soldiers when a march adds new ones, and clear them with Hold", () => {
    const group = startedGroup();
    settleHome(group.tables, mapOf(group), ann, someSquare, nextTime());
    march(group.tables, mapOf(group), ann, { troop: "silver", targets: [1, 2], strategy: defaultStrategy, priorities: defaultPriorities }, nextTime());
    march(group.tables, mapOf(group), ann, { troop: "silver", targets: [2, 3], strategy: defaultStrategy, priorities: defaultPriorities }, nextTime());
    expect(mapOf(group).targetsOf(ann)).toEqual([1, 2, 3]);
    hold(group.tables, mapOf(group), ann, { troop: "silver", strategy: defaultStrategy, priorities: defaultPriorities }, nextTime());
    expect(mapOf(group).targetsOf(ann)).toEqual([]);
  });

  it("write the strategy and the coin a plan is for", () => {
    const group = startedGroup();
    settleHome(group.tables, mapOf(group), ann, someSquare, nextTime());
    const strategy = { ...defaultStrategy, goal: "nearHome", contact: "holdLine" } as const;
    march(group.tables, mapOf(group), ann, { troop: "gold", targets: [5], strategy, priorities: defaultPriorities }, nextTime());
    expect(group.kingdomOrders[group.kingdomOrders.length - 1]).toEqual(expect.objectContaining({ coin: "gold", strategy }));
    expect(mapOf(group).planByTroopOf(ann).get("gold")).toEqual({ targets: [5], strategy });
  });

  it("delete a coin's own orders when it rejoins the rest, only while it has some", () => {
    const group = startedGroup();
    settleHome(group.tables, mapOf(group), ann, someSquare, nextTime());
    expect(rejoinTheRest(group.tables, mapOf(group), ann, "silver", nextTime())).toBe(false);
    hold(group.tables, mapOf(group), ann, { troop: "silver", strategy: defaultStrategy, priorities: defaultPriorities }, nextTime());
    expect(mapOf(group).planByTroopOf(ann).has("silver")).toBe(true);
    expect(rejoinTheRest(group.tables, mapOf(group), ann, "silver", nextTime())).toBe(true);
    expect(mapOf(group).planByTroopOf(ann).has("silver")).toBe(false);
  });

  it("march everyone without own orders, leave a coin's own orders alone, and end them all with a Hold for all", () => {
    const group = startedGroup();
    settleHome(group.tables, mapOf(group), ann, someSquare, nextTime());
    march(group.tables, mapOf(group), ann, { troop: "silver", targets: [1], strategy: defaultStrategy, priorities: defaultPriorities }, nextTime());
    march(group.tables, mapOf(group), ann, { troop: "all", targets: [2], strategy: defaultStrategy, priorities: defaultPriorities }, nextTime());
    expect(mapOf(group).planByTroopOf(ann).get("silver")?.targets).toEqual([1]);
    expect(mapOf(group).planByTroopOf(ann).get("all")?.targets).toEqual([2]);
    const orderCountBeforeHold = group.kingdomOrders.length;
    hold(group.tables, mapOf(group), ann, { troop: "all", strategy: defaultStrategy, priorities: defaultPriorities }, nextTime());
    expect(group.kingdomOrders).toHaveLength(orderCountBeforeHold + 1);
    expect(mapOf(group).planByTroopOf(ann)).toEqual(new Map([["all", { targets: [], strategy: defaultStrategy }]]));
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
    march(group.tables, mapOf(group), ann, { troop: "silver", targets: [1], strategy: defaultStrategy, priorities: defaultPriorities }, nextTime());
    expect(group.ledger).toEqual([]);
  });
});

describe("kingdom upkeep", () => {
  it("start the first game at once on an empty map when there was no earlier kingdom", () => {
    const group = startedGroup();
    expect(group.kingdomGames).toEqual([expect.objectContaining({ game: 1, season: "spring" })]);
    expect(group.kingdomCheckpoints).toEqual([]);
  });

  it("start the first game from the earlier kingdom's homes, soldiers and marks as of the last dawn, even when its row already exists", () => {
    const dawnMs = Date.parse("2026-12-02T00:00:00Z");
    const hoursBeforeDawn = (hours: number) => new Date(dawnMs - hours * 3_600_000).toISOString();
    const home = kingdomBoard.squareAt({ x: 5, y: 5 });
    const mark = kingdomBoard.squareAt({ x: 5, y: 9 });
    const campaigns = [
      { id: "c1", memberId: ann, kind: "settle", squares: [home], at: hoursBeforeDawn(5) },
      { id: "c2", memberId: ann, kind: "plan", squares: [mark], at: hoursBeforeDawn(3) },
    ] as Campaign[];
    const group = memoryGroup();
    group.tables.ledger.insert({ memberId: ann, type: "earn", coin: "silver", amount: 1, at: hoursBeforeDawn(4) });
    group.tables.kingdomGames.insert({ game: 1, season: "spring", startsAt: hoursBeforeDawn(-0.2) });
    keepKingdom(group.tables, upkeepRowsOf(group, campaigns), new Date(dawnMs + 1_800_000));
    keepKingdom(group.tables, upkeepRowsOf(group, campaigns), new Date(dawnMs + 1_800_000));
    expect(group.kingdomCheckpoints.map((row) => row.memberId)).toEqual([undefined, ann]);
    const map = mapOf(group, new Date(dawnMs + 1_800_000).toISOString());
    expect(map.homeOf(ann)).toBe(home);
    expect(map.soldierCoinsOf(ann)).toEqual(["silver"]);
    expect(map.squaresOf(ann)).toEqual([kingdomBoard.squareAt({ x: 5, y: 6 })]);
    expect(map.targetsOf(ann)).toEqual([mark]);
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

  it("keep the last two dawns and the orders between them, so a replay across a dawn shows what really happened", () => {
    const group = startedGroup();
    const dawnMs = startOfDayMs(Date.parse(nextTime())) + dayMs;
    const timeAt = (hoursAfterDawn: number) => new Date(dawnMs + hoursAfterDawn * 3_600_000).toISOString();
    const keepAt = (hoursAfterDawn: number) => keepKingdom(group.tables, upkeepRowsOf(group), new Date(timeAt(hoursAfterDawn)));
    const marchTo = (target: number, hoursAfterDawn: number) =>
      march(group.tables, mapOf(group, timeAt(hoursAfterDawn)), ann, { troop: "all", targets: [target], strategy: defaultStrategy, priorities: defaultPriorities }, timeAt(hoursAfterDawn));
    settleHome(group.tables, mapOf(group), ann, someSquare, nextTime());
    group.tables.ledger.insert({ memberId: ann, type: "earn", coin: "silver", amount: 1, at: nextTime() });
    keepAt(0.1);
    marchTo(someSquare + 20 * kingdomBoard.side, 10.5);
    const squareByHour = new Map<number, number[]>();
    for (let hour = 6; hour < 30; hour++) {
      if (hour === 24) keepAt(24.1);
      squareByHour.set(hour, mapOf(group, timeAt(hour + (hour === 24 ? 0.2 : 0))).squaresOf(ann));
    }
    group.tables.kingdomOrders.insert({ memberId: ann, game: 1, kind: "plan", coin: "all", squares: [0], strategy: defaultStrategy, at: timeAt(11) });
    const inputs = { game: currentGameOf(group.kingdomGames)!, checkpoints: group.kingdomCheckpoints, orders: group.kingdomOrders, ledger: group.ledger };
    const replayedSquares = pastKingdomMapsOf(inputs, new Date(timeAt(30.5))).map((map) => map.squaresOf(ann));
    expect(replayedSquares.slice(0, 19)).toEqual([...squareByHour.values()].slice(0, 19));
    expect(replayedSquares).toHaveLength(24);
    expect(new Set(replayedSquares.map(String)).size).toBeGreaterThan(12);
    keepAt(48.1);
    expect(new Set(group.kingdomCheckpoints.map((row) => row.dawn))).toEqual(new Set([timeAt(24), timeAt(48)]));
    expect(group.kingdomOrders.map((order) => order.at)).toEqual([timeAt(11)]);
  });

  it("crown a winner with a trophy of the final board and start the next season's game at the next dawn", () => {
    const group = startedGroup();
    const checkerboard = kingdomBoard.squares.filter((square) => (kingdomBoard.pointOf(square).x + kingdomBoard.pointOf(square).y) % 2 === 0);
    const winningMap = mapWith([{ memberId: ann, home: { x: 0, y: 0 }, soldiers: checkerboard.map((square) => ({ at: kingdomBoard.pointOf(square) })) }]);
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
