import type { Campaign, LedgerEntry } from "../../data/data";
import { dayMs, tickMs, type CampaignKind } from "../../rules/rules";
import { KingdomMap } from "./KingdomMap";
import { dayIndexOf, soldierChangeByMemberByDay, type ChangeByMemberByDay, type SoldierChange } from "./soldierChanges";

export interface KingdomInputs {
  campaigns: readonly Campaign[];
  ledger: readonly LedgerEntry[];
}

const hoursPerDay = dayMs / tickMs;

const applyByCampaignKind: Record<CampaignKind, (map: KingdomMap, memberId: string, squares: readonly number[]) => void> = {
  settle: (map, memberId, [wantedHome]) => {
    if (wantedHome !== undefined) map.settleHome(memberId, wantedHome);
  },
  plan: (map, memberId, targets) => map.setTargets(memberId, targets),
};

function campaignsInOrder(campaigns: readonly Campaign[], nowMs: number) {
  return campaigns
    .map((campaign) => ({ campaign, writtenMs: Date.parse(campaign.at) }))
    .sort((a, b) => a.writtenMs - b.writtenMs || (a.campaign.id < b.campaign.id ? -1 : 1))
    .map(({ campaign, writtenMs }) => ({ campaign, timeMs: Math.min(writtenMs, nowMs) }));
}

function applyChange(map: KingdomMap, memberId: string, change: SoldierChange): void {
  map.reinforce(memberId, change.gained);
  for (const coin of change.lost) map.kill(memberId, coin);
}

function applyDay(map: KingdomMap, changeByMember: Map<string, SoldierChange> | undefined): void {
  if (!changeByMember) return;
  for (const memberId of map.memberIds()) {
    const change = changeByMember.get(memberId);
    if (change) applyChange(map, memberId, change);
  }
}

function changeBeforeDay(changeByMemberByDay: ChangeByMemberByDay, memberId: string, day: number): SoldierChange {
  const changesBefore = [...changeByMemberByDay]
    .filter(([changeDay]) => changeDay < day)
    .flatMap(([, changeByMember]) => changeByMember.get(memberId) ?? []);
  return { gained: changesBefore.flatMap((change) => change.gained), lost: changesBefore.flatMap((change) => change.lost) };
}

function applyCampaign(map: KingdomMap, changeByMemberByDay: ChangeByMemberByDay, campaign: Campaign, timeMs: number): void {
  const { memberId } = campaign;
  const hadHome = map.homeOf(memberId) !== undefined;
  applyByCampaignKind[campaign.kind](map, memberId, campaign.squares);
  const isFirstHome = !hadHome && map.homeOf(memberId) !== undefined;
  if (isFirstHome) applyChange(map, memberId, changeBeforeDay(changeByMemberByDay, memberId, dayIndexOf(timeMs)));
}

function nextDawnHour(hour: number): number {
  return (Math.floor(hour / hoursPerDay) + 1) * hoursPerDay;
}

function advance(map: KingdomMap, changeByMemberByDay: ChangeByMemberByDay, fromMs: number, toMs: number): void {
  let hour = Math.floor(fromMs / tickMs) + 1;
  while (hour * tickMs <= toMs) {
    if (hour % hoursPerDay === 0) applyDay(map, changeByMemberByDay.get(hour / hoursPerDay - 1));
    const marchResults = map.memberIds().map((memberId) => map.march(memberId, hour));
    hour = marchResults.includes(true) ? hour + 1 : nextDawnHour(hour);
  }
}

export function replayKingdom({ campaigns, ledger }: KingdomInputs, now: Date): KingdomMap {
  const map = new KingdomMap();
  const nowMs = now.getTime();
  const ordered = campaignsInOrder(campaigns, nowMs);
  const changeByMemberByDay = soldierChangeByMemberByDay(ledger);
  let clockMs = ordered[0]?.timeMs ?? nowMs;
  for (const { campaign, timeMs } of ordered) {
    advance(map, changeByMemberByDay, clockMs, timeMs);
    clockMs = timeMs;
    applyCampaign(map, changeByMemberByDay, campaign, timeMs);
  }
  advance(map, changeByMemberByDay, clockMs, nowMs);
  return map;
}

export function replayKingdomAsOf({ campaigns, ledger }: KingdomInputs, time: Date): KingdomMap {
  const campaignsWrittenBy = campaigns.filter((campaign) => Date.parse(campaign.at) <= time.getTime());
  return replayKingdom({ campaigns: campaignsWrittenBy, ledger }, time);
}

export function msUntilNextTick(now: Date): number {
  return tickMs - (now.getTime() % tickMs);
}
