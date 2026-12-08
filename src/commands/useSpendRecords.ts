import { useMemo } from "react";
import { useRows } from "../data/data";
import { SpendRecords } from "../derived/derived";

export function useSpendRecords(): SpendRecords {
  const orders = useRows("orders");
  const ledger = useRows("ledger");
  const reviews = useRows("reviews");
  const rewards = useRows("rewards");
  return useMemo(() => {
    const costById = new Map(rewards.map((reward) => [reward.id, reward.cost]));
    return new SpendRecords(
      orders,
      ledger,
      reviews,
      (rewardId) => costById.get(rewardId) ?? 0,
    );
  }, [orders, ledger, reviews, rewards]);
}
