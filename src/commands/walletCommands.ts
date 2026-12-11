import { ledgerAmountOf, type Purse } from "../derived/derived";
import { exchangeYield, type CoinKind } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export interface WalletTables {
  ledger: Pick<WriterOf<"ledger">, "insert">;
}

export interface CoinExchange {
  from: CoinKind;
  to: CoinKind;
  giveCount: number;
}

export function canExchange(available: Purse, { from, to, giveCount }: CoinExchange): boolean {
  return exchangeYield(from, to, giveCount) > 0 && available.count(from) >= giveCount;
}

export function exchange(
  tables: WalletTables,
  available: Purse,
  memberId: string,
  coinExchange: CoinExchange,
  at = now(),
): void {
  if (!canExchange(available, coinExchange)) return;
  const { from, to, giveCount } = coinExchange;
  const shared = { memberId, type: "exchange" as const, at };
  tables.ledger.insert({ ...shared, ...ledgerAmountOf({ count: -giveCount, coin: from }) });
  tables.ledger.insert({ ...shared, ...ledgerAmountOf({ count: exchangeYield(from, to, giveCount), coin: to }) });
}
