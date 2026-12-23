import { describe, expect, it } from "vitest";
import type { Campaign, LedgerEntry } from "../../../data/data";
import { copperValueOf, tickMs, type CampaignKind, type CoinKind } from "../../../rules/rules";
import { sum } from "../../rowMath";
import { attackerWinChance, isWonByAttacker } from "../duel";
import { KingdomMap } from "../KingdomMap";
import { replayKingdom, type KingdomInputs } from "../replayKingdom";
import { allSquares, manhattanDistance, pointOf, squareAt, type MapPoint } from "../squares";

const ann = "ann";
const bob = "bob";
const startMs = Date.parse("2026-01-01T00:30:00Z");
const hoursUntilFirstDawn = 24;
let nextId = 0;

function nextRowId(): string {
  return `id-${String(nextId++).padStart(5, "0")}`;
}

function atHour(hours: number): string {
  return new Date(startMs + hours * tickMs).toISOString();
}

function campaign(memberId: string, kind: CampaignKind, points: readonly MapPoint[], hours: number): Campaign {
  return { id: nextRowId(), memberId, kind, squares: points.map(squareAt), at: atHour(hours) };
}

function settle(memberId: string, home: MapPoint, hours = 0): Campaign {
  return campaign(memberId, "settle", [home], hours);
}

function plan(memberId: string, targets: readonly MapPoint[], hours: number): Campaign {
  return campaign(memberId, "plan", targets, hours);
}

function forced(memberId: string, kind: "move" | "dawn", hours: number): Campaign {
  return campaign(memberId, kind, [], hours);
}

function earned(memberId: string, coin: CoinKind, amount: number, hours: number): LedgerEntry {
  return { id: nextRowId(), memberId, type: "earn", coin, amount, at: atHour(hours) } as LedgerEntry;
}

function replayAfter(hours: number, inputs: Partial<KingdomInputs>): KingdomMap {
  return replayKingdom({ campaigns: [], ledger: [], ...inputs }, new Date(atHour(hours)));
}

function rowsWrittenBy(hours: number, { campaigns, ledger }: KingdomInputs): KingdomInputs {
  const isWritten = (row: { at: string }) => row.at <= atHour(hours);
  return { campaigns: campaigns.filter(isWritten), ledger: ledger.filter(isWritten) };
}

function replayWrittenBy(hours: number, inputs: KingdomInputs): KingdomMap {
  return replayAfter(hours, rowsWrittenBy(hours, inputs));
}

function sortedCoins(map: KingdomMap, memberId: string): CoinKind[] {
  return map.soldierCoinsOf(memberId).sort();
}

function totalValueOf(map: KingdomMap, memberId: string): number {
  return sum(map.soldierCoinsOf(memberId).map(copperValueOf));
}

function snapshotOf(map: KingdomMap): string[] {
  return allSquares.map((square) => {
    const soldier = map.soldierOn(square);
    return soldier ? `${soldier.memberId}:${soldier.coin}` : "";
  });
}

function distanceToByIdOf(map: KingdomMap, memberId: string, target: MapPoint): Map<string, number> {
  return new Map(map.squaresOf(memberId).map((square) => [map.soldierOn(square)!.id, manhattanDistance(square, squareAt(target))]));
}

function columnsOf(map: KingdomMap, memberId: string): number[] {
  return map.squaresOf(memberId).map((square) => pointOf(square).x);
}

function frontColumnOf(map: KingdomMap, memberId: string): number {
  return Math.max(...map.squaresOf(memberId).map((square) => pointOf(square).x));
}

const annHome = { x: 5, y: 5 };
const bobHome = { x: 7, y: 5 };

