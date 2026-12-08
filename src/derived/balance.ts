import type { LedgerEntry } from "../data/data";

const lifetimeTypes: ReadonlySet<LedgerEntry["type"]> = new Set([
  "earn",
  "bonus",
]);

function sumAmounts(entries: readonly LedgerEntry[]): number {
  return entries.reduce((total, entry) => total + entry.amount, 0);
}

export function lifetimeEntries(
  memberId: string,
  ledger: readonly LedgerEntry[],
): LedgerEntry[] {
  return ledger.filter(
    (entry) => entry.memberId === memberId && lifetimeTypes.has(entry.type),
  );
}

export function balance(
  memberId: string,
  ledger: readonly LedgerEntry[],
): number {
  return sumAmounts(ledger.filter((entry) => entry.memberId === memberId));
}

export function lifetimeEarned(
  memberId: string,
  ledger: readonly LedgerEntry[],
): number {
  return sumAmounts(lifetimeEntries(memberId, ledger));
}
