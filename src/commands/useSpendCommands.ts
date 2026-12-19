import { useMemo } from "react";
import { useRows, useTable, type Order, type Reward } from "../data/data";
import type { StepSign } from "./earnCommands";
import {
  addToCart,
  deliver,
  discardFromCart,
  placeOrder,
  reviewOrder,
  withdraw,
  type LevelOfAchievement,
  type OrderVerdict,
} from "./spendCommands";
import { useSpendRecords } from "./useSpendRecords";

export function useSpendCommands() {
  const records = useSpendRecords();
  const rewards = useRows("rewards");
  const orders = useTable("orders");
  const ledger = useTable("ledger");
  const reviews = useTable("reviews");
  const tables = useMemo(
    () => ({ orders, ledger, reviews }),
    [orders, ledger, reviews],
  );
  const rewardOf = (order: Order) =>
    rewards.find((reward) => reward.id === order.rewardId);

  return {
    addToCart: (
      memberId: string,
      reward: Reward,
      delta: StepSign,
      levelOfAchievement: LevelOfAchievement,
    ) =>
      addToCart(tables, records, memberId, reward, delta, levelOfAchievement),
    discardFromCart: (memberId: string, rewardId: string) =>
      discardFromCart(tables, records, memberId, rewardId),
    placeOrder: (memberId: string) =>
      placeOrder(tables, records, memberId),
    withdraw: (order: Order) => withdraw(tables, records, order),
    reviewOrder: (order: Order, verdict: OrderVerdict) =>
      reviewOrder(tables, order, verdict),
    deliver: (order: Order) => {
      const reward = rewardOf(order);
      if (reward) deliver(tables, records, order, reward);
    },
  };
}
