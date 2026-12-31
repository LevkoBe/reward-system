import type { Campaign, LedgerEntry } from "../../data/data";
import { dayMs, defaultPriorities, defaultStrategy, tickMs, type CampaignKind } from "../../rules/rules";
import type { Board } from "./Board";
import { KingdomMap, type KingdomGameInfo, type KingdomSnapshot, type PlanByTroop } from "./KingdomMap";
import { LegacyKingdomMap } from "./LegacyKingdomMap";
import { nextHourAfter } from "./nextHourAfter";
import { SoldierChangeQueue, startOfDayMs } from "./soldierChanges";

const hoursPerDay = dayMs / tickMs;

function nextDawnHour(hour: number): number {
  return (Math.floor(hour / hoursPerDay) + 1) * hoursPerDay;
}

class LegacyReplay {
  private readonly soldierChanges: SoldierChangeQueue;

  constructor(
    readonly map: LegacyKingdomMap,
    ledger: readonly LedgerEntry[],
    startMs: number,
  ) {
    this.soldierChanges = new SoldierChangeQueue(ledger, startOfDayMs(startMs));
  }

  advance(fromMs: number, toMs: number): void {
    let hour = nextHourAfter(fromMs);
    while (hour * tickMs <= toMs) {
      if (hour % hoursPerDay === 0) this.dawn(hour * tickMs);
      hour = this.moveAll(hour * tickMs) ? hour + 1 : nextDawnHour(hour);
    }
  }

  dawn(dawnMs: number): void {
    const changeByMember = this.soldierChanges.takeBefore(dawnMs);
    for (const memberId of this.map.memberIds()) {
      const change = changeByMember.get(memberId);
      if (!change) continue;
      this.map.reinforce(memberId, change.gained);
      for (const coin of change.lost) this.map.kill(memberId, coin);
    }
  }

  moveAll(moveMs: number): boolean {
    const marchResults = this.map.memberIds().map((memberId) => this.map.march(memberId, moveMs));
    return marchResults.includes(true);
  }
}

const applyByCampaignKind: Record<CampaignKind, (replay: LegacyReplay, campaign: Campaign, timeMs: number) => void> = {
  settle: ({ map }, { memberId, squares: [wantedHome] }) => {
    if (wantedHome !== undefined) map.settleHome(memberId, wantedHome);
  },
  plan: ({ map }, { memberId, squares }) => map.setTargets(memberId, squares),
  move: (replay, _campaign, timeMs) => replay.moveAll(timeMs),
  dawn: (replay, _campaign, timeMs) => replay.dawn(timeMs),
};

function campaignsInOrder(campaigns: readonly Campaign[], untilMs: number) {
  return campaigns
    .map((campaign) => ({ campaign, timeMs: Date.parse(campaign.at) }))
    .filter(({ timeMs }) => timeMs <= untilMs)
    .sort((a, b) => a.timeMs - b.timeMs || (a.campaign.id < b.campaign.id ? -1 : 1));
}

function legacyMapAt(board: Board, campaigns: readonly Campaign[], ledger: readonly LedgerEntry[], untilMs: number): LegacyKingdomMap {
  const ordered = campaignsInOrder(campaigns, untilMs);
  let clockMs = ordered[0]?.timeMs ?? untilMs;
  const replay = new LegacyReplay(new LegacyKingdomMap(board), ledger, clockMs);
  for (const { campaign, timeMs } of ordered) {
    replay.advance(clockMs, timeMs);
    clockMs = timeMs;
    applyByCampaignKind[campaign.kind](replay, campaign, timeMs);
  }
  replay.advance(clockMs, untilMs);
  return replay.map;
}

function planForAll(targets: readonly number[]): PlanByTroop {
  return targets.length > 0 ? new Map([["all", { targets, strategy: defaultStrategy }]]) : new Map();
}

function realmSnapshotOf(legacyMap: LegacyKingdomMap, memberId: string): KingdomSnapshot["realms"][number] {
  return {
    memberId,
    realm: { home: legacyMap.homeOf(memberId)!, planByTroop: planForAll(legacyMap.targetsOf(memberId)), priorities: defaultPriorities },
    recruitCount: legacyMap.recruitCountOf(memberId),
    soldiers: legacyMap.squaresOf(memberId).map((square) => ({
      square,
      soldier: legacyMap.soldierOn(square)!,
      isStill: legacyMap.isStandingStill(square),
    })),
  };
}

export function migratedKingdomMap(
  board: Board,
  gameInfo: KingdomGameInfo,
  campaigns: readonly Campaign[],
  ledger: readonly LedgerEntry[],
  untilMs: number,
): KingdomMap {
  const legacyMap = legacyMapAt(board, campaigns, ledger, untilMs);
  return KingdomMap.fromSnapshot(board, gameInfo, {
    realms: legacyMap.memberIds().map((memberId) => realmSnapshotOf(legacyMap, memberId)),
    roads: [],
    structures: [],
    winner: undefined,
    appliedOrderIds: [],
  });
}
