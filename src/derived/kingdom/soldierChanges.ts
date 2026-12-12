import type { LedgerEntry } from "../../data/data";
import { dayMs, type CoinKind } from "../../rules/rules";
import { isLifetimeEntry } from "../balance";
import { valueOrInserted } from "./valueOrInserted";

export interface SoldierChange {
  gained: CoinKind[];
  lost: CoinKind[];
}

export type SoldierChangeByMember = Map<string, SoldierChange>;

interface TimedEntry {
  entry: LedgerEntry;
  timeMs: number;
}

export function startOfDayMs(timeMs: number): number {
  return Math.floor(timeMs / dayMs) * dayMs;
}

export function emptySoldierChange(): SoldierChange {
  return { gained: [], lost: [] };
}

function addEntryTo(changeByMember: SoldierChangeByMember, { memberId, amount, coin }: LedgerEntry): void {
  const change = valueOrInserted(changeByMember, memberId, emptySoldierChange);
  const coins = new Array<CoinKind>(Math.abs(amount)).fill(coin);
  (amount > 0 ? change.gained : change.lost).push(...coins);
}

export class SoldierChangeQueue {
  private readonly timedEntries: TimedEntry[];
  private nextIndex = 0;

  constructor(ledger: readonly LedgerEntry[], sinceMs: number) {
    this.timedEntries = ledger
      .filter((entry) => isLifetimeEntry(entry) && entry.amount !== 0)
      .map((entry) => ({ entry, timeMs: Date.parse(entry.at) }))
      .filter(({ timeMs }) => timeMs >= sinceMs)
      .sort((a, b) => a.timeMs - b.timeMs);
  }

  takeBefore(timeMs: number): SoldierChangeByMember {
    const changeByMember: SoldierChangeByMember = new Map();
    while (this.hasEntryBefore(timeMs)) addEntryTo(changeByMember, this.timedEntries[this.nextIndex++].entry);
    return changeByMember;
  }

  private hasEntryBefore(timeMs: number): boolean {
    const next = this.timedEntries[this.nextIndex];
    return next !== undefined && next.timeMs < timeMs;
  }
}
