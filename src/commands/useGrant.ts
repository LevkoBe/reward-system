import { useRows, useTable, type Achievement } from "../data/data";
import { grantedLevelOf } from "../derived/derived";
import { grant } from "./progressCommands";

export function useGrant(): (
  achievement: Achievement,
  memberId: string,
) => void {
  const ledger = useRows("ledger");
  const ledgerTable = useTable("ledger");
  return (achievement, memberId) => {
    const memberLedger = ledger.filter((entry) => entry.memberId === memberId);
    grant(
      { ledger: ledgerTable },
      achievement,
      memberId,
      grantedLevelOf(memberLedger, achievement.id),
    );
  };
}
