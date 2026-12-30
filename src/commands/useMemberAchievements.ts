import { useMemo } from "react";
import { useRows } from "../data/data";
import { deedEvents, deedsEverOwnedBy, MemberAchievements } from "../derived/derived";
import { useEarnRecords } from "./useEarnRecords";
import { useItemsInView } from "./useItemsInView";

export function useMemberAchievements(memberId: string): MemberAchievements {
  const records = useEarnRecords();
  const deeds = useRows("deeds");
  const achievements = useItemsInView("achievements", memberId);
  const ledger = useRows("ledger");
  return useMemo(() => {
    const catalog = { deeds: deedsEverOwnedBy(memberId, deeds), achievements };
    const events = deedEvents(records.approvedCompletions(memberId));
    const memberLedger = ledger.filter((entry) => entry.memberId === memberId);
    return new MemberAchievements(events, catalog, memberLedger, new Date());
  }, [records, deeds, achievements, ledger, memberId]);
}
