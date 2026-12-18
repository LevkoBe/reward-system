import { useMemo } from "react";
import { useRows } from "../data/data";
import { MemberStats, worksheetOf } from "../derived/derived";
import { useEarnRecords } from "./useEarnRecords";

export function useMemberStats(memberId: string): MemberStats {
  const records = useEarnRecords();
  const categories = useRows("categories");
  const deeds = useRows("deeds");
  const ledger = useRows("ledger");
  return useMemo(
    () =>
      new MemberStats(
        memberId,
        ledger,
        records.approvedSteps(memberId),
        { categories, deeds: worksheetOf(deeds, memberId) },
        new Date(),
        records.completedAtByRequestId(memberId),
      ),
    [memberId, ledger, records, categories, deeds],
  );
}
