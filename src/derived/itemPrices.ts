import type { Deed, Reward } from "../data/data";
import type { Price } from "../rules/rules";

export function deedPriceOf(deed: Pick<Deed, "coin">): Price {
  return { count: 1, coin: deed.coin };
}

export function rewardPriceOf(reward: Pick<Reward, "cost" | "coin">): Price {
  return { count: reward.cost, coin: reward.coin };
}
