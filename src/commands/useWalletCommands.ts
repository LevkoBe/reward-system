import { useTable, type Exchange } from "../data/data";
import type { CoinExchange } from "../derived/derived";
import { useSpendRecords } from "./useSpendRecords";
import { requestExchange } from "./walletCommands";

export function useWalletCommands(memberId: string) {
  const exchanges = useTable("exchanges");
  const spendRecords = useSpendRecords();
  return {
    pendingExchanges: spendRecords.exchangeRecords.pending(memberId),
    requestExchange: (coinExchange: CoinExchange) =>
      requestExchange({ exchanges }, spendRecords.available(memberId), memberId, coinExchange),
    cancelExchange: (exchange: Exchange) => exchanges.remove(exchange.id),
  };
}
