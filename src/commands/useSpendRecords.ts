import { useMemo } from "react";
import { useRows } from "../data/data";
import { rewardPriceOf, SpendRecords } from "../derived/derived";
import type { Price } from "../rules/rules";

const noPrice: Price = { count: 0, coin: "bronze" };

export function useSpendRecords(): SpendRecords {
  const orders = useRows("orders");
  const ledger = useRows("ledger");
  const reviews = useRows("reviews");
  const rewards = useRows("rewards");
  return useMemo(() => {
    const priceById = new Map(rewards.map((reward) => [reward.id, rewardPriceOf(reward)]));
    return new SpendRecords(
      orders,
      ledger,
      reviews,
      (rewardId) => priceById.get(rewardId) ?? noPrice,
    );
  }, [orders, ledger, reviews, rewards]);
}