describe("kingdom reinforcements", () => {
  it("turn yesterday's earned coins into soldiers at dawn, and leave today's for tomorrow", () => {
    const inputs = {
      campaigns: [settle(ann, annHome)],
      ledger: [earned(ann, "silver", 2, 1), earned(ann, "copper", 1, hoursUntilFirstDawn + 1)],
    };
    expect(replayAfter(hoursUntilFirstDawn - 1, inputs).soldierCoinsOf(ann)).toEqual([]);
    expect(sortedCoins(replayAfter(hoursUntilFirstDawn, inputs), ann)).toEqual(["silver", "silver"]);
    expect(sortedCoins(replayAfter(2 * hoursUntilFirstDawn, inputs), ann)).toEqual(["copper", "silver", "silver"]);
  });

  it("lose coins earned before the member had a home", () => {
    const settleHour = hoursUntilFirstDawn + 2;
    const inputs = {
      campaigns: [settle(ann, annHome, settleHour)],
      ledger: [earned(ann, "silver", 2, 1), earned(ann, "gold", 1, settleHour + 1)],
    };
    expect(replayAfter(settleHour + 1, inputs).soldierCoinsOf(ann)).toEqual([]);
    expect(sortedCoins(replayAfter(2 * hoursUntilFirstDawn, inputs), ann)).toEqual(["gold"]);
  });

  it("spawn only from home, so nobody joins while an enemy stands on it", () => {
    const map = new KingdomMap();
    map.settleHome(ann, squareAt(annHome));
    map.reinforce(ann, ["copper"]);
    map.setTargets(ann, [squareAt({ x: 5, y: 9 })]);
    map.march(ann, 1);
    map.march(ann, 2);
    map.settleHome(bob, squareAt(bobHome));
    map.reinforce(bob, ["copper"]);
    map.setTargets(bob, [squareAt(annHome)]);
    map.march(bob, 1);
    map.march(bob, 2);
    map.reinforce(ann, ["silver"]);
    expect(map.isHomeTaken(ann)).toBe(true);
    expect(map.soldierCoinsOf(ann)).toEqual(["copper"]);
    expect(map.needsHome(ann)).toBe(false);
  });

  it("make a member with no army and an enemy on their home start again", () => {
    const inputs = {
      campaigns: [settle(ann, annHome), settle(bob, bobHome), plan(bob, [annHome], hoursUntilFirstDawn)],
      ledger: [earned(bob, "copper", 1, 1), earned(ann, "silver", 2, hoursUntilFirstDawn + 1)],
    };
    const map = replayAfter(2 * hoursUntilFirstDawn + 1, inputs);
    expect(map.soldierOn(squareAt(annHome))?.memberId).toBe(bob);
    expect(map.soldierCoinsOf(ann)).toEqual([]);
    expect(map.needsHome(ann)).toBe(true);
  });

  it("grow new soldiers outward from home, through the member's own soldiers", () => {
    const map = new KingdomMap();
    map.settleHome(ann, squareAt(annHome));
    map.reinforce(ann, ["copper", "copper", "copper", "copper", "copper"]);
    const distancesFromHome = map.squaresOf(ann).map((square) => manhattanDistance(square, squareAt(annHome))).sort();
    expect(distancesFromHome).toEqual([0, 1, 1, 1, 1]);
  });

  it("lose a soldier of the deed's kind for a negative deed, or the next stronger one when none is left", () => {
    const base = [earned(ann, "copper", 1, 1), earned(ann, "silver", 1, 1)];
    const campaigns = [settle(ann, annHome)];
    const afterCopperLoss = replayAfter(2 * hoursUntilFirstDawn, {
      campaigns,
      ledger: [...base, earned(ann, "copper", -1, hoursUntilFirstDawn + 1)],
    });
    const afterBronzeLoss = replayAfter(2 * hoursUntilFirstDawn, {
      campaigns,
      ledger: [...base, earned(ann, "bronze", -1, hoursUntilFirstDawn + 1)],
    });
    expect(sortedCoins(afterCopperLoss, ann)).toEqual(["silver"]);
    expect(sortedCoins(afterBronzeLoss, ann)).toEqual(["copper"]);
  });

  it("fuse three of the weakest kind into one of the next kind when the army has no room, keeping its value", () => {
    const map = new KingdomMap();
    map.settleHome(ann, squareAt({ x: 0, y: 0 }));
    map.reinforce(ann, ["copper", "copper", "copper"]);
    map.settleHome(bob, squareAt({ x: 1, y: 1 }));
    map.reinforce(bob, new Array<CoinKind>(8).fill("copper"));
    map.reinforce(ann, ["copper"]);
    expect(sortedCoins(map, ann)).toEqual(["bronze", "copper"]);
    expect(totalValueOf(map, ann)).toBe(4);
  });
});

describe("kingdom homes", () => {
  it("move only through a settle row, and only while the member needs one", () => {
    const elsewhere = { x: 20, y: 20 };
    const map = replayAfter(2, { campaigns: [settle(ann, annHome), plan(ann, [elsewhere], 0.5), settle(ann, elsewhere, 1)] });
    expect(map.homeOf(ann)).toBe(squareAt(annHome));
  });

  it("keep the order of rows written after the moment being replayed", () => {
    const target = { x: 9, y: 5 };
    const laterPlan = plan(ann, [target], 2);
    const earlierSettle = settle(ann, annHome, 1);
    const map = replayAfter(0.5, { campaigns: [laterPlan, earlierSettle] });
    expect(map.openTargetsOf(ann)).toEqual([squareAt(target)]);
  });
});

