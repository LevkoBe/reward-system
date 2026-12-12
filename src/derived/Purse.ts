import { coinKinds, copperValueOf, type CoinKind, type Price } from "../rules/rules";

type CountByCoin = Record<CoinKind, number>;

const highestCoinFirst = [...coinKinds].reverse();

function zeroCountByCoin(): CountByCoin {
  return Object.fromEntries(coinKinds.map((coin) => [coin, 0])) as CountByCoin;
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
