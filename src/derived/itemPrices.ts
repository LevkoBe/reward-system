import type { Claim, Deed, Reward } from "../data/data";
import { multipliedPrice, noCoins, type DeedCoin, type Price } from "../rules/rules";

export function deedPriceOf(deed: Pick<Deed, "coin">): Price {
  return deed.coin === "none" ? noCoins : { count: 1, coin: deed.coin };
}

export function claimPriceOf(claim: Pick<Claim, "sign">, deed: Pick<Deed, "coin">): Price {
  return multipliedPrice(deedPriceOf(deed), claim.sign);
}

export function deedCoinOf(price: Price): DeedCoin {
  return price.count === 0 ? "none" : price.coin;
}

export function rewardPriceOf(reward: Pick<Reward, "cost" | "coin">): Price {
  return { count: reward.cost, coin: reward.coin };
}
