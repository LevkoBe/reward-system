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

export const highestCoinFirst = [...coinKinds].reverse();

function largestCoinTakingAtLeastRatio(copper: number): CoinKind {
  return highestCoinFirst.find((coin) => copperValueOf(coin) * coinRatio <= copper) ?? "copper";
}

export function priceOfCopper(copper: number): Price {
  const wholeCopper = Math.max(0, Math.round(copper));
  const coin = largestCoinTakingAtLeastRatio(wholeCopper);
  return { count: Math.round(wholeCopper / copperValueOf(coin)), coin };
}

export function priceOfShare(copper: number, percent: number): Price {
  return priceOfCopper((copper * percent) / 100);
}

function exactPriceOf(copper: number): Price {
  if (copper === 0) return noCoins;
  const coin = highestCoinFirst.find((candidate) => copper % copperValueOf(candidate) === 0) ?? "copper";
  return { count: copper / copperValueOf(coin), coin };
}

export function priceOfPortion(price: Price, shareBefore: number, shareAfter: number): Price {
  const roundedCopperUpTo = (share: number) => Math.round(copperValueOfPrice(price) * share);
  return exactPriceOf(roundedCopperUpTo(shareAfter) - roundedCopperUpTo(shareBefore));
}

export const defaultExchangeFee = 1;

export function exchangeYield(from: CoinKind, to: CoinKind, giveCount: number, feeInCopper: number): number {
  if (from === to) return 0;
  const copperAfterFee = giveCount * copperValueOf(from) - feeInCopper;
  return Math.max(0, Math.floor(copperAfterFee / copperValueOf(to)));
}

export function nearestCoinOf(bronzeAmount: number): CoinKind {
  if (bronzeAmount <= 0) return "bronze";
  const stepsFromBronze = Math.round(Math.log(bronzeAmount) / Math.log(coinRatio));
  const index = coinRankOf("bronze") + stepsFromBronze;
  return coinKinds[Math.min(coinKinds.length - 1, Math.max(0, index))];
}
