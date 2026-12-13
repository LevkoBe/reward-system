export const coinKinds = ["copper", "bronze", "silver", "gold", "unique"] as const;
export type CoinKind = (typeof coinKinds)[number];

export const deedCoins = ["none", ...coinKinds] as const;
export type DeedCoin = (typeof deedCoins)[number];

export interface Price {
  count: number;
  coin: CoinKind;
}

export const noCoins: Price = { count: 0, coin: "bronze" };

export function multipliedPrice(price: Price, factor: number): Price {
  return { ...price, count: price.count * factor };
}

const coinRatio = 3;

export function coinRankOf(coin: CoinKind): number {
  return coinKinds.indexOf(coin);
}

export function copperValueOf(coin: CoinKind): number {
  return coinRatio ** coinRankOf(coin);
}

export function copperValueOfPrice({ count, coin }: Price): number {
  return count * copperValueOf(coin);
}

export function exchangeYield(from: CoinKind, to: CoinKind, giveCount: number): number {
  if (from === to) return 0;
  const fairCount = Math.floor((giveCount * copperValueOf(from)) / copperValueOf(to));
  return Math.max(0, fairCount - 1);
}

export function nearestCoinOf(bronzeAmount: number): CoinKind {
  if (bronzeAmount <= 0) return "bronze";
  const stepsFromBronze = Math.round(Math.log(bronzeAmount) / Math.log(coinRatio));
  const index = coinRankOf("bronze") + stepsFromBronze;
  return coinKinds[Math.min(coinKinds.length - 1, Math.max(0, index))];
}
