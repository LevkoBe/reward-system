import type { LedgerEntry } from "../data/data";
import { copperValueOfPrice, type Price } from "../rules/rules";
import { Purse } from "./Purse";

const lifetimeTypes: ReadonlySet<LedgerEntry["type"]> = new Set([
  "earn",
  "bonus",
]);

export function isLifetimeEntry(entry: LedgerEntry): boolean {
  return lifetimeTypes.has(entry.type);
}

type LedgerAmount = Pick<LedgerEntry, "amount" | "coin">;

export function ledgerAmountOf({ count, coin }: Price): LedgerAmount {
  return { amount: count, coin };
}

export function priceOfEntry({ amount, coin }: LedgerAmount): Price {
  return { count: amount, coin };
}

export function copperValueOfEntry(entry: LedgerAmount): number {
  return copperValueOfPrice(priceOfEntry(entry));
}

export function purseOfEntries(entries: readonly LedgerAmount[]): Purse {
  return Purse.of(entries.map(priceOfEntry));
}

export function lifetimeEntries(
  memberId: string,
  ledger: readonly LedgerEntry[],
): LedgerEntry[] {
  return ledger.filter(
    (entry) => entry.memberId === memberId && isLifetimeEntry(entry),
  );
}

export function balance(
  memberId: string,
  ledger: readonly LedgerEntry[],
): Purse {
  return purseOfEntries(ledger.filter((entry) => entry.memberId === memberId));
}

export function lifetimeEarned(
  memberId: string,
  ledger: readonly LedgerEntry[],
): Purse {
  return purseOfEntries(lifetimeEntries(memberId, ledger));
}
