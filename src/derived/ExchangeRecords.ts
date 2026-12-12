import type { Exchange, LedgerEntry } from "../data/data";
import { exchangeYield, type CoinKind, type Price } from "../rules/rules";
import { balance, ledgerAmountOf } from "./balance";
import type { OwedEntry } from "./owedEntry";
import { Purse } from "./Purse";

export interface CoinExchange {
  from: CoinKind;
  to: CoinKind;
  giveCount: number;
}

export function canExchange(purse: Purse, { from, to, giveCount }: CoinExchange): boolean {
  return exchangeYield(from, to, giveCount) > 0 && purse.count(from) >= giveCount;
}

function givenPriceOf({ from, giveCount }: CoinExchange): Price {
  return { count: giveCount, coin: from };
}

function receivedPriceOf({ from, to, giveCount }: CoinExchange): Price {
  return { count: exchangeYield(from, to, giveCount), coin: to };
}

function purseAfter(purse: Purse, coinExchange: CoinExchange): Purse {
  return purse.minus(Purse.of([givenPriceOf(coinExchange)])).plus(Purse.of([receivedPriceOf(coinExchange)]));
}

function ledgerEntriesOf(exchange: Exchange): OwedEntry[] {
  const shared = { memberId: exchange.memberId, type: "exchange" as const, requestId: exchange.id };
  const given = givenPriceOf(exchange);
  return [
    { ...shared, ...ledgerAmountOf({ ...given, count: -given.count }) },
    { ...shared, ...ledgerAmountOf(receivedPriceOf(exchange)) },
  ];
}

function byAt(first: Exchange, second: Exchange): number {
  return first.at.localeCompare(second.at);
}

export class ExchangeRecords {
  private readonly settledIds: ReadonlySet<string | undefined>;

  constructor(
    private readonly exchanges: readonly Exchange[],
    private readonly ledger: readonly LedgerEntry[],
  ) {
    this.settledIds = new Set(ledger.filter((entry) => entry.type === "exchange").map((entry) => entry.requestId));
  }

  pending(memberId: string): Exchange[] {
    return this.unsettled().filter((exchange) => exchange.memberId === memberId);
  }

  reserved(memberId: string): Purse {
    return Purse.of(this.pending(memberId).map(givenPriceOf));
  }

  owedEntries(): OwedEntry[] {
    const purseByMember = new Map<string, Purse>();
    return [...this.unsettled()].sort(byAt).flatMap((exchange) => {
      const purse = purseByMember.get(exchange.memberId) ?? balance(exchange.memberId, this.ledger);
      if (!canExchange(purse, exchange)) return [];
      purseByMember.set(exchange.memberId, purseAfter(purse, exchange));
      return ledgerEntriesOf(exchange);
    });
  }

  private unsettled(): Exchange[] {
    return this.exchanges.filter((exchange) => !this.settledIds.has(exchange.id));
  }
}
