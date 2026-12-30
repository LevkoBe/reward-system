import type { Claim, Deed, Reward } from "../data/data";
import { multipliedPrice, noCoins, priceOfPortion, type DeedCoin, type Price } from "../rules/rules";
import { isBankFunded } from "./deedOwnership";
import type { DeedPriceLookup } from "./EarnRecords";
import { Purse } from "./Purse";

export function deedPriceOf(deed: Pick<Deed, "coin">): Price {
  return deed.coin === "none" ? noCoins : { count: 1, coin: deed.coin };
}

export function bankPriceLookupOf(deeds: readonly Deed[]): DeedPriceLookup {
  const priceByDeedId = new Map(deeds.filter(isBankFunded).map((deed) => [deed.id, deedPriceOf(deed)]));
  return (deedId) => priceByDeedId.get(deedId);
}

export function stakeOf(deedsAtStake: readonly Deed[]): Purse {
  return Purse.of(deedsAtStake.filter(isBankFunded).map((deed) => multipliedPrice(deedPriceOf(deed), -1)));
}

export function claimPriceOf({ sign, shareBefore = 0, shareAfter = 1 }: Claim, deedPrice: Price): Price {
  return multipliedPrice(priceOfPortion(deedPrice, shareBefore, shareAfter), sign);
}

export function deedCoinOf(price: Price): DeedCoin {
  return price.count === 0 ? "none" : price.coin;
}

export function rewardPriceOf(reward: Pick<Reward, "cost" | "coin">): Price {
  return { count: reward.cost, coin: reward.coin };
}
