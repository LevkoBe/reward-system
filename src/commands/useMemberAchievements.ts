import { useMemo } from "react";
import { useRows } from "../data/data";
import { deedEvents, MemberAchievements, worksheetOf } from "../derived/derived";
import { useEarnRecords } from "./useEarnRecords";
import { useItemsInView } from "./useItemsInView";
import { useOfferRecords } from "./useOfferRecords";

export function useMemberAchievements(memberId: string): MemberAchievements {
  const records = useEarnRecords();
  const offers = useOfferRecords();
  const categories = useRows("categories");
  const deeds = useRows("deeds");
  const achievements = useItemsInView("achievements", memberId);
  const ledger = useRows("ledger");
  return useMemo(() => {
    const catalog = { categories, deeds: worksheetOf(deeds, memberId), achievements };
    const events = deedEvents(
      records.claimsInState("approved", memberId),
      catalog,
    );
    const memberLedger = ledger.filter((entry) => entry.memberId === memberId);
    const betsWon = offers.betWinsOf(memberId).length;
    return new MemberAchievements(
      events,
      betsWon,
      catalog,
      memberLedger,
      new Date(),
    );
  }, [records, offers, categories, deeds, achievements, ledger, memberId]);
}
