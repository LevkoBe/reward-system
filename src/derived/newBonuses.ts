import type { LedgerEntry } from "../data/data";

export function bonusesAfter(memberId: string, ledger: readonly LedgerEntry[], seenAt: string): LedgerEntry[] {
  return ledger.filter((entry) => entry.memberId === memberId && entry.type === "bonus" && entry.at > seenAt);
}