describe("kingdom territory", () => {
  it("covers each soldier's square and the squares next to only that army", () => {
    const map = new KingdomMap();
    map.settleHome(ann, squareAt(annHome));
    map.settleHome(bob, squareAt(bobHome));
    map.reinforce(ann, ["copper"]);
    map.reinforce(bob, ["copper"]);
    expect(map.territoryOwnerOf(squareAt(annHome))).toBe(ann);
    expect(map.territoryOwnerOf(squareAt({ x: 5, y: 4 }))).toBe(ann);
    expect(map.territoryOwnerOf(squareAt({ x: 6, y: 5 }))).toBeUndefined();
    expect(map.territoryOwnerOf(squareAt({ x: 9, y: 9 }))).toBeUndefined();
    expect(map.territories()).toEqual([{ memberId: ann, size: 4 }, { memberId: bob, size: 4 }]);
  });

  it("covers a home that has no soldiers yet", () => {
    const map = new KingdomMap();
    map.settleHome(ann, squareAt(annHome));
    expect(map.territoryOwnerOf(squareAt(annHome))).toBe(ann);
    expect(map.territories()).toEqual([{ memberId: ann, size: 1 }]);
  });
});

describe("kingdom marches", () => {
  const westTarget = { x: 0, y: 5 };
  const threeSoldiersMarchingWest = {
    campaigns: [settle(ann, annHome), plan(ann, [westTarget], hoursUntilFirstDawn)],
    ledger: [earned(ann, "copper", 3, 1)],
  };

  it("step every soldier one square closer to the target each hour, the front first so the rear can follow", () => {
    const before = distanceToByIdOf(replayAfter(hoursUntilFirstDawn, threeSoldiersMarchingWest), ann, westTarget);
    const after = distanceToByIdOf(replayAfter(hoursUntilFirstDawn + 1, threeSoldiersMarchingWest), ann, westTarget);
    const expected = new Map([...before].map(([id, distance]) => [id, distance - 1]));
    expect(before.size).toBe(3);
    expect(after).toEqual(expected);
  });

  it("split the army between targets on opposite sides, each soldier heading for the nearest", () => {
    const inputs = {
      campaigns: [settle(ann, annHome), plan(ann, [{ x: 0, y: 5 }, { x: 11, y: 5 }], hoursUntilFirstDawn)],
      ledger: [earned(ann, "copper", 5, 1)],
    };
    const columns = columnsOf(replayAfter(hoursUntilFirstDawn + 3, inputs), ann);
    expect(Math.min(...columns)).toBeLessThanOrEqual(2);
    expect(Math.max(...columns)).toBeGreaterThanOrEqual(8);
  });

  it("keep each soldier's identity as it marches", () => {
    const inputs = {
      campaigns: [settle(ann, annHome), plan(ann, [{ x: 20, y: 5 }], hoursUntilFirstDawn)],
      ledger: [earned(ann, "copper", 1, 1)],
    };
    const startMap = replayAfter(hoursUntilFirstDawn, inputs);
    const laterMap = replayAfter(hoursUntilFirstDawn + 3, inputs);
    const [startSquare] = startMap.squaresOf(ann);
    const [laterSquare] = laterMap.squaresOf(ann);
    expect(laterSquare).not.toBe(startSquare);
    expect(laterMap.soldierOn(laterSquare)?.id).toBe(startMap.soldierOn(startSquare)?.id);
  });

  it("stop once the target is held, keep it as a held target, and then defend in place", () => {
    const target = squareAt({ x: 6, y: 5 });
    const inputs = {
      campaigns: [settle(ann, annHome), plan(ann, [{ x: 6, y: 5 }], hoursUntilFirstDawn)],
      ledger: [earned(ann, "copper", 1, 1)],
    };
    const held = replayAfter(hoursUntilFirstDawn + 1, inputs);
    const later = replayAfter(hoursUntilFirstDawn + 6, inputs);
    expect(held.openTargetsOf(ann)).toEqual([]);
    expect(held.heldTargetsOf(ann)).toEqual([target]);
    expect(held.isDefending(ann)).toBe(true);
    expect(later.squaresOf(ann)).toEqual([target]);
  });

  it("leave the holder on a reached target while the rest walk on to the next one", () => {
    const near = { x: 6, y: 5 };
    const far = { x: 12, y: 5 };
    const inputs = {
      campaigns: [settle(ann, annHome), plan(ann, [near, far], hoursUntilFirstDawn)],
      ledger: [earned(ann, "copper", 3, 1)],
    };
    const holderId = replayAfter(hoursUntilFirstDawn + 1, inputs).soldierOn(squareAt(near))?.id;
    const later = replayAfter(hoursUntilFirstDawn + 12, inputs);
    expect(holderId).toBeDefined();
    expect(later.soldierOn(squareAt(near))?.id).toBe(holderId);
    expect(later.heldTargetsOf(ann).sort((a, b) => a - b)).toEqual([squareAt(near), squareAt(far)]);
    expect(later.isDefending(ann)).toBe(true);
  });

  it("defend with a soldier that stands still, stop defending while it marches, and defend again once it stops", () => {
    const inputs = {
      campaigns: [settle(ann, annHome), plan(ann, [{ x: 9, y: 5 }], hoursUntilFirstDawn + 1)],
      ledger: [earned(ann, "copper", 1, 1)],
    };
    const isStandingStillAfter = (hours: number) => {
      const map = replayAfter(hours, inputs);
      return map.isStandingStill(map.squaresOf(ann)[0]);
    };
    expect(isStandingStillAfter(hoursUntilFirstDawn)).toBe(true);
    expect(isStandingStillAfter(hoursUntilFirstDawn + 2)).toBe(false);
    expect(isStandingStillAfter(hoursUntilFirstDawn + 8)).toBe(true);
  });

  it("keep a soldier holding a reached target in defense while the others march on", () => {
    const near = { x: 6, y: 5 };
    const inputs = {
      campaigns: [settle(ann, annHome), plan(ann, [near, { x: 20, y: 5 }], hoursUntilFirstDawn)],
      ledger: [earned(ann, "copper", 3, 1)],
    };
    const map = replayAfter(hoursUntilFirstDawn + 3, inputs);
    const walkerSquares = map.squaresOf(ann).filter((square) => square !== squareAt(near));
    expect(map.isStandingStill(squareAt(near))).toBe(true);
    expect(walkerSquares.map((square) => map.isStandingStill(square))).toContain(false);
  });

  it("start on the hour after a march is planned during an idle stretch", () => {
    const inputs = {
      campaigns: [settle(ann, annHome), plan(ann, [{ x: 20, y: 5 }], hoursUntilFirstDawn + 9)],
      ledger: [earned(ann, "copper", 3, 1)],
    };
    const idleColumn = frontColumnOf(replayAfter(hoursUntilFirstDawn + 1, inputs), ann);
    expect(frontColumnOf(replayAfter(hoursUntilFirstDawn + 9, inputs), ann)).toBe(idleColumn);
    expect(frontColumnOf(replayAfter(hoursUntilFirstDawn + 10, inputs), ann)).toBe(idleColumn + 1);
  });

  it("give the same map whatever order the rows arrive in", () => {
    const inputs = {
      campaigns: [
        settle(ann, annHome),
        settle(bob, bobHome),
        plan(ann, [bobHome], hoursUntilFirstDawn),
        plan(bob, [annHome], hoursUntilFirstDawn),
      ],
      ledger: [earned(ann, "copper", 4, 1), earned(bob, "bronze", 2, 2)],
    };
    const reversed = { campaigns: [...inputs.campaigns].reverse(), ledger: [...inputs.ledger].reverse() };
    expect(snapshotOf(replayAfter(hoursUntilFirstDawn + 5, reversed))).toEqual(
      snapshotOf(replayAfter(hoursUntilFirstDawn + 5, inputs)),
    );
  });
});

