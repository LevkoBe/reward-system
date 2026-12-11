import type { LedgerEntry } from "../data/data";
import type { CoinKind } from "../rules/rules";

function removeNewest(coins: CoinKind[], coin: CoinKind, count: number): void {
  for (let removed = 0; removed < count; removed += 1) {
    const index = coins.lastIndexOf(coin);
    if (index < 0) return;
    coins.splice(index, 1);
  }
}

function earnEntriesInTimeOrder(memberId: string, ledger: readonly LedgerEntry[]): LedgerEntry[] {
  return ledger
    .filter((entry) => entry.memberId === memberId && entry.type === "earn")
    .sort((first, second) => first.at.localeCompare(second.at));
}

export function jarCoinsOf(memberId: string, ledger: readonly LedgerEntry[]): CoinKind[] {
  const coins: CoinKind[] = [];
  for (const { amount, coin } of earnEntriesInTimeOrder(memberId, ledger)) {
    if (amount < 0) removeNewest(coins, coin, -amount);
    else for (let added = 0; added < amount; added += 1) coins.push(coin);
  }
  return coins;
}
