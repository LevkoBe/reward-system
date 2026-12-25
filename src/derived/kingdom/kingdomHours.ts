import { dayMs, tickMs } from "../../rules/rules";
import { HourMarch } from "./HourMarch";
import type { KingdomMap } from "./KingdomMap";
import type { SoldierChangeByMember } from "./soldierChanges";

export const hoursPerDay = dayMs / tickMs;

function isDawnHour(hour: number): boolean {
  return hour % hoursPerDay === 0;
}

export function nextDawnHour(hour: number): number {
  return (Math.floor(hour / hoursPerDay) + 1) * hoursPerDay;
}

export function marchHour(map: KingdomMap, hour: number): boolean {
  const hasActed = new HourMarch(map, hour).run();
  map.declareWinnerIfAny(hour * tickMs);
  return hasActed;
}

function applySoldierChanges(map: KingdomMap, changeByMember: SoldierChangeByMember): void {
  for (const memberId of map.memberIds()) {
    const change = changeByMember.get(memberId);
    if (!change) continue;
    map.reinforce(memberId, change.gained);
    for (const coin of change.lost) map.kill(memberId, coin);
  }
}

export function playHour(map: KingdomMap, hour: number, takeDawnChanges: () => SoldierChangeByMember): boolean {
  if (isDawnHour(hour)) applySoldierChanges(map, takeDawnChanges());
  return marchHour(map, hour);
}