describe("kingdom test events", () => {
  it("turn every coin earned since the last dawn into soldiers at a forced dawn, and not again at the next real dawn", () => {
    const inputs = {
      campaigns: [settle(ann, annHome), forced(ann, "dawn", 2)],
      ledger: [earned(ann, "silver", 2, 1)],
    };
    expect(replayWrittenBy(1.5, inputs).soldierCoinsOf(ann)).toEqual([]);
    expect(sortedCoins(replayWrittenBy(2, inputs), ann)).toEqual(["silver", "silver"]);
    expect(sortedCoins(replayWrittenBy(hoursUntilFirstDawn, inputs), ann)).toEqual(["silver", "silver"]);
  });

  it("keep coins earned after a forced dawn for the next dawn", () => {
    const inputs = {
      campaigns: [settle(ann, annHome), forced(ann, "dawn", 2)],
      ledger: [earned(ann, "copper", 1, 3)],
    };
    expect(replayWrittenBy(3, inputs).soldierCoinsOf(ann)).toEqual([]);
    expect(replayWrittenBy(hoursUntilFirstDawn, inputs).soldierCoinsOf(ann)).toEqual(["copper"]);
  });

  it("list as upcoming the coins earned since the latest dawn, real or forced", () => {
    const inputs = {
      campaigns: [settle(ann, annHome), forced(ann, "dawn", 2)],
      ledger: [earned(ann, "silver", 2, 1), earned(ann, "copper", 1, 3)],
    };
    const upcomingAfter = (hours: number) => replayWrittenBy(hours, inputs).upcomingChangeOf(ann).gained;
    expect(upcomingAfter(1.5)).toEqual(["silver", "silver"]);
    expect(upcomingAfter(2.5)).toEqual([]);
    expect(upcomingAfter(3.5)).toEqual(["copper"]);
    expect(upcomingAfter(hoursUntilFirstDawn)).toEqual([]);
  });

  it("step the army once per forced move, even twice within one hour", () => {
    const plannedHour = hoursUntilFirstDawn;
    const inputs = {
      campaigns: [
        settle(ann, annHome),
        plan(ann, [{ x: 0, y: 5 }], plannedHour),
        forced(ann, "move", plannedHour + 0.1),
        forced(ann, "move", plannedHour + 0.2),
      ],
      ledger: [earned(ann, "copper", 1, 1)],
    };
    const columnBefore = frontColumnOf(replayWrittenBy(plannedHour, inputs), ann);
    expect(columnsOf(replayWrittenBy(plannedHour + 0.1, inputs), ann)).toEqual([columnBefore - 1]);
    expect(columnsOf(replayWrittenBy(plannedHour + 0.3, inputs), ann)).toEqual([columnBefore - 2]);
  });
});

