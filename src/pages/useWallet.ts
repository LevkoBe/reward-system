import { useMemo } from "react";
import { useEarnRecords, useFundedDeeds, useSpendRecords } from "../commands/commands";
import { useRows } from "../data/data";
import { balance, deedPriceOf, rowById } from "../derived/derived";

export function useWallet(memberId: string) {
  const earnRecords = useEarnRecords();
  const spendRecords = useSpendRecords();
  const deeds = useFundedDeeds();
  const ledger = useRows("ledger");
  const deedById = useMemo(() => rowById(deeds), [deeds]);
  const priceOf = (deedId: string) => {
    const deed = deedById.get(deedId);
    return deed && deedPriceOf(deed);
  };
  return {
    balance: balance(memberId, ledger),
    available: spendRecords.available(memberId),
    pending: earnRecords.pendingPurse(memberId, priceOf),
  };
}
