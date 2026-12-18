import { coinKinds, copperValueOf, highestCoinFirst, type CoinKind, type Price } from "../rules/rules";

type CountByCoin = Record<CoinKind, number>;

function zeroCountByCoin(): CountByCoin {
  return Object.fromEntries(coinKinds.map((coin) => [coin, 0])) as CountByCoin;
}

function lowerCoinsPerCoinAt(index: number): number {
  return copperValueOf(coinKinds[index]) / copperValueOf(coinKinds[index - 1]);
}

function breakNearestHigherCoinDownTo(countByCoin: CountByCoin, coinIndex: number): boolean {
  const higherIndex = coinKinds.findIndex((coin, index) => index > coinIndex && countByCoin[coin] > 0);
  if (higherIndex < 0) return false;
  for (let index = higherIndex; index > coinIndex; index--) {
    countByCoin[coinKinds[index]] -= 1;
    countByCoin[coinKinds[index - 1]] += lowerCoinsPerCoinAt(index);
  }
  return true;
}

function coverDebtsFromHigherCoins(countByCoin: CountByCoin): boolean {
  return coinKinds.every((coin, index) => {
    while (countByCoin[coin] < 0) {
      if (!breakNearestHigherCoinDownTo(countByCoin, index)) return false;
    }
    return true;
  });
}

export class Purse {
  static readonly empty = new Purse(zeroCountByCoin());

  static of(prices: readonly Price[]): Purse {
    const countByCoin = zeroCountByCoin();
    for (const { count, coin } of prices) countByCoin[coin] += count;
    return new Purse(countByCoin);
  }

  static worth(copperValue: number): Purse {
    let rest = Math.max(0, copperValue);
    const prices = highestCoinFirst.map((coin) => {
      const count = Math.floor(rest / copperValueOf(coin));
      rest -= count * copperValueOf(coin);
      return { count, coin };
    });
    return Purse.of(prices);
  }

  private constructor(private readonly countByCoin: Readonly<CountByCoin>) {}

  count(coin: CoinKind): number {
    return this.countByCoin[coin];
  }

  plus(other: Purse): Purse {
    return Purse.of([...this.prices(), ...other.prices()]);
  }

  minus(other: Purse): Purse {
    return Purse.of([...this.prices(), ...other.prices().map(({ count, coin }) => ({ count: -count, coin }))]);
  }

  shortfallOf(needed: Purse): Purse {
    return Purse.of(coinKinds.map((coin) => ({ coin, count: Math.max(0, needed.count(coin) - this.count(coin)) })));
  }

  fairPayout(): Purse {
    if (this.copperValue() <= 0) return Purse.empty;
    const countByCoin = { ...this.countByCoin };
    return coverDebtsFromHigherCoins(countByCoin) ? new Purse(countByCoin) : Purse.worth(this.copperValue());
  }

  copperValue(): number {
    return coinKinds.reduce((total, coin) => total + this.count(coin) * copperValueOf(coin), 0);
  }

  prices(): Price[] {
    return highestCoinFirst.filter((coin) => this.count(coin) !== 0).map((coin) => ({ count: this.count(coin), coin }));
  }

  isEmpty(): boolean {
    return this.prices().length === 0;
  }
}
