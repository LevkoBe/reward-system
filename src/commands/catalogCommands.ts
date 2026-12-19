import type { Order, Reward } from "../data/data";
import type { WriterOf } from "./writers";

export function removeReward(
  rewards: Pick<WriterOf<"rewards">, "update" | "remove">,
  reward: Reward,
  orders: readonly Order[],
): void {
  const isOrdered = orders.some((order) => order.rewardId === reward.id);
  if (isOrdered) rewards.update(reward.id, { archived: true });
  else rewards.remove(reward.id);
}
