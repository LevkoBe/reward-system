import type { Campaign, LedgerEntry } from "../../data/data";
import { dayMs, tickMs, type CampaignKind } from "../../rules/rules";
import { KingdomMap } from "./KingdomMap";
import { SoldierChangeQueue, startOfDayMs } from "./soldierChanges";

export interface KingdomInputs {
  campaigns: readonly Campaign[];
  ledger: readonly LedgerEntry[];
}

const hoursPerDay = dayMs / tickMs;

function nextDawnHour(hour: number): number {
  return (Math.floor(hour / hoursPerDay) + 1) * hoursPerDay;
}

class KingdomReplay {
  readonly map = new KingdomMap();
  private readonly soldierChanges: SoldierChangeQueue;

  constructor(ledger: readonly LedgerEntry[], startMs: number) {
    this.soldierChanges = new SoldierChangeQueue(ledger, startOfDayMs(startMs));
  }

  advance(fromMs: number, toMs: number): void {
    let hour = Math.floor(fromMs / tickMs) + 1;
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

  finished(): KingdomMap {
    this.map.setUpcomingChanges(this.soldierChanges.takeBefore(Infinity));
    return this.map;
  }

  moveAll(moveMs: number): boolean {
    const marchResults = this.map.memberIds().map((memberId) => this.map.march(memberId, moveMs));
    return marchResults.includes(true);
  }
}

const applyByCampaignKind: Record<CampaignKind, (replay: KingdomReplay, campaign: Campaign, timeMs: number) => void> = {
  settle: ({ map }, { memberId, squares: [wantedHome] }) => {
    if (wantedHome !== undefined) map.settleHome(memberId, wantedHome);
  },
  plan: ({ map }, { memberId, squares }) => map.setTargets(memberId, squares),
  move: (replay, _campaign, timeMs) => replay.moveAll(timeMs),
  dawn: (replay, _campaign, timeMs) => replay.dawn(timeMs),
};

function campaignsInOrder(campaigns: readonly Campaign[], nowMs: number) {
  return campaigns
    .map((campaign) => ({ campaign, writtenMs: Date.parse(campaign.at) }))
    .sort((a, b) => a.writtenMs - b.writtenMs || (a.campaign.id < b.campaign.id ? -1 : 1))
    .map(({ campaign, writtenMs }) => ({ campaign, timeMs: Math.min(writtenMs, nowMs) }));
}

export function replayKingdom({ campaigns, ledger }: KingdomInputs, now: Date): KingdomMap {
  const nowMs = now.getTime();
  const ordered = campaignsInOrder(campaigns, nowMs);
  let clockMs = ordered[0]?.timeMs ?? nowMs;
  const replay = new KingdomReplay(ledger, clockMs);
  for (const { campaign, timeMs } of ordered) {
    replay.advance(clockMs, timeMs);
    clockMs = timeMs;
    applyByCampaignKind[campaign.kind](replay, campaign, timeMs);
  }
  replay.advance(clockMs, nowMs);
  return replay.finished();
}

export function replayKingdomAsOf({ campaigns, ledger }: KingdomInputs, time: Date): KingdomMap {
  const campaignsWrittenBy = campaigns.filter((campaign) => Date.parse(campaign.at) <= time.getTime());
  return replayKingdom({ campaigns: campaignsWrittenBy, ledger }, time);
}

export function msUntilNextTick(now: Date): number {
  return tickMs - (now.getTime() % tickMs);
}
