import { canExchange, type CoinExchange, type Purse } from "../derived/derived";
import { now, type WriterOf } from "./writers";

export interface WalletTables {
  exchanges: Pick<WriterOf<"exchanges">, "insert">;
}

export function requestExchange(
  tables: WalletTables,
  available: Purse,
  memberId: string,
  coinExchange: CoinExchange,
  at = now(),
): void {
  if (canExchange(available, coinExchange)) tables.exchanges.insert({ memberId, ...coinExchange, at });
}
