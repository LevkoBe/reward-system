import { useMemo } from "react";
import { useEarnRecords, useFundedDeeds, useSpendRecords } from "../commands/commands";
import { useRows } from "../data/data";
import { balance, bankPriceLookupOf } from "../derived/derived";

export function useWallet(memberId: string) {
  const earnRecords = useEarnRecords();
  const spendRecords = useSpendRecords();
  const deeds = useFundedDeeds();
  const ledger = useRows("ledger");
  const priceOfDeed = useMemo(() => bankPriceLookupOf(deeds), [deeds]);
  return {
    balance: balance(memberId, ledger),
    available: spendRecords.available(memberId),
    pending: earnRecords.pendingPurse(memberId, priceOfDeed),
  };
}
