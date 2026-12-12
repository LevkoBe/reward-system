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

function earned(memberId: string, coin: CoinKind, amount: number, hours: number): LedgerEntry {
  return { id: nextRowId(), memberId, type: "earn", coin, amount, at: atHour(hours) } as LedgerEntry;
}

function replayAfter(hours: number, inputs: Partial<KingdomInputs>): KingdomMap {
  return replayKingdom({ campaigns: [], ledger: [], ...inputs }, new Date(atHour(hours)));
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

  it("bring everything earned before the first home into the army as it settles, and leave the settling day's coins for dawn", () => {
    const settleHour = hoursUntilFirstDawn + 2;
    const inputs = {
      campaigns: [settle(ann, annHome, settleHour)],
      ledger: [earned(ann, "silver", 2, 1), earned(ann, "copper", -1, 2), earned(ann, "copper", 1, 3), earned(ann, "gold", 1, settleHour - 1)],
    };
    expect(sortedCoins(replayAfter(settleHour + 1, inputs), ann)).toEqual(["silver", "silver"]);
    expect(sortedCoins(replayAfter(2 * hoursUntilFirstDawn, inputs), ann)).toEqual(["gold", "silver", "silver"]);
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
    map.reinforce(bob, new Array<CoinKind>(6).fill("copper"));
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

  it("spawn reinforcements around home, from where they march", () => {
    const inputs = {
      campaigns: [settle(ann, annHome), plan(ann, [{ x: 20, y: 5 }], 0)],
      ledger: [earned(ann, "copper", 3, 1)],
    };
    expect(frontColumnOf(replayAfter(hoursUntilFirstDawn, inputs), ann)).toBe(annHome.x + 1);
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

  it("start on the hour after a march is planned during an idle stretch", () => {
    const inputs = {
      campaigns: [settle(ann, annHome), plan(ann, [{ x: 20, y: 5 }], hoursUntilFirstDawn + 9)],
      ledger: [earned(ann, "copper", 3, 1)],
    };
    expect(frontColumnOf(replayAfter(hoursUntilFirstDawn + 9, inputs), ann)).toBe(5);
    expect(frontColumnOf(replayAfter(hoursUntilFirstDawn + 10, inputs), ann)).toBe(6);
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

describe("kingdom duels", () => {
  const copper = { memberId: ann, value: copperValueOf("copper") };
  const silver = { memberId: bob, value: copperValueOf("silver") };

  function attackerWinShare(isDefending: boolean): number {
    const hourIndexes = Array.from({ length: 4000 }, (_, index) => index);
    const wins = hourIndexes.filter((hourIndex) => isWonByAttacker(copper, silver, isDefending, { hourIndex, from: 99, to: 100 }));
    return wins.length / hourIndexes.length;
  }

  it("let copper beat silver about one time in ten, and about half as often against a defender", () => {
    expect(attackerWinChance(copper, silver, false)).toBeCloseTo(0.1);
    expect(attackerWinShare(false)).toBeCloseTo(0.1, 1);
    expect(attackerWinShare(true)).toBeCloseTo(1 / 19, 1);
  });

  it("always give the same winner for the same hour, square and players", () => {
    const outcomes = [1, 2].map(() => isWonByAttacker(copper, silver, false, { hourIndex: 4242, from: 76, to: 77 }));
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