describe("kingdom duels", () => {
  const copper = { memberId: ann, value: copperValueOf("copper") };
  const silver = { memberId: bob, value: copperValueOf("silver") };

  function attackerWinShare(isDefending: boolean): number {
    const moveTimes = Array.from({ length: 4000 }, (_, index) => startMs + index * tickMs);
    const wins = moveTimes.filter((moveMs) => isWonByAttacker(copper, silver, isDefending, { moveMs, from: 99, to: 100 }));
    return wins.length / moveTimes.length;
  }

  it("let copper beat silver about one time in ten, and about half as often against a defender", () => {
    expect(attackerWinChance(copper, silver, false)).toBeCloseTo(0.1);
    expect(attackerWinShare(false)).toBeCloseTo(0.1, 1);
    expect(attackerWinShare(true)).toBeCloseTo(1 / 19, 1);
  });

  it("always give the same winner for the same move, square and players", () => {
    const outcomes = [1, 2].map(() => isWonByAttacker(copper, silver, false, { moveMs: startMs, from: 76, to: 77 }));
    expect(outcomes[0]).toBe(outcomes[1]);
  });

  it("remove the loser, let a winning attacker take the square, and let a beaten player settle again", () => {
    const campaigns = [
      settle(ann, annHome),
      settle(bob, bobHome),
      plan(ann, [bobHome], hoursUntilFirstDawn),
    ];
    const ledger = [earned(ann, "unique", 1, 1), earned(bob, "copper", 1, 1)];
    const conquered = replayAfter(hoursUntilFirstDawn + 2, { campaigns, ledger });
    expect(conquered.soldierOn(squareAt(bobHome))?.memberId).toBe(ann);
    expect(conquered.squaresOf(bob)).toEqual([]);
    expect(conquered.needsHome(bob)).toBe(true);

    const resettled = replayAfter(hoursUntilFirstDawn + 3, {
      campaigns: [...campaigns, settle(bob, bobHome, hoursUntilFirstDawn + 2.5)],
      ledger,
    });
    expect(resettled.needsHome(bob)).toBe(false);
    expect(resettled.soldierCoinsOf(bob)).toEqual([]);
    expect(resettled.homeOf(bob)).not.toBe(squareAt(bobHome));
  });
});
