import { useMemo } from "react";
import { useRows } from "../data/data";
import { spendRecordsOf, type SpendRecords } from "../derived/derived";

export function useSpendRecords(): SpendRecords {
  const orders = useRows("orders");
  const ledger = useRows("ledger");
  const reviews = useRows("reviews");
  const sponsorReviews = useRows("sponsorReviews");
  const rewards = useRows("rewards");
  const exchanges = useRows("exchanges");
  return useMemo(
    () => spendRecordsOf({ orders, ledger, reviews, sponsorReviews, rewards, exchanges }),
    [orders, ledger, reviews, sponsorReviews, rewards, exchanges],
  );
}
