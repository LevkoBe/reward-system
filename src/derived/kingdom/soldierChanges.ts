import type { LedgerEntry } from "../../data/data";
import { dayMs, type CoinKind } from "../../rules/rules";
import { isLifetimeEntry } from "../balance";
import { valueOrInserted } from "./valueOrInserted";

export interface SoldierChange {
  gained: CoinKind[];
  lost: CoinKind[];
}

export type ChangeByMemberByDay = Map<number, Map<string, SoldierChange>>;

export function dayIndexOf(timeMs: number): number {
  return Math.floor(timeMs / dayMs);
}

export function soldierChangeByMemberByDay(ledger: readonly LedgerEntry[]): ChangeByMemberByDay {
  const changeByMemberByDay: ChangeByMemberByDay = new Map();
  for (const entry of ledger) {
    if (!isLifetimeEntry(entry) || entry.amount === 0) continue;
    const changeByMember = valueOrInserted(changeByMemberByDay, dayIndexOf(Date.parse(entry.at)), () => new Map());
    const change = valueOrInserted(changeByMember, entry.memberId, () => ({ gained: [], lost: [] }));
    const coins = new Array<CoinKind>(Math.abs(entry.amount)).fill(entry.coin);
    (entry.amount > 0 ? change.gained : change.lost).push(...coins);
  }
  return changeByMemberByDay;
}

export function upcomingSoldierChangeOf(ledger: readonly LedgerEntry[], memberId: string, today: number): SoldierChange {
  const todaysEntries = ledger.filter((entry) => entry.memberId === memberId && dayIndexOf(Date.parse(entry.at)) === today);
  return soldierChangeByMemberByDay(todaysEntries).get(today)?.get(memberId) ?? { gained: [], lost: [] };
}
