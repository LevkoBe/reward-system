import { useEarnRecords, useSpendRecords } from "../commands/commands";
import { useRows } from "../data/data";
import { balance } from "../derived/derived";

export function useWallet(memberId: string) {
  const earnRecords = useEarnRecords();
  const spendRecords = useSpendRecords();
  const deeds = useRows("deeds");
  const ledger = useRows("ledger");
  const billsOf = (deedId: string) =>
    deeds.find((deed) => deed.id === deedId)?.bills ?? 0;
  return {
    balance: balance(memberId, ledger),
    available: spendRecords.available(memberId),
    pending: earnRecords.pendingAmount(memberId, billsOf),
  };
}
