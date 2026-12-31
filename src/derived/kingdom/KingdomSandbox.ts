import { coinKinds, replayHourCount, tickMs, type CoinKind } from "../../rules/rules";
import type { KingdomMap } from "./KingdomMap";
import { hoursPerDay, nextDawnHour, playHour } from "./kingdomHours";
import { carryOutOrder, type NewKingdomOrder } from "./playKingdom";
import { sandboxArmyIds, scenarioMapOf, scenarioStartMs, type SandboxArmyId, type ScenarioSetup } from "./scenarios";
import type { SoldierChangeByMember } from "./soldierChanges";

type RecruitCountByCoin = Readonly<Partial<Record<CoinKind, number>>>;
type RecruitCountByCoinByArmy = Readonly<Partial<Record<SandboxArmyId, RecruitCountByCoin>>>;

const startHour = scenarioStartMs / tickMs;
const maxRecruitCount = 99;

function recruitsOf(countByCoin: RecruitCountByCoin): CoinKind[] {
  return coinKinds.flatMap((coin) => new Array<CoinKind>(countByCoin[coin] ?? 0).fill(coin));
}

function dawnChangesOf(recruitCountByCoinByArmy: RecruitCountByCoinByArmy): SoldierChangeByMember {
  return new Map(sandboxArmyIds.map((armyId) => [armyId, { gained: recruitsOf(recruitCountByCoinByArmy[armyId] ?? {}), lost: [] }]));
}

export class KingdomSandbox {
  private constructor(
    readonly map: KingdomMap,
    private readonly hour: number,
    private readonly recruitCountByCoinByArmy: RecruitCountByCoinByArmy,
    readonly pastMaps: readonly KingdomMap[],
  ) {
    map.setUpcomingChanges(dawnChangesOf(recruitCountByCoinByArmy));
  }

  static startingFrom(setup: ScenarioSetup = { armies: [] }): KingdomSandbox {
    return new KingdomSandbox(scenarioMapOf(setup), startHour, {}, []);
  }

  get time(): Date {
    return new Date(this.hour * tickMs);
  }

  get day(): number {
    return Math.floor((this.hour - startHour) / hoursPerDay) + 1;
  }

  get hourOfDay(): number {
    return this.hour % hoursPerDay;
  }

  recruitCountByCoinOf(armyId: SandboxArmyId): RecruitCountByCoin {
    return this.recruitCountByCoinByArmy[armyId] ?? {};
  }

  withRecruitCount(armyId: SandboxArmyId, coin: CoinKind, count: number): KingdomSandbox {
    const countByCoin = { ...this.recruitCountByCoinOf(armyId), [coin]: Math.min(count, maxRecruitCount) };
    return new KingdomSandbox(this.map.copy(), this.hour, { ...this.recruitCountByCoinByArmy, [armyId]: countByCoin }, this.pastMaps);
  }

  withOrder(order: NewKingdomOrder): KingdomSandbox {
    const map = this.map.copy();
    carryOutOrder(map, order);
    return new KingdomSandbox(map, this.hour, this.recruitCountByCoinByArmy, this.pastMaps);
  }

  afterHour(): KingdomSandbox {
    return this.advancedTo(this.hour + 1);
  }

  afterDawn(): KingdomSandbox {
    return this.advancedTo(nextDawnHour(this.hour));
  }

  private advancedTo(lastHour: number): KingdomSandbox {
    const map = this.map.copy();
    const dawnChanges = dawnChangesOf(this.recruitCountByCoinByArmy);
    const pastMaps = [...this.pastMaps];
    let { hour } = this;
    while (hour < lastHour && !map.winner) {
      hour++;
      pastMaps.push(map.copy());
      playHour(map, hour, () => dawnChanges);
    }
    return new KingdomSandbox(map, hour, this.recruitCountByCoinByArmy, pastMaps.slice(-replayHourCount));
  }
}
