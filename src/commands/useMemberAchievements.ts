import { useMemo } from "react";
import { useRows } from "../data/data";
import { deedEvents, MemberAchievements } from "../derived/derived";
import { useEarnRecords } from "./useEarnRecords";

export function useMemberAchievements(memberId: string): MemberAchievements {
  const records = useEarnRecords();
  const categories = useRows("categories");
  const deeds = useRows("deeds");
  const achievements = useRows("achievements");
  const ledger = useRows("ledger");
  return useMemo(() => {
    const catalog = { categories, deeds, achievements };
    const events = deedEvents(records.claimsInState("approved", memberId), catalog);
    const memberLedger = ledger.filter((entry) => entry.memberId === memberId);
    return new MemberAchievements(events, catalog, memberLedger, new Date());
  }, [records, categories, deeds, achievements, ledger, memberId]);
}
